"""Commit-time failure and scoped Visitor/submission recovery on real PostgreSQL."""

import secrets
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_product_visitor import client_for, interaction
from test_submissions import HEADERS, QUESTION, intent_path, make_client, seed_room

from app.database.submission_models import SubmissionIntent
from app.database.visitor_models import (
    VisitorEvent,
    VisitorRoomVisit,
    VisitorSession,
    VisitorStartAttempt,
)
from app.modules.product_visitor import COOKIE, DELETE_COOKIE, PATH

pytestmark = pytest.mark.postgres


@contextmanager
def reject_commit(database, table, operation="INSERT"):
    # Only used inside isolated_catalog_database. Deferred constraint triggers fire at commit.
    assert table in {
        "visitor_sessions",
        "visitor_events",
        "submission_intents",
        "visitor_questions",
    }
    assert operation in {"INSERT", "UPDATE", "DELETE"}
    with database.engine.begin() as db:
        db.execute(
            text("""
            CREATE FUNCTION reject_product_test_commit() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
                RAISE EXCEPTION 'synthetic commit failure' USING ERRCODE = '23514';
            END;
            $$
        """)
        )
        db.execute(
            text(f"""
            CREATE CONSTRAINT TRIGGER reject_product_test_commit
            AFTER {operation} ON {table} DEFERRABLE INITIALLY DEFERRED
            FOR EACH ROW EXECUTE FUNCTION reject_product_test_commit()
        """)
        )
    try:
        yield
    finally:
        with database.engine.begin() as db:
            db.execute(text(f"DROP TRIGGER reject_product_test_commit ON {table}"))
            db.execute(text("DROP FUNCTION reject_product_test_commit()"))


def visitor_intent(client):
    payload = {
        "attempt_id": str(uuid4()),
        "room_slug": "p507",
        "package_revision": "fixture-v1",
        "manifest_digest": "f" * 64,
        "consent": "product_tracking_v1",
    }
    prepared = client.post(
        PATH + "/sessions/intent",
        json={
            **payload,
            "proof": secrets.token_urlsafe(32),
            "delete_proof": secrets.token_urlsafe(32),
        },
    )
    assert prepared.status_code == 200
    return payload


def test_visitor_commit_failure_exposes_no_receipt_then_retries_and_deletes():
    with isolated_catalog_database() as (database, url), client_for(url, enabled=True) as client:
        with Session(database.engine) as db, db.begin():
            object_id = seed_room(db, "p507")
        payload = visitor_intent(client)
        base = PATH + "/sessions"
        with reject_commit(database, "visitor_sessions"):
            failed = client.post(base, json=payload)
            assert failed.status_code == 409
            assert "set-cookie" not in failed.headers
            assert "id" not in failed.json()
            current = client.get(base + "/current")
            assert current.status_code == 409
            assert current.headers["X-AIRC-Pending-Attempt"] == payload["attempt_id"]
            assert "set-cookie" not in current.headers
        with Session(database.engine) as db:
            assert db.scalar(select(func.count()).select_from(VisitorSession)) == 0
            assert db.get(VisitorStartAttempt, UUID(payload["attempt_id"])).session_id is None

        started = client.post(base, json=payload)
        assert started.status_code == 201
        session = started.json()
        assert client.post(base, json=payload).json() == session
        path = base + "/" + session["id"]
        client.cookies.delete(COOKIE, domain="127.0.0.1", path=PATH)
        client.cookies.delete(DELETE_COOKIE, domain="127.0.0.1", path=path)
        recovered = client.get(base + "/current")
        assert recovered.json() == session
        assert COOKIE in client.cookies and DELETE_COOKIE in client.cookies
        set_cookies = started.headers.get_list("set-cookie")
        assert any(f"{DELETE_COOKIE}=" in c and f"Path={path};" in c for c in set_cookies)
        deletion = client.cookies[DELETE_COOKIE]
        write = client.cookies[COOKIE]
        assert write != deletion
        assert client.delete(path, headers={"cookie": f"{COOKIE}={write}"}).status_code == 401
        assert (
            client.post(
                path + "/events",
                json={
                    "events": [
                        interaction(session["room_visit"]["id"], str(object_id)),
                    ]
                },
                headers={"cookie": f"{DELETE_COOKIE}={deletion}"},
            ).status_code
            == 401
        )

        events = path + "/events"
        item = interaction(session["room_visit"]["id"], str(object_id))
        with reject_commit(database, "visitor_events"):
            failed = client.post(events, json={"events": [item]})
            assert failed.status_code == 409 and "receipts" not in failed.json()
        with Session(database.engine) as db:
            assert db.get(VisitorEvent, UUID(item["id"])) is None
        accepted = client.post(events, json={"events": [item]}).json()["receipts"][0]
        replayed = client.post(events, json={"events": [item]}).json()["receipts"][0]
        assert accepted["status"] == "accepted"
        assert replayed == {**accepted, "status": "duplicate"}

        with Session(database.engine) as db, db.begin():
            db.get(VisitorSession, UUID(session["id"])).event_count = 500
        end = interaction(session["room_visit"]["id"], kind="session_end")
        assert client.post(events, json={"events": [end]}).status_code == 200
        replayed_end = client.post(events, json={"events": [end]})
        assert replayed_end.json()["receipts"][0]["status"] == "duplicate"

        # A new visit revokes the old write proof. Its deletion proof remains independently usable.
        next_session = client.post(base, json=visitor_intent(client)).json()
        assert next_session["id"] != session["id"]
        assert (
            client.post(
                events,
                json={"events": [item]},
                headers={
                    "cookie": f"{COOKIE}={write}",
                },
            ).status_code
            == 401
        )
        with reject_commit(database, "visitor_sessions", "DELETE"):
            failed = client.delete(path)
            assert failed.status_code == 409 and "cleared" not in failed.json()
        with Session(database.engine) as db:
            assert db.get(VisitorSession, UUID(session["id"])) is not None
        for _ in range(2):
            assert client.delete(path).json() == {"id": session["id"], "cleared": True}
        assert client.get(base + "/current").json()["id"] == next_session["id"]
        assert client.post(base, json=payload).status_code == 401
        with Session(database.engine) as db:
            assert db.get(VisitorSession, UUID(session["id"])) is None
            assert db.get(VisitorEvent, UUID(item["id"])) is None


