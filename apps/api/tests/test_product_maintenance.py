import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_submissions import make_client, prepare

from app.core.config import Settings
from app.database.submission_models import FeedbackSubmission, SubmissionIntent, VisitorQuestion
from app.database.visitor_models import (
    PRODUCT_CONSENT,
    PRODUCT_SCOPE,
    VisitorSession,
)
from app.modules.admin_auth import digest
from app.modules.product_maintenance import maintain


@pytest.mark.postgres
def test_product_cleanup_dry_run_boundary_and_v1_isolation():
    now = datetime.now(UTC)
    settings = Settings(
        _env_file=None, product_session_retention_days=30, product_submission_retention_days=90,
    )
    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            old_id, boundary_id, legacy_id = [uuid4() for _ in range(3)]
            for visit_id, age, schema in (
                (old_id, 31, 2),
                (boundary_id, 30, 2),
                (legacy_id, 31, 1),
            ):
                ended = now - timedelta(days=age)
                db.add(
                    VisitorSession(
                        id=visit_id,
                        schema_version=schema,
                        started_at=ended,
                        last_seen_at=ended,
                        ended_at=ended,
                        token_expires_at=ended + timedelta(hours=1),
                        token_digest=digest(secrets.token_urlsafe(32)),
                        scope=PRODUCT_SCOPE if schema == 2 else "synthetic_local",
                        consent_marker=PRODUCT_CONSENT if schema == 2 else "synthetic_opt_in_v1",
                    )
                )
        with make_client(url) as client:
            question_route, _, _ = prepare(client, "questions")
            question = client.post(
                question_route,
                json={
                    "target_type": "airc",
                    "consent": "question_synthetic_v1",
                    "message": "Synthetic cleanup",
                },
            )
            assert question.status_code == 201
            feedback_route, _, _ = prepare(client, "feedback")
            feedback = client.post(
                feedback_route,
                json={
                    "target_type": "airc",
                    "consent": "feedback_synthetic_v1",
                    "questionnaire_version": "airc-experience-v1",
                    "answers": {"overall_satisfaction": 4},
                },
            )
            assert feedback.status_code == 201

        with Session(database.engine) as db, db.begin():
            question_row = db.scalar(select(VisitorQuestion))
            question_id = question_row.id
            receipt = db.get(SubmissionIntent, question_id)
            assert receipt
            receipt.submitted_at = question_row.submitted_at = now - timedelta(days=91)
            summary = maintain(db, settings, now)
            assert summary["mode"] == "dry-run"
            assert summary["eligible"]["sessions"] == summary["eligible"]["submissions"] == 1
            assert db.get(VisitorSession, old_id) is not None
            assert db.get(VisitorQuestion, question_row.id) is not None

        with Session(database.engine) as db, db.begin():
            applied = maintain(db, settings, now, apply=True)
            assert applied["changed"]["sessions"] == applied["changed"]["submissions"] == 1

        with Session(database.engine) as db:
            assert set(db.scalars(select(VisitorSession.id))) == {boundary_id, legacy_id}
            assert db.scalar(select(VisitorQuestion)) is None
            assert db.scalar(select(FeedbackSubmission)) is not None
            tombstone = db.get(SubmissionIntent, question_id)
            assert tombstone.deleted_at is not None and tombstone.payload_digest is None
