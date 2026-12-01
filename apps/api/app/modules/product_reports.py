"""Operator-only reporting over the product synthetic scope."""

import csv
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from io import StringIO
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import and_, case, distinct, extract, func, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.selectable import CTE

from app.database.admin_models import AdminAccount, AdminAudit
from app.database.submission_models import FeedbackAnswer, FeedbackSubmission, VisitorQuestion
from app.database.visitor_models import (
    PRODUCT_SCOPE,
    VisitorEvent,
    VisitorRoomVisit,
    VisitorSession,
)
from app.modules.admin_auth import admin_db, operator
from app.modules.room_packages import is_disposable, local_read

router = APIRouter(prefix="/api/v1/admin/product-reports", tags=["product-reports"])
MAX_SESSIONS = 200
MAX_EVENTS = 10_000
MAX_ROOMS = 100
MAX_RANKED_OBJECTS = 25
SCHEMA_VERSION = 1
SUBMISSIONS_SCOPE = "local-synthetic"
CRITERIA = (
    "overall_satisfaction",
    "usability",
    "navigation",
    "visual_quality",
    "information_quality",
    "xr_experience",
)


def report_db(request: Request, response: Response):
    if not request.app.state.admin_config.product_reports_enabled:
        raise HTTPException(404)
    local_read(request, response)
    with contextmanager(admin_db)(request, response) as db:
        db.connection(execution_options={"isolation_level": "REPEATABLE READ"})
        if not is_disposable(db):
            raise HTTPException(503, "DATABASE_UNAVAILABLE")
        yield db


DB = Annotated[Session, Depends(report_db, scope="function")]


def report_operator(request: Request, db: DB) -> AdminAccount:
    return operator(request, db)


ReportOperator = Annotated[AdminAccount, Depends(report_operator)]
Page = Annotated[int, Query(ge=1, le=1000)]
Limit = Annotated[int, Query(ge=1, le=50)]
EventLimit = Annotated[int, Query(ge=1, le=100)]


@dataclass(frozen=True, slots=True)
class Window:
    start: datetime
    until: datetime
    room_id: UUID | None


def report_window(start: date, until: date, room_id: UUID | None = None) -> Window:
    if not timedelta(0) < until - start <= timedelta(days=31):
        raise HTTPException(422)
    return Window(
        datetime.combine(start, time.min, UTC), datetime.combine(until, time.min, UTC), room_id
    )


ReportWindow = Annotated[Window, Depends(report_window)]


@dataclass(frozen=True, slots=True)
class VisitorScope:
    sessions: CTE
    visits: CTE
    events: CTE


def visitor_scope(window: Window) -> VisitorScope:
    """Cohort membership uses the server-issued enter and receive timestamps."""
    visit = VisitorRoomVisit
    session = VisitorSession
    event = VisitorEvent
    visits_stmt = (
        select(
            visit.id.label("room_visit_id"),
            visit.session_id,
            visit.room_id,
            visit.route_slug,
            visit.package_revision,
            visit.entered_at,
            visit.left_at,
        )
        .join(session, session.id == visit.session_id)
        .where(
            visit.entered_at >= window.start,
            visit.entered_at < window.until,
            session.scope == PRODUCT_SCOPE,
            session.schema_version == 2,
        )
    )
    if window.room_id is not None:
        visits_stmt = visits_stmt.where(visit.room_id == window.room_id)
    visits = visits_stmt.cte("report_visits")
    sessions = (
        select(
            session.id.label("session_id"),
            session.started_at,
            session.ended_at,
            case(
                (session.ended_at.is_not(None), "completed"),
                (session.token_expires_at <= func.now(), "expired"),
                else_="active",
            ).label("status"),
            case(
                (
                    and_(session.ended_at >= session.started_at, session.ended_at <= func.now()),
                    extract("epoch", session.ended_at - session.started_at),
                ),
                else_=None,
            ).label("duration_seconds"),
        )
        .where(
            session.scope == PRODUCT_SCOPE,
            session.schema_version == 2,
            session.id.in_(select(visits.c.session_id)),
        )
        .cte("report_sessions")
    )
    events = (
        select(
            event.id.label("event_id"),
            event.session_id,
            event.room_visit_id,
            visits.c.room_id,
            visits.c.package_revision,
            event.catalog_object_id.label("object_id"),
            event.event_type,
            event.ordinal,
            event.occurred_at,
            event.received_at,
            event.xr_mode,
            event.xr_lifecycle_id,
        )
        .join(visits, visits.c.room_visit_id == event.room_visit_id)
        .where(
            event.schema_version == 2,
            event.received_at >= window.start,
            event.received_at < window.until,
        )
        .cte("report_events")
    )
    return VisitorScope(sessions, visits, events)


