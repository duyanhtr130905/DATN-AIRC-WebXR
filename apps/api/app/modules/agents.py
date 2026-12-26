"""Local, opt-in synthetic room agents. No outbound inference."""

import re
import sys
from contextlib import ExitStack, contextmanager
from time import perf_counter
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.database.agent_models import Agent, AgentHistory, AgentInteraction
from app.database.connection import Database
from app.database.models import Object
from app.database.package_models import RoomPackageObject
from app.database.state_models import CurrentState
from app.modules import product_visitor
from app.modules.admin_auth import admin_db, operator
from app.modules.agent_planner import Observation, RoomTools, plan_journey
from app.modules.agent_provider import LocalSelector, fold, rank_passage
from app.modules.agent_routing import (
    ELECTRIC_QUERY,
    EXCLUSION,
    NEGATED_GOAL,
    OUT_OF_SCOPE,
    object_profile,
    reference_candidates,
)
from app.modules.agent_simulation import AC, SCENARIO_REVISION, seed_observations
from app.modules.p507 import R5_REVISION, UNPLACED
from app.modules.room_packages import active_context, is_disposable, local_read
from app.modules.state.service import StateConflict, change_state, visible_states

router = APIRouter()


def simulations(db, ctx):
    return {
        row.object_id: dict(status=row.value["status"], version=row.version)
        for row in db.scalars(
            visible_states(ctx.room_id).where(CurrentState.state_type == "equipment_status")
        )
    }


def simulate(db, ctx, object_id, status, version):
    try:
        result = change_state(
            db,
            room_id=ctx.room_id,
            target_kind="object",
            target_id=object_id,
            state_type="equipment_status",
            value={"status": status},
            expected_version=version,
        )
    except StateConflict:
        raise HTTPException(409) from None
    return dict(status=status, version=result["state"]["version"])


def initial(code):
    rows = [("ROOM", "room", code, f"{code} là phòng trong mô hình tham quan AIRC.")]
    if code == "P507":
        rows.extend(
            [
                (
                    "GUIDE",
                    "guide",
                    "Hướng dẫn viên",
                    "Chào bạn! Đây là phòng thí nghiệm P507 của AIRC trong bản sao số. "
                    "Bạn có thể hỏi về phòng, thiết bị sẵn sàng, hiện vật và vị trí giảng viên ảo.",
                ),
                (
                    "LECTURER",
                    "human",
                    "Giảng viên",
                    "Tôi là giảng viên ảo. Lĩnh vực nghiên cứu mô phỏng của tôi là "
                    "AI, bản sao số và tương tác trong môi trường WebXR.",
                ),
            ]
        )
    return [
        dict(
            id=f"{code}-{suffix}",
            name=name,
            kind=kind,
            knowledge=knowledge,
            source="Room Package / kịch bản mô phỏng",
        )
        for suffix, kind, name, knowledge in rows
    ]


def scope(db, room):
    if not is_disposable(db):
        raise HTTPException(503)
    context = active_context(db, room.lower(), lock=True)
    if not context or context.mapping != "ready":
        raise HTTPException(404)
    return context


def register(db, room):
    ctx = scope(db, room)
    code = ctx.package_code.upper()
    base = dict(room_id=ctx.room_id, revision=ctx.package_revision)
    rows = initial(code)
    for key, obj in db.execute(
        select(RoomPackageObject.logical_id, Object)
        .join(Object, RoomPackageObject.object_id == Object.id)
        .where(
            RoomPackageObject.room_id == ctx.room_id,
            RoomPackageObject.revision == ctx.package_revision,
        )
    ):
        name, kind, knowledge = object_profile(key, code, obj.type)
        rows.append(
            dict(
                id=key,
                name=name,
                kind=kind,
                knowledge=knowledge,
                object_id=obj.id,
                source=f"Catalog {ctx.asset_revision} · {SCENARIO_REVISION}",
            )
        )
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Agent ID collision")
    if code == "P507":
        objects = {row["id"]: row["object_id"] for row in rows if row.get("object_id")}
        current = {
            (item.state_type, item.object_id) for item in db.scalars(visible_states(ctx.room_id))
        }
        for state_type, object_id, value in seed_observations(
            objects, expanded=ctx.package_revision == R5_REVISION
        ):
            if (state_type, object_id) not in current:
                change_state(
                    db,
                    room_id=ctx.room_id,
                    target_kind="object" if object_id else "room",
                    target_id=object_id or ctx.room_id,
                    state_type=state_type,
                    value=value,
                    expected_version=0,
                    source_note=SCENARIO_REVISION,
                )
    for row in rows:
        db.execute(
            insert(Agent)
            .values(**base, **row, enabled=True, visibility="public", version=1)
            .on_conflict_do_nothing()
        )
    return len(rows)


