from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.models import Base


class SubmissionIntent(Base):
    __tablename__ = "submission_intents"
    __table_args__ = (
        UniqueConstraint("id", "kind", name="uq_submission_intent_kind"),
        CheckConstraint("kind IN ('questions', 'feedback')", name="ck_submission_intent_kind"),
        CheckConstraint(
            "issued_at < intent_expires_at AND intent_expires_at < delete_expires_at",
            name="ck_submission_intent_times",
        ),
        CheckConstraint(
            "(deleted_at IS NOT NULL AND submitted_at IS NULL "
            "AND payload_digest IS NULL AND intent_digest IS NULL) "
            "OR (deleted_at IS NULL AND intent_digest IS NOT NULL "
            "AND (submitted_at IS NULL) = (payload_digest IS NULL))",
            name="ck_submission_intent_state",
        ),
        Index("ix_submission_intent_issue", "issued_at"),
        Index("ix_submission_proof_expiry", "delete_expires_at"),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(12))
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    intent_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    delete_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    intent_digest: Mapped[str | None] = mapped_column(String(64))
    delete_digest: Mapped[str] = mapped_column(String(64))
    payload_digest: Mapped[str | None] = mapped_column(String(64))
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class VisitorQuestion(Base):
    __tablename__ = "visitor_questions"
    __table_args__ = (
        ForeignKeyConstraint(
            ["id", "kind"],
            ["submission_intents.id", "submission_intents.kind"],
            name="fk_visitor_question_intent",
        ),
        ForeignKeyConstraint(
            ["room_id", "package_revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_visitor_question_package",
            match="FULL",
        ),
        ForeignKeyConstraint(
            ["room_id", "package_revision", "object_id"],
            [
                "room_package_objects.room_id",
                "room_package_objects.revision",
                "room_package_objects.object_id",
            ],
            name="fk_visitor_question_object",
        ),
        CheckConstraint(
            "kind = 'questions' AND scope = 'local-synthetic' "
            "AND consent = 'question_synthetic_v1'",
            name="ck_visitor_question_scope",
        ),
        CheckConstraint(
            "(target_type = 'airc' AND room_id IS NULL AND object_id IS NULL) "
            "OR (target_type = 'room' AND room_id IS NOT NULL AND object_id IS NULL) "
            "OR (target_type = 'object' AND room_id IS NOT NULL AND object_id IS NOT NULL)",
            name="ck_visitor_question_target",
        ),
        CheckConstraint(
            "char_length(btrim(message)) BETWEEN 1 AND 1000", name="ck_visitor_question_message"
        ),
        CheckConstraint(
            "revision >= 1 AND status IN ('open', 'reviewed', 'resolved') "
            "AND (status = 'resolved') = (resolved_at IS NOT NULL) "
            "AND ((revision = 1 AND status = 'open' AND operator_id IS NULL) "
            "OR (revision > 1 AND operator_id IS NOT NULL))",
            name="ck_visitor_question_workflow",
        ),
        Index("ix_visitor_question_list", "submitted_at", "id"),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(12), default="questions")
    scope: Mapped[str] = mapped_column(String(16), default="local-synthetic")
    consent: Mapped[str] = mapped_column(String(24))
    target_type: Mapped[str] = mapped_column(String(8))
    room_id: Mapped[UUID | None]
    package_revision: Mapped[str | None] = mapped_column(String(96))
    object_id: Mapped[UUID | None]
    message: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(8), default="open")
    revision: Mapped[int] = mapped_column(BigInteger, default=1)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    operator_id: Mapped[UUID | None] = mapped_column(ForeignKey("admin_accounts.id"))


class FeedbackSubmission(Base):
    __tablename__ = "feedback_submissions"
    __table_args__ = (
        ForeignKeyConstraint(
            ["id", "kind"],
            ["submission_intents.id", "submission_intents.kind"],
            name="fk_feedback_submission_intent",
        ),
        ForeignKeyConstraint(
            ["room_id", "package_revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_feedback_submission_package",
            match="FULL",
        ),
        ForeignKeyConstraint(
            ["id", "overall_criterion"],
            ["feedback_answers.feedback_id", "feedback_answers.criterion"],
            name="fk_feedback_required_overall",
            use_alter=True,
            deferrable=True,
            initially="DEFERRED",
        ),
        CheckConstraint(
            "kind = 'feedback' AND scope = 'local-synthetic' AND consent = 'feedback_synthetic_v1' "
            "AND questionnaire_version = 'airc-experience-v1' "
            "AND overall_criterion = 'overall_satisfaction'",
            name="ck_feedback_submission_scope",
        ),
        CheckConstraint(
            "(target_type = 'airc' AND room_id IS NULL) "
            "OR (target_type = 'room' AND room_id IS NOT NULL)",
            name="ck_feedback_submission_target",
        ),
        Index("ix_feedback_submission_list", "submitted_at", "id"),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(12), default="feedback")
    scope: Mapped[str] = mapped_column(String(16), default="local-synthetic")
    consent: Mapped[str] = mapped_column(String(24))
    target_type: Mapped[str] = mapped_column(String(8))
    room_id: Mapped[UUID | None]
    package_revision: Mapped[str | None] = mapped_column(String(96))
    questionnaire_version: Mapped[str] = mapped_column(String(24))
    overall_criterion: Mapped[str] = mapped_column(
        String(24),
        server_default=text("'overall_satisfaction'"),
    )
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class FeedbackAnswer(Base):
    __tablename__ = "feedback_answers"
    __table_args__ = (
        CheckConstraint(
            "criterion IN ('overall_satisfaction', 'usability', 'navigation', 'visual_quality', "
            "'information_quality', 'xr_experience') "
            "AND ((rating IS NOT NULL AND rating BETWEEN 1 AND 5) "
            "OR (rating IS NULL AND criterion = 'xr_experience'))",
            name="ck_feedback_answer_rating",
        ),
    )
    feedback_id: Mapped[UUID] = mapped_column(
        ForeignKey("feedback_submissions.id", ondelete="CASCADE"),
        primary_key=True,
    )
    criterion: Mapped[str] = mapped_column(String(24), primary_key=True)
    rating: Mapped[int | None] = mapped_column(SmallInteger)
