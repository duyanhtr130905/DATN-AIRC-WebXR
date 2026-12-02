"""Synthetic, visitor-owned submissions and local operator review."""

import hmac
import json
from datetime import UTC, date, datetime, time, timedelta
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import UUID4, Field, SecretStr, field_validator, model_validator
from sqlalchemy import func, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database.admin_models import AdminAudit
from app.database.package_models import RoomPackageObject
from app.database.submission_models import (
    FeedbackAnswer,
    FeedbackSubmission,
    SubmissionIntent,
    VisitorQuestion,
)
from app.modules.admin_auth import DB as OperatorDB
from app.modules.admin_auth import TOKEN, Operator, digest
from app.modules.room_packages import active_context, is_disposable, local_read
from app.modules.visitor import VisitorBody, documented_body, json_body

Kind = Literal["questions", "feedback"]
Status = Literal["open", "reviewed", "resolved"]
Rating = Annotated[int, Field(strict=True, ge=1, le=5)]
PATH = "/api/v1/submissions"
INTENT_COOKIE = "airc_submit"
DELETE_COOKIE = "airc_remove_submission"
INTENT_TTL = timedelta(minutes=15)
DELETE_TTL = timedelta(hours=24)
RATE_WINDOW = timedelta(minutes=5)
RATE_LIMIT = 24
MAX_LIVE_PROOFS = 60
router = APIRouter(prefix=PATH, tags=["visitor-submissions"])
admin_router = APIRouter(prefix="/api/v1/admin/submissions", tags=["operator-submissions"])


class Prepare(VisitorBody):
    proof: SecretStr
    delete_proof: SecretStr

    @field_validator("proof", "delete_proof")
    @classmethod
    def valid_proof(cls, value: SecretStr) -> SecretStr:
        if not TOKEN.fullmatch(value.get_secret_value()):
            raise ValueError("Invalid proof format")
        return value

    @model_validator(mode="after")
    def separate_proofs(self):
        if self.proof == self.delete_proof:
            raise ValueError("Submission and deletion require distinct proofs")
        return self


class SubmissionTarget(VisitorBody):
    target_type: Literal["airc", "room", "object"]
    room_slug: str | None = Field(default=None, pattern=r"^[a-z0-9][a-z0-9-]{0,63}$")
    package_revision: str | None = Field(default=None, min_length=1, max_length=96)
    object_id: UUID | None = None

    @model_validator(mode="after")
    def validate_target(self):
        if self.target_type == "airc":
            valid = self.room_slug is self.package_revision is self.object_id is None
        else:
            valid = (
                self.room_slug is not None
                and self.package_revision is not None
                and (self.object_id is not None) == (self.target_type == "object")
            )
        if not valid:
            raise ValueError("Incomplete or incompatible submission target")
        return self


class Question(SubmissionTarget):
    consent: Literal["question_synthetic_v1"]
    message: str

    @field_validator("message")
    @classmethod
    def normalized_message(cls, value: str) -> str:
        value = value.replace("\r\n", "\n").replace("\r", "\n").strip()
        if not 1 <= len(value) <= 1000 or any(ord(c) < 32 and c not in "\n\t" for c in value):
            raise ValueError("Question must contain 1 to 1000 plain text characters")
        return value


class Answers(VisitorBody):
    overall_satisfaction: Rating
    usability: Rating | None = None
    navigation: Rating | None = None
    visual_quality: Rating | None = None
    information_quality: Rating | None = None
    xr_experience: Rating | Literal["not_applicable"] | None = None


class Feedback(SubmissionTarget):
    target_type: Literal["airc", "room"]
    consent: Literal["feedback_synthetic_v1"]
    questionnaire_version: Literal["airc-experience-v1"]
    answers: Answers


class UpdateStatus(VisitorBody):
    status: Status
    expected_revision: Annotated[int, Field(strict=True, ge=1, le=2**63 - 1)]


async def prepare_body(request: Request) -> Prepare:
    return await json_body(request, Prepare)


async def submission_body(request: Request, kind: Kind) -> Question | Feedback:
    return await json_body(request, Question if kind == "questions" else Feedback)


async def status_body(request: Request) -> UpdateStatus:
    return await json_body(request, UpdateStatus)


def require_enabled(request: Request, kind: Kind) -> None:
    settings = request.app.state.admin_config
    enabled = (
        settings.product_questions_enabled
        if kind == "questions"
        else settings.product_feedback_enabled
    )
    if not enabled:
        raise HTTPException(404)


