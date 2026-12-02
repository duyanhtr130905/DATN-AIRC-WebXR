import json
import os
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_state_postgres import live_server as live_server
from test_state_postgres import receive_type
from websockets.sync.client import connect

from app.core.config import Settings
from app.database.models import Object, Room
from app.database.state_models import CurrentState, Outbox, StateHistory
from app.main import create_app
from app.modules import p507_cli
from app.modules.p507 import (
    R5_REVISION,
    REVISION,
    ROOM_ID,
    ROOT,
    evidence,
    ingest,
    object_id,
    parse_observation,
    r5_evidence,
    validate_mapping,
)
from app.modules.state.service import StateConflict, change_state


@pytest.fixture
def state_database():
    with isolated_catalog_database() as result:
        yield result


@pytest.mark.postgres
def test_p507_transactions_and_conflicts(state_database):
    database, _ = state_database
    _, ids = evidence()

    def observation(version, instant, status="available", logical=ids[-1]):
        return parse_observation(
            json.dumps(
                {
                    "state_type": "equipment_status",
                    "logical_id": logical,
                    "observed_at": instant,
                    "expected_version": version,
                    "value": {"status": status},
                }
            ).encode()
        )

    with Session(database.engine) as session, session.begin():
        with pytest.raises(ValueError):
            validate_mapping(session)
        assert len(validate_mapping(session, seed=True)) == 121
        assert len(validate_mapping(session, seed=True)) == 121
        initial = observation(0, "2026-01-01T00:00:00Z")
        with pytest.raises(PermissionError):
            ingest(session, initial, authorization=None)
        assert ingest(session, initial, authorization=REVISION)["sequence"] == 1
        assert ingest(session, initial, authorization=REVISION)["replayed"]
        with pytest.raises(StateConflict):
            ingest(session, observation(1, "2025-01-01T00:00:00Z"), authorization=REVISION)
        with pytest.raises(StateConflict):
            ingest(session, observation(0, "2026-01-02T00:00:00Z"), authorization=REVISION)
        with pytest.raises(ValueError):
            ingest(
                session,
                observation(0, "2026-01-02T00:00:00Z", logical="P507-CHAIR-C-09"),
                authorization=REVISION,
            )
    with pytest.raises(RuntimeError), Session(database.engine) as session, session.begin():
        ingest(session, observation(1, "2026-01-02T00:00:00Z", "offline"), authorization=REVISION)
        raise RuntimeError("rollback after ingest")
    with Session(database.engine) as session, session.begin():
        for model in (CurrentState, StateHistory, Outbox):
            assert session.scalar(select(func.count()).select_from(model)) == 1
        session.add(
            Object(
                room_id=ROOM_ID,
                name="Conflict",
                type="fixture",
                source_kind="synthetic",
                external_reference=ids[-1],
            )
        )
        session.flush()
        with pytest.raises(ValueError, match="mapping conflict"):
            validate_mapping(session)


@pytest.mark.postgres
def test_wrong_room_uuid_conflict_and_concurrent_cas(state_database):
    database, _ = state_database
    _, ids = evidence()
    logical = ids[0]
    with Session(database.engine) as session, session.begin():
        room = Room(code="OTHER", name="Other room", source_kind="synthetic")
        session.add(room)
        session.flush()
        with session.begin_nested() as nested:
            session.add(
                Object(
                    id=object_id(logical),
                    room_id=room.id,
                    name="Conflict",
                    type="fixture",
                    source_kind="synthetic",
                    external_reference=logical,
                )
            )
            session.flush()
            with pytest.raises(ValueError, match="mapping conflict"):
                validate_mapping(session, seed=True)
            nested.rollback()
        validate_mapping(session, seed=True)

    def update(second):
        raw = json.dumps(
            {
                "state_type": "equipment_status",
                "logical_id": logical,
                "observed_at": f"2026-11-19T12:00:0{second}Z",
                "expected_version": 0,
                "value": {"status": "available"},
            }
        )
        try:
            with Session(database.engine) as session, session.begin():
                return ingest(session, parse_observation(raw.encode()), authorization=REVISION)[
                    "state"
                ]["version"]
        except StateConflict:
            return 0

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(update, (1, 2))) == [0, 1]
    with Session(database.engine) as session:
        for model in (CurrentState, StateHistory, Outbox):
            assert session.scalar(select(func.count()).select_from(model)) == 1


def test_committed_browser_mapping_is_exact():
    lock, ids = evidence()
    path = ROOT / "apps/web/src/app/p507-mapping.json"
    mapping = json.loads(path.read_bytes())

    assert mapping == {
        "room_id": str(ROOM_ID),
        "revision": REVISION,
        "evidence_ref": f"{REVISION}:sha256:{lock['files']['asset-manifest.json']['sha256']}",
        "objects": {key: str(object_id(key)) for key in ids},
    }