def session_items(db: Session, scope: VisitorScope, ids: list[UUID]) -> list[dict]:
    counts = {
        session_id: count
        for session_id, count in db.execute(
            select(
                scope.visits.c.session_id,
                func.count().label("count"),
            )
            .where(scope.visits.c.session_id.in_(ids))
            .group_by(scope.visits.c.session_id)
        )
    }
    events = {
        session_id: count
        for session_id, count in db.execute(
            select(
                scope.events.c.session_id,
                func.count().label("count"),
            )
            .where(scope.events.c.session_id.in_(ids))
            .group_by(scope.events.c.session_id)
        )
    }
    return [
        dict(
            row,
            room_visit_count=counts[row["session_id"]],
            event_count=events.get(row["session_id"], 0),
        )
        for row in row_dicts(
            db,
            select(scope.sessions)
            .where(scope.sessions.c.session_id.in_(ids))
            .order_by(
                scope.sessions.c.started_at.desc(),
                scope.sessions.c.session_id,
            ),
        )
    ]


def row_dicts(db: Session, stmt) -> list[dict]:
    return [
        {
            key: value.astimezone(UTC) if isinstance(value, datetime) else value
            for key, value in row.items()
        }
        for row in db.execute(stmt).mappings()
    ]


def visit_items(db: Session, scope: VisitorScope, ids: list[UUID], limit=None) -> list[dict]:
    stmt = (
        select(scope.visits)
        .where(scope.visits.c.session_id.in_(ids))
        .order_by(
            scope.visits.c.session_id,
            scope.visits.c.entered_at,
            scope.visits.c.room_visit_id,
        )
    )
    return row_dicts(db, stmt.limit(limit))


def event_items(
    db: Session,
    scope: VisitorScope,
    ids: list[UUID],
    limit: int,
    offset: int = 0,
) -> list[dict]:
    return row_dicts(
        db,
        select(scope.events)
        .where(scope.events.c.session_id.in_(ids))
        .order_by(
            scope.events.c.session_id,
            scope.events.c.ordinal,
        )
        .limit(limit)
        .offset(offset),
    )


@router.get("/sessions")
def list_sessions(
    window: ReportWindow,
    db: DB,
    _: ReportOperator,
    page: Page = 1,
    limit: Limit = 25,
    status: Literal["active", "completed", "expired"] | None = None,
):
    scope = visitor_scope(window)
    sessions = scope.sessions.c
    criteria = () if status is None else (sessions.status == status,)
    total = db.scalar(select(func.count()).select_from(scope.sessions).where(*criteria))
    ids = list(
        db.scalars(
            select(sessions.session_id)
            .where(*criteria)
            .order_by(
                sessions.started_at.desc(),
                sessions.session_id,
            )
            .offset((page - 1) * limit)
            .limit(limit)
        )
    )
    return {
        "scope": PRODUCT_SCOPE,
        "session_count": total,
        "items": session_items(db, scope, ids),
        "next_page": page + 1 if page * limit < total and page < 1000 else None,
    }


