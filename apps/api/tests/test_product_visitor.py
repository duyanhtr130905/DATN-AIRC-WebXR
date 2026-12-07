import json
import os
import secrets
from concurrent.futures import ThreadPoolExecutor
from copy import copy
from datetime import UTC, datetime
from pathlib import Path
from threading import Barrier
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database

from app.core.config import Settings
from app.database.models import Object, Room
from app.database.visitor_models import VisitorEvent, VisitorRoomVisit, VisitorSession
from app.main import create_app
from app.modules.p507 import R5_REVISION, validate_mapping
from app.modules.p507_cli import load_pinned_package
from app.modules.product_visitor import COOKIE, PATH
from app.modules.room_packages import onboard

ORIGIN = "http://127.0.0.1:5173"
HEADERS = {"Origin": ORIGIN, "X-AIRC-Visitor": "1"}


def client_for(url: SecretStr | None = None, *, enabled=False, max_intents=120):
    return TestClient(
        create_app(
            Settings(
                _env_file=None,
                database_url=url,
                room_packages_local_enabled=enabled,
                product_visitor_enabled=enabled,
                product_visitor_intents_per_window=max_intents,
                realtime_dispatcher_enabled=False,
            )
        ),
        base_url=ORIGIN,
        client=("127.0.0.1", 55001),
        headers=HEADERS,
    )


def interaction(room_visit: str, object_id: str | None = None, kind="info_open"):
    return {
        "id": str(uuid4()),
        "schema_version": 2,
        "event_type": kind,
        "room_visit_id": room_visit,
        "object_id": object_id,
        "occurred_at": datetime.now(UTC).isoformat(),
    }


def test_product_visitor_routes_are_off_by_default_and_fail_closed_without_db():
    with client_for() as client:
        assert client.get(PATH + "/sessions/current").status_code == 404
    with client_for(enabled=True) as client:
        assert client.get(PATH + "/sessions/current").status_code == 503
        assert (
            client.post(
                PATH + "/sessions",
                json={},
                headers={
                    **HEADERS,
                    "Origin": "https://outside.example",
                },
            ).status_code
            == 403
        )


@pytest.mark.postgres
def test_product_visitor_intent_quota_counts_new_ids_without_blocking_retries():
    with isolated_catalog_database() as (_, url), client_for(
        url, enabled=True, max_intents=1
    ) as client:
        path = PATH + "/sessions/intent"
        body = {
            "attempt_id": str(uuid4()), "room_slug": "p507",
            "package_revision": "fixture-v1", "manifest_digest": "f" * 64,
            "consent": "product_tracking_v1", "proof": secrets.token_urlsafe(32),
            "delete_proof": secrets.token_urlsafe(32),
        }
        assert client.post(path, json=body).status_code == 200
        assert client.post(path, json=body).status_code == 200
        limited = client.post(path, json={**body, "attempt_id": str(uuid4())})
        assert limited.status_code == 429
        assert limited.headers["Retry-After"] == "300"


