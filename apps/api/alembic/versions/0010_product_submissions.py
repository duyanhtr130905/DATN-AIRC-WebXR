"""Add independent synthetic Questions and Feedback submissions."""

import sqlalchemy as sa

from alembic import op
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)

revision = "0010_product_submissions"
down_revision = "0009_product_visitor"
branch_labels = None
depends_on = None


def time_column(name, *, nullable=False):
    return sa.Column(name, sa.DateTime(timezone=True), nullable=nullable)


def upgrade():
    if not op.get_context().as_sql:
        bind = op.get_bind()
        if bind.dialect.name != "postgresql":
            raise RuntimeError("Submission migration requires PostgreSQL")
        name, host = database_identity(bind)
        if not disposable_visitor_database(name) or not verified_local_server(
            bind.engine.url, name, host
        ):
            raise RuntimeError("Submission migration requires a verified disposable database")
    op.create_table(
        "submission_intents",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("kind", sa.String(12), nullable=False),
        time_column("issued_at"),
        time_column("intent_expires_at"),
        time_column("delete_expires_at"),
        time_column("submitted_at", nullable=True),
        time_column("deleted_at", nullable=True),
        sa.Column("intent_digest", sa.String(64)),
        sa.Column("delete_digest", sa.String(64), nullable=False),
        sa.Column("payload_digest", sa.String(64)),
        sa.UniqueConstraint("id", "kind", name="uq_submission_intent_kind"),
        sa.CheckConstraint("kind IN ('questions', 'feedback')", name="ck_submission_intent_kind"),
        sa.CheckConstraint(
            "issued_at < intent_expires_at AND intent_expires_at < delete_expires_at",
            name="ck_submission_intent_times",
        ),
        sa.CheckConstraint(
            "(deleted_at IS NOT NULL AND submitted_at IS NULL "
            "AND payload_digest IS NULL AND intent_digest IS NULL) "
            "OR (deleted_at IS NULL AND intent_digest IS NOT NULL "
            "AND (submitted_at IS NULL) = (payload_digest IS NULL))",
            name="ck_submission_intent_state",
        ),
    )
    op.create_index("ix_submission_intent_issue", "submission_intents", ["issued_at"])
    op.create_index("ix_submission_proof_expiry", "submission_intents", ["delete_expires_at"])
    op.create_table(
        "visitor_questions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("kind", sa.String(12), nullable=False),
        sa.Column("scope", sa.String(16), nullable=False),
        sa.Column("consent", sa.String(24), nullable=False),
        sa.Column("target_type", sa.String(8), nullable=False),
        sa.Column("room_id", sa.Uuid()),
        sa.Column("package_revision", sa.String(96)),
        sa.Column("object_id", sa.Uuid()),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("status", sa.String(8), nullable=False),
        sa.Column("revision", sa.BigInteger(), nullable=False),
        time_column("submitted_at"),
        time_column("updated_at"),
        time_column("resolved_at", nullable=True),
        sa.Column("operator_id", sa.Uuid(), sa.ForeignKey("admin_accounts.id")),
        sa.ForeignKeyConstraint(
            ["id", "kind"],
            ["submission_intents.id", "submission_intents.kind"],
            name="fk_visitor_question_intent",
        ),
        sa.ForeignKeyConstraint(
            ["room_id", "package_revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_visitor_question_package",
            match="FULL",
        ),
        sa.ForeignKeyConstraint(
            ["room_id", "package_revision", "object_id"],
            [
                "room_package_objects.room_id",
                "room_package_objects.revision",
                "room_package_objects.object_id",
            ],
            name="fk_visitor_question_object",
        ),
        sa.CheckConstraint(
            "kind = 'questions' AND scope = 'local-synthetic' "
            "AND consent = 'question_synthetic_v1'",
            name="ck_visitor_question_scope",
        ),
        sa.CheckConstraint(
            "(target_type = 'airc' AND room_id IS NULL AND object_id IS NULL) "
            "OR (target_type = 'room' AND room_id IS NOT NULL AND object_id IS NULL) "
            "OR (target_type = 'object' AND room_id IS NOT NULL AND object_id IS NOT NULL)",
            name="ck_visitor_question_target",
        ),
        sa.CheckConstraint(
            "char_length(btrim(message)) BETWEEN 1 AND 1000", name="ck_visitor_question_message"
        ),
        sa.CheckConstraint(
            "revision >= 1 AND status IN ('open', 'reviewed', 'resolved') "
            "AND (status = 'resolved') = (resolved_at IS NOT NULL) "
            "AND ((revision = 1 AND status = 'open' AND operator_id IS NULL) "
            "OR (revision > 1 AND operator_id IS NOT NULL))",
            name="ck_visitor_question_workflow",
        ),
    )
    op.create_index("ix_visitor_question_list", "visitor_questions", ["submitted_at", "id"])
    op.create_table(
        "feedback_submissions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("kind", sa.String(12), nullable=False),
        sa.Column("scope", sa.String(16), nullable=False),
        sa.Column("consent", sa.String(24), nullable=False),
        sa.Column("target_type", sa.String(8), nullable=False),
        sa.Column("room_id", sa.Uuid()),
        sa.Column("package_revision", sa.String(96)),
        sa.Column("questionnaire_version", sa.String(24), nullable=False),
        sa.Column(
            "overall_criterion",
            sa.String(24),
            nullable=False,
            server_default=sa.text("'overall_satisfaction'"),
        ),
        time_column("submitted_at"),
        sa.ForeignKeyConstraint(
            ["id", "kind"],
            ["submission_intents.id", "submission_intents.kind"],
            name="fk_feedback_submission_intent",
        ),
        sa.ForeignKeyConstraint(
            ["room_id", "package_revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_feedback_submission_package",
            match="FULL",
        ),
        sa.CheckConstraint(
            "kind = 'feedback' AND scope = 'local-synthetic' AND consent = 'feedback_synthetic_v1' "
            "AND questionnaire_version = 'airc-experience-v1' "
            "AND overall_criterion = 'overall_satisfaction'",
            name="ck_feedback_submission_scope",
        ),
        sa.CheckConstraint(
            "(target_type = 'airc' AND room_id IS NULL) "
            "OR (target_type = 'room' AND room_id IS NOT NULL)",
            name="ck_feedback_submission_target",
        ),
    )
    op.create_index("ix_feedback_submission_list", "feedback_submissions", ["submitted_at", "id"])
    op.create_table(
        "feedback_answers",
        sa.Column(
            "feedback_id",
            sa.Uuid(),
            sa.ForeignKey("feedback_submissions.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("criterion", sa.String(24), primary_key=True),
        sa.Column("rating", sa.SmallInteger()),
        sa.CheckConstraint(
            "criterion IN ('overall_satisfaction', 'usability', 'navigation', 'visual_quality', "
            "'information_quality', 'xr_experience') "
            "AND ((rating IS NOT NULL AND rating BETWEEN 1 AND 5) "
            "OR (rating IS NULL AND criterion = 'xr_experience'))",
            name="ck_feedback_answer_rating",
        ),
    )
    op.create_foreign_key(
        "fk_feedback_required_overall",
        "feedback_submissions",
        "feedback_answers",
        ["id", "overall_criterion"],
        ["feedback_id", "criterion"],
        deferrable=True,
        initially="DEFERRED",
    )


def downgrade():
    raise RuntimeError("Forward-only migration preserves synthetic submission histories")
