from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Double, ForeignKeyConstraint, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.models import Base


class Knowledge:
    knowledge: Mapped[str] = mapped_column(Text)
    source: Mapped[str] = mapped_column(Text)
    enabled: Mapped[bool]
    visibility: Mapped[str] = mapped_column(String(8))


class Agent(Knowledge, Base):
    __tablename__ = "agents"
    room_id: Mapped[UUID] = mapped_column(primary_key=True)
    revision: Mapped[str] = mapped_column(String(96), primary_key=True)
    id: Mapped[str] = mapped_column(String(128), primary_key=True)
    object_id: Mapped[UUID | None]
    name: Mapped[str] = mapped_column(Text)
    kind: Mapped[str] = mapped_column(String(24))
    version: Mapped[int]
    __table_args__ = (
        ForeignKeyConstraint(
            ["room_id", "revision"],
            ["room_package_revisions.room_id", "room_package_revisions.revision"],
        ),
        ForeignKeyConstraint(["object_id", "room_id"], ["objects.id", "objects.room_id"]),
    )


def link():
    return ForeignKeyConstraint(
        ["room_id", "revision", "agent_id"], ["agents.room_id", "agents.revision", "agents.id"]
    )


class AgentHistory(Knowledge, Base):
    __tablename__ = "agent_history"
    room_id: Mapped[UUID] = mapped_column(primary_key=True)
    revision: Mapped[str] = mapped_column(String(96), primary_key=True)
    agent_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    version: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    __table_args__ = (link(),)


class AgentInteraction(Base):
    __tablename__ = "agent_interactions"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    room_id: Mapped[UUID]
    revision: Mapped[str] = mapped_column(String(96))
    agent_id: Mapped[str] = mapped_column(String(128))
    version: Mapped[int]
    status: Mapped[str] = mapped_column(String(16))
    elapsed_ms: Mapped[float] = mapped_column(Double)
    retrieval_ms: Mapped[float] = mapped_column(Double)
    routing_ms: Mapped[float] = mapped_column(Double)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    __table_args__ = (link(),)
