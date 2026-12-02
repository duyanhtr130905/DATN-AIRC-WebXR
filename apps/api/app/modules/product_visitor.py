"""AIRC-wide, opt-in Visitor for the guarded local synthetic profile."""

import hmac
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import UUID4, AwareDatetime, Field, SecretStr, field_validator, model_validator
from sqlalchemy import func, or_, select, text
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.database.package_models import RoomPackageObject, RoomPackageRevision
from app.database.visitor_models import (
    PRODUCT_CONSENT,
    PRODUCT_SCOPE,
    VisitorEvent,
    VisitorRoomVisit,
    VisitorSession,
    VisitorStartAttempt,
)
from app.modules.admin_auth import TOKEN, digest
from app.modules.room_packages import active_context, is_disposable, local_read
from app.modules.visitor import (
    LIFETIME,
    MAX_EVENTS,
    VisitorBody,
    documented_body,
    json_body,
    remaining_events,
)

PATH = "/api/v1/visitor/product"
COOKIE = "airc_product_visit"
INTENT_COOKIE = "airc_product_intent"
DELETE_INTENT_COOKIE = "airc_product_remove_intent"
DELETE_COOKIE = "airc_product_remove"
DELETE_TTL = timedelta(hours=24)
INTENT_RATE_WINDOW = timedelta(minutes=5)
router = APIRouter(prefix=PATH, tags=["product-visitor"])
Slug = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9-]{0,63}$")]
XRMode = Literal["immersive-ar", "immersive-vr"]


class RoomTarget(VisitorBody):
    room_slug: Slug
    package_revision: Annotated[str, Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$")]
    manifest_digest: Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]


class Start(RoomTarget):
    attempt_id: UUID4
    consent: Literal["product_tracking_v1"]


class Prepare(Start):
    proof: SecretStr
    delete_proof: SecretStr | None = None

    @field_validator("proof", "delete_proof")
    @classmethod
    def valid_proof(cls, value: SecretStr | None):
        if value is not None and not TOKEN.fullmatch(value.get_secret_value()):
            raise ValueError("Invalid proof")
        return value

    @model_validator(mode="after")
    def separate_proofs(self):
        if self.delete_proof == self.proof:
            raise ValueError("Write and deletion proofs require distinct credentials")
        return self


class Transition(RoomTarget):
    operation_id: UUID4
    expected_room_visit_id: UUID4


class ProductEvent(VisitorBody):
    id: UUID4
    schema_version: Annotated[int, Field(strict=True, ge=2, le=2)]
    event_type: Literal[
        "object_select", "info_open", "info_close", "xr_enter", "xr_exit", "session_end"
    ]
    room_visit_id: UUID4
    object_id: UUID | None = None
    xr_mode: XRMode | None = None
    xr_lifecycle_id: UUID4 | None = None
    occurred_at: AwareDatetime

    @field_validator("occurred_at", mode="before")
    @classmethod
    def timestamp(cls, value):
        if not isinstance(value, str) or len(value) > 40 or "T" not in value:
            raise ValueError("Timestamp must be a timezone-aware ISO date-time")
        return value

    @model_validator(mode="after")
    def scope(self):
        xr = self.event_type in {"xr_enter", "xr_exit"}
        if (
            (self.object_id is not None)
            != (self.event_type in {"object_select", "info_open", "info_close"})
            or (self.xr_mode is not None) != xr
            or (self.xr_lifecycle_id is not None) != xr
        ):
            raise ValueError("Event fields do not match its type")
        self.occurred_at = self.occurred_at.astimezone(UTC)
        return self


class ProductBatch(VisitorBody):
    events: list[ProductEvent] = Field(min_length=1, max_length=32)


async def start_body(request: Request) -> Start:
    return await json_body(request, Start)


async def prepare_body(request: Request) -> Prepare:
    return await json_body(request, Prepare)


async def transition_body(request: Request) -> Transition:
    return await json_body(request, Transition)


