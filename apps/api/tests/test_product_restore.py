import os
import shutil
import subprocess
from datetime import UTC, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest
from sqlalchemy import JSON, MetaData, inspect, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_product_reports import URL as REPORTS
from test_product_reports import report_client, tracked_session
from test_submissions import make_client, prepare, seed_operator, seed_room
from test_visitor_postgres import client_for as legacy_client
from test_visitor_postgres import event, opt_in, send

from app.database.connection import PRODUCT_SCHEMA
from app.database.models import Object
from app.modules.catalog.seed import OBJECT_IDS, ROOM_ID, seed_demo
from app.modules.room_packages import active_context
from app.modules.state.service import change_state


def snapshot_tables(connection):
    metadata = MetaData()
    metadata.reflect(connection)
    for table in metadata.tables.values():
        for constraint in table.foreign_key_constraints:
            if constraint.deferrable:
                constraint.use_alter = True
        for column in table.columns:
            if isinstance(column.type, JSON):
                column.type.none_as_null = True
    return [table for table in metadata.sorted_tables if table.name != "alembic_version"]


def run_client(executable, database_url, *args):
    url = make_url(database_url.get_secret_value())
    assert url.host in {"127.0.0.1", "localhost"}
    assert url.database.startswith("airc_test_catalog_")
    env = {key: value for key, value in os.environ.items() if not key.upper().startswith("PG")}
    if url.password:
        env["PGPASSWORD"] = url.password
    return subprocess.run(
        [
            executable, "--host", url.host, "--port", str(url.port or 5432),
            "--username", url.username, "--dbname", url.database, "--no-password", *args,
        ],
        check=True, capture_output=True, env=env,
    ).stdout


def native_restore(source_url, restore_url):
    configured = os.environ.get("AIRC_PG_CLIENT_BIN")
    commands = {}
    for name in ("pg_dump", "pg_restore"):
        if configured:
            filename = name + (".exe" if os.name == "nt" else "")
            command = Path(configured) / filename
            assert command.is_file(), f"Missing configured PostgreSQL client: {name}"
            commands[name] = str(command)
        else:
            commands[name] = shutil.which(name)
    if not all(commands.values()):
        pytest.skip("pg_dump and pg_restore are unavailable")
    for command in commands.values():
        print(subprocess.check_output([command, "--version"], text=True).strip())
    shared = ("--no-owner", "--no-privileges")

    def transfer(directory, target_url, filename, *flags):
        archive = str(Path(directory) / filename)
        run_client(
            commands["pg_dump"], source_url, "--format=custom", "--file", archive, *shared, *flags
        )
        run_client(
            commands["pg_restore"], target_url,
            "--single-transaction", "--exit-on-error", *shared, archive,
        )

    def ddl(url):
        sql = run_client(commands["pg_dump"], url, "--schema-only", *shared)
        # PostgreSQL emits different random keys for the psql restriction wrapper.
        return [line for line in sql.splitlines() if not line.startswith(
            (b"\\restrict ", b"\\unrestrict ")
        )]

    with (
        TemporaryDirectory(prefix="airc-pg-restore-") as directory,
        isolated_catalog_database(migrate=False) as (_, schema_url),
    ):
        transfer(directory, restore_url, "fixture.dump")
        # Parse an independent schema-only archive through the same server version.
        # Equivalent expressions such as array casts can deparse differently after replay.
        transfer(directory, schema_url, "schema.dump", "--schema-only")
        assert ddl(schema_url) == ddl(restore_url)