def database(kind: Kind, request: Request, response: Response):
    require_enabled(request, kind)
    local_read(request, response)
    if (
        request.headers.get("x-airc-submission") != "1"
        or (
            request.method != "GET"
            and request.headers.get("origin") != request.app.state.admin_config.admin_origin
        )
    ):
        raise HTTPException(403)
    engine = request.app.state.database.engine
    if engine is None:
        raise HTTPException(503, "DATABASE_UNAVAILABLE")
    try:
        with Session(engine, expire_on_commit=False) as db, db.begin():
            if not is_disposable(db):
                raise HTTPException(503, "DATABASE_UNAVAILABLE")
            yield db
    except SQLAlchemyError:
        raise HTTPException(503, "DATABASE_UNAVAILABLE") from None


DB = Annotated[Session, Depends(database, scope="function")]


def proof_digest(kind: Kind, id: UUID, operation: str, proof: str) -> str:
    return digest(f"submission:{kind}:{id}:{operation}:{proof}")


def proved(kind: Kind, id: UUID, operation: str, value: str, expected: str | None) -> bool:
    return bool(
        expected
        and TOKEN.fullmatch(value)
        and hmac.compare_digest(proof_digest(kind, id, operation, value), expected)
    )


def cookie_options(request: Request, kind: Kind, id: UUID) -> dict:
    return {
        "path": f"{PATH}/{kind}/{id}",
        "httponly": True,
        "secure": request.url.scheme == "https",
        "samesite": "strict",
    }


def locked_intent(db: Session, kind: Kind, id: UUID) -> SubmissionIntent:
    intent = db.get(SubmissionIntent, id, with_for_update=True)
    if intent is None or intent.kind != kind:
        raise HTTPException(401)
    return intent


@router.post("/{kind}/{id}/intent", openapi_extra=documented_body(Prepare))
def prepare(
    kind: Kind,
    id: UUID4,
    request: Request,
    response: Response,
    db: DB,
    body: Annotated[Prepare, Depends(prepare_body)],
):
    # A database-local quota covers first-time reservations, including abandoned IDs.
    db.execute(text("SELECT pg_advisory_xact_lock(817405513)"))
    now = datetime.now(UTC)
    proof = body.proof.get_secret_value()
    delete_proof = body.delete_proof.get_secret_value()
    intent = db.get(SubmissionIntent, id, with_for_update=True)
    if intent is None:
        issued = db.scalar(
            select(func.count())
            .select_from(SubmissionIntent)
            .where(
                SubmissionIntent.issued_at > now - RATE_WINDOW,
            )
        )
        if issued >= RATE_LIMIT:
            raise HTTPException(429, headers={"Retry-After": str(int(RATE_WINDOW.total_seconds()))})
        live = db.scalar(
            select(func.count())
            .select_from(SubmissionIntent)
            .where(
                SubmissionIntent.delete_expires_at > now,
            )
        )
        if live >= MAX_LIVE_PROOFS:
            raise HTTPException(429)
        intent = SubmissionIntent(
            id=id,
            kind=kind,
            issued_at=now,
            intent_expires_at=now + INTENT_TTL,
            delete_expires_at=now + DELETE_TTL,
            intent_digest=proof_digest(kind, id, "submit", proof),
            delete_digest=proof_digest(kind, id, "delete", delete_proof),
        )
        db.add(intent)
    elif (
        intent.kind != kind
        or not proved(kind, id, "submit", proof, intent.intent_digest)
        or not proved(kind, id, "delete", delete_proof, intent.delete_digest)
    ):
        raise HTTPException(401)
    elif intent.intent_expires_at <= now:
        raise HTTPException(409)
    options = cookie_options(request, kind, id)
    response.set_cookie(
        INTENT_COOKIE,
        proof,
        max_age=int((intent.intent_expires_at - now).total_seconds()),
        **options,
    )
    response.set_cookie(
        DELETE_COOKIE,
        delete_proof,
        max_age=int((intent.delete_expires_at - now).total_seconds()),
        **options,
    )
    return {
        "id": id,
        "intent_expires_at": intent.intent_expires_at.astimezone(UTC),
        "delete_expires_at": intent.delete_expires_at.astimezone(UTC),
    }


def resolve_target(db: Session, body: SubmissionTarget) -> dict:
    target = {"target_type": body.target_type, "room_id": None, "package_revision": None}
    if body.room_slug is not None:
        context = active_context(db, body.room_slug, lock=True)
        if (
            context is None
            or context.mapping != "ready"
            or context.package_revision != body.package_revision
        ):
            raise HTTPException(409, "ROOM_PACKAGE_UNAVAILABLE")
        target["room_id"] = context.room_id
        target["package_revision"] = context.package_revision
        if (
            body.object_id is not None
            and db.get(
                RoomPackageObject, (context.room_id, context.package_revision, body.object_id)
            )
            is None
        ):
            raise HTTPException(422)
    return target