async def batch_body(request: Request) -> ProductBatch:
    return await json_body(request, ProductBatch)


def database(request: Request, response: Response):
    local_read(request, response)
    if request.headers.get("x-airc-visitor") != "1":
        raise HTTPException(403)
    origin = request.app.state.admin_config.admin_origin
    if request.method != "GET" and request.headers.get("origin") != origin:
        raise HTTPException(403)
    engine = request.app.state.database.engine
    if engine is None:
        raise HTTPException(503, "DATABASE_UNAVAILABLE")
    try:
        with Session(engine, expire_on_commit=False) as db, db.begin():
            if not is_disposable(db):
                raise HTTPException(503, "DATABASE_UNAVAILABLE")
            yield db
    except IntegrityError:
        raise HTTPException(409) from None
    except SQLAlchemyError:
        raise HTTPException(503, "DATABASE_UNAVAILABLE") from None


DB = Annotated[Session, Depends(database, scope="function")]


def proof_digest(token: str) -> str:
    return digest("product-visitor:" + token)


def deletion_digest(attempt_id: UUID, token: str) -> str:
    return digest(f"product-visitor-delete:{attempt_id}:{token}")


def fingerprint(body: Start) -> str:
    return digest(
        f"{body.attempt_id}:{body.consent}:{body.room_slug}:"
        f"{body.package_revision}:{body.manifest_digest}"
    )


def cookie_options(request: Request, path: str = PATH) -> dict:
    return dict(path=path, httponly=True, secure=request.url.scheme == "https", samesite="strict")


def read_delete_intent(request: Request, intent: VisitorStartAttempt) -> str | None:
    attempt, _, token = request.cookies.get(DELETE_INTENT_COOKIE, "").partition(".")
    if (
        intent.delete_digest and attempt == str(intent.id) and TOKEN.fullmatch(token)
        and hmac.compare_digest(intent.delete_digest, deletion_digest(intent.id, token))
    ):
        return token
    return None


def set_delete_cookie(
    request: Request, response: Response, intent: VisitorStartAttempt,
    session: VisitorSession, token: str | None, now: datetime,
) -> None:
    if token and intent.delete_expires_at and intent.delete_expires_at > now:
        response.set_cookie(
            DELETE_COOKIE, token,
            max_age=int((intent.delete_expires_at - now).total_seconds()),
            **cookie_options(request, f"{PATH}/sessions/{session.id}"),
        )


def current(db: Session, request: Request, session_id: UUID | None = None):
    token = request.cookies.get(COOKIE, "")
    if not TOKEN.fullmatch(token):
        return None
    query = select(VisitorSession).where(
        VisitorSession.schema_version == 2,
        VisitorSession.token_digest == proof_digest(token),
        VisitorSession.token_expires_at > func.now(),
    )
    if session_id is not None:
        query = query.where(VisitorSession.id == session_id)
    return db.scalar(query.with_for_update())


def authorized(db: Session, request: Request, session_id: UUID | None = None) -> VisitorSession:
    session = current(db, request, session_id)
    if session is None:
        raise HTTPException(401)
    return session


def room_visit(db: Session, session_id: UUID) -> VisitorRoomVisit | None:
    return db.scalar(
        select(VisitorRoomVisit).where(
            VisitorRoomVisit.session_id == session_id,
            VisitorRoomVisit.left_at.is_(None),
        )
    )


def open_visit(
    db: Session,
    session: VisitorSession,
    target: RoomTarget,
    now: datetime,
    *,
    visit_id: UUID,
    previous_id: UUID | None = None,
) -> VisitorRoomVisit:
    context = active_context(db, target.room_slug, lock=True)
    if (
        context is None
        or context.mapping != "ready"
        or context.package_revision != target.package_revision
        or context.manifest_digest != target.manifest_digest
    ):
        raise HTTPException(409, "ROOM_PACKAGE_UNAVAILABLE")
    visit = VisitorRoomVisit(
        id=visit_id,
        session_id=session.id,
        room_id=context.room_id,
        package_revision=context.package_revision,
        route_slug=target.room_slug,
        entered_at=now,
        previous_visit_id=previous_id,
    )
    db.add(visit)
    db.flush()
    return visit