def resolve(agent, question, directory, state, *, allow_location=True, focus_ids=None):
    matches = reference_candidates(question, directory)
    return resolve_subject(agent, question, matches, state, allow_location, focus_ids)


def resolve_subject(
    agent, question, matches, state, allow_location=True, focus_ids=None, *, used=None
):
    q = fold(question)
    code = agent.id.split("-")[0]
    missing = ("unknown", "Chưa có dữ liệu công khai phù hợp cho câu hỏi này.", None)
    if (
        OUT_OF_SCOPE.search(q)
        or ELECTRIC_QUERY.search(q)
        or NEGATED_GOAL.search(q)
        or EXCLUSION.search(question)
    ):
        return missing
    if matches is None:
        return missing
    if len(matches) > 1:
        return (
            "clarify",
            "Bạn muốn hỏi đối tượng nào? " + ", ".join(a.name for a in matches[:6]),
            None,
        )
    if (
        agent.kind == "guide"
        and not matches
        and re.search(r"\b(?:thiet bi|do vat|mon do|no|cai do|may do)\b", q)
    ):
        return "clarify", "Bạn muốn hỏi về mã đối tượng nào?", None
    target = matches[0] if matches else agent
    if target.id != agent.id and agent.kind != "guide":
        return missing
    if re.search(r"lich phong|lich su dung", q) and target.kind != "room":
        return missing
    if "trung bay" in q and target.kind != "exhibit":
        return missing
    location = re.search(
        r"o dau|vi tri|thuoc phong|phong nao|cho nao|khu vuc|nam o|gan dau|ngoi dau|"
        r"\btim\b|chi cho|huong toi|dan toi",
        q,
    )
    state_intent = re.search(
        r"trang thai|hoat dong|bao tri|van hanh|tinh trang|con ban|"
        r"dung duoc|su dung duoc|co chay|dang chay|san sang|lich phong|lich su dung|trung bay",
        q,
    )
    knowledge_intent = re.search(
        r"gioi thieu|thong tin|chuc nang|ban la|la gi|co the lam|"
        r"dung de|lam gi|mo ta|vai tro|linh vuc|nghien cuu|ho so|chuyen mon|"
        r"ten gi|ten cua|dinh danh|ma cua|ma thiet bi|xin chao|chao ban|huong dan|"
        r"tri thuc|noi dung|dac diem|cong dung",
        re.sub(r"\b(?:noi dung|thong tin) trung bay\b", "trung bay", q),
    )
    results = []
    if location:
        if (
            not matches
            and agent.kind == "guide"
            and not re.fullmatch(
                r"(?:ban |anh |chi )?(?:dang )?(?:o dau|vi tri|thuoc phong nao|phong nao|cho nao|"
                r"khu vuc cua ban|khu vuc|ban o cho nao)(?: vay| the)?",
                q,
            )
        ):
            return "clarify", "Bạn muốn tìm đối tượng nào?", None
        place = {"human": " tại bàn P507-DESK-A05", "guide": " gần cửa ra vào"}.get(target.kind, "")
        placed = (
            allow_location
            and target.id not in UNPLACED
            and (focus_ids is None or target.id in focus_ids)
            and not (agent.kind == "guide" and target.id == agent.id and matches)
        )
        text = f"{target.name} ({target.id}){place} trong phòng {code}." if placed else None
        results.append(("vị trí", text, target.id if placed else None))
    if state_intent:
        state = state or {}
        label = {
            "available": "sẵn sàng",
            "maintenance": "bảo trì",
            "offline": "ngoại tuyến",
            "free": "trống",
            "occupied": "đang sử dụng",
            "closed": "đóng cửa",
        }.get(state.get("status"))
        detail = " ".join(str(state.get(k, "")) for k in ("activity", "title", "text")).strip()
        text = f"{target.name}: {label or ''} {detail}".strip() if label or detail else None
        results.append(("trạng thái", text, None))
    if knowledge_intent:
        if (
            not matches
            and agent.kind == "guide"
            and not re.search(
                r"ban la|ten cua ban|ban lam gi|xin chao|chao ban|mo ta ban than|gioi thieu phong|"
                r"^gioi thieu$|^huong dan$",
                q,
            )
        ):
            return "clarify", "Bạn muốn hỏi về hồ sơ hoặc mã đối tượng nào?", None
        text = f"{target.name} ({target.id}). {target.knowledge}" if target.knowledge else None
        results.append(("tri thức", text, None))
    if not results or (len(results) == 1 and results[0][1] is None):
        return missing
    if used is not None:
        used.update(label for label, text, _ in results if text)
    if len(results) == 1:
        _, text, focus = results[0]
        return "ok", text, focus
    absent = [label for label, text, _ in results if text is None]
    answer = "\n".join(f"{label.capitalize()}: {text}" for label, text, _ in results if text)
    if absent:
        notice = "Chưa đủ căn cứ cho: " + ", ".join(absent) + "."
        return "unknown", "\n".join(filter(None, (answer, notice))), None
    return "ok", answer, next((focus for _, _, focus in results if focus), None)


