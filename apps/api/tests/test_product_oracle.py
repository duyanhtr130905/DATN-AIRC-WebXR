"""Independent expected event ledger for the local product API and exports."""

import csv
import hashlib
import json
import os
import secrets
from collections import defaultdict
from datetime import UTC, datetime, timedelta
from io import StringIO
from pathlib import Path
from time import monotonic, sleep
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
from app.database.visitor_models import VisitorEvent, VisitorSession
from app.modules.product_visitor import PATH


def compare(expected, channels):
    problems = {key: set() for key in ("missing", "unexpected", "duplicate", "field_mismatch")}
    for rows in channels:
        index = defaultdict(list)
        for key, value in rows:
            index[key].append(value)
        problems["missing"].update(expected.keys() - index.keys())
        problems["unexpected"].update(index.keys() - expected.keys())
        problems["duplicate"].update(k for k, v in index.items() if len(v) > 1)
        problems["field_mismatch"].update(
            k
            for k in expected.keys() & index.keys()
            if any(value != expected[k] for value in index[k])
        )
    matched = expected.keys() - set().union(*problems.values())
    return {
        "matched": len(matched),
        "percent": 100 * len(matched) / len(expected),
        **{k: sorted(v) for k, v in problems.items()},
    }


def test_oracle_negative_control():
    assert compare(
        {"a": 1, "b": 2, "c": 3, "d": 4}, [[("a", 1), ("a", 1), ("c", 2), ("d", 4), ("e", 5)]]
    ) == {
        "matched": 1,
        "percent": 25,
        "duplicate": ["a"],
        "missing": ["b"],
        "unexpected": ["e"],
        "field_mismatch": ["c"],
    }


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
        artifact = os.environ.get("AIRC_PRODUCT_ORACLE_OUT")

        def save(name, data):
            encoded = json.dumps(data, indent=2, sort_keys=True).encode()
            if artifact:
                Path(artifact).mkdir(parents=True, exist_ok=True)
                (Path(artifact) / f"{name}.json").write_bytes(encoded)
            return hashlib.sha256(encoded).hexdigest()

        attempts = [(str(uuid4()), str(uuid4()), str(uuid4())) for _ in expected_inputs]
        rejected = {row[2] for row in attempts}
        flush_seconds = 5
        digest = save(
            "plan",
            dict(
                plans=expected_inputs,
                attempt_beta_invalid=attempts,
                context=context,
                rooms=rooms,
                objects=objects,
                scope="product_synthetic",
                schema=2,
                flush_seconds_per_batch=flush_seconds,
                reverse_alpha_clock=True,
            ),
        )
        timings = []
        lifecycle = {}
        started = datetime.now(UTC)

        with visitor_client(url, enabled=True) as client:
            for plan, (attempt, beta, invalid_id) in zip(expected_inputs, attempts, strict=True):
                client.cookies.clear()
                start = {
                    **context["alpha"],
                    "attempt_id": attempt,
                    "consent": "product_tracking_v1",
                }
                base = PATH + "/sessions"
                ready = client.post(
                    base + "/intent",
                    json={
                        **start,
                        "proof": secrets.token_urlsafe(32),
                        "delete_proof": secrets.token_urlsafe(32),
                    },
                )
                assert ready.status_code == 200
                opened = client.post(base, json=start)
                assert opened.status_code == 201
                session = opened.json()
                visit_ids = {"alpha": session["room_visit"]["id"]}
                assert session["scope"] == "product_synthetic"
                for ordinal, kind in [
                    (1, "session_start"),
                    (2, "room_enter"),
                    (13, "room_exit"),
                    (14, "room_enter"),
                ]:
                    lifecycle[session["id"], ordinal] = (
                        kind,
                        beta if ordinal == 14 else visit_ids["alpha"],
                    )
                path = f"{base}/{session['id']}"
                for room in ("alpha", "beta"):
                    if room == "beta":
                        op = {
                            **context["beta"],
                            "operation_id": beta,
                            "expected_room_visit_id": visit_ids["alpha"],
                        }
                        reply = client.post(path + "/room-visits", json=op)
                        assert reply.status_code == 200
                        visit_ids["beta"] = op["operation_id"]
                    batch = []
                    anchor = datetime.now(UTC)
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
                                "occurred_at": (
                                    anchor
                                    - timedelta(milliseconds=len(batch) if room == "alpha" else 0)
                                ).isoformat(),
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
                            batch[-1]["occurred_at"],
                            None,
                            None,
                        )
                    save(f"batch-{len(timings):03}", {e["id"]: expected[e["id"]] for e in batch})
                    if room == "alpha":
                        invalid = {**batch[0], "id": invalid_id, "object_id": objects["beta"]}
                        rejected.add(invalid["id"])
                        result = client.post(path + "/events", json={"events": [batch[0], invalid]})
                        assert result.status_code == 422
                    sent = monotonic()
                    result = client.post(path + "/events", json={"events": batch})
                    timings.append(monotonic() - sent)
                    assert result.status_code == 200, result.text
                    assert [receipt["status"] for receipt in result.json()["receipts"]] == [
                        "accepted"
                    ] * 10
                    replay = client.post(path + "/events", json={"events": [batch[0]]})
                    assert replay.status_code == 200
                    assert replay.json()["receipts"][0]["status"] == "duplicate"

        # Close the ASGI lifespan and connections, then start a fresh app for reads.
        stopped = datetime.now(UTC)
        database.engine.dispose()
        # No pending requests or retries. Read only after the last batch deadline.
        cutoff = sent + flush_seconds
        sleep(max(0, cutoff - monotonic()))
        assert monotonic() >= cutoff
        read_phase = datetime.now(UTC)
        operator = seed_operator(database)
        with make_client(url) as client, report_client(url) as admin:
            assert (
                admin.get(
                    REPORTS + "/analytics",
                    params={
                        "start": str(started.date()),
                        "until": str(stopped.date() + timedelta(days=1)),
                    },
                ).status_code
                == 401
            )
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
            assert files["scope"] == "product_synthetic" and files["schema_version"] == 1
            save("export", files)
            if artifact:
                (Path(artifact) / "export.csv").write_bytes(exports["csv"].content)
            records = list(csv.DictReader(StringIO(exports["csv"].text)))
            assert all(
                r["scope"] == "product_synthetic" and r["schema_version"] == "1" for r in records
            )
            assert all("Synthetic oracle question" not in reply.text for reply in exports.values())
        with Session(database.engine) as db:
            sessions = db.scalars(select(VisitorSession)).all()
            assert len(sessions) == 50
            assert all(s.scope == "product_synthetic" and s.schema_version == 2 for s in sessions)
            rows = db.scalars(select(VisitorEvent)).all()
            assert all(r.schema_version == 2 for r in rows)
            database_rows = [
                dict(
                    event_id=str(r.id),
                    session_id=str(r.session_id),
                    room_visit_id=str(r.room_visit_id),
                    room_id=str(r.catalog_room_id),
                    package_revision=r.package_revision,
                    object_id=str(r.catalog_object_id) if r.catalog_object_id else None,
                    ordinal=r.ordinal,
                    event_type=r.event_type,
                    occurred_at=r.occurred_at.isoformat(),
                    received_at=r.received_at.isoformat(),
                    xr_mode=r.xr_mode,
                    xr_lifecycle_id=r.xr_lifecycle_id,
                )
                for r in rows
            ]
        save("database", database_rows)

        def utc(value):
            return datetime.fromisoformat(value).astimezone(UTC)

        def normalize(records):
            events = []
            stamps = {}
            generated = {}
            for r in records:
                sid, ordinal, key = r["session_id"], int(r["ordinal"]), r["event_id"]
                received = utc(r["received_at"])
                assert started <= received <= stopped
                stamps[key] = received
                if (sid, ordinal) in lifecycle and key not in expected:
                    assert lifecycle[sid, ordinal] == (r["event_type"], r["room_visit_id"])
                    assert (sid, ordinal) not in generated
                    generated[sid, ordinal] = key
                    continue
                events.append(
                    (
                        key,
                        (
                            sid,
                            r["room_visit_id"],
                            r["room_id"],
                            r["package_revision"],
                            r["object_id"] or None,
                            r["event_type"],
                            ordinal,
                            utc(r["occurred_at"]).isoformat(),
                            r["xr_mode"] or None,
                            r["xr_lifecycle_id"] or None,
                        ),
                    )
                )
            return events, stamps, generated

        channels = [
            normalize(items)
            for items in (
                database_rows,
                files["events"],
                [r for r in records if r["record_type"] == "event"],
            )
        ]
        streams = [c[0] for c in channels]
        total = compare(expected, streams)
        per_session = {
            sid: compare(
                {k: v for k, v in expected.items() if v[0] == sid},
                [[(k, v) for k, v in stream if v[0] == sid] for stream in streams],
            )
            for sid in {v[0] for v in expected.values()}
        }
        save(
            "report",
            dict(
                total=total,
                per_session=per_session,
                plan_sha256=digest,
                expected_sha256=save("expected", expected),
                started=started.isoformat(),
                stopped=stopped.isoformat(),
                read_phase=read_phase.isoformat(),
                flush_seconds=timings,
                analytics=analytics,
            ),
        )
        assert len(expected) == 1000 and len(per_session) == 50
        assert total["matched"] == 1000 and not total["unexpected"]
        assert channels[0][1:] == channels[1][1:] == channels[2][1:]
        assert len(channels[0][1]) == 1200 and channels[0][2].keys() == lifecycle.keys()
        assert not rejected.intersection(channels[0][1])
        assert (len(files["sessions"]), len(files["room_visits"])) == (50, 100)
        assert max(timings) <= flush_seconds
