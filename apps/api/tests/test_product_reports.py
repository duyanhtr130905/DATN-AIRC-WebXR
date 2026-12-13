import csv
import secrets
from datetime import UTC, datetime, time, timedelta
from io import StringIO
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_submissions import seed_room

from app.core.config import Settings
from app.database.admin_models import AdminAccount, AdminAudit
from app.database.models import Room
from app.database.submission_models import (
    FeedbackAnswer,
    FeedbackSubmission,
    SubmissionIntent,
    VisitorQuestion,
)
from app.database.visitor_models import (
    PRODUCT_CONSENT,
    PRODUCT_SCOPE,
    VisitorEvent,
    VisitorRoomVisit,
    VisitorSession,
)
from app.main import create_app
from app.modules.admin_auth import digest, hash_password
from app.modules.product_reports import csv_text
from app.modules.state.service import change_state

ORIGIN = "http://127.0.0.1:5173"
URL = "/api/v1/admin/product-reports"
WINDOW = datetime.combine(datetime.now(UTC).date() - timedelta(days=2), time.min, UTC)
FILTERS = {"start": str(WINDOW.date()), "until": str((WINDOW + timedelta(days=1)).date())}


def report_client(url=None, *, reports=True, export=True, questions=True):
    return TestClient(
        create_app(
            Settings(
                _env_file=None,
                database_url=url,
                admin_enabled=True,
                room_packages_local_enabled=True,
                product_reports_enabled=reports,
                product_reports_export_enabled=export,
                product_questions_enabled=questions,
                product_feedback_enabled=True,
                realtime_dispatcher_enabled=False,
            )
        ),
        base_url=ORIGIN,
        client=("127.0.0.1", 55001),
        headers={"Origin": ORIGIN},
    )


def test_report_flag_and_csv_cells():
    with report_client(reports=False) as client:
        assert client.get(f"{URL}/analytics", params=FILTERS).status_code == 404
    csv_output = list(
        csv.reader(
            StringIO(
                csv_text(
                    ("label",),
                    [{"label": "  @literal"}, {"label": "safe, plain"}, {"label": "1"}],
                )
            )
        )
    )
    assert csv_output == [["label"], ["'  @literal"], ["safe, plain"], ["1"]]


def tracked_session(db, *, at, ended, room_ids, object_ids, markers):
    session_id = uuid4()
    visits = [
        VisitorRoomVisit(
            id=uuid4(),
            session_id=session_id,
            room_id=room_id,
            package_revision="fixture-v1",
            route_slug=slug,
            entered_at=at + timedelta(seconds=index * 30),
            left_at=ended if index == len(room_ids) - 1 else at + timedelta(seconds=30),
        )
        for index, (room_id, slug) in enumerate(room_ids)
    ]
    db.add(
        VisitorSession(
            id=session_id,
            token_digest=digest(secrets.token_urlsafe(32)),
            token_expires_at=at + timedelta(hours=8),
            schema_version=2,
            source_kind="synthetic",
            scope=PRODUCT_SCOPE,
            consent_marker=PRODUCT_CONSENT,
            started_at=at,
            last_seen_at=at,
            ended_at=ended,
            event_count=len(markers),
        )
    )
    db.flush()
    db.add_all(visits)
    db.flush()
    for index, (kind, visit_index) in enumerate(markers):
        visit = visits[visit_index]
        db.add(
            VisitorEvent(
                id=uuid4(),
                session_id=session_id,
                schema_version=2,
                ordinal=index + 1,
                event_type=kind,
                room_visit_id=visit.id,
                catalog_room_id=visit.room_id,
                package_revision=visit.package_revision,
                catalog_object_id=object_ids[visit_index] if kind == "info_open" else None,
                occurred_at=visit.entered_at,
                received_at=visit.entered_at,
            )
        )
    return session_id


def intent(db, kind, at):
    id = uuid4()
    db.add(
        SubmissionIntent(
            id=id,
            kind=kind,
            issued_at=at,
            intent_expires_at=at + timedelta(minutes=15),
            delete_expires_at=at + timedelta(days=1),
            submitted_at=at,
            intent_digest=digest("test-intent"),
            delete_digest=digest("test-delete"),
            payload_digest=digest("test-payload"),
        )
    )
    db.flush()
    return id