@router.get("/sessions/{session_id}")
def get_session(
    session_id: UUID,
    window: ReportWindow,
    db: DB,
    _: ReportOperator,
    page: Page = 1,
    limit: EventLimit = 100,
):
    scope = visitor_scope(window)
    items = session_items(db, scope, [session_id])
    if not items:
        raise HTTPException(404)
    events = event_items(db, scope, [session_id], limit + 1, (page - 1) * limit)
    return {
        "session": items[0],
        "room_visits": visit_items(db, scope, [session_id]),
        "events": events[:limit],
        "next_page": page + 1 if len(events) > limit and page < 1000 else None,
    }


def visitor_metrics(db: Session, scope: VisitorScope) -> dict:
    sessions = scope.sessions.c
    visits = scope.visits.c
    events = scope.events.c
    totals = db.execute(
        select(
            func.count().label("distinct_sessions"),
            func.count().filter(sessions.status == "completed").label("completed_sessions"),
            func.count().filter(sessions.status == "expired").label("expired_sessions"),
            func.avg(sessions.duration_seconds).label("average"),
            func.count(sessions.duration_seconds).label("sample_size"),
        ).select_from(scope.sessions)
    ).one()
    opening = events.event_type == "info_open"
    open_events, open_sessions = db.execute(
        select(
            func.count(),
            func.count(distinct(events.session_id)),
        ).where(opening)
    ).one()
    room_visits = func.count().label("room_visits")
    by_room = row_dicts(
        db,
        select(
            visits.room_id,
            room_visits,
            func.count(distinct(visits.session_id)).label("distinct_sessions"),
        )
        .group_by(visits.room_id)
        .order_by(room_visits.desc(), visits.room_id)
        .limit(MAX_ROOMS),
    )
    open_count = func.count().label("info_open_events")
    by_object = row_dicts(
        db,
        select(
            events.room_id,
            events.object_id,
            open_count,
            func.count(distinct(events.session_id)).label("distinct_sessions"),
        )
        .where(opening)
        .group_by(events.room_id, events.object_id)
        .order_by(
            open_count.desc(),
            events.room_id,
            events.object_id,
        )
        .limit(MAX_RANKED_OBJECTS),
    )
    return {
        "distinct_sessions": totals.distinct_sessions,
        "room_visits": db.scalar(select(func.count()).select_from(scope.visits)),
        "completed_sessions": totals.completed_sessions,
        "expired_sessions": totals.expired_sessions,
        "completed_duration_seconds": {
            "average": float(totals.average) if totals.average is not None else None,
            "sample_size": totals.sample_size,
        },
        "object_info_open_events": open_events,
        "object_info_open_sessions": open_sessions,
        "objects": by_object,
        "rooms": by_room,
    }


def question_metrics(db: Session, window: Window, enabled: bool) -> dict:
    if not enabled:
        return {"enabled": False, "counts": None, "reopened": None, "resolution_rate": None}
    question = VisitorQuestion
    cohort = [
        question.scope == SUBMISSIONS_SCOPE,
        question.submitted_at >= window.start,
        question.submitted_at < window.until,
    ]
    if window.room_id is not None:
        cohort.append(question.room_id == window.room_id)
    counts = dict.fromkeys(("open", "reviewed", "resolved"), 0)
    counts.update(
        db.execute(
            select(question.status, func.count())
            .where(
                *cohort,
            )
            .group_by(question.status)
        ).all()
    )
    reopened = db.scalar(
        select(func.count(distinct(AdminAudit.target_id))).where(
            AdminAudit.operation == "question_reopened",
            AdminAudit.provenance == SUBMISSIONS_SCOPE,
            AdminAudit.recorded_at >= window.start,
            AdminAudit.recorded_at < window.until,
            AdminAudit.target_id.in_(select(question.id).where(*cohort)),
        )
    )
    total = sum(counts.values())
    return {
        "enabled": True,
        "counts": counts,
        "reopened": reopened,
        "resolution_rate": counts["resolved"] / total if total else None,
    }


