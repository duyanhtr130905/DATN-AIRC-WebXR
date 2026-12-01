from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.models import Base

ROOM = "demo-room-foundation"
OBJECT_IDS = ("demo-object-cube", "demo-object-column")
SCOPE = "synthetic_local"
CONSENT = "synthetic_opt_in_v1"
PRODUCT_CONSENT = "product_tracking_v1"
PRODUCT_SCOPE = "product_synthetic"

SESSION_SCOPE = (
    "source_kind = 'synthetic' AND ((schema_version = 1 AND scope = 'synthetic_local' "
    "AND consent_marker = 'synthetic_opt_in_v1') OR (schema_version = 2 "
    "AND scope = 'product_synthetic' AND consent_marker = 'product_tracking_v1'))"
)
EVENT_SCOPE = (
    "(ordinal BETWEEN 1 AND 500 OR (ordinal = 501 AND event_type = 'session_end')) AND ("
    "(schema_version = 1 AND room_id IS NOT NULL AND room_id = 'demo-room-foundation' "
    "AND room_visit_id IS NULL AND catalog_room_id IS NULL AND package_revision IS NULL "
    "AND catalog_object_id IS NULL AND xr_mode IS NULL AND xr_lifecycle_id IS NULL "
    "AND ((event_type IN ('session_start', 'room_enter', 'session_end') AND object_id IS NULL) "
    "OR (event_type IN ('object_select', 'info_open', 'info_close') AND object_id IS NOT NULL "
    "AND object_id IN ('demo-object-cube', 'demo-object-column')))) "
    "OR (schema_version = 2 AND room_id IS NULL AND object_id IS NULL "
    "AND room_visit_id IS NOT NULL AND catalog_room_id IS NOT NULL "
    "AND package_revision IS NOT NULL "
    "AND ((event_type IN ('session_start', 'session_end', 'room_enter', 'room_exit') "
    "AND catalog_object_id IS NULL AND xr_mode IS NULL AND xr_lifecycle_id IS NULL) "
    "OR (event_type IN ('object_select', 'info_open', 'info_close') "
    "AND catalog_object_id IS NOT NULL AND xr_mode IS NULL AND xr_lifecycle_id IS NULL) "
    "OR (event_type IN ('xr_enter', 'xr_exit') AND catalog_object_id IS NULL "
    "AND xr_lifecycle_id IS NOT NULL "
    "AND xr_mode IS NOT NULL AND xr_mode IN ('immersive-ar', 'immersive-vr')))))"
)