def fixture(db):
    password = secrets.token_urlsafe(24)
    account_id = uuid4()
    db.add(AdminAccount(id=account_id, username="reports", password_hash=hash_password(password)))
    objects = [seed_room(db, slug) for slug in ("room-a", "room-b")]
    rooms = [db.scalar(select(Room.id).where(Room.code == f"DEMO-room-{x}")) for x in ("a", "b")]
    at = WINDOW + timedelta(hours=12)
    room_a = (rooms[0], "room-a")
    room_b = (rooms[1], "room-b")
    series = [
        ("session_start", 0),
        ("room_enter", 0),
        ("info_open", 0),
        ("room_exit", 0),
        ("room_enter", 1),
        ("info_open", 1),
        ("session_end", 1),
    ]
    completed = tracked_session(
        db,
        at=at,
        ended=at + timedelta(seconds=100),
        room_ids=[room_a, room_b],
        object_ids=objects,
        markers=series,
    )
    tracked_session(
        db,
        at=at + timedelta(seconds=200),
        ended=None,
        room_ids=[room_a],
        object_ids=objects,
        markers=series[:3],
    )
    tracked_session(
        db,
        at=at - timedelta(days=1),
        ended=None,
        room_ids=[room_a],
        object_ids=objects,
        markers=series[:3],
    )
    old_id = uuid4()
    db.add(
        VisitorSession(
            id=old_id,
            token_digest=digest("legacy-secret"),
            token_expires_at=at + timedelta(hours=8),
            schema_version=1,
            started_at=at,
            last_seen_at=at,
            event_count=0,
        )
    )
    question_id = intent(db, "questions", at)
    db.add(
        VisitorQuestion(
            id=question_id,
            consent="question_synthetic_v1",
            target_type="room",
            room_id=rooms[0],
            package_revision="fixture-v1",
            message="Private question fixture",
            submitted_at=at,
            updated_at=at,
            status="resolved",
            revision=4,
            resolved_at=at,
            operator_id=account_id,
        )
    )
    db.add(
        VisitorQuestion(
            id=intent(db, "questions", at),
            consent="question_synthetic_v1",
            target_type="airc",
            message="AIRC-level question",
            submitted_at=at,
            updated_at=at,
        )
    )
    db.add(
        AdminAudit(
            account_id=account_id,
            target_id=question_id,
            operation="question_reopened",
            outcome="success",
            provenance="local-synthetic",
            recorded_at=at,
        )
    )
    for room_id, overall, xr in ((rooms[0], 4, "na"), (rooms[0], 2, 3), (None, 5, "skipped")):
        feedback_id = intent(db, "feedback", at)
        db.add(
            FeedbackSubmission(
                id=feedback_id,
                consent="feedback_synthetic_v1",
                target_type="room" if room_id else "airc",
                room_id=room_id,
                package_revision="fixture-v1" if room_id else None,
                submitted_at=at,
                questionnaire_version="airc-experience-v1",
            )
        )
        db.flush()
        db.add(
            FeedbackAnswer(
                feedback_id=feedback_id, criterion="overall_satisfaction", rating=overall
            )
        )
        if xr != "skipped":
            db.add(
                FeedbackAnswer(
                    feedback_id=feedback_id,
                    criterion="xr_experience",
                    rating=None if xr == "na" else xr,
                )
            )
    return {"username": "reports", "password": password}, rooms, completed, old_id