@pytest.mark.postgres
def test_r5_seed_preserves_r4_and_publishes_only_explicit_observations(live_server):
    database, url, _, _, port = live_server
    _, ids = evidence()
    _, _, additions = r5_evidence(ids)
    equipment = "P507-COMPUTER-01"
    art = "P507-POSTER-01"
    with Session(database.engine) as session, session.begin():
        r4 = validate_mapping(session, seed=True)
        with pytest.raises(ValueError, match="incomplete"):
            validate_mapping(session, revision=R5_REVISION)

    def seed_r5():
        with Session(database.engine) as session, session.begin():
            return validate_mapping(session, seed=True, revision=R5_REVISION)

    with ThreadPoolExecutor(max_workers=2) as pool:
        first, second = pool.submit(seed_r5), pool.submit(seed_r5)
        mapping = first.result(timeout=15)
        assert second.result(timeout=15) == mapping
    assert len(mapping) == 150
    assert {key: mapping[key] for key in r4} == r4

    with Session(database.engine) as session, session.begin():
        assert validate_mapping(session) == r4
        assert session.scalar(select(func.count()).select_from(Object)) == 150
        private = Object(room_id=ROOM_ID, name="PRIVATE R5", type="private", source_kind="unknown")
        session.add(private)
        session.flush()
        private_id = private.id
        change_state(
            session,
            room_id=ROOM_ID,
            target_kind="object",
            target_id=mapping[equipment],
            state_type="equipment_status",
            value={"status": "maintenance"},
            expected_version=0,
            source_observed_at=datetime(2026, 11, 29, 10, tzinfo=UTC),
            audience="admin",
            source_note="PRIVATE SOURCE NOTE",
        )

    values = [
        (equipment, "equipment_status", {"status": "available"}),
        (art, "exhibit_info", {"title": "Synthetic exhibit", "text": "Approved fixture"}),
        (None, "room_schedule", {"activity": "Synthetic", "status": "free"}),
    ]

    def observation(logical, state_type, value, time="2026-11-29T10:01:00Z"):
        return parse_observation(
            json.dumps(
                {
                    "logical_id": logical,
                    "state_type": state_type,
                    "value": value,
                    "expected_version": 0,
                    "observed_at": time,
                }
            ).encode()
        )

    with TestClient(create_app(Settings(_env_file=None, database_url=url))) as client:
        assert client.get(f"/api/v1/objects/{private_id}").status_code == 404
        assert client.get(f"/api/v1/objects/{mapping[equipment]}/states").json()["data"] == []
        assert (
            client.get(f"/api/v1/objects/{mapping[equipment]}").json()["data"]["type"]
            == "equipment"
        )
        uri = f"ws://127.0.0.1:{port}/ws/v1/state?room_id={ROOM_ID}"
        with connect(uri, origin="http://localhost:5173", open_timeout=5, close_timeout=2) as ws:
            assert receive_type(ws, "snapshot")["states"] == []
            for logical, state_type, value in values:
                row = observation(logical, state_type, value)
                with Session(database.engine) as session, session.begin():
                    result = ingest(session, row, authorization=R5_REVISION)
                delta = receive_type(ws, "state.updated")
                assert delta["sequence"] == result["sequence"]
                assert (
                    delta["state"]["value"] == value and delta["state"]["state_type"] == state_type
                )
                assert "PRIVATE" not in json.dumps(delta)
                with Session(database.engine) as session, session.begin():
                    assert ingest(session, row, authorization=R5_REVISION)["replayed"]
                    with pytest.raises(StateConflict):
                        ingest(
                            session,
                            observation(logical, state_type, value, "2026-11-29T10:02:00Z"),
                            authorization=R5_REVISION,
                        )
        public = client.get(f"/api/v1/rooms/{ROOM_ID}/states").json()["data"]
        assert {state["state_type"] for state in public} == {row[1] for row in values}

    with Session(database.engine) as session, session.begin():
        for logical in ("P507-TEA-SET-01", art, "P507-CHAIR-C-09"):
            with pytest.raises(ValueError):
                ingest(session, observation(logical, *values[0][1:]), authorization=R5_REVISION)
        assert set(additions.values()) == {"equipment", "exhibit", "furniture"}
        assert (
            session.scalar(
                select(func.count()).select_from(Outbox).where(Outbox.audience == "public")
            )
            == 3
        )


@pytest.mark.parametrize(
    "fields",
    [
        {"source_kind": "real_verified"},
        {"observed_at": None},
        {"observed_at": "2026-11-19T12:00:00"},
        {"expected_version": "0"},
    ],
)
def test_observation_rejects_invalid_or_self_declared_provenance(fields):
    raw = {
        "state_type": "room_schedule",
        "logical_id": None,
        "observed_at": "2026-11-19T12:00:00Z",
        "expected_version": 0,
        "value": {"status": "free", "activity": "Synthetic"},
        **fields,
    }
    with pytest.raises(ValueError):
        parse_observation(json.dumps(raw).encode())