class VisitorSession(Base):
    __tablename__ = "visitor_sessions"
    __table_args__ = (
        CheckConstraint(SESSION_SCOPE, name="ck_visitor_sessions_scope"),
        UniqueConstraint("id", "schema_version", name="uq_visitor_session_schema"),
        Index("ix_visitor_sessions_started_id", "started_at", "id"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True)
    token_digest: Mapped[str] = mapped_column(String(64), unique=True)
    token_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    schema_version: Mapped[int] = mapped_column(default=1)
    source_kind: Mapped[str] = mapped_column(String(16), default="synthetic")
    scope: Mapped[str] = mapped_column(String(20), default=SCOPE)
    consent_marker: Mapped[str] = mapped_column(String(24), default=CONSENT)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    event_count: Mapped[int] = mapped_column(default=0)


class VisitorRoomVisit(Base):
    __tablename__ = "visitor_room_visits"
    id: Mapped[UUID] = mapped_column(primary_key=True)
    session_id: Mapped[UUID]
    schema_version: Mapped[int] = mapped_column(server_default=text("2"))
    room_id: Mapped[UUID]
    package_revision: Mapped[str] = mapped_column(String(96))
    route_slug: Mapped[str] = mapped_column(String(64))
    previous_visit_id: Mapped[UUID | None]
    entered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (
        CheckConstraint("schema_version = 2", name="ck_visitor_room_visit_schema"),
        CheckConstraint("left_at >= entered_at", name="ck_visitor_room_visit_time"),
        CheckConstraint("id != previous_visit_id", name="ck_visitor_room_visit_previous"),
        UniqueConstraint("id", "session_id", name="uq_visitor_room_visit_session"),
        UniqueConstraint(
            "id",
            "session_id",
            "room_id",
            "package_revision",
            name="uq_visitor_room_visit_context",
        ),
        ForeignKeyConstraint(
            ["session_id", "schema_version"],
            ["visitor_sessions.id", "visitor_sessions.schema_version"],
            name="fk_room_visit_product_session",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["room_id", "package_revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_room_visit_package",
        ),
        ForeignKeyConstraint(
            ["previous_visit_id", "session_id"],
            ["visitor_room_visits.id", "visitor_room_visits.session_id"],
            name="fk_room_visit_previous",
        ),
        Index("ix_room_visit_room", "room_id", "entered_at", "id"),
        Index("ix_room_visit_session", "session_id", "entered_at", "id"),
        Index(
            "uq_room_visit_active",
            "session_id",
            unique=True,
            postgresql_where=text("left_at IS NULL"),
        ),
    )


class VisitorEvent(Base):
    __tablename__ = "visitor_events"
    __table_args__ = (
        CheckConstraint(EVENT_SCOPE, name="ck_visitor_events_contract"),
        ForeignKeyConstraint(
            ["session_id", "schema_version"],
            ["visitor_sessions.id", "visitor_sessions.schema_version"],
            name="fk_visitor_event_session_schema",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["room_visit_id", "session_id", "catalog_room_id", "package_revision"],
            [
                "visitor_room_visits.id",
                "visitor_room_visits.session_id",
                "visitor_room_visits.room_id",
                "visitor_room_visits.package_revision",
            ],
            name="fk_visitor_event_room_visit",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["catalog_room_id", "package_revision", "catalog_object_id"],
            [
                "room_package_objects.room_id",
                "room_package_objects.revision",
                "room_package_objects.object_id",
            ],
            name="fk_visitor_event_package_object",
        ),
        UniqueConstraint("session_id", "ordinal", name="uq_visitor_events_session_ordinal"),
        Index("ix_visitor_events_session_occurred_id", "session_id", "occurred_at", "id"),
        Index("ix_visitor_events_visit_ordinal", "room_visit_id", "ordinal"),
        Index(
            "uq_visitor_xr_lifecycle_event",
            "session_id",
            "xr_lifecycle_id",
            "event_type",
            unique=True,
            postgresql_where=text("xr_lifecycle_id IS NOT NULL"),
        ),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True)
    session_id: Mapped[UUID]
    ordinal: Mapped[int]
    schema_version: Mapped[int] = mapped_column(default=1)
    event_type: Mapped[str] = mapped_column(String(16))
    room_id: Mapped[str | None] = mapped_column(String(32))
    object_id: Mapped[str | None] = mapped_column(String(32))
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    room_visit_id: Mapped[UUID | None]
    catalog_room_id: Mapped[UUID | None]
    package_revision: Mapped[str | None] = mapped_column(String(96))
    catalog_object_id: Mapped[UUID | None]
    xr_mode: Mapped[str | None] = mapped_column(String(16))
    xr_lifecycle_id: Mapped[UUID | None]


class VisitorStartAttempt(Base):
    __tablename__ = "visitor_start_attempts"
    __table_args__ = (
        CheckConstraint(
            "(schema_version = 1 AND request_digest IS NULL) OR "
            "(schema_version = 2 AND request_digest IS NOT NULL "
            "AND request_digest ~ '^[0-9a-f]{64}$')",
            name="ck_visitor_attempt_schema",
        ),
        UniqueConstraint("cleared_session_id", name="uq_visitor_attempt_cleared_session"),
        Index(
            "ix_product_visitor_intent_expiry", "expires_at",
            postgresql_where=text("schema_version = 2"),
        ),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True)
    schema_version: Mapped[int] = mapped_column(server_default=text("1"))
    request_digest: Mapped[str | None] = mapped_column(String(64))
    pending_digest: Mapped[str | None] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    session_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("visitor_sessions.id", ondelete="SET NULL"), unique=True
    )
    delete_digest: Mapped[str | None] = mapped_column(String(64))
    delete_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cleared_session_id: Mapped[UUID | None]
