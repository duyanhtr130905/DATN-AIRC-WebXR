from datetime import datetime
from uuid import UUID

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.models import Base


class RoomPackageRevision(Base):
    __tablename__ = "room_package_revisions"
    room_id: Mapped[UUID] = mapped_column(ForeignKey("rooms.id"), primary_key=True)
    revision: Mapped[str] = mapped_column(String(96), primary_key=True)
    profile: Mapped[str] = mapped_column(String(16))
    route_slug: Mapped[str] = mapped_column(String(64))
    package_code: Mapped[str] = mapped_column(String(96))
    asset_revision: Mapped[str] = mapped_column(String(96))
    manifest_digest: Mapped[str] = mapped_column(String(64))
    descriptor_digest: Mapped[str] = mapped_column(String(64))
    mapping_digest: Mapped[str] = mapped_column(String(64))
    active: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    registered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    retired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    __table_args__ = (
        CheckConstraint(
            "profile IN ('local-synthetic', 'test-fixture')",
            name="ck_package_profile",
        ),
        CheckConstraint("NOT active OR retired_at IS NULL", name="ck_package_active"),
        CheckConstraint(
            "manifest_digest ~ '^[0-9a-f]{64}$' AND descriptor_digest ~ '^[0-9a-f]{64}$' "
            "AND mapping_digest ~ '^[0-9a-f]{64}$'",
            name="ck_package_digests",
        ),
        Index(
            "uq_package_active_room",
            "profile",
            "room_id",
            unique=True,
            postgresql_where=text("active"),
        ),
        Index(
            "uq_package_active_slug",
            "profile",
            "route_slug",
            unique=True,
            postgresql_where=text("active"),
        ),
    )


class RoomPackageObject(Base):
    __tablename__ = "room_package_objects"
    room_id: Mapped[UUID] = mapped_column(primary_key=True)
    revision: Mapped[str] = mapped_column(String(96), primary_key=True)
    object_id: Mapped[UUID] = mapped_column(primary_key=True)
    logical_id: Mapped[str] = mapped_column(String(96))
    __table_args__ = (
        ForeignKeyConstraint(
            ["room_id", "revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
            name="fk_package_object_revision",
        ),
        ForeignKeyConstraint(
            ["object_id", "room_id"],
            ["objects.id", "objects.room_id"],
            name="fk_package_object_catalog",
        ),
        UniqueConstraint("room_id", "revision", "logical_id", name="uq_package_object_logical"),
        Index("ix_package_object_catalog", "object_id", "room_id"),
    )
