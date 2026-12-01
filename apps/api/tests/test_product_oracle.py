"""Independent expected event ledger for the local product API and exports."""

import csv
import json
import os
import secrets
from datetime import UTC, datetime, timedelta
from io import StringIO
from pathlib import Path
from uuid import uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_product_reports import URL as REPORTS
from test_product_reports import report_client
from test_product_visitor import client_for as visitor_client
from test_submissions import make_client, prepare, seed_operator, seed_room

from app.database.models import Object
from app.database.visitor_models import VisitorEvent
from app.modules.product_visitor import PATH


@pytest.mark.postgres
def test_product_oracle_reconciles_50_sessions_and_1000_client_events():
    # Construct the input IDs, order, target room and event meaning before ingestion.
    expected_inputs = [
        [
            (
                str(uuid4()),
                "alpha" if slot < 10 else "beta",
                "session_end" if slot == 19 else "info_open",
                slot + (3 if slot < 10 else 5),
            )
            for slot in range(20)
        ]
        for _ in range(50)
    ]
    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            objects = {room: str(seed_room(db, room)) for room in ("alpha", "beta")}
            rooms = {
                room: str(
                    db.scalar(
                        select(Object.room_id).where(Object.external_reference == f"{room}-object")
                    )
                )
                for room in objects
            }
        context = {
            room: {"room_slug": room, "package_revision": "fixture-v1", "manifest_digest": "f" * 64}
            for room in objects
        }
        expected = {}
        rejected = set()
        with visitor_client(url, enabled=True) as client:
            for plan in expected_inputs:
                client.cookies.clear()
                start = {
                    **context["alpha"],
                    "attempt_id": str(uuid4()),
                    "consent": "product_tracking_v1",
                }
                base = PATH + "/sessions"
                ready = client.post(
                    base + "/intent",
                    json={
                        **start,
                        "proof": secrets.token_urlsafe(32),
                        "delete_proof": secrets.token_urlsafe(32),
                    }
                )
                assert ready.status_code == 200
                opened = client.post(base, json=start)
                assert opened.status_code == 201
                session = opened.json()
                visit_ids = {"alpha": session["room_visit"]["id"]}
                path = f"{base}/{session['id']}"
                for room in ("alpha", "beta"):
                    if room == "beta":
                        op = {
                            **context["beta"],
                            "operation_id": str(uuid4()),
                            "expected_room_visit_id": visit_ids["alpha"],
                        }
                        reply = client.post(path + "/room-visits", json=op)
                        assert reply.status_code == 200
                        visit_ids["beta"] = op["operation_id"]
                    batch = []
                    for event_id, target, kind, ordinal in plan:
                        if target != room:
                            continue
                        object_id = None if kind == "session_end" else objects[room]
                        batch.append(
                            {
                                "id": event_id,
                                "schema_version": 2,
                                "room_visit_id": visit_ids[room],
                                "event_type": kind,
                                "object_id": object_id,
                                "occurred_at": datetime.now(UTC).isoformat(),
                            }
                        )
                        expected[event_id] = (
                            session["id"],
                            visit_ids[room],
                            rooms[room],
                            "fixture-v1",
                            object_id,
                            kind,
                            ordinal,
                        )
                    if room == "alpha":
                        invalid = {**batch[0], "id": str(uuid4()), "object_id": objects["beta"]}
                        rejected.add(invalid["id"])
                        result = client.post(path + "/events", json={"events": [batch[0], invalid]})
                        assert result.status_code == 422
                    result = client.post(path + "/events", json={"events": batch})
                    assert result.status_code == 200, result.text
                    assert [receipt["status"] for receipt in result.json()["receipts"]] == [
                        "accepted"
                    ] * 10
                    replay = client.post(path + "/events", json={"events": [batch[0]]})
                    assert replay.status_code == 200
                    assert replay.json()["receipts"][0]["status"] == "duplicate"

        operator = seed_operator(database)
        with make_client(url) as client, report_client(url) as admin:
            login = admin.post("/api/v1/admin/login", json=operator)
            assert login.status_code == 200
            csrf = {"X-Admin-CSRF": login.json()["csrf"]}
            reply, _, _ = prepare(client, "questions")
            question = client.post(
                reply,
                json={
                    "target_type": "object",
                    "room_slug": "alpha",
                    "package_revision": "fixture-v1",
                    "object_id": objects["alpha"],
                    "message": "Synthetic oracle question",
                    "consent": "question_synthetic_v1",
                },
            )
            assert question.status_code == 201
            question_id = question.json()["id"]
            updated = admin.patch(
                f"/api/v1/admin/submissions/questions/{question_id}/status",
                json={"status": "resolved", "expected_revision": 1},
                headers=csrf,
            )
            assert updated.status_code == 200
            for satisfaction, xr in [(3, None), (4, "not_applicable"), (5, 5)]:
                reply, _, _ = prepare(client, "feedback")
                answers = {"overall_satisfaction": satisfaction}
                if xr is not None:
                    answers["xr_experience"] = xr
                feedback = client.post(
                    reply,
                    json={
                        "target_type": "airc",
                        "consent": "feedback_synthetic_v1",
                        "questionnaire_version": "airc-experience-v1",
                        "answers": answers,
                    },
                )
                assert feedback.status_code == 201
            today = datetime.now(UTC).date()
            params = {
                "start": str(today - timedelta(days=1)),
                "until": str(today + timedelta(days=1)),
            }
            analytics = admin.get(REPORTS + "/analytics", params=params).json()
            visitor = analytics["visitors"]
            assert (visitor["distinct_sessions"], visitor["room_visits"]) == (50, 100)
            assert (visitor["completed_sessions"], visitor["object_info_open_events"]) == (50, 950)
            assert visitor["object_info_open_sessions"] == 50
            assert analytics["questions"]["counts"] == {"open": 0, "reviewed": 0, "resolved": 1}
            ratings = {item["criterion"]: item for item in analytics["feedback"]["criteria"]}
            assert ratings["overall_satisfaction"]["average"] == 4
            assert ratings["overall_satisfaction"]["sample_size"] == 3
            assert {
                key: ratings["xr_experience"][key]
                for key in ("average", "sample_size", "not_applicable", "skipped")
            } == {"average": 5, "sample_size": 1, "not_applicable": 1, "skipped": 1}
            beta = admin.get(
                REPORTS + "/analytics", params={**params, "room_id": rooms["beta"]}
            ).json()
            assert beta["visitors"]["room_visits"] == 50
            assert beta["visitors"]["object_info_open_events"] == 450

            exports = {
                fmt: admin.post(
                    REPORTS + "/export",
                    headers=csrf,
                    params={
                        **params,
                        "detail": "true",
                        "format": fmt,
                    },
                )
                for fmt in ("json", "csv")
            }
            assert all(reply.status_code == 200 for reply in exports.values())
            files = exports["json"].json()
            assert (len(files["sessions"]), len(files["room_visits"]), len(files["events"])) == (
                50,
                100,
                1200,
            )
            csv_records = [
                row
                for row in csv.DictReader(StringIO(exports["csv"].text))
                if row["record_type"] == "event"
            ]
            assert len(csv_records) == 1200
            assert all("Synthetic oracle question" not in reply.text for reply in exports.values())
            keys = (
                "session_id",
                "room_visit_id",
                "room_id",
                "package_revision",
                "object_id",
                "event_type",
                "ordinal",
            )
            json_actual = {
                row["event_id"]: tuple(row[key] for key in keys)
                for row in files["events"]
                if row["event_id"] in expected
            }
            csv_actual = {
                row["event_id"]: tuple(
                    int(row[key]) if key == "ordinal" else row[key] or None for key in keys
                )
                for row in csv_records
                if row["event_id"] in expected
            }
            assert json_actual == csv_actual == expected

        with Session(database.engine) as db:
            rows = db.scalars(select(VisitorEvent).where(VisitorEvent.schema_version == 2)).all()
            db_actual = {
                str(row.id): (
                    str(row.session_id),
                    str(row.room_visit_id),
                    str(row.catalog_room_id),
                    row.package_revision,
                    str(row.catalog_object_id) if row.catalog_object_id else None,
                    row.event_type,
                    row.ordinal,
                )
                for row in rows
                if str(row.id) in expected
            }
            assert len(rows) == 1200 and len(db_actual) == 1000
            assert not rejected.intersection(str(row.id) for row in rows)
            assert db_actual == expected
        artifact = os.environ.get("AIRC_PRODUCT_ORACLE_OUT")
        if artifact:
            out = Path(artifact)
            out.mkdir(parents=True, exist_ok=True)
            for name, document in {
                "expected": expected,
                "database": db_actual,
                "json": json_actual,
                "csv": csv_actual,
                "analytics": analytics,
                "rejected": sorted(rejected),
            }.items():
                (out / f"{name}.json").write_text(
                    json.dumps(document, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8",
                )
