import secrets
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database

from app.core.config import Settings
from app.database.admin_models import AdminAccount, AdminAudit
from app.database.models import Object, Room
from app.database.package_models import RoomPackageObject, RoomPackageRevision
from app.database.submission_models import (
    FeedbackAnswer,
    FeedbackSubmission,
    SubmissionIntent,
    VisitorQuestion,
)
from app.main import create_app
from app.modules.admin_auth import hash_password
from app.modules.room_packages import mapping_digest
from app.modules.submissions import PATH, RATE_LIMIT

ORIGIN = "http://127.0.0.1:5173"
ADMIN = "/api/v1/admin/submissions"
HEADERS = {"Origin": ORIGIN, "X-AIRC-Submission": "1"}
QUESTION = {"target_type": "airc", "consent": "question_synthetic_v1", "message": "Question demo"}
FEEDBACK = {
    "target_type": "airc",
    "consent": "feedback_synthetic_v1",
    "questionnaire_version": "airc-experience-v1",
    "answers": {"overall_satisfaction": 5, "navigation": 3, "xr_experience": "not_applicable"},
}


def make_client(url=None, *, questions=True, feedback=True):
    return TestClient(
        create_app(
            Settings(
                _env_file=None,
                database_url=url,
                admin_enabled=True,
                room_packages_local_enabled=True,
                product_questions_enabled=questions,
                product_feedback_enabled=feedback,
                realtime_dispatcher_enabled=False,
            )
        ),
        base_url=ORIGIN,
        client=("127.0.0.1", 55001),
        headers=HEADERS,
    )


def intent_path(kind: str) -> str:
    return f"{PATH}/{kind}/{uuid4()}"


def prepare(client, kind: str):
    path = intent_path(kind)
    body = {"proof": secrets.token_urlsafe(32), "delete_proof": secrets.token_urlsafe(32)}
    reply = client.post(path + "/intent", json=body)
    assert reply.status_code == 200, reply.status_code
    cookies = reply.headers.get_list("set-cookie")
    assert len(cookies) == 2
    assert all("HttpOnly" in value and f"Path={path};" in value for value in cookies)
    return path, body, reply.json()


def seed_operator(database):
    password = secrets.token_urlsafe(18)
    with Session(database.engine) as db, db.begin():
        db.add(AdminAccount(username="submissions", password_hash=hash_password(password)))
    return {"username": "submissions", "password": password}


def seed_room(db, slug):
    room_id, object_id = uuid4(), uuid4()
    logical = f"{slug}-object"
    db.add(Room(id=room_id, code=f"DEMO-{slug}", name=slug, source_kind="synthetic"))
    db.flush()
    db.add(
        Object(
            id=object_id,
            room_id=room_id,
            type="equipment",
            name="Fixture object",
            external_reference=logical,
            source_kind="synthetic",
        )
    )
    db.add(
        RoomPackageRevision(
            room_id=room_id,
            profile="local-synthetic",
            route_slug=slug,
            package_code=slug,
            revision="fixture-v1",
            asset_revision="fixture",
            manifest_digest="f" * 64,
            descriptor_digest="e" * 64,
            mapping_digest=mapping_digest({logical: object_id}),
            active=True,
        )
    )
    db.flush()
    db.add(
        RoomPackageObject(
            room_id=room_id,
            revision="fixture-v1",
            object_id=object_id,
            logical_id=logical,
        )
    )
    return object_id


def test_default_capability_guard():
    with make_client(questions=False, feedback=False) as client:
        assert client.post(intent_path("questions") + "/intent", json={}).status_code == 404
    with make_client(questions=True, feedback=False) as client:
        path = intent_path("questions") + "/intent"
        assert client.post(path, json={}).status_code == 503
        assert (
            client.post(path, json={}, headers={"origin": "http://outside.example"}).status_code
            == 403
        )
        assert client.post(intent_path("feedback") + "/intent", json={}).status_code == 404


