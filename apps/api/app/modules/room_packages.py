"""Verified Room Package projections for the local synthetic profile."""

import hashlib
import json
from datetime import UTC, datetime
from importlib import import_module
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi import Path as PathParam
from pydantic import BaseModel
from sqlalchemy import Connection, func, select, text
from sqlalchemy.orm import Session

from app.database.models import Object, Room
from app.database.package_models import RoomPackageObject, RoomPackageRevision
from app.database.session import get_session
from app.database.visitor_guard import (
    LOOPBACK_DATABASE_HOSTS,
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)
from app.modules.catalog.schemas import ErrorEnvelope

router = APIRouter(
    prefix="/api/v1/room-contexts",
    tags=["room-contexts"],
    responses={status: {"model": ErrorEnvelope} for status in (403, 404, 422, 500, 503)},
)
PRODUCT_PROFILE = "local-synthetic"


def is_disposable(db: Session) -> bool:
    name, host = database_identity(db)
    bind = db.get_bind()
    engine = bind.engine if isinstance(bind, Connection) else bind
    return disposable_visitor_database(name) and verified_local_server(engine.url, name, host)


def mapping_matches(db: Session, room_id: UUID, mapping: dict[str, UUID]) -> bool:
    rows = db.execute(
        select(Object.external_reference, Object.id).where(
            Object.room_id == room_id,
            Object.id.in_(mapping.values()),
            Object.source_kind == "synthetic",
        )
    ).all()
    return len(rows) == len(mapping) and dict(rows) == mapping


def mapping_digest(mapping: dict[str, UUID]) -> str:
    encoded = json.dumps({key: str(value) for key, value in mapping.items()}, sort_keys=True)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def lock_registry(db: Session) -> None:
    # Serialize cross-room slug registration and revision swaps.
    db.execute(text("SELECT pg_advisory_xact_lock(817405508)"))


def onboard(
    db: Session,
    package: dict,
    directory: Path,
    *,
    action: Literal["register", "activate", "retire"] = "register",
) -> RoomPackageRevision:
    """Register validated metadata and optionally perform an explicit lifecycle action."""
    if action not in {"register", "activate", "retire"}:
        raise ValueError("Unknown Room Package action")
    if not is_disposable(db):
        raise ValueError("Room Package onboarding requires a verified disposable database")
    # The operator CLI supplies the approved descriptor and bundle outside the HTTP boundary.
    registry = import_module("tools.room_packages.registry")
    verified = package if action == "retire" else registry.Registry().register(package, directory)
    # Retirement only matches an immutable descriptor already verified at registration.
    digest = registry.descriptor_digest(verified)
    routing = verified["routing"]
    if verified["provenance"]["verification"] != "synthetic" or not verified["catalog"]:
        raise ValueError("Only synthetic Room Packages may be onboarded")
    room_id = UUID(verified["room"]["id"])
    revision = verified["revision"]
    mapping = {logical: UUID(value) for logical, value in verified["catalog"].items()}
    lock_registry(db)
    room = db.get(Room, room_id, with_for_update=True)
    if room is None or room.code != routing["catalog_code"] or room.source_kind != "synthetic":
        raise ValueError("Room Package identity differs from the synthetic Catalog")
    if action != "retire" and not mapping_matches(db, room_id, mapping):
        raise ValueError("Room Package mapping differs from the synthetic Catalog")

    revisions = db.scalars(
        select(RoomPackageRevision).where(
            (RoomPackageRevision.room_id == room_id)
            | (func.lower(RoomPackageRevision.package_code) == verified["room"]["code"].lower())
            | (
                (RoomPackageRevision.profile == routing["profile"])
                & (RoomPackageRevision.route_slug == routing["slug"])
            )
        )
    ).all()
    current = None
    for stored in revisions:
        if stored.room_id != room_id:
            raise ValueError("Cross-room package identity or route collision")
        if (
            stored.package_code != verified["room"]["code"]
            or stored.route_slug != routing["slug"]
            or stored.profile != routing["profile"]
        ):
            raise ValueError("Room Package code, route or profile drift")
        if stored.revision == revision:
            if stored.descriptor_digest != digest:
                raise ValueError("Conflicting Room Package revision")
            current = stored
    if current is None:
        if action == "retire":
            raise ValueError("Unknown Room Package revision")
        prior = db.scalars(
            select(RoomPackageObject).where(RoomPackageObject.room_id == room_id)
        ).all()
        inverse = {value: key for key, value in mapping.items()}
        for row in prior:
            if (
                mapping.get(row.logical_id, row.object_id) != row.object_id
                or inverse.get(row.object_id, row.logical_id) != row.logical_id
            ):
                raise ValueError("Room Package object identity drift")
        current = RoomPackageRevision(
            room_id=room_id,
            revision=revision,
            profile=routing["profile"],
            route_slug=routing["slug"],
            package_code=verified["room"]["code"],
            asset_revision=verified["asset_revision"],
            manifest_digest=verified["manifest"]["sha256"],
            descriptor_digest=digest,
            mapping_digest=mapping_digest(mapping),
        )
        db.add(current)
        db.flush()
        db.add_all(
            RoomPackageObject(
                room_id=room_id, revision=revision, logical_id=logical, object_id=value
            )
            for logical, value in mapping.items()
        )

    if action == "activate":
        if current.retired_at is not None:
            raise ValueError("Retired Room Package revision")
        for stored in revisions:
            if stored is not current and stored.profile == current.profile and stored.active:
                stored.active = False
        db.flush()  # Clear the old row first, under the same transaction and unique index.
        current.active = True
    elif action == "retire":
        current.active = False
        if current.retired_at is None:
            current.retired_at = datetime.now(UTC)
    db.flush()
    return current