def record(
    db: Session,
    session: VisitorSession,
    visit: VisitorRoomVisit,
    event_id: UUID,
    kind: str,
    now: datetime,
    *,
    occurred_at: datetime | None = None,
    object_id: UUID | None = None,
    xr_mode: str | None = None,
    xr_lifecycle_id: UUID | None = None,
) -> VisitorEvent:
    session.event_count += 1
    event = VisitorEvent(
        id=event_id,
        session_id=session.id,
        ordinal=session.event_count,
        schema_version=2,
        event_type=kind,
        room_visit_id=visit.id,
        catalog_room_id=visit.room_id,
        package_revision=visit.package_revision,
        catalog_object_id=object_id,
        xr_mode=xr_mode,
        xr_lifecycle_id=xr_lifecycle_id,
        occurred_at=occurred_at or now,
        received_at=now,
    )
    db.add(event)
    return event


def visit_fields(db: Session, visit: VisitorRoomVisit):
    revision = db.get(RoomPackageRevision, (visit.room_id, visit.package_revision))
    return {
        "id": visit.id,
        "room_id": visit.room_id,
        "package_revision": visit.package_revision,
        "manifest_digest": revision.manifest_digest,
        "room_slug": visit.route_slug,
        "entered_at": visit.entered_at.astimezone(UTC),
    }


def view(db: Session, session: VisitorSession) -> dict:
    visit = room_visit(db, session.id)
    latest = (
        db.scalar(
            select(VisitorEvent)
            .where(
                VisitorEvent.room_visit_id == visit.id,
                VisitorEvent.event_type.in_(("object_select", "info_open", "info_close")),
            )
            .order_by(VisitorEvent.ordinal.desc())
            .limit(1)
        )
        if visit
        else None
    )
    delete_expiry = db.scalar(
        select(VisitorStartAttempt.delete_expires_at).where(
            VisitorStartAttempt.session_id == session.id
        )
    )
    return {
        "id": session.id,
        "delete_expires_at": delete_expiry.astimezone(UTC) if delete_expiry else None,
        "scope": PRODUCT_SCOPE,
        "status": "ended" if session.ended_at else "active",
        "consent_version": session.consent_marker,
        "started_at": session.started_at.astimezone(UTC),
        "ended_at": session.ended_at.astimezone(UTC) if session.ended_at else None,
        "expires_at": session.token_expires_at.astimezone(UTC),
        "remaining_events": remaining_events(session),
        "room_visit": visit_fields(db, visit) if visit else None,
        "latest_interaction": {
            "object_id": latest.catalog_object_id,
            "event_type": latest.event_type,
        }
        if latest
        else None,
    }