def test_submission_state_is_owned_and_only_reports_committed_transactions():
    with isolated_catalog_database() as (database, url), make_client(url) as client:
        path = intent_path("questions")
        proofs = {"proof": secrets.token_urlsafe(32), "delete_proof": secrets.token_urlsafe(32)}
        with reject_commit(database, "submission_intents"):
            failed = client.post(path + "/intent", json=proofs)
            assert failed.status_code == 503 and "set-cookie" not in failed.headers
            assert client.get(path).status_code == 401
        assert client.post(path + "/intent", json=proofs).status_code == 200
        with make_client(url) as other:
            write_header = {**HEADERS, "cookie": f"airc_submit={proofs['proof']}"}
            assert other.get(path, headers=write_header).status_code == 401
        expected = {"id": path.rsplit("/", 1)[-1], "kind": "questions", "status": "prepared"}
        assert client.get(path).json() == expected
        with reject_commit(database, "visitor_questions"):
            failed = client.post(path, json=QUESTION)
            assert failed.status_code == 503 and "submitted_at" not in failed.json()
            assert client.get(path).json() == expected
        first = client.post(path, json=QUESTION)
        assert first.status_code == 201
        assert client.post(path, json=QUESTION).json() == first.json()
        assert client.get(path).json() == {**expected, "status": "submitted"}
        with reject_commit(database, "submission_intents", "UPDATE"):
            failed = client.delete(path)
            assert failed.status_code == 503 and "deleted" not in failed.json()
            assert client.get(path).json()["status"] == "submitted"
        deleted = client.delete(path).json()
        assert deleted["deleted"] is True
        assert client.delete(path).json() == deleted
        assert client.get(path).json() == {**expected, "status": "deleted"}
        assert client.post(path, json=QUESTION).status_code == 401


def test_pending_event_cannot_move_to_new_session_after_write_proof_expires():
    with isolated_catalog_database() as (database, url), client_for(url, enabled=True) as client:
        with Session(database.engine) as db, db.begin():
            object_id = seed_room(db, "p507")
        base = PATH + "/sessions"
        opened = client.post(base, json=visitor_intent(client))
        assert opened.status_code == 201
        original = opened.json()
        path = f"{base}/{original['id']}"
        event = interaction(original["room_visit"]["id"], str(object_id))
        body = {"events": [event]}
        # The response may be lost after the initial commit. Keep the same event/visit IDs.
        assert client.post(path + "/events", json=body).status_code == 200
        with Session(database.engine) as db, db.begin():
            db.get(VisitorSession, UUID(original["id"])).token_expires_at = (
                datetime.now(UTC) - timedelta(seconds=1)
            )

        assert client.post(path + "/events", json=body).status_code == 401
        assert client.get(base + "/current").status_code == 401
        replacement = client.post(base, json=visitor_intent(client))
        assert replacement.status_code == 201
        successor = replacement.json()
        assert successor["id"] != original["id"]
        assert client.post(f"{base}/{successor['id']}/events", json=body).status_code == 409
        with Session(database.engine) as db:
            rows = db.scalars(select(VisitorEvent).where(VisitorEvent.id == UUID(event["id"])))
            persisted = rows.one()
            assert persisted.session_id == UUID(original["id"])
            assert persisted.room_visit_id == UUID(event["room_visit_id"])
        assert client.delete(path).json() == {"id": original["id"], "cleared": True}
        assert client.get(base + "/current").json()["id"] == successor["id"]