def agent_db(request: Request, response: Response):
    local_read(request, response)
    with contextmanager(admin_db)(request, response) as db:
        yield db


DB = Annotated[Session, Depends(agent_db, scope="function")]


def scoped(model, ctx):
    return select(model).where(model.room_id == ctx.room_id, model.revision == ctx.package_revision)


def public(ctx):
    return scoped(Agent, ctx).where(Agent.enabled.is_(True), Agent.visibility == "public")


def view(a):
    return dict(id=a.id, name=a.name, object_id=a.object_id, kind=a.kind, version=a.version)


@router.get("/api/agents")
def catalog(db: DB, room: str = "P507"):
    return {"agents": [view(a) for a in db.scalars(public(scope(db, room)).order_by(Agent.id))]}


class Payload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    room: str = Field(default="P507", min_length=1, max_length=96)


class Question(Payload):
    agent_id: str = Field(min_length=1, max_length=128)
    question: str = Field(min_length=1, max_length=500)
    consent: bool = False


class Edit(Payload):
    knowledge: str = Field(max_length=4000)
    source: str = Field(min_length=1, max_length=256)
    visibility: Literal["public", "internal"]
    enabled: bool
    version: int = Field(ge=1, lt=2147483647)


def measurement_allowed(request, db, ctx, consent):
    if not (
        consent
        and request.url.path == product_visitor.PATH + "/agents/ask"
        and request.app.state.admin_config.product_visitor_enabled
    ):
        return False
    session = product_visitor.current(db, request)
    if not session or session.ended_at or session.consent_marker != product_visitor.PRODUCT_CONSENT:
        return False
    visit = product_visitor.room_visit(db, session.id)
    return bool(
        visit and visit.room_id == ctx.room_id and visit.package_revision == ctx.package_revision
    )


@router.post(product_visitor.PATH + "/agents/ask")
@router.post("/api/agents/ask")
def ask(body: Question, request: Request, response: Response):
    with ExitStack() as stack:
        return answer_question(body, request, response, stack)


