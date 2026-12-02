"""Pin synthetic AIRC visits to Room Package revisions while retaining M4 v1."""

import sqlalchemy as sa

from alembic import op
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)

revision = "0009_product_visitor"
down_revision = "0008_room_package_revisions"
branch_labels = None
depends_on = None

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


def upgrade():
    if not op.get_context().as_sql:
        bind = op.get_bind()
        if bind.dialect.name != "postgresql":
            raise RuntimeError("Product Visitor migration requires PostgreSQL")
        name, host = database_identity(bind)
        if not disposable_visitor_database(name) or not verified_local_server(
            bind.engine.url, name, host
        ):
            raise RuntimeError("Product Visitor migration requires a verified disposable database")
    op.drop_constraint("ck_visitor_sessions_scope", "visitor_sessions", type_="check")
    op.create_check_constraint("ck_visitor_sessions_scope", "visitor_sessions", SESSION_SCOPE)
    op.create_unique_constraint(
        "uq_visitor_session_schema",
        "visitor_sessions",
        ["id", "schema_version"],
    )
    op.add_column(
        "visitor_start_attempts",
        sa.Column(
            "schema_version",
            sa.Integer(),
            nullable=False,
            server_default=sa.text("1"),
        ),
    )
    op.add_column("visitor_start_attempts", sa.Column("request_digest", sa.String(64)))
    op.create_check_constraint(
        "ck_visitor_attempt_schema",
        "visitor_start_attempts",
        "(schema_version = 1 AND request_digest IS NULL) OR "
        "(schema_version = 2 AND request_digest IS NOT NULL "
        "AND request_digest ~ '^[0-9a-f]{64}$')",
    )
    op.create_index(
        "ix_product_visitor_intent_expiry", "visitor_start_attempts", ["expires_at"],
        postgresql_where=sa.text("schema_version = 2"),
    )
    op.create_table(
        "visitor_room_visits",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("schema_version", sa.Integer(), nullable=False, server_default=sa.text("2")),
        sa.Column("room_id", sa.Uuid(), nullable=False),
        sa.Column("package_revision", sa.String(96), nullable=False),
        sa.Column("route_slug", sa.String(64), nullable=False),
        sa.Column("previous_visit_id", sa.Uuid()),
        sa.Column("entered_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("left_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint("schema_version = 2", name="ck_visitor_room_visit_schema"),
        sa.CheckConstraint("left_at >= entered_at", name="ck_visitor_room_visit_time"),
        sa.CheckConstraint("id != previous_visit_id", name="ck_visitor_room_visit_previous"),
        sa.UniqueConstraint("id", "session_id", name="uq_visitor_room_visit_session"),
        sa.UniqueConstraint(
            "id",
            "session_id",
            "room_id",
            "package_revision",
            name="uq_visitor_room_visit_context",
        ),
        sa.ForeignKeyConstraint(
            ["session_id", "schema_version"],
            ["visitor_sessions.id", "visitor_sessions.schema_version"],
            name="fk_room_visit_product_session",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["room_id", "package_revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_room_visit_package",
        ),
        sa.ForeignKeyConstraint(
            ["previous_visit_id", "session_id"],
            ["visitor_room_visits.id", "visitor_room_visits.session_id"],
            name="fk_room_visit_previous",
        ),
    )
    op.create_index("ix_room_visit_room", "visitor_room_visits", ["room_id", "entered_at", "id"])
    op.create_index(
        "ix_room_visit_session", "visitor_room_visits", ["session_id", "entered_at", "id"]
    )
    op.create_index(
        "uq_room_visit_active",
        "visitor_room_visits",
        ["session_id"],
        unique=True,
        postgresql_where=sa.text("left_at IS NULL"),
    )
    for column in (
        sa.Column("room_visit_id", sa.Uuid()),
        sa.Column("catalog_room_id", sa.Uuid()),
        sa.Column("package_revision", sa.String(96)),
        sa.Column("catalog_object_id", sa.Uuid()),
        sa.Column("xr_mode", sa.String(16)),
        sa.Column("xr_lifecycle_id", sa.Uuid()),
    ):
        op.add_column("visitor_events", column)
    op.alter_column("visitor_events", "room_id", existing_type=sa.String(32), nullable=True)
    op.drop_constraint("visitor_events_session_id_fkey", "visitor_events", type_="foreignkey")
    op.create_foreign_key(
        "fk_visitor_event_session_schema",
        "visitor_events",
        "visitor_sessions",
        ["session_id", "schema_version"],
        ["id", "schema_version"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "fk_visitor_event_room_visit",
        "visitor_events",
        "visitor_room_visits",
        ["room_visit_id", "session_id", "catalog_room_id", "package_revision"],
        ["id", "session_id", "room_id", "package_revision"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "fk_visitor_event_package_object",
        "visitor_events",
        "room_package_objects",
        ["catalog_room_id", "package_revision", "catalog_object_id"],
        ["room_id", "revision", "object_id"],
    )
    op.drop_constraint("ck_visitor_events_contract", "visitor_events", type_="check")
    op.create_check_constraint("ck_visitor_events_contract", "visitor_events", EVENT_SCOPE)
    op.create_index(
        "ix_visitor_events_visit_ordinal", "visitor_events", ["room_visit_id", "ordinal"]
    )
    op.create_index(
        "uq_visitor_xr_lifecycle_event",
        "visitor_events",
        ["session_id", "xr_lifecycle_id", "event_type"],
        unique=True,
        postgresql_where=sa.text("xr_lifecycle_id IS NOT NULL"),
    )


def downgrade():
    raise RuntimeError("Forward-only migration preserves pinned Visitor histories")
