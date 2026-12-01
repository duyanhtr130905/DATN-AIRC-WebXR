"""Keep a separate, expiring deletion capability on synthetic Visitor intents."""

import sqlalchemy as sa

from alembic import op
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)

revision = "0011_visitor_delete_proof"
down_revision = "0010_product_submissions"
branch_labels = None
depends_on = None

TABLE = "visitor_start_attempts"


def verified_demo():
    if op.get_context().as_sql:
        return
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        raise RuntimeError("Visitor deletion migration requires PostgreSQL")
    name, host = database_identity(bind)
    if not disposable_visitor_database(name) or not verified_local_server(
        bind.engine.url, name, host
    ):
        raise RuntimeError("Visitor deletion migration requires verified disposable PostgreSQL")


def upgrade():
    verified_demo()
    op.add_column(TABLE, sa.Column("delete_digest", sa.String(64)))
    op.add_column(TABLE, sa.Column("delete_expires_at", sa.DateTime(timezone=True)))
    op.add_column(TABLE, sa.Column("cleared_session_id", sa.Uuid()))
    op.create_unique_constraint("uq_visitor_attempt_cleared_session", TABLE, ["cleared_session_id"])


def downgrade():
    verified_demo()
    op.drop_constraint("uq_visitor_attempt_cleared_session", TABLE, type_="unique")
    op.drop_column(TABLE, "cleared_session_id")
    op.drop_column(TABLE, "delete_expires_at")
    op.drop_column(TABLE, "delete_digest")