@router.post("/sessions/intent", openapi_extra=documented_body(Prepare))
def prepare(
    request: Request, response: Response, db: DB, body: Annotated[Prepare, Depends(prepare_body)]
):
    now = datetime.now(UTC)
    token = body.proof.get_secret_value()
    token_hash = proof_digest(token)
    remove_token = body.delete_proof.get_secret_value() if body.delete_proof else None
    remove_hash = deletion_digest(body.attempt_id, remove_token) if remove_token else None
    body_hash = fingerprint(body)
    db.execute(text("SELECT pg_advisory_xact_lock(817405514)"))
    previous = db.get(VisitorStartAttempt, body.attempt_id)
    if previous is None:
        if remove_hash is None:
            raise HTTPException(422)
        issued = db.scalar(
            select(func.count()).select_from(VisitorStartAttempt).where(
                VisitorStartAttempt.schema_version == 2,
                VisitorStartAttempt.expires_at > now + LIFETIME - INTENT_RATE_WINDOW,
            )
        )
        if issued >= request.app.state.admin_config.product_visitor_intents_per_window:
            retry_after = str(int(INTENT_RATE_WINDOW.total_seconds()))
            raise HTTPException(429, headers={"Retry-After": retry_after})
    db.execute(
        insert(VisitorStartAttempt)
        .values(
            id=body.attempt_id,
            schema_version=2,
            pending_digest=token_hash,
            request_digest=body_hash,
            expires_at=now + LIFETIME,
            delete_digest=remove_hash,
        )
        .on_conflict_do_nothing(index_elements=[VisitorStartAttempt.id])
    )
    intent = db.get(VisitorStartAttempt, body.attempt_id, with_for_update=True)
    if (
        intent is None
        or intent.schema_version != 2
        or intent.expires_at <= now
        or intent.pending_digest is None
        or not hmac.compare_digest(intent.pending_digest, token_hash)
        or not hmac.compare_digest(intent.delete_digest or "", remove_hash or "")
    ):
        raise HTTPException(401)
    if intent.request_digest != body_hash:
        raise HTTPException(409)
    response.set_cookie(
        INTENT_COOKIE,
        f"{body.attempt_id}.{token}",
        max_age=int((intent.expires_at - now).total_seconds()),
        **cookie_options(request),
    )
    if remove_token:
        response.set_cookie(
            DELETE_INTENT_COOKIE, f"{body.attempt_id}.{remove_token}",
            max_age=int((intent.expires_at - now).total_seconds()), **cookie_options(request),
        )
    return {"prepared": True}


@router.post("/sessions", status_code=201, openapi_extra=documented_body(Start))
def start(
    request: Request, response: Response, db: DB, body: Annotated[Start, Depends(start_body)]
):
    prefix, _, token = request.cookies.get(INTENT_COOKIE, "").partition(".")
    if prefix != str(body.attempt_id) or not TOKEN.fullmatch(token):
        raise HTTPException(401)
    now = datetime.now(UTC)
    token_hash = proof_digest(token)
    intent = db.get(VisitorStartAttempt, body.attempt_id, with_for_update=True)
    if intent is None or intent.schema_version != 2 or intent.expires_at <= now:
        raise HTTPException(401)
    session = (
        db.get(VisitorSession, intent.session_id, with_for_update=True)
        if intent.session_id
        else None
    )
    holder = (
        intent.pending_digest
        if intent.pending_digest
        else (session.token_digest if session else "")
    )
    if not hmac.compare_digest(holder, token_hash):
        raise HTTPException(401)
    if intent.request_digest != fingerprint(body):
        raise HTTPException(409)
    remove_token = read_delete_intent(request, intent)
    if intent.delete_digest is not None and remove_token is None:
        raise HTTPException(401)
    if intent.pending_digest is not None:
        previous = current(db, request)
        if previous is not None and previous.ended_at is None:
            raise HTTPException(409)
        if previous is not None:
            previous.token_expires_at = now
        session = VisitorSession(
            id=uuid4(),
            schema_version=2,
            scope=PRODUCT_SCOPE,
            consent_marker=PRODUCT_CONSENT,
            token_digest=token_hash,
            token_expires_at=now + LIFETIME,
            started_at=now,
            last_seen_at=now,
            event_count=0,
        )
        db.add(session)
        db.flush()
        visit = open_visit(db, session, body, now, visit_id=uuid4())
        record(db, session, visit, uuid4(), "session_start", now)
        record(db, session, visit, uuid4(), "room_enter", now)
        intent.session_id = session.id
        intent.pending_digest = None
        if remove_token:
            intent.delete_expires_at = now + DELETE_TTL
    if session is None or session.token_expires_at <= now:
        raise HTTPException(401)
    response.set_cookie(
        COOKIE,
        token,
        max_age=int((session.token_expires_at - now).total_seconds()),
        **cookie_options(request),
    )
    set_delete_cookie(request, response, intent, session, remove_token, now)
    return view(db, session)