def feedback_metrics(db: Session, window: Window, enabled: bool) -> dict:
    if not enabled:
        return {"enabled": False, "submission_count": None, "criteria": []}
    feedback = FeedbackSubmission
    answer = FeedbackAnswer
    cohort = [
        feedback.scope == SUBMISSIONS_SCOPE,
        feedback.submitted_at >= window.start,
        feedback.submitted_at < window.until,
        feedback.questionnaire_version == "airc-experience-v1",
    ]
    if window.room_id is not None:
        cohort.append(feedback.room_id == window.room_id)
    cohorts = select(feedback.id).where(*cohort).cte("report_feedback")
    submissions = db.scalar(select(func.count()).select_from(cohorts))
    by_criterion = {
        row.criterion: row
        for row in db.execute(
            select(
                answer.criterion,
                func.count(answer.rating).label("sample_size"),
                func.avg(answer.rating).label("average"),
                func.count().filter(answer.rating.is_(None)).label("not_applicable"),
            )
            .where(answer.feedback_id.in_(select(cohorts.c.id)))
            .group_by(answer.criterion)
        )
    }
    criteria = []
    for name in CRITERIA:
        result = by_criterion.get(name)
        samples = result.sample_size if result else 0
        not_applicable = result.not_applicable if result else 0
        criteria.append(
            {
                "criterion": name,
                "sample_size": samples,
                "not_applicable": not_applicable,
                "average": float(result.average) if samples else None,
                "skipped": submissions - samples - not_applicable,
            }
        )
    return {"enabled": True, "submission_count": submissions, "criteria": criteria}


def report_summary(window: Window, db: Session, settings) -> dict:
    return {
        "schema_version": SCHEMA_VERSION,
        "scope": PRODUCT_SCOPE,
        "start": window.start.date(),
        "until": window.until.date(),
        "room_id": window.room_id,
        "visitors": visitor_metrics(db, visitor_scope(window)),
        "questions": question_metrics(db, window, settings.product_questions_enabled),
        "feedback": feedback_metrics(db, window, settings.product_feedback_enabled),
    }


@router.get("/analytics")
def analytics(window: ReportWindow, request: Request, db: DB, _: ReportOperator):
    return report_summary(window, db, request.app.state.admin_config)


def csv_value(value):
    if isinstance(value, datetime):
        return value.astimezone(UTC).isoformat()
    if isinstance(value, str):
        normalized = value.lstrip().lstrip("\ufeff").lstrip()
        if value.startswith(("\r", "\n", "\t")) or normalized.startswith(("=", "+", "-", "@")):
            return "'" + value
    return value


def csv_text(fields: tuple[str, ...], rows: list[dict]) -> str:
    output = StringIO(newline="")
    writer = csv.writer(output, lineterminator="\r\n", quoting=csv.QUOTE_ALL)
    writer.writerow(fields)
    writer.writerows([csv_value(row.get(field)) for field in fields] for row in rows)
    return output.getvalue()


DETAIL_FIELDS = (
    "schema_version",
    "scope",
    "record_type",
    "session_id",
    "room_visit_id",
    "room_id",
    "route_slug",
    "package_revision",
    "event_id",
    "object_id",
    "ordinal",
    "event_type",
    "xr_mode",
    "xr_lifecycle_id",
    "occurred_at",
    "received_at",
    "started_at",
    "ended_at",
    "status",
    "duration_seconds",
    "room_visit_count",
    "event_count",
    "entered_at",
    "left_at",
)
SUMMARY_FIELDS = (
    "schema_version",
    "scope",
    "section",
    "metric",
    "room_id",
    "object_id",
    "criterion",
    "value",
    "sample_size",
    "not_applicable",
    "skipped",
    "start",
    "until",
)