def fingerprint(body: Question | Feedback) -> str:
    canonical = json.dumps(
        body.model_dump(mode="json", exclude_none=True),
        sort_keys=True,
        ensure_ascii=False,
        separators=(",", ":"),
    )
    return digest(canonical)


@router.post("/{kind}/{id}", status_code=201, openapi_extra=documented_body(Question, Feedback))
def submit(
    kind: Kind,
    id: UUID4,
    request: Request,
    db: DB,
    body: Annotated[Question | Feedback, Depends(submission_body)],
):
    intent = locked_intent(db, kind, id)
    if not proved(kind, id, "submit", request.cookies.get(INTENT_COOKIE, ""), intent.intent_digest):
        raise HTTPException(401)
    now = datetime.now(UTC)
    if intent.intent_expires_at <= now:
        raise HTTPException(409)
    payload_digest = fingerprint(body)
    if intent.submitted_at is not None:
        if not hmac.compare_digest(intent.payload_digest or "", payload_digest):
            raise HTTPException(409)
    else:
        target = resolve_target(db, body)
        if isinstance(body, Question):
            db.add(
                VisitorQuestion(
                    id=id,
                    consent=body.consent,
                    message=body.message,
                    object_id=body.object_id,
                    **target,
                    submitted_at=now,
                    updated_at=now,
                )
            )
        else:
            db.add(
                FeedbackSubmission(
                    id=id,
                    consent=body.consent,
                    questionnaire_version=body.questionnaire_version,
                    **target,
                    submitted_at=now,
                )
            )
            db.flush()
            for criterion, answer in body.answers.model_dump(exclude_none=True).items():
                db.add(
                    FeedbackAnswer(
                        feedback_id=id,
                        criterion=criterion,
                        rating=None if answer == "not_applicable" else answer,
                    )
                )
        intent.payload_digest = payload_digest
        intent.submitted_at = now
    return {"id": id, "kind": kind, "submitted_at": intent.submitted_at.astimezone(UTC)}


def deletion_right(kind: Kind, id: UUID, request: Request, db: Session) -> SubmissionIntent:
    intent = locked_intent(db, kind, id)
    if not proved(kind, id, "delete", request.cookies.get(DELETE_COOKIE, ""), intent.delete_digest):
        raise HTTPException(401)
    now = datetime.now(UTC)
    if intent.delete_expires_at <= now:
        raise HTTPException(409)
    return intent


@router.get("/{kind}/{id}")
def submission_state(kind: Kind, id: UUID4, request: Request, response: Response, db: DB):
    intent = deletion_right(kind, id, request, db)
    state = "deleted" if intent.deleted_at else "submitted" if intent.submitted_at else "prepared"
    if (
        state == "prepared"
        and intent.intent_expires_at > datetime.now(UTC)
        and proved(kind, id, "submit", request.cookies.get(INTENT_COOKIE, ""), intent.intent_digest)
    ):
        response.headers["X-AIRC-Submission-Send-Until"] = intent.intent_expires_at.isoformat()
    return {"id": id, "kind": kind, "status": state}


@router.delete("/{kind}/{id}")
def remove(kind: Kind, id: UUID4, request: Request, db: DB):
    intent = deletion_right(kind, id, request, db)
    now = datetime.now(UTC)
    if intent.deleted_at is None:
        model = VisitorQuestion if kind == "questions" else FeedbackSubmission
        row = db.get(model, id)
        if row is not None:
            db.delete(row)
        intent.deleted_at = now
        intent.submitted_at = None
        intent.intent_digest = None
        intent.payload_digest = None
    # Leave the deletion proof scoped to its original expiry for lost response retries.
    return {"id": id, "deleted": True, "deleted_at": intent.deleted_at.astimezone(UTC)}


def operator_scope(request: Request, response: Response, db: Session, kind: Kind) -> None:
    require_enabled(request, kind)
    local_read(request, response)
    if not is_disposable(db):
        raise HTTPException(503, "DATABASE_UNAVAILABLE")


def question_view(row: VisitorQuestion) -> dict:
    return {
        "id": row.id,
        "scope": row.scope,
        "target_type": row.target_type,
        "room_id": row.room_id,
        "package_revision": row.package_revision,
        "object_id": row.object_id,
        "message": row.message,
        "status": row.status,
        "revision": row.revision,
        "submitted_at": row.submitted_at,
        "updated_at": row.updated_at,
        "resolved_at": row.resolved_at,
    }


