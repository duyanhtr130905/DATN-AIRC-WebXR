"""Current-version, room-scoped statistics for the operator's dashboard."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.agent_models import Agent, AgentInteraction
from app.modules.room_packages import RoomContext


def current_metrics(db: Session, ctx: RoomContext):
    """Count each receiving turn once. A timeout is included in errors."""
    m = AgentInteraction
    stats = {}
    for row in db.execute(
        select(
            m.agent_id,
            func.count().label("count"),
            func.count().filter(m.status.in_(["error", "timeout"])).label("errors"),
            func.count().filter(m.status == "ok").label("successes"),
            func.count().filter(m.status == "unknown").label("unknown"),
            func.count().filter(m.status == "clarify").label("clarify"),
            func.count().filter(m.status == "timeout").label("timeouts"),
            func.avg(m.routing_ms).label("routing_ms"),
            func.min(m.elapsed_ms).label("min_ms"),
            func.max(m.elapsed_ms).label("max_ms"),
            func.avg(m.elapsed_ms).label("avg_ms"),
            func.percentile_cont(0.5).within_group(m.elapsed_ms).label("p50_ms"),
            func.percentile_cont(0.95).within_group(m.elapsed_ms).label("p95_ms"),
            func.avg(m.retrieval_ms).label("retrieval_ms"),
        )
        .join(
            Agent,
            (Agent.room_id == m.room_id)
            & (Agent.revision == m.revision)
            & (Agent.id == m.agent_id)
            & (Agent.version == m.version),
        )
        .where(m.room_id == ctx.room_id, m.revision == ctx.package_revision)
        .group_by(m.agent_id)
    ).mappings():
        stats[row["agent_id"]] = {k: v for k, v in row.items() if k != "agent_id"}
    empty = dict(
        count=0,
        errors=0,
        successes=0,
        unknown=0,
        clarify=0,
        timeouts=0,
        routing_ms=None,
        min_ms=None,
        max_ms=None,
        avg_ms=None,
        p50_ms=None,
        p95_ms=None,
        retrieval_ms=None,
    )
    return stats, empty