@pytest.mark.postgres
def test_product_visitor_room_round_trip_retry_and_clear():
    r5_directory = os.environ.get("P507_TEST_R5_BUNDLE")
    fixture_directory = os.environ.get("AIRC_ROOM_TEST_BUNDLE")
    if not r5_directory or not fixture_directory:
        pytest.skip("Requires validated R5 bundle and assembled M6 test fixture")

    p507 = load_pinned_package()
    fixture_dir = Path(fixture_directory)
    fixture = json.loads((fixture_dir / "room-package.json").read_bytes())
    # Allow a second active slug only in this disposable product-profile test database.
    fixture["routing"] = {
        "catalog_code": "DEMO-TESTROOM",
        "slug": "testroom",
        "profile": "local-synthetic",
    }
    fixture_object_logical, fixture_object_id = next(iter(fixture["catalog"].items()))
    p507_object_id = next(iter(p507["catalog"].values()))
    p507_context = {
        "room_slug": "p507", "package_revision": p507["revision"],
        "manifest_digest": p507["manifest"]["sha256"],
    }
    fixture_context = {
        "room_slug": "testroom", "package_revision": fixture["revision"],
        "manifest_digest": fixture["manifest"]["sha256"],
    }
    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            validate_mapping(db, seed=True, revision=R5_REVISION)
            room = Room(
                id=UUID(fixture["room"]["id"]),
                code=fixture["routing"]["catalog_code"],
                name="Test fixture room",
                source_kind="synthetic",
            )
            db.add(room)
            db.flush()
            db.add(
                Object(
                    room_id=room.id,
                    id=UUID(fixture_object_id),
                    name="Fixture object",
                    external_reference=fixture_object_logical,
                    type="equipment",
                    source_kind="synthetic",
                )
            )
            db.flush()
            onboard(db, p507, Path(r5_directory), action="activate")
            onboard(db, fixture, fixture_dir, action="activate")
        with client_for(url, enabled=True) as client, client_for(url, enabled=True) as other:
            base = PATH + "/sessions"
            payload = {
                "attempt_id": str(uuid4()),
                "consent": "product_tracking_v1",
                **p507_context,
            }
            prepare = {
                **payload,
                "proof": secrets.token_urlsafe(32),
                "delete_proof": secrets.token_urlsafe(32),
            }
            assert client.get(base + "/current").status_code == 401
            assert client.post(base, json=payload).status_code == 401
            assert client.post(base + "/intent", json=prepare).status_code == 200
            assert client.post(base + "/intent", json=prepare).status_code == 200
            assert (
                other.post(
                    base + "/intent", json={**prepare, "proof": secrets.token_urlsafe(32)}
                ).status_code
                == 401
            )
            assert client.post(base, json={**payload, "room_slug": "testroom"}).status_code == 409
            created = client.post(base, json=payload)
            assert created.status_code == 201, created.text
            assert "HttpOnly" in created.headers["Set-Cookie"]
            visit = created.json()
            client.cookies.delete(COOKIE, domain="127.0.0.1", path=PATH)
            assert client.post(base, json=payload).json()["id"] == visit["id"]
            path = f"{base}/{visit['id']}"
            first_visit = visit["room_visit"]["id"]
            first_event = interaction(first_visit, p507_object_id)
            rejected = interaction(first_visit, fixture_object_id)
            event_path = path + "/events"
            assert (
                client.post(event_path, json={"events": [first_event, rejected]}).status_code == 422
            )
            accepted = client.post(event_path, json={"events": [first_event]}).json()["receipts"]
            assert accepted[0]["status"] == "accepted"
            duplicate = client.post(event_path, json={"events": [first_event]}).json()["receipts"]
            assert duplicate[0]["status"] == "duplicate"
            assert duplicate[0]["ordinal"] == accepted[0]["ordinal"] == 3

            transition = {
                "operation_id": str(uuid4()),
                "expected_room_visit_id": first_visit,
                **fixture_context,
            }
            transition_path = path + "/room-visits"
            wrong = {**transition, "manifest_digest": "0" * 64}
            assert client.post(transition_path, json=wrong).status_code == 409
            moved = client.post(transition_path, json=transition)
            assert moved.status_code == 200, moved.text
            second_visit = moved.json()["room_visit"]["id"]
            assert second_visit == transition["operation_id"]
            assert client.post(transition_path, json=transition).json() == moved.json()
            assert (
                client.post(
                    event_path, json={"events": [interaction(first_visit, p507_object_id)]}
                ).status_code
                == 409
            )
            assert (
                client.post(
                    event_path, json={"events": [interaction(second_visit, fixture_object_id)]}
                ).status_code
                == 200
            )

            returned = client.post(
                transition_path,
                json={
                    "operation_id": str(uuid4()),
                    "expected_room_visit_id": second_visit,
                    **p507_context,
                },
            )
            assert returned.status_code == 200, returned.text
            current = client.get(base + "/current").json()
            assert current["room_visit"]["package_revision"] == R5_REVISION
            assert current["room_visit"]["id"] not in {first_visit, second_visit}
            replayed = client.post(transition_path, json=transition).json()
            assert replayed["room_visit"]["id"] == current["room_visit"]["id"]
            assert replayed["transition_room_visit"]["id"] == second_visit

            xr = []
            for kind in ("xr_enter", "xr_enter", "xr_exit"):
                item = interaction(current["room_visit"]["id"], kind=kind)
                xr.append({**item, "xr_mode": "immersive-vr", "xr_lifecycle_id": str(uuid4())})
            xr[2]["xr_lifecycle_id"] = xr[1]["xr_lifecycle_id"]
            assert client.post(event_path, json={"events": xr}).status_code == 200
            repeated = {**xr[1], "id": str(uuid4())}
            assert client.post(event_path, json={"events": [repeated]}).status_code == 409
            assert other.delete(path).status_code == 401
            with Session(database.engine) as db:
                entries = db.scalars(
                    select(VisitorRoomVisit).order_by(VisitorRoomVisit.entered_at)
                ).all()
                assert [entry.route_slug for entry in entries] == ["p507", "testroom", "p507"]
                assert [entry.left_at is None for entry in entries] == [False, False, True]

            active_visit = current["room_visit"]["id"]
            current = client.get(base + "/current").json()
            queue = [
                interaction(active_visit, p507_object_id)
                for _ in range(current["remaining_events"] - 2)
            ]
            for offset in range(0, len(queue), 16):
                batch = queue[offset : offset + 16]
                receipt = client.post(event_path, json={"events": batch})
                assert receipt.status_code == 200, receipt.text
                assert [line["id"] for line in receipt.json()["receipts"]] == [
                    item["id"] for item in batch
                ]
            overflow = [interaction(active_visit, p507_object_id) for _ in range(3)]
            assert client.post(event_path, json={"events": overflow}).status_code == 413
            assert client.get(base + "/current").json()["remaining_events"] == 2

            last_move = {
                "operation_id": str(uuid4()),
                "expected_room_visit_id": active_visit,
                **fixture_context,
            }
            contender = {**last_move, "operation_id": str(uuid4())}
            for cookie in client.cookies.jar:
                other.cookies.jar.set_cookie(copy(cookie))
            gate = Barrier(2, timeout=10)

            def compete(tab, payload):
                gate.wait()
                return tab.post(transition_path, json=payload)

            with ThreadPoolExecutor(max_workers=2) as pool:
                first_move = pool.submit(compete, client, last_move)
                second_move = pool.submit(compete, other, contender)
                moved, rejected = first_move.result(), second_move.result()
            if moved.status_code == 409:
                last_move, contender = contender, last_move
                moved, rejected = rejected, moved
            assert moved.status_code == 200, moved.text
            assert rejected.status_code == 409, rejected.text
            assert moved.json()["remaining_events"] == 0
            assert moved.json()["room_visit"]["id"] == last_move["operation_id"]
            assert client.post(transition_path, json=last_move).json() == moved.json()
            stale_move = {**last_move, "operation_id": str(uuid4())}
            assert client.post(transition_path, json=stale_move).status_code == 409
            full_move = {
                "operation_id": str(uuid4()),
                "expected_room_visit_id": last_move["operation_id"],
                **p507_context,
            }
            assert client.post(transition_path, json=full_move).status_code == 413
            current = client.get(base + "/current").json()
            assert current["room_visit"]["id"] == last_move["operation_id"]

            end = interaction(last_move["operation_id"], kind="session_end")
            terminal = client.post(event_path, json={"events": [end]})
            assert terminal.status_code == 200
            retry = client.post(event_path, json={"events": [end]})
            assert retry.status_code == 200
            expected = terminal.json()["receipts"][0]
            assert retry.json()["receipts"] == [{**expected, "status": "duplicate"}]
            with Session(database.engine) as db:
                persisted_ids = set(db.scalars(select(VisitorEvent.id)).all())
                assert not persisted_ids.intersection(UUID(item["id"]) for item in overflow)
                assert len(persisted_ids) == 501
                assert db.scalar(select(func.count()).select_from(VisitorRoomVisit)) == 4
            assert client.get(base + "/current").json()["status"] == "ended"
            assert client.delete(path).json() == {"id": visit["id"], "cleared": True}
            assert client.delete(path).json() == {"id": visit["id"], "cleared": True}
            assert client.post(base + "/intent", json=prepare).status_code == 401
            assert client.post(base, json=payload).status_code == 401
        with Session(database.engine) as db:
            for model in (VisitorSession, VisitorRoomVisit, VisitorEvent):
                assert db.scalar(select(func.count()).select_from(model)) == 0