def feedback_view(db: Session, row: FeedbackSubmission) -> dict:
    answers = db.scalars(select(FeedbackAnswer).where(FeedbackAnswer.feedback_id == row.id)).all()
    return {
        "id": row.id,
        "scope": row.scope,
        "target_type": row.target_type,
        "room_id": row.room_id,
        "package_revision": row.package_revision,
        "questionnaire_version": row.questionnaire_version,
        "submitted_at": row.submitted_at,
        "answers": {
            a.criterion: a.rating if a.rating is not None else "not_applicable" for a in answers
        },
    }


PageLimit = Annotated[int, Query(ge=1, le=50)]
PageOffset = Annotated[int, Query(ge=0, le=10_000)]


def filtered_submissions(model, room_id: UUID | None, start: date | None, until: date | None):
    query = select(model)
    if room_id is not None:
        query = query.where(model.room_id == room_id)
    if start is not None or until is not None:
        if start is None or until is None or not timedelta(0) < until - start <= timedelta(days=31):
            raise HTTPException(422)
        query = query.where(
            model.submitted_at >= datetime.combine(start, time.min, UTC),
            model.submitted_at < datetime.combine(until, time.min, UTC),
        )
    return query


@admin_router.get("/questions")
def list_questions(
    request: Request,
    response: Response,
    db: OperatorDB,
    _: Operator,
    status: Status | None = None,
    room_id: UUID | None = None,
    start: date | None = None,
    until: date | None = None,
    limit: PageLimit = 25,
    offset: PageOffset = 0,
):
    operator_scope(request, response, db, "questions")
    query = filtered_submissions(VisitorQuestion, room_id, start, until)
    if status is not None:
        query = query.where(VisitorQuestion.status == status)
    rows = db.scalars(
        query.order_by(
            VisitorQuestion.submitted_at.desc(),
            VisitorQuestion.id,
        )
        .offset(offset)
        .limit(limit + 1)
    ).all()
    return {
        "items": [question_view(row) for row in rows[:limit]],
        "next_offset": offset + limit if len(rows) > limit else None,
    }


@admin_router.get("/feedback")
def list_feedback(
    request: Request,
    response: Response,
    db: OperatorDB,
    _: Operator,
    room_id: UUID | None = None,
    start: date | None = None,
    until: date | None = None,
    limit: PageLimit = 25,
    offset: PageOffset = 0,
):
    operator_scope(request, response, db, "feedback")
    rows = db.scalars(
        filtered_submissions(FeedbackSubmission, room_id, start, until)
        .order_by(
            FeedbackSubmission.submitted_at.desc(),
            FeedbackSubmission.id,
        )
        .offset(offset)
        .limit(limit + 1)
    ).all()
    return {
        "items": [feedback_view(db, row) for row in rows[:limit]],
        "next_offset": offset + limit if len(rows) > limit else None,
    }


@admin_router.get("/questions/{id}")
def get_question(id: UUID4, request: Request, response: Response, db: OperatorDB, _: Operator):
    operator_scope(request, response, db, "questions")
    row = db.get(VisitorQuestion, id)
    if row is None:
        raise HTTPException(404)
    return question_view(row)


@admin_router.get("/feedback/{id}")
def get_feedback(id: UUID4, request: Request, response: Response, db: OperatorDB, _: Operator):
    operator_scope(request, response, db, "feedback")
    row = db.get(FeedbackSubmission, id)
    if row is None:
        raise HTTPException(404)
    return feedback_view(db, row)


@admin_router.patch("/questions/{id}/status", openapi_extra=documented_body(UpdateStatus))
def update_question(
    id: UUID4,
    request: Request,
    response: Response,
    db: OperatorDB,
    operator: Operator,
    body: Annotated[UpdateStatus, Depends(status_body)],
):
    operator_scope(request, response, db, "questions")
    row = db.get(VisitorQuestion, id, with_for_update=True)
    if row is None:
        raise HTTPException(404)
    if row.revision != body.expected_revision:
        raise HTTPException(409)
    if row.status == body.status:
        return question_view(row)
    if row.status == "resolved" and body.status != "open":
        raise HTTPException(409)
    now = datetime.now(UTC)
    operation = "question_reopened" if body.status == "open" else "question_status"
    db.add(
        AdminAudit(
            account_id=operator.id,
            target_id=id,
            operation=operation,
            outcome="success",
            previous_revision=row.revision,
            revision=row.revision + 1,
            provenance="local-synthetic",
            source_note=f"{row.status} -> {body.status}",
        )
    )
    row.revision += 1
    row.status = body.status
    row.operator_id = operator.id
    row.updated_at = now
    row.resolved_at = now if body.status == "resolved" else None
    return question_view(row)