@pytest.mark.postgres
def test_product_report_oracle_scope_audit_and_typed_export(monkeypatch):
    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            credentials, rooms, completed, old_id = fixture(db)
            change_state(
                db,
                room_id=rooms[1],
                target_kind="room",
                target_id=rooms[1],
                state_type="room_schedule",
                value={"activity": "Private schedule fixture", "status": "occupied"},
                expected_version=0,
                source_observed_at=WINDOW,
                audience="admin",
                source_note="Private source fixture",
            )
        with report_client(url) as client:
            assert client.get(f"{URL}/analytics", params=FILTERS).status_code == 401
            login = client.post("/api/v1/admin/login", json=credentials)
            assert login.status_code == 200
            headers = {"X-Admin-CSRF": login.json()["csrf"]}
            assert (
                client.get(
                    f"{URL}/analytics",
                    params={
                        **FILTERS,
                        "until": str((WINDOW + timedelta(days=32)).date()),
                    },
                ).status_code
                == 422
            )
            assert (
                client.get(
                    f"{URL}/analytics",
                    params=FILTERS,
                    headers={
                        "origin": "http://other.example",
                    },
                ).status_code
                == 403
            )
            summary_response = client.get(f"{URL}/analytics", params=FILTERS)
            assert summary_response.status_code == 200, summary_response.text
            summary = summary_response.json()
            visitors = summary["visitors"]
            assert [
                visitors[k]
                for k in (
                    "distinct_sessions",
                    "room_visits",
                    "completed_sessions",
                    "expired_sessions",
                )
            ] == [2, 3, 1, 1]
            assert visitors["completed_duration_seconds"] == {"average": 100, "sample_size": 1}
            assert visitors["object_info_open_events"] == 3
            assert visitors["object_info_open_sessions"] == 2
            assert [r["room_visits"] for r in visitors["rooms"]] == [2, 1]
            assert [o["info_open_events"] for o in visitors["objects"]] == [2, 1]
            assert summary["questions"] == {
                "enabled": True,
                "counts": {"open": 1, "reviewed": 0, "resolved": 1},
                "reopened": 1,
                "resolution_rate": 0.5,
            }
            feedback = {r["criterion"]: r for r in summary["feedback"]["criteria"]}
            assert feedback["overall_satisfaction"]["average"] == pytest.approx(11 / 3)
            assert feedback["overall_satisfaction"]["sample_size"] == 3
            assert feedback["xr_experience"] == {
                "criterion": "xr_experience",
                "average": 3,
                "sample_size": 1,
                "not_applicable": 1,
                "skipped": 1,
            }
            filters_a = {**FILTERS, "room_id": str(rooms[0])}
            room_a = client.get(f"{URL}/analytics", params=filters_a).json()
            assert room_a["visitors"]["room_visits"] == 2
            assert room_a["questions"]["resolution_rate"] == 1
            assert room_a["feedback"]["submission_count"] == 2
            assert room_a["visitors"]["object_info_open_events"] == 2

            page = client.get(f"{URL}/sessions", params={**FILTERS, "limit": 1}).json()
            assert page["session_count"] == 2 and page["next_page"] == 2
            expired = client.get(f"{URL}/sessions", params={**FILTERS, "status": "expired"}).json()
            assert expired["session_count"] == 1 and expired["next_page"] is None
            assert [row["status"] for row in expired["items"]] == ["expired"]
            assert client.get(f"{URL}/sessions/{old_id}", params=FILTERS).status_code == 404
            filters_b = {**FILTERS, "room_id": str(rooms[1])}
            detail = client.get(f"{URL}/sessions/{completed}", params=filters_b).json()
            assert [event["ordinal"] for event in detail["events"]] == [5, 6, 7]
            assert len(detail["room_visits"]) == 1
            assert all(event["package_revision"] == "fixture-v1" for event in detail["events"])

            assert client.post(f"{URL}/export", params=FILTERS).status_code == 403
            default_export = client.post(f"{URL}/export", headers=headers, params=FILTERS)
            assert default_export.status_code == 200 and default_export.json() == summary
            assert "events" not in default_export.json()
            detailed_filters = {**filters_b, "detail": True}
            detailed = client.post(f"{URL}/export", headers=headers, params=detailed_filters)
            assert detailed.status_code == 200
            assert detailed.json()["events"] == detail["events"]
            detailed_csv = client.post(
                f"{URL}/export",
                headers=headers,
                params={
                    **detailed_filters,
                    "format": "csv",
                },
            )
            assert detailed_csv.status_code == 200
            records = list(csv.DictReader(StringIO(detailed_csv.text)))
            assert [int(row["ordinal"]) for row in records if row["record_type"] == "event"] == [
                5,
                6,
                7,
            ]
            for payload in (default_export.text, detailed.text, detailed_csv.text):
                assert all(
                    forbidden not in payload
                    for forbidden in (
                        "token_digest",
                        "password_hash",
                        "legacy-secret",
                        "Private question fixture",
                        "Private schedule fixture",
                        "Private source fixture",
                    )
                )
            monkeypatch.setattr("app.modules.product_reports.MAX_EVENTS", 2)
            assert (
                client.post(f"{URL}/export", headers=headers, params=detailed_filters).status_code
                == 413
            )
        with report_client(url, export=False, questions=False) as client:
            login = client.post("/api/v1/admin/login", json=credentials)
            assert login.status_code == 200
            disabled = client.get(f"{URL}/analytics", params=FILTERS).json()["questions"]
            assert disabled == {
                "enabled": False,
                "counts": None,
                "reopened": None,
                "resolution_rate": None,
            }
            assert (
                client.post(
                    f"{URL}/export", headers={"X-Admin-CSRF": login.json()["csrf"]}, params=FILTERS
                ).status_code
                == 404
            )
        with Session(database.engine) as db:
            audits = db.scalars(
                select(AdminAudit).where(
                    AdminAudit.operation == "product_report_export",
                )
            ).all()
            assert len(audits) == 3
            assert all(
                audit.account_id and "Private question fixture" not in audit.source_note
                for audit in audits
            )