@pytest.mark.postgres
def test_p507_browser_three_types(live_server):
    database, url, _, _, port = live_server
    with Session(database.engine) as session, session.begin():
        validate_mapping(session, seed=True, revision=R5_REVISION)
    process = subprocess.run(
        ["node", str(ROOT / "apps/web/tests/p507-integration.mjs")],
        cwd=ROOT,
        text=True,
        env={
            **os.environ,
            "API_PORT": str(port),
            "API_PYTHON": sys.executable,
            "DATABASE_URL": url.get_secret_value(),
        },
        capture_output=True,
        timeout=135,
        check=False,
    )
    assert process.returncode == 0, process.stdout[-3000:] + process.stderr[-3000:]
    output = ROOT / os.environ.get("P507_TWIN_BROWSER_OUT", ".local/m3-browser")
    report_path = output / "report.json"
    report = json.loads(report_path.read_bytes())
    assert report["status"] == "PASS"
    with Session(database.engine) as session:
        rows = session.scalars(
            select(Outbox).where(Outbox.room_id == ROOM_ID).order_by(Outbox.sequence)
        )
        report["outbox"] = [
            {
                "sequence": row.sequence,
                "publish_recorded_at": row.published_at.isoformat() if row.published_at else None,
            }
            for row in rows
        ]
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")


@pytest.mark.postgres
def test_p507_operator_upgrades_to_pinned_r5(state_database, tmp_path, monkeypatch):
    directory = os.environ.get("P507_TEST_R5_BUNDLE")
    if not directory:
        pytest.skip("P507_TEST_R5_BUNDLE requires the owner-local pinned R5")
    database, url = state_database
    name = url.get_secret_value().rsplit("/", 1)[-1]

    def onboard(bundle, confirm=name, revision=R5_REVISION):
        return subprocess.run(
            [
                sys.executable,
                "-m",
                "app.modules.p507_cli",
                "--confirm-database",
                confirm,
                "--authorize-synthetic",
                revision,
                "--onboard-bundle",
                str(bundle),
            ],
            env={**os.environ, "DATABASE_URL": url.get_secret_value()},
            text=True,
            capture_output=True,
            timeout=30,
            check=False,
        )

    with Session(database.engine) as session, session.begin():
        r4 = validate_mapping(session, seed=True)
        observation = parse_observation(json.dumps({
            "state_type": "room_schedule",
            "logical_id": None,
            "observed_at": "2026-11-19T12:00:00Z",
            "expected_version": 0,
            "value": {"status": "free", "activity": "Preserve across onboarding"},
        }).encode())
        ingest(session, observation, authorization=REVISION)

    def state_snapshot(session):
        return [
            session.execute(select(*model.__table__.columns)).mappings().all()
            for model in (CurrentState, StateHistory, Outbox)
        ]

    with Session(database.engine) as session:
        original_state = state_snapshot(session)
        assert all(len(rows) == 1 for rows in original_state)
    assert onboard(tmp_path).returncode != 0
    assert onboard(directory, confirm="different_database").returncode != 0
    assert onboard(directory, revision=REVISION).returncode != 0

    for filename in ("asset-manifest.json", "P507_R5_PROPOSAL.glb"):
        shutil.copyfile(Path(directory) / filename, tmp_path / filename)
    manifest = tmp_path / "asset-manifest.json"
    pinned_manifest = manifest.read_bytes()
    manifest.write_bytes(pinned_manifest + b"\n")
    assert onboard(tmp_path).returncode != 0
    manifest.write_bytes(pinned_manifest)
    with (tmp_path / "P507_R5_PROPOSAL.glb").open("r+b") as model:
        original_byte = model.read(1)
        model.seek(0)
        model.write(bytes([original_byte[0] ^ 1]))
    assert onboard(tmp_path).returncode != 0

    # Force a mapping mismatch after the guarded transaction has inserted the missing objects.
    original = p507_cli.validate_mapping
    with monkeypatch.context() as patch:
        def seed_with_bad_receipt(session, **kwargs):
            result = original(session, **kwargs)
            result.pop(next(iter(result)))
            return result

        patch.setenv("DATABASE_URL", url.get_secret_value())
        patch.setattr(p507_cli, "validate_mapping", seed_with_bad_receipt)
        patch.setattr(sys, "argv", [
            "p507_cli", "--confirm-database", name, "--authorize-synthetic", R5_REVISION,
            "--onboard-bundle", directory,
        ])
        with pytest.raises(ValueError, match="Database mapping differs"):
            p507_cli.main()

    with Session(database.engine) as session:
        assert session.scalar(select(func.count()).select_from(Object)) == 121
        assert state_snapshot(session) == original_state

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(onboard, (directory, directory)))
    for result in [*results, onboard(directory)]:
        assert result.returncode == 0, result.stderr
        receipt = json.loads(result.stdout)
        assert receipt["matched"] == 150
        assert receipt["package_revision"] == R5_REVISION
        assert receipt["asset_revision"] == "R5"
    with Session(database.engine) as session, session.begin():
        assert validate_mapping(session) == r4
        assert len(validate_mapping(session, revision=R5_REVISION)) == 150
        assert state_snapshot(session) == original_state