@pytest.mark.postgres
def test_question_target_proofs_ownership_workflow_and_audit():
    with isolated_catalog_database() as (database, url):
        account = seed_operator(database)
        with Session(database.engine) as db, db.begin():
            object_id = seed_room(db, "demo-a")
            foreign_object_id = seed_room(db, "demo-b")
        with make_client(url) as owner, make_client(url) as other:
            path, credentials, first_prepare = prepare(owner, "questions")
            assert owner.post(path + "/intent", json=credentials).json() == first_prepare
            assert (
                other.post(
                    path + "/intent",
                    json={
                        "proof": secrets.token_urlsafe(32),
                        "delete_proof": secrets.token_urlsafe(32),
                    },
                ).status_code
                == 401
            )
            body = {
                **QUESTION,
                "target_type": "object",
                "room_slug": "demo-a",
                "package_revision": "fixture-v1",
                "object_id": str(object_id),
                "message": "  <ví dụ> câu hỏi\r\nphần 2  ",
            }
            assert (
                owner.post(path, json={**body, "object_id": str(foreign_object_id)}).status_code
                == 422
            )
            assert (
                owner.post(path, json={**body, "package_revision": "fixture-v0"}).status_code == 409
            )
            assert other.post(path, json=body).status_code == 401
            assert owner.post(path, json={**body, "message": "a" * 9000}).status_code == 413
            assert owner.post(path, content="not json").status_code == 415
            with ThreadPoolExecutor(max_workers=2) as pool:
                replies = list(pool.map(lambda _: owner.post(path, json=body), range(2)))
            assert all(reply.status_code == 201 for reply in replies), [
                reply.status_code for reply in replies
            ]
            assert replies[0].json() == replies[1].json()
            assert owner.post(path, json={**body, "message": "different"}).status_code == 409
            question_id = replies[0].json()["id"]
            detail = f"{ADMIN}/questions/{question_id}"
            assert other.get(detail).status_code == 401
            login = other.post("/api/v1/admin/login", json=account)
            assert login.status_code == 200
            csrf = {"X-Admin-CSRF": login.json()["csrf"]}
            question = other.get(detail).json()
            assert question["message"] == "<ví dụ> câu hỏi\nphần 2"
            assert question["status"] == "open"
            patch = {"status": "resolved", "expected_revision": question["revision"]}
            status_path = f"{detail}/status"
            assert other.patch(status_path, json=patch).status_code == 403
            resolved = other.patch(status_path, headers=csrf, json=patch).json()
            assert resolved["status"] == "resolved" and resolved["resolved_at"]
            assert other.patch(status_path, headers=csrf, json=patch).status_code == 409
            reopened = other.patch(
                status_path,
                headers=csrf,
                json={
                    "status": "open",
                    "expected_revision": resolved["revision"],
                },
            ).json()
            assert reopened["status"] == "open" and reopened["resolved_at"] is None
            assert other.delete(path).status_code == 401
            first_delete = owner.delete(path)
            assert first_delete.status_code == 200
            assert owner.delete(path).json() == first_delete.json()
            assert owner.post(path, json=body).status_code == 401
            assert owner.post(path + "/intent", json=credentials).status_code == 401
            assert other.get(detail).status_code == 404
        with Session(database.engine) as db:
            assert db.scalar(select(func.count()).select_from(VisitorQuestion)) == 0
            tombstone = db.get(SubmissionIntent, UUID(question_id))
            assert tombstone.payload_digest is None
            assert tombstone.intent_digest is None
            assert tombstone.submitted_at is None
            assert db.scalars(
                select(AdminAudit.operation)
                .where(
                    AdminAudit.target_id == UUID(question_id),
                )
                .order_by(AdminAudit.revision)
            ).all() == ["question_status", "question_reopened"]


@pytest.mark.postgres
def test_feedback_optional_answers_capability_and_cascade():
    with isolated_catalog_database() as (database, url):
        account = seed_operator(database)
        with make_client(url, questions=False) as client:
            path, _, _ = prepare(client, "feedback")
            assert client.post(path, json={**FEEDBACK, "answers": {}}).status_code == 422
            assert (
                client.post(
                    path,
                    json={
                        **FEEDBACK,
                        "answers": {"overall_satisfaction": True},
                    },
                ).status_code
                == 422
            )
            assert (
                client.post(
                    path,
                    json={
                        **FEEDBACK,
                        "answers": {"overall_satisfaction": 5, "usability": "not_applicable"},
                    },
                ).status_code
                == 422
            )
            assert (
                client.post(path, json={**FEEDBACK, "message": "Text disabled"}).status_code == 422
            )
            accepted = client.post(path, json=FEEDBACK)
            assert accepted.status_code == 201, accepted.text
            assert client.post(path, json=FEEDBACK).json() == accepted.json()
            assert client.post("/api/v1/admin/login", json=account).status_code == 200
            items = client.get(f"{ADMIN}/feedback").json()["items"]
            assert len(items) == 1 and items[0]["answers"] == FEEDBACK["answers"]
            id = UUID(accepted.json()["id"])
            with pytest.raises(IntegrityError), Session(database.engine) as db, db.begin():
                db.delete(db.get(FeedbackAnswer, (id, "overall_satisfaction")))
            assert client.delete(path).status_code == 200
        with Session(database.engine) as db:
            assert db.scalar(select(func.count()).select_from(FeedbackSubmission)) == 0
            assert db.scalar(select(func.count()).select_from(FeedbackAnswer)) == 0


@pytest.mark.postgres
def test_issuance_quota_counts_abandoned_intents_and_preserves_retries():
    with isolated_catalog_database() as (database, url), make_client(url) as client:
        path, proof, receipt = prepare(client, "questions")
        for _ in range(RATE_LIMIT - 1):
            prepare(client, "questions")
        reply = client.post(
            intent_path("feedback") + "/intent",
            json={
                "proof": secrets.token_urlsafe(32),
                "delete_proof": secrets.token_urlsafe(32),
            },
        )
        assert reply.status_code == 429
        assert client.post(path + "/intent", json=proof).json() == receipt
        with Session(database.engine) as db, db.begin():
            row = db.get(SubmissionIntent, UUID(receipt["id"]))
            now = datetime.now(UTC)
            row.issued_at = now - timedelta(hours=1)
            row.intent_expires_at = now - timedelta(minutes=1)
        assert client.post(path + "/intent", json=proof).status_code == 409
        assert client.post(path, json=QUESTION).status_code == 409
