"""Persist the verified synthetic Room Package identity and mapping."""

import sqlalchemy as sa

from alembic import op
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)

revision = "0008_room_package_revisions"
down_revision = "0007_visitor_terminal_capacity"
branch_labels = None
depends_on = None


def upgrade():
    if not op.get_context().as_sql:
        bind = op.get_bind()
        if bind.dialect.name != "postgresql":
            raise RuntimeError("Room Package migration requires PostgreSQL")
        name, host = database_identity(bind)
        if not disposable_visitor_database(name) or not verified_local_server(
            bind.engine.url, name, host
        ):
            raise RuntimeError("Room Package migration requires a verified disposable database")

    op.create_table(
        "room_package_revisions",
        sa.Column("room_id", sa.Uuid(), sa.ForeignKey("rooms.id"), primary_key=True),
        sa.Column("revision", sa.String(96), primary_key=True),
        sa.Column("profile", sa.String(16), nullable=False),
        sa.Column("route_slug", sa.String(64), nullable=False),
        sa.Column("package_code", sa.String(96), nullable=False),
        sa.Column("asset_revision", sa.String(96), nullable=False),
        sa.Column("manifest_digest", sa.String(64), nullable=False),
        sa.Column("descriptor_digest", sa.String(64), nullable=False),
        sa.Column("mapping_digest", sa.String(64), nullable=False),
        sa.Column("active", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column(
            "registered_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("retired_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint(
            "profile IN ('local-synthetic', 'test-fixture')", name="ck_package_profile"
        ),
        sa.CheckConstraint("NOT active OR retired_at IS NULL", name="ck_package_active"),
        sa.CheckConstraint(
            "manifest_digest ~ '^[0-9a-f]{64}$' AND descriptor_digest ~ '^[0-9a-f]{64}$' "
            "AND mapping_digest ~ '^[0-9a-f]{64}$'",
            name="ck_package_digests",
        ),
    )
    for field, suffix in (("room_id", "room"), ("route_slug", "slug")):
        op.create_index(
            f"uq_package_active_{suffix}",
            "room_package_revisions",
            ["profile", field],
            unique=True,
            postgresql_where=sa.text("active"),
        )
    op.create_table(
        "room_package_objects",
        sa.Column("room_id", sa.Uuid(), primary_key=True),
        sa.Column("revision", sa.String(96), primary_key=True),
        sa.Column("object_id", sa.Uuid(), primary_key=True),
        sa.Column("logical_id", sa.String(96), nullable=False),
        sa.ForeignKeyConstraint(
            ["room_id", "revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_package_object_revision",
        ),
        sa.ForeignKeyConstraint(
            ["object_id", "room_id"],
            ["objects.id", "objects.room_id"],
            name="fk_package_object_catalog",
        ),
        sa.UniqueConstraint("room_id", "revision", "logical_id", name="uq_package_object_logical"),
    )
    op.create_index("ix_package_object_catalog", "room_package_objects", ["object_id", "room_id"])


def downgrade():
    raise RuntimeError("Forward-only migration preserves Room Package history")