def summary_rows(summary: dict) -> list[dict]:
    visitor = summary["visitors"]
    duration = visitor["completed_duration_seconds"]
    questions = summary["questions"]
    feedback = summary["feedback"]
    common = {
        "schema_version": SCHEMA_VERSION,
        "scope": PRODUCT_SCOPE,
        "start": summary["start"],
        "until": summary["until"],
        "room_id": summary["room_id"],
    }
    records = [
        {**common, "section": "visitors", "metric": name, "value": visitor[name]}
        for name in (
            "distinct_sessions",
            "room_visits",
            "completed_sessions",
            "expired_sessions",
            "object_info_open_events",
            "object_info_open_sessions",
        )
    ]
    records.append(
        {
            **common,
            "section": "visitors",
            "metric": "completed_duration_seconds",
            "value": duration["average"],
            "sample_size": duration["sample_size"],
        }
    )
    for room in visitor["rooms"]:
        for name in ("room_visits", "distinct_sessions"):
            records.append(
                {
                    **common,
                    "section": "rooms",
                    "room_id": room["room_id"],
                    "metric": name,
                    "value": room[name],
                }
            )
    for item in visitor["objects"]:
        for name in ("info_open_events", "distinct_sessions"):
            records.append(
                {
                    **common,
                    "section": "objects",
                    "room_id": item["room_id"],
                    "object_id": item["object_id"],
                    "metric": name,
                    "value": item[name],
                }
            )
    records.extend(
        {**common, "section": "questions", "metric": name, "value": value}
        for name, value in (questions["counts"] or {}).items()
    )
    for name in ("enabled", "reopened", "resolution_rate"):
        records.append({**common, "section": "questions", "metric": name, "value": questions[name]})
    for name in ("enabled", "submission_count"):
        records.append({**common, "section": "feedback", "metric": name, "value": feedback[name]})
    records.extend(
        {
            **common,
            **item,
            "section": "feedback",
            "metric": "average_rating",
            "value": item["average"],
        }
        for item in feedback["criteria"]
    )
    return records


@router.post("/export")
def export_report(
    window: ReportWindow,
    request: Request,
    response: Response,
    db: DB,
    account: ReportOperator,
    format: Literal["json", "csv"] = "json",
    detail: bool = False,
):
    settings = request.app.state.admin_config
    if not settings.product_reports_export_enabled:
        raise HTTPException(404)
    export_kind = "detail" if detail else "summary"
    headers = {
        "Cache-Control": "no-store",
        "Content-Disposition": f'attachment; filename="airc-product-{export_kind}.{format}"',
        "X-Content-Type-Options": "nosniff",
    }
    detailed = {}
    if detail:
        scope = visitor_scope(window)
        ids = list(
            db.scalars(
                select(scope.sessions.c.session_id)
                .order_by(
                    scope.sessions.c.session_id,
                )
                .limit(MAX_SESSIONS + 1)
            )
        )
        if len(ids) > MAX_SESSIONS:
            raise HTTPException(413)
        visits = visit_items(db, scope, ids, MAX_EVENTS + 1)
        events = event_items(db, scope, ids, MAX_EVENTS + 1)
        if len(visits) > MAX_EVENTS or len(events) > MAX_EVENTS:
            raise HTTPException(413)
        detailed = {
            "sessions": session_items(db, scope, ids),
            "room_visits": visits,
            "events": events,
        }
    result = {**report_summary(window, db, settings), **detailed}
    db.add(
        AdminAudit(
            account_id=account.id,
            operation="product_report_export",
            outcome="success",
            provenance=SUBMISSIONS_SCOPE,
            source_note=f"{export_kind}:{format}; "
            f"{window.start.date()}..{window.until.date()}; room={window.room_id or 'all'}",
        )
    )
    if format == "json":
        response.headers.update(headers)
        return result
    if detail:
        rows = [
            dict(row, record_type=kind, schema_version=SCHEMA_VERSION, scope=PRODUCT_SCOPE)
            for key, kind in (
                ("sessions", "session"),
                ("room_visits", "room_visit"),
                ("events", "event"),
            )
            for row in result[key]
        ]
        return Response(csv_text(DETAIL_FIELDS, rows), media_type="text/csv", headers=headers)
    return Response(
        csv_text(SUMMARY_FIELDS, summary_rows(result)), media_type="text/csv", headers=headers
    )