def test_room_visit_replay_returns_authoritative_context_after_another_move():
    with isolated_catalog_database() as (database, url), client_for(url, enabled=True) as client:
        with Session(database.engine) as db, db.begin():
            first_object = seed_room(db, "p507")
            second_object = seed_room(db, "testroom")
        base = PATH + "/sessions"
        started = client.post(base, json=visitor_intent(client))
        assert started.status_code == 201
        session = started.json()
        from_visit = session["room_visit"]["id"]
        path = f"{base}/{session['id']}"
        event = interaction(from_visit, str(first_object))
        assert client.post(path + "/events", json={"events": [event]}).status_code == 200
        into_testroom = {
            "operation_id": str(uuid4()),
            "expected_room_visit_id": from_visit,
            "room_slug": "testroom",
            "package_revision": "fixture-v1",
            "manifest_digest": "f" * 64,
        }
        with client_for(url, enabled=True) as unowned:
            assert unowned.post(path + "/room-visits", json=into_testroom).status_code == 401
        moved = client.post(path + "/room-visits", json=into_testroom)
        assert moved.status_code == 200
        assert moved.json()["room_visit"]["id"] == into_testroom["operation_id"]
        replay_event = client.post(path + "/events", json={"events": [event]})
        assert replay_event.status_code == 200
        assert replay_event.json()["receipts"][0]["status"] == "duplicate"
        cross_room = interaction(into_testroom["operation_id"], str(first_object))
        assert client.post(path + "/events", json={"events": [cross_room]}).status_code == 422
        right_room = interaction(into_testroom["operation_id"], str(second_object))
        assert client.post(path + "/events", json={"events": [right_room]}).status_code == 200

        into_p507 = {
            **into_testroom, "operation_id": str(uuid4()), "room_slug": "p507",
            "expected_room_visit_id": into_testroom["operation_id"],
        }
        assert client.post(path + "/room-visits", json=into_p507).status_code == 200
        replay = client.post(path + "/room-visits", json=into_testroom)
        assert replay.status_code == 200
        assert replay.json()["transition_room_visit"]["id"] == into_testroom["operation_id"]
        assert replay.json()["room_visit"]["id"] == into_p507["operation_id"]
        assert client.get(base + "/current").json()["room_visit"] == replay.json()["room_visit"]
        with Session(database.engine) as db:
            rows = db.scalars(select(VisitorRoomVisit).where(
                VisitorRoomVisit.session_id == UUID(session["id"])
            ).order_by(VisitorRoomVisit.entered_at))
            assert [str(row.id) for row in rows] == [
                from_visit, into_testroom["operation_id"], into_p507["operation_id"],
            ]
            stored = db.get(VisitorEvent, UUID(event["id"]))
            assert str(stored.room_visit_id) == from_visit
            assert stored.catalog_object_id == first_object
            assert db.get(VisitorEvent, UUID(cross_room["id"])) is None


def test_independent_visitor_delete_proof_expires():
    with isolated_catalog_database() as (database, url), client_for(url, enabled=True) as client:
        with Session(database.engine) as db, db.begin():
            seed_room(db, "p507")
        payload = visitor_intent(client)
        session = client.post(PATH + "/sessions", json=payload).json()
        with Session(database.engine) as db, db.begin():
            attempt = db.get(VisitorStartAttempt, UUID(payload["attempt_id"]))
            attempt.delete_expires_at = datetime.now(UTC) - timedelta(seconds=1)
        assert client.delete(PATH + "/sessions/" + session["id"]).status_code == 401
        assert client.get(PATH + "/sessions/current").json()["id"] == session["id"]


def test_pending_submission_reports_send_deadline_only_with_a_valid_write_proof():
    header = "X-AIRC-Submission-Send-Until"
    with isolated_catalog_database() as (database, url), make_client(url) as client:
        path = intent_path("questions")
        proofs = {"proof": secrets.token_urlsafe(32), "delete_proof": secrets.token_urlsafe(32)}
        prepared = client.post(path + "/intent", json=proofs)
        assert prepared.status_code == 200
        status = client.get(path)
        assert status.json()["status"] == "prepared"
        assert datetime.fromisoformat(status.headers[header]) == datetime.fromisoformat(
            prepared.json()["intent_expires_at"]
        )
        deletion_only = client.get(
            path, headers={"cookie": f"airc_remove_submission={proofs['delete_proof']}"}
        )
        assert deletion_only.json() == status.json()
        assert header not in deletion_only.headers

        with Session(database.engine) as db, db.begin():
            intent = db.get(SubmissionIntent, UUID(path.rsplit("/", 1)[-1]))
            now = datetime.now(UTC)
            intent.issued_at = now - timedelta(minutes=16)
            intent.intent_expires_at = now - timedelta(minutes=1)
        expired = client.get(path)
        assert expired.json() == status.json()
        assert header not in expired.headers
        assert client.post(path, json=QUESTION).status_code == 409
        assert client.delete(path).json()["deleted"] is True