@pytest.mark.postgres
@pytest.mark.parametrize("native", [False, True], ids=["logical", "pg-dump-restore"])
def test_product_backup_restores_into_separate_disposable_database(native):
    if native and not os.environ.get("AIRC_PG_CLIENT_BIN") and not (
        shutil.which("pg_dump") and shutil.which("pg_restore")
    ):
        pytest.skip("pg_dump and pg_restore are unavailable")
    today = datetime.now(UTC).date()
    params = {"start": str(today - timedelta(days=1)), "until": str(today + timedelta(days=1))}
    with (
        isolated_catalog_database() as (source, source_url),
        isolated_catalog_database(migrate=not native) as (restored, restore_url),
    ):
        with Session(source.engine) as db, db.begin():
            seed_demo(db)
            change_state(
                db,
                room_id=ROOM_ID,
                target_kind="object",
                target_id=OBJECT_IDS[0],
                state_type="equipment_status",
                value={"status": "available"},
                expected_version=0,
            )
            object_id = seed_room(db, "restore-fixture")
            room_id = db.get(Object, object_id).room_id
            at = datetime.now(UTC) - timedelta(minutes=2)
            tracked_session(
                db,
                at=at,
                ended=at + timedelta(seconds=30),
                room_ids=[(room_id, "restore-fixture")],
                object_ids=[object_id],
                markers=[
                    ("session_start", 0),
                    ("room_enter", 0),
                    ("info_open", 0),
                    ("session_end", 0),
                ],
            )
        with legacy_client(source_url) as client:
            previous = opt_in(client)
            assert (
                send(client, previous, event("room_enter"), event("session_end")).status_code == 200
            )
        with make_client(source_url) as client:
            route, _, _ = prepare(client, "questions")
            assert (
                client.post(
                    route,
                    json={
                        "target_type": "airc",
                        "consent": "question_synthetic_v1",
                        "message": "Synthetic restore",
                    },
                ).status_code
                == 201
            )
            route, _, _ = prepare(client, "feedback")
            assert (
                client.post(
                    route,
                    json={
                        "target_type": "airc",
                        "consent": "feedback_synthetic_v1",
                        "questionnaire_version": "airc-experience-v1",
                        "answers": {"overall_satisfaction": 4},
                    },
                ).status_code
                == 201
            )
        operator = seed_operator(source)
        with report_client(source_url) as client:
            login = client.post("/api/v1/admin/login", json=operator)
            assert login.status_code == 200
            auth = {"X-Admin-CSRF": login.json()["csrf"]}
            summary = client.get(REPORTS + "/analytics", params=params)
            assert summary.status_code == 200
            assert summary.json()["visitors"]["distinct_sessions"] == 1
            assert summary.json()["feedback"]["submission_count"] == 1
            expected = {
                fmt: client.post(
                    REPORTS + "/export",
                    params={**params, "format": fmt, "detail": "true"},
                    headers=auth,
                ).content
                for fmt in ("json", "csv")
            }
        with source.engine.begin() as connection:
            connection.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"))
            tables = snapshot_tables(connection)
            snapshot = {
                table.name: list(map(dict, connection.execute(select(table)).mappings()))
                for table in tables
            }
        if native:
            native_restore(source_url, restore_url)
        with restored.engine.begin() as connection:
            assert (
                connection.scalar(text("SELECT version_num FROM alembic_version")) == PRODUCT_SCHEMA
            )
            if not native:
                for table in tables:
                    if rows := snapshot[table.name]:
                        connection.execute(table.insert(), rows)
            for table in tables:
                actual = list(map(dict, connection.execute(select(table)).mappings()))
                assert sorted(map(repr, actual)) == sorted(map(repr, snapshot[table.name]))
            constraints = {
                fk["name"] for fk in inspect(connection).get_foreign_keys("visitor_events")
            }
            assert {"fk_visitor_event_room_visit", "fk_visitor_event_package_object"} <= constraints
        with Session(restored.engine) as db:
            context = active_context(db, "restore-fixture")
            assert context.room_id == room_id and context.mapping == "ready"
        with report_client(restore_url) as client:
            login = client.post("/api/v1/admin/login", json=operator)
            assert login.status_code == 200
            auth = {"X-Admin-CSRF": login.json()["csrf"]}
            assert client.get(REPORTS + "/analytics", params=params).json() == summary.json()
            for fmt, contents in expected.items():
                reply = client.post(
                    REPORTS + "/export",
                    params={**params, "format": fmt, "detail": "true"},
                    headers=auth,
                )
                assert reply.status_code == 200
                assert reply.content == contents
