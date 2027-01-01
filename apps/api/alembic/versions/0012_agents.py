"""Versioned local synthetic agents."""

from alembic import op
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)

revision = "0012_agents"
down_revision = "0011_visitor_delete_proof"
branch_labels = None
depends_on = None


def verify():
    if not op.get_context().as_sql:
        bind = op.get_bind()
        name, host = database_identity(bind)
        if not disposable_visitor_database(name) or not verified_local_server(
            bind.engine.url, name, host
        ):
            raise RuntimeError("Agent migration requires disposable local PostgreSQL")


def upgrade():
    verify()
    op.execute("""
    CREATE TABLE agents (
      room_id uuid NOT NULL, revision varchar(96) NOT NULL, id varchar(128) NOT NULL,
      object_id uuid, name text NOT NULL, kind varchar(24) NOT NULL,
      version integer NOT NULL, knowledge text NOT NULL, source text NOT NULL,
      enabled boolean NOT NULL, visibility varchar(8) NOT NULL,
      PRIMARY KEY (room_id, revision, id),
      FOREIGN KEY (room_id,revision) REFERENCES room_package_revisions(room_id,revision),
      FOREIGN KEY (object_id,room_id) REFERENCES objects(id,room_id)
    )""")
    op.execute("""
    CREATE TABLE agent_history (
      room_id uuid NOT NULL, revision varchar(96) NOT NULL, agent_id varchar(128) NOT NULL,
      version integer NOT NULL, knowledge text NOT NULL, source text NOT NULL,
      enabled boolean NOT NULL, visibility varchar(8) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(room_id, revision, agent_id, version),
      FOREIGN KEY(room_id, revision, agent_id) REFERENCES agents(room_id,revision,id)
    )""")
    op.execute("""
    CREATE TABLE agent_interactions (
      id uuid PRIMARY KEY, room_id uuid NOT NULL, revision varchar(96) NOT NULL,
      agent_id varchar(128) NOT NULL, version integer NOT NULL, status varchar(16) NOT NULL,
      elapsed_ms double precision NOT NULL, retrieval_ms double precision NOT NULL,
      routing_ms double precision NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY(room_id, revision, agent_id) REFERENCES agents(room_id,revision,id)
    )""")


def downgrade():
    raise RuntimeError("Forward-only: agent history must be retained")