def read_observation(db, ctx, subject):
    if subject.object_id:
        target = CurrentState.object_id == subject.object_id
    elif subject.kind == "room":
        target = CurrentState.target_room_id == ctx.room_id
    else:
        return None
    state_type = {"room": "room_schedule", "exhibit": "exhibit_info"}.get(
        subject.kind, "equipment_status"
    )
    row = db.scalar(
        visible_states(ctx.room_id)
        .where(target, CurrentState.state_type == state_type)
        .execution_options(populate_existing=True)
    )
    if row is None:
        return None
    return Observation(
        str(row.id), row.state_type, row.version, row.value, row.committed_at.isoformat()
    )


def read_equipment_observations(db, ctx, profiles):
    keys = {profile.object_id: profile.id for profile in profiles if profile.object_id}
    if not keys:
        return {}
    rows = db.scalars(
        visible_states(ctx.room_id)
        .where(
            CurrentState.object_id.in_(keys),
            CurrentState.state_type == "equipment_status",
        )
        .execution_options(populate_existing=True)
    )
    return {
        keys[row.object_id]: Observation(
            str(row.id), row.state_type, row.version, row.value, row.committed_at.isoformat()
        )
        for row in rows
    }


def answer_question(body, request, response, stack):
    start = perf_counter()
    db = stack.enter_context(contextmanager(agent_db)(request, response))
    ctx = scope(db, body.room)
    directory = {a.id: a for a in db.scalars(public(ctx).with_for_update(read=True))}
    agent = directory.get(body.agent_id)
    if not agent:
        raise HTTPException(404)
    mapped = dict(
        db.execute(
            select(RoomPackageObject.logical_id, RoomPackageObject.object_id).where(
                RoomPackageObject.room_id == ctx.room_id,
                RoomPackageObject.revision == ctx.package_revision,
            )
        ).all()
    )
    placement = frozenset(
        key
        for key, item in directory.items()
        if key not in UNPLACED
        and (
            (item.object_id and mapped.get(key) == item.object_id)
            or (ctx.package_code.upper() == "P507" and key in {"P507-GUIDE", "P507-LECTURER"})
        )
    )
    matches = reference_candidates(body.question, directory)
    subject = matches[0] if agent.kind == "guide" and matches and len(matches) == 1 else agent
    routed = perf_counter()
    journey = None
    if ctx.package_code.upper() == "P507":
        journey = plan_journey(
            agent.id,
            body.question,
            RoomTools(
                directory,
                placement,
                lambda item: read_observation(db, ctx, item),
                read_many_current=lambda items: read_equipment_observations(db, ctx, items),
            ),
        )
    observation = (
        read_observation(db, ctx, subject) if journey is None and matches is not None else None
    )
    fetched = perf_counter()
    used = set()
    if journey is None:
        status, answer, target = resolve_subject(
            agent,
            body.question,
            matches,
            observation.value if observation else None,
            focus_ids=placement,
            used=used,
        )
    elif journey.reason:
        status, answer, target = "unknown", journey.reason, None
    else:
        status, target = "ok", journey.target
        answer = "\n".join(f"{i}. {step.text}" for i, step in enumerate(journey.steps, 1))
        if journey.replans:
            answer = "Đã kiểm lại trạng thái trước khi đề xuất.\n" + answer
    profile = (
        journey is None
        and status == "ok"
        and answer == (f"{subject.name} ({subject.id}). {subject.knowledge}")
    )
    provider_status = "structured"
    if profile:
        config = request.app.state.admin_config
        selector = None
        if config.agent_local_port and config.agent_local_model:
            selector = LocalSelector(config.agent_local_port, config.agent_local_model)
            # Release database locks and the pool slot for the duration of inference.
            stack.close()
        passage, provider_status = rank_passage(subject.knowledge, body.question, selector)
        if selector:
            db = stack.enter_context(contextmanager(agent_db)(request, response))
            refreshed = scope(db, body.room)
            if (refreshed.room_id, refreshed.package_revision) != (
                ctx.room_id,
                ctx.package_revision,
            ):
                raise HTTPException(409)
            versions = {agent.id: agent.version, subject.id: subject.version}
            live = dict(
                db.execute(
                    public(refreshed)
                    .where(Agent.id.in_(versions))
                    .with_only_columns(Agent.id, Agent.version)
                    .with_for_update(read=True)
                ).all()
            )
            if live != versions:
                raise HTTPException(409)
        answer = f"{subject.name} ({subject.id}). {passage}"
    elapsed = (perf_counter() - start) * 1000
    recorded = measurement_allowed(request, db, ctx, body.consent)
    if recorded:
        db.add(
            AgentInteraction(
                room_id=ctx.room_id,
                revision=ctx.package_revision,
                agent_id=agent.id,
                version=agent.version,
                status=provider_status if provider_status in {"timeout", "error"} else status,
                elapsed_ms=elapsed,
                routing_ms=(routed - start) * 1000,
                retrieval_ms=(fetched - routed) * 1000,
            )
        )
    source = f"{subject.source} · v{subject.version}" if used else agent.source
    if observation and "trạng thái" in used:
        source = observation.source if len(used) == 1 else f"{observation.source} · {source}"
    if journey and journey.steps:
        source = " · ".join(step.source for step in journey.steps)
    return dict(
        agent_id=agent.id,
        metrics_recorded=recorded,
        provider_status=provider_status,
        answer="Mô phỏng · " + answer,
        status=status,
        target_id=target,
        source=source,
        version=agent.version,
        elapsed_ms=elapsed,
    )