@router.get("/sessions/current")
def resume(request: Request, response: Response, db: DB):
    attempt_id, _, token = request.cookies.get(INTENT_COOKIE, "").partition(".")
    try:
        id = UUID(attempt_id)
    except ValueError:
        id = None
    now = datetime.now(UTC)
    intent = None
    if id and str(id) == attempt_id and TOKEN.fullmatch(token):
        # Maintain the intent → session lock order used by start and deletion.
        intent = db.get(VisitorStartAttempt, id, with_for_update=True)
        if intent and (intent.schema_version != 2 or intent.expires_at <= now):
            intent = None
    session = current(db, request)
    if session is not None and session.ended_at is None:
        return view(db, session)
    if intent is not None:
        token_hash = proof_digest(token)
        if intent.pending_digest is not None and hmac.compare_digest(
            intent.pending_digest, token_hash
        ):
            raise HTTPException(409, headers={"X-AIRC-Pending-Attempt": attempt_id})
        # A missing start ACK may have left only the intent cookie.
        if session is None and intent.session_id and intent.pending_digest is None:
            previous = db.get(VisitorSession, intent.session_id, with_for_update=True)
            if (
                previous is not None and previous.token_expires_at > now
                and hmac.compare_digest(previous.token_digest, token_hash)
            ):
                response.set_cookie(
                    COOKIE, token, max_age=int((previous.token_expires_at - now).total_seconds()),
                    **cookie_options(request),
                )
                set_delete_cookie(
                    request, response, intent, previous, read_delete_intent(request, intent), now,
                )
                session = previous
    if session is None:
        raise HTTPException(401)
    return view(db, session)


@router.delete("/sessions/{session_id}")
def clear(session_id: UUID, request: Request, response: Response, db: DB):
    intent = db.scalar(
        select(VisitorStartAttempt).where(
            VisitorStartAttempt.schema_version == 2,
            or_(
                VisitorStartAttempt.session_id == session_id,
                VisitorStartAttempt.cleared_session_id == session_id,
            ),
        ).with_for_update()
    )
    if intent is None or intent.delete_expires_at is None:
        # Sessions started before the independent credential existed retain their original scope.
        db.delete(authorized(db, request, session_id))
        response.delete_cookie(COOKIE, **cookie_options(request))
        response.delete_cookie(INTENT_COOKIE, **cookie_options(request))
        return {"cleared": True}
    token = request.cookies.get(DELETE_COOKIE, "")
    if (
        intent.delete_expires_at <= datetime.now(UTC)
        or not TOKEN.fullmatch(token)
        or not hmac.compare_digest(intent.delete_digest or "", deletion_digest(intent.id, token))
    ):
        raise HTTPException(401)
    if intent.cleared_session_id is None:
        session = db.get(VisitorSession, session_id, with_for_update=True)
        if session is None:
            raise HTTPException(401)
        if hmac.compare_digest(session.token_digest, proof_digest(request.cookies.get(COOKIE, ""))):
            response.delete_cookie(COOKIE, **cookie_options(request))
        intent.cleared_session_id = session_id
        db.delete(session)
    return {"id": session_id, "cleared": True}


@router.post("/sessions/{session_id}/room-visits", openapi_extra=documented_body(Transition))
def transition(
    session_id: UUID,
    request: Request,
    db: DB,
    body: Annotated[Transition, Depends(transition_body)],
):
    session = authorized(db, request, session_id)
    previous_result = db.get(VisitorRoomVisit, body.operation_id)
    if previous_result is not None:
        if (
            previous_result.session_id,
            previous_result.previous_visit_id,
            previous_result.route_slug,
            previous_result.package_revision,
        ) != (
            session.id,
            body.expected_room_visit_id,
            body.room_slug,
            body.package_revision,
        ):
            raise HTTPException(409)
        result = visit_fields(db, previous_result)
        if result["manifest_digest"] != body.manifest_digest:
            raise HTTPException(409)
        return {**view(db, session), "transition_room_visit": result}
    visit = room_visit(db, session.id)
    if visit is None or visit.id != body.expected_room_visit_id:
        raise HTTPException(409)
    if remaining_events(session) < 2:
        raise HTTPException(413)
    now = datetime.now(UTC)
    visit.left_at = now
    db.flush()
    following = open_visit(
        db,
        session,
        body,
        now,
        visit_id=body.operation_id,
        previous_id=visit.id,
    )
    record(db, session, visit, uuid4(), "room_exit", now, occurred_at=visit.left_at)
    record(db, session, following, uuid4(), "room_enter", now, occurred_at=visit.left_at)
    session.last_seen_at = now
    return {**view(db, session), "transition_room_visit": visit_fields(db, following)}


