"""Report or expire synthetic product records on a disposable PostgreSQL database."""

import argparse
import json
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.database.connection import Database
from app.database.submission_models import FeedbackSubmission, SubmissionIntent, VisitorQuestion
from app.database.visitor_guard import LOOPBACK_DATABASE_HOSTS, disposable_visitor_database
from app.database.visitor_models import PRODUCT_SCOPE, VisitorSession, VisitorStartAttempt
from app.modules.room_packages import is_disposable

MAX_BATCH = 1000
CLEARED_DIGEST = "0" * 64


def maintain(db: Session, settings: Settings, now: datetime, *, apply: bool = False) -> dict:
    if not is_disposable(db):
        raise ValueError("Verified disposable database required")
    session_cutoff = now - timedelta(days=settings.product_session_retention_days)
    submission_cutoff = now - timedelta(days=settings.product_submission_retention_days)
    sessions = select(VisitorSession).where(
        VisitorSession.schema_version == 2,
        VisitorSession.scope == PRODUCT_SCOPE,
        func.coalesce(VisitorSession.ended_at, VisitorSession.token_expires_at) < session_cutoff,
    )
    submissions = select(SubmissionIntent).where(
        SubmissionIntent.deleted_at.is_(None),
        SubmissionIntent.submitted_at.is_not(None),
        SubmissionIntent.submitted_at < submission_cutoff,
    )
    pending_submissions = select(SubmissionIntent).where(
        SubmissionIntent.deleted_at.is_(None),
        SubmissionIntent.submitted_at.is_(None),
        SubmissionIntent.intent_expires_at <= now,
    )
    pending_visitor = select(VisitorStartAttempt).where(
        VisitorStartAttempt.schema_version == 2,
        VisitorStartAttempt.session_id.is_(None),
        VisitorStartAttempt.pending_digest.is_not(None),
        VisitorStartAttempt.expires_at <= now,
    )
    expired_proofs = select(SubmissionIntent).where(
        SubmissionIntent.deleted_at.is_not(None),
        SubmissionIntent.delete_expires_at <= now,
        SubmissionIntent.delete_digest != CLEARED_DIGEST,
    )
    expired_visitor_deletions = select(VisitorStartAttempt).where(
        VisitorStartAttempt.schema_version == 2,
        VisitorStartAttempt.delete_expires_at <= now,
        VisitorStartAttempt.delete_digest != CLEARED_DIGEST,
    )
    queries = {
        "sessions": sessions,
        "submissions": submissions,
        "pending_submissions": pending_submissions,
        "pending_visitor": pending_visitor,
        "expired_proofs": expired_proofs,
        "expired_visitor_deletions": expired_visitor_deletions,
    }
    eligible = {
        label: db.scalar(select(func.count()).select_from(query.subquery()))
        for label, query in queries.items()
    }
    if not apply:
        return {"mode": "dry-run", "eligible": eligible}

    batches = {
        label: list(db.scalars(query.limit(MAX_BATCH).with_for_update(skip_locked=True)))
        for label, query in queries.items()
    }
    for session in batches["sessions"]:
        db.delete(session)
    for intent in batches["submissions"] + batches["pending_submissions"]:
        model = VisitorQuestion if intent.kind == "questions" else FeedbackSubmission
        record = db.get(model, intent.id)
        if record is not None:
            db.delete(record)
        # Preserve the consumed identity so a replay cannot create a new submission.
        intent.deleted_at = now
        intent.submitted_at = None
        intent.intent_digest = None
        intent.payload_digest = None
        if intent.delete_expires_at <= now:
            intent.delete_digest = CLEARED_DIGEST
    for attempt in batches["pending_visitor"]:
        attempt.pending_digest = None
        attempt.delete_digest = None
    for attempt in batches["expired_visitor_deletions"]:
        attempt.delete_digest = CLEARED_DIGEST
        attempt.cleared_session_id = None
    for intent in batches["expired_proofs"]:
        intent.delete_digest = CLEARED_DIGEST
    return {
        "mode": "apply",
        "eligible": eligible,
        "changed": {label: len(rows) for label, rows in batches.items()},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--confirm-database", required=True)
    parser.add_argument(
        "--apply", action="store_true", help="Expire at most 1,000 rows per category"
    )
    args = parser.parse_args()
    settings = Settings()
    if settings.database_url is None:
        parser.error("DATABASE_URL is required")
    url = make_url(settings.database_url.get_secret_value())
    if (
        url.database != args.confirm_database
        or not disposable_visitor_database(url.database)
        or url.host not in LOOPBACK_DATABASE_HOSTS
        or url.query
    ):
        parser.error("A confirmed disposable loopback database is required")
    database = Database(settings)
    try:
        with Session(database.engine) as db, db.begin():
            if not args.apply:
                db.execute(text("SET TRANSACTION READ ONLY"))
            result = maintain(db, settings, datetime.now(UTC), apply=args.apply)
    except (ValueError, SQLAlchemyError):
        parser.exit(1, "Maintenance could not complete on the verified database.\n")
    finally:
        database.close()
    print(json.dumps(result))


if __name__ == "__main__":
    main()