@router.get("/api/admin/agents")
def management(request: Request, db: DB, room: str = "P507"):
    operator(request, db)
    ctx = scope(db, room)
    current = simulations(db, ctx)
    history = {}
    for h in db.scalars(scoped(AgentHistory, ctx).order_by(AgentHistory.version.desc())):
        history.setdefault(h.agent_id, []).append(
            dict(version=h.version, knowledge=h.knowledge, source=h.source)
        )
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
    return {
        "agents": [
            dict(
                **view(a),
                knowledge=a.knowledge,
                source=a.source,
                visibility=a.visibility,
                enabled=a.enabled,
                history=history.get(a.id, []),
                metrics=stats.get(a.id, empty),
                simulation=current.get(a.object_id) if a.id in AC else None,
            )
            for a in db.scalars(scoped(Agent, ctx).order_by(Agent.id))
        ]
    }


@router.put("/api/admin/agents/{id}")
def update(id: str, body: Edit, request: Request, db: DB):
    operator(request, db)
    ctx = scope(db, body.room)
    a = db.scalar(scoped(Agent, ctx).where(Agent.id == id).with_for_update())
    if not a:
        raise HTTPException(404)
    if body.version != a.version:
        raise HTTPException(409)
    db.add(
        AgentHistory(
            room_id=a.room_id,
            revision=a.revision,
            agent_id=a.id,
            version=a.version,
            knowledge=a.knowledge,
            source=a.source,
            enabled=a.enabled,
            visibility=a.visibility,
        )
    )
    a.knowledge, a.source, a.visibility, a.enabled = (
        body.knowledge,
        body.source,
        body.visibility,
        body.enabled,
    )
    a.version += 1
    return {"version": a.version}


class Simulation(Payload):
    status: Literal["available", "maintenance", "offline"]
    version: int = Field(ge=1, lt=2147483647)


@router.put("/api/admin/agents/{id}/simulation")
def update_simulation(id: str, body: Simulation, request: Request, db: DB):
    operator(request, db)
    ctx = scope(db, body.room)
    a = db.scalar(scoped(Agent, ctx).where(Agent.id == id))
    if not a or id not in AC or ctx.package_code.upper() != "P507":
        raise HTTPException(404)
    return simulate(db, ctx, a.object_id, body.status, body.version)


if __name__ == "__main__":
    config = Settings()
    if not config.agents_enabled or not config.database_url:
        raise SystemExit("Explicit agent flag and local database required")
    database = Database(config)
    try:
        with Session(database.engine) as session, session.begin():
            total = register(session, sys.argv[1])
        print(f"{total} synthetic agents")
    finally:
        database.close()