@router.post("/sessions/{session_id}/events", openapi_extra=documented_body(ProductBatch))
def ingest(
    session_id: UUID, request: Request, db: DB, batch: Annotated[ProductBatch, Depends(batch_body)]
):
    session = authorized(db, request, session_id)
    visit = room_visit(db, session.id)
    now = datetime.now(UTC)
    stored = {
        row.id: row
        for row in db.scalars(
            select(VisitorEvent).where(
                VisitorEvent.id.in_({item.id for item in batch.events}),
            )
        )
    }
    latest = db.scalar(
        select(func.max(VisitorEvent.occurred_at)).where(
            VisitorEvent.session_id == session.id,
        )
    )
    receipts = []
    for item in batch.events:
        event = stored.get(item.id)
        outcome = "duplicate"
        if event is not None:
            if (
                event.session_id,
                event.event_type,
                event.room_visit_id,
                event.catalog_object_id,
                event.xr_mode,
                event.xr_lifecycle_id,
                event.occurred_at,
            ) != (
                session.id,
                item.event_type,
                item.room_visit_id,
                item.object_id,
                item.xr_mode,
                item.xr_lifecycle_id,
                item.occurred_at,
            ):
                raise HTTPException(409)
        else:
            if visit is None or visit.id != item.room_visit_id or session.ended_at is not None:
                raise HTTPException(409)
            if (
                not visit.entered_at - timedelta(seconds=5)
                <= item.occurred_at
                <= now + timedelta(seconds=5)
            ):
                raise HTTPException(422)
            if (
                item.object_id is not None
                and db.get(
                    RoomPackageObject, (visit.room_id, visit.package_revision, item.object_id)
                )
                is None
            ):
                raise HTTPException(422)
            if item.event_type == "session_end":
                session.ended_at = visit.left_at = max(
                    visit.entered_at,
                    item.occurred_at,
                    latest or visit.entered_at,
                )
            elif session.event_count >= MAX_EVENTS:
                raise HTTPException(413)
            if item.xr_lifecycle_id is not None:
                previous_xr = db.scalar(
                    select(VisitorEvent)
                    .where(
                        VisitorEvent.session_id == session.id,
                        VisitorEvent.xr_lifecycle_id == item.xr_lifecycle_id,
                    )
                    .order_by(VisitorEvent.ordinal.desc())
                    .limit(1)
                )
                if item.event_type == "xr_enter":
                    if previous_xr is not None:
                        raise HTTPException(409)
                elif (
                    previous_xr is None
                    or previous_xr.event_type != "xr_enter"
                    or previous_xr.room_visit_id != visit.id
                    or previous_xr.xr_mode != item.xr_mode
                ):
                    raise HTTPException(409)
            event = record(
                db,
                session,
                visit,
                item.id,
                item.event_type,
                now,
                occurred_at=item.occurred_at,
                object_id=item.object_id,
                xr_mode=item.xr_mode,
                xr_lifecycle_id=item.xr_lifecycle_id,
            )
            latest = max(latest or item.occurred_at, item.occurred_at)
            stored[item.id] = event
            session.last_seen_at = now
            outcome = "accepted"
        receipts.append(
            {
                "id": event.id,
                "status": outcome,
                "ordinal": event.ordinal,
                "received_at": event.received_at.astimezone(UTC),
            }
        )
    return {"receipts": receipts, "remaining_events": remaining_events(session)}