class RoomContext(BaseModel):
    room_id: UUID
    catalog_code: str
    package_code: str
    route_slug: str
    package_revision: str
    asset_revision: str
    manifest_digest: str
    provenance: Literal["synthetic"]
    mapping: Literal["ready", "unavailable"]
    visitor_enabled: bool = False
    questions_enabled: bool = False
    feedback_enabled: bool = False


def active_context(
    db: Session, slug: str, *, profile: str = PRODUCT_PROFILE, lock: bool = False
) -> RoomContext | None:
    query = (
        select(RoomPackageRevision, Room)
        .join(Room)
        .where(
            RoomPackageRevision.profile == profile,
            RoomPackageRevision.route_slug == slug,
            RoomPackageRevision.active.is_(True),
            Room.source_kind == "synthetic",
        )
    )
    if lock:
        query = query.with_for_update(read=True, of=RoomPackageRevision)
    row = db.execute(query).one_or_none()
    if row is None:
        return None
    revision, room = row
    mapping = dict(
        db.execute(
            select(RoomPackageObject.logical_id, RoomPackageObject.object_id).where(
                RoomPackageObject.room_id == room.id,
                RoomPackageObject.revision == revision.revision,
            )
        ).all()
    )
    return RoomContext(
        room_id=room.id,
        catalog_code=room.code,
        package_code=revision.package_code,
        route_slug=revision.route_slug,
        package_revision=revision.revision,
        asset_revision=revision.asset_revision,
        manifest_digest=revision.manifest_digest,
        provenance="synthetic",
        mapping=(
            "ready"
            if revision.mapping_digest == mapping_digest(mapping)
            and mapping_matches(db, room.id, mapping)
            else "unavailable"
        ),
    )


def local_read(request: Request, response: Response):
    origin = request.app.state.admin_config.admin_origin
    expected = urlsplit(origin)
    sent_origin = request.headers.get("origin")
    if (
        request.client is None
        or request.client.host not in LOOPBACK_DATABASE_HOSTS
        or request.url.hostname not in LOOPBACK_DATABASE_HOSTS
        or request.url.netloc != expected.netloc
        or request.url.scheme != expected.scheme
        or (sent_origin is not None and sent_origin != origin)
        or request.headers.get("sec-fetch-site", "same-origin") != "same-origin"
        or any(
            name in request.headers
            for name in ("forwarded", "x-forwarded-host", "x-forwarded-for", "x-forwarded-proto")
        )
    ):
        raise HTTPException(403)
    response.headers["Cache-Control"] = "no-store"


@router.get("/{slug}", dependencies=[Depends(local_read)])
def resolve_context(
    request: Request,
    slug: Annotated[str, PathParam(pattern=r"^[a-z0-9][a-z0-9-]{0,63}$")],
    db: Annotated[Session, Depends(get_session, scope="function")],
) -> RoomContext:
    if not is_disposable(db):
        raise HTTPException(503, "DATABASE_UNAVAILABLE")
    context = active_context(db, slug)
    if context is None:
        raise HTTPException(404, "ROOM_PACKAGE_UNAVAILABLE")
    config = request.app.state.admin_config
    if context.mapping == "ready":
        context.visitor_enabled = config.product_visitor_enabled
        context.questions_enabled = config.product_questions_enabled
        context.feedback_enabled = config.product_feedback_enabled
    return context
