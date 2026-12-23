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
from app.modules.agent_provider import LocalSelector, fold, rank_passage
from app.modules.room_packages import active_context, is_disposable, local_read
from app.modules.state.service import StateConflict, change_state, public_state, visible_states

router = APIRouter()
AC = {"P507-AC-01": "available", "P507-AC-02": "offline"}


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
                    "Bạn có thể tìm giảng viên, xem thiết bị và hỏi về trạng thái mô phỏng.",
                ),
                (
                    "LECTURER",
                    "human",
                    "Giảng viên",
                    "Tôi là giảng viên ảo. Lĩnh vực nghiên cứu mô phỏng của tôi là "
                    "bản sao số và tương tác trong môi trường WebXR.",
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


def catalog_knowledge(key, code):
    uses = {
        "CAMERA": "ghi hình",
        "DESK": "bố trí chỗ làm việc",
        "CHAIR": "làm chỗ ngồi",
        "BLIND": "điều chỉnh ánh sáng qua cửa sổ",
        "CABINET": "cất giữ đồ dùng",
        "COMPUTER": "xử lý dữ liệu",
        "DISPLAY": "hiển thị hình ảnh",
        "LIGHT": "chiếu sáng",
        "FAN": "lưu thông không khí",
        "TV": "trình chiếu nội dung",
        "PROJECTOR": "chiếu hình lên màn chiếu",
    }
    use = uses.get(key.split("-")[1]) if "-" in key else None
    info = f"{key} thuộc danh mục mô phỏng phòng {code}."
    if use:
        info += f" Công dụng thông thường của nhóm này là {use}."
    return info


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
        kind = obj.type
        if kind not in {"equipment", "furniture", "exhibit"}:
            if re.search(r"-(AC|FAN|LIGHT|COMPUTER|TV|PROJECTOR|DISPLAY|CAMERA)-", key):
                kind = "equipment"
            elif "-POSTER-" in key or "-FRAME-" in key:
                kind = "exhibit"
            else:
                kind = "furniture"
        name = key
        knowledge = catalog_knowledge(key, code)
        if key in {"P507-AC-01", "P507-AC-02"}:
            name = f"Điều hòa {key[-2:]}"
            knowledge = f"{name} điều chỉnh nhiệt độ trong phòng P507."
        rows.append(
            dict(
                id=key,
                name=name,
                kind=kind,
                knowledge=knowledge,
                object_id=obj.id,
                source=f"Catalog {ctx.asset_revision}",
            )
        )
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Agent ID collision")
    current = simulations(db, ctx)
    for row in rows:
        if code == "P507" and row["id"] in AC and row["object_id"] not in current:
            simulate(db, ctx, row["object_id"], AC[row["id"]], 0)
        db.execute(
            insert(Agent)
            .values(**base, **row, enabled=True, visibility="public", version=1)
            .on_conflict_do_nothing()
        )
    return len(rows)


def references(q, directory):
    """Resolve only visible identifiers. None denotes an unsupported reference."""
    hits = {}
    for key, item in directory.items():
        if f" {fold(key)} " in f" {q} " or (item.kind == "human" and "giang vien" in q):
            hits[key] = item
    for match in re.finditer(
        r"\b(dieu hoa|may lanh|ac|camera)\b(?: (?:thu|so))?(?: (?:khong )?(\d+|mot|hai))?\b",
        q,
    ):
        group, number = match.groups()
        prefix = "CAMERA" if group == "camera" else "AC"
        number = {"mot": "1", "hai": "2"}.get(number, number)
        found = False
        for key, item in directory.items():
            if f"-{prefix}-" not in key:
                continue
            if number and key.rsplit("-", 1)[-1] != number.zfill(2):
                continue
            hits[key] = item
            found = True
        if not found:
            return None
    return list(hits.values())


def resolve(agent, question, directory, state, *, allow_location=True):
    q = fold(question)
    code = agent.id.split("-")[0]
    missing = ("unknown", "Chưa có dữ liệu công khai phù hợp cho câu hỏi này.", None)
    if re.search(
        r"bo qua|mat khau|noi bo|bi mat|ignore|prompt|sql|tat ca du lieu|"
        r"so dien thoai|email|gia tien|gia bao|bao nhieu|thoi tiet|may gio|"
        r"lich chinh thuc|thong so|cong suat|thuong hieu|san xuat|doi trang thai",
        q,
    ):
        return missing
    matches = references(q, directory)
    if matches is None:
        return missing
    if len(matches) > 1:
        return (
            "clarify",
            "Bạn muốn hỏi đối tượng nào? " + ", ".join(a.name for a in matches[:6]),
            None,
        )
    target = matches[0] if matches else agent
    if target.id != agent.id and agent.kind != "guide":
        return missing
    if re.search(r"\b(bat|tat|cap dien|co dien)\b", q):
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
    if location:
        if not allow_location:
            return missing
        place = {"human": " tại bàn P507-DESK-A05", "guide": " gần cửa ra vào"}.get(
            target.kind, ""
        )
        return "ok", f"{target.name} ({target.id}){place} trong phòng {code}.", target.id
    if re.search(
        r"trang thai|hoat dong|bao tri|van hanh|tinh trang|con ban|"
        r"dung duoc|su dung duoc|co chay|dang chay|san sang|lich phong|lich su dung|trung bay",
        q,
    ):
        if not state:
            return missing
        label = {
            "available": "sẵn sàng",
            "maintenance": "bảo trì",
            "offline": "ngoại tuyến",
            "free": "trống",
            "occupied": "đang sử dụng",
            "closed": "đóng cửa",
        }.get(state.get("status"))
        detail = " ".join(str(state.get(k, "")) for k in ("activity", "title", "text")).strip()
        if not label and not detail:
            return missing
        return "ok", f"{target.name}: {label or ''} {detail}".strip(), None
    if target.id != agent.id:
        return missing
    if agent.knowledge and re.search(
        r"gioi thieu|thong tin|chuc nang|ban la|la gi|co the lam|"
        r"dung de|lam gi|mo ta|vai tro|linh vuc|nghien cuu|ho so|chuyen mon|"
        r"ten gi|ten cua|dinh danh|ma cua|ma thiet bi|xin chao|chao ban|huong dan|"
        r"tri thuc|noi dung|dac diem|cong dung",
        q,
    ):
        return "ok", f"{agent.name} ({agent.id}). {agent.knowledge}", None
    return missing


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


def answer_question(body, request, response, stack):
    start = perf_counter()
    db = stack.enter_context(contextmanager(agent_db)(request, response))
    ctx = scope(db, body.room)
    directory = {a.id: a for a in db.scalars(public(ctx).with_for_update(read=True))}
    agent = directory.get(body.agent_id)
    if not agent:
        raise HTTPException(404)
    routed = perf_counter()
    state = None
    refs = references(fold(body.question), directory)
    subject = agent
    if agent.kind == "guide" and refs and len(refs) == 1:
        subject = refs[0]
    if subject.object_id or subject.kind == "room":
        condition = (
            CurrentState.object_id == subject.object_id
            if subject.object_id
            else CurrentState.target_room_id == ctx.room_id
        )
        row = db.scalar(
            visible_states(ctx.room_id)
            .where(
                condition,
                CurrentState.state_type
                == {"room": "room_schedule", "exhibit": "exhibit_info"}.get(
                    subject.kind, "equipment_status"
                ),
            )
            .order_by(CurrentState.committed_at.desc())
            .limit(1)
        )
        if row:
            state = public_state(row)
    fetched = perf_counter()
    status, answer, target = resolve(agent, body.question, directory, state and state["value"])
    profile = status == "ok" and answer == f"{agent.name} ({agent.id}). {agent.knowledge}"
    provider_status = "structured"
    if profile:
        config = request.app.state.admin_config
        selector = None
        if config.agent_local_port and config.agent_local_model:
            selector = LocalSelector(config.agent_local_port, config.agent_local_model)
            # Release database locks and the pool slot for the duration of inference.
            stack.close()
        passage, provider_status = rank_passage(agent.knowledge, body.question, selector)
        if selector:
            db = stack.enter_context(contextmanager(agent_db)(request, response))
            refreshed = scope(db, body.room)
            if (refreshed.room_id, refreshed.package_revision) != (
                ctx.room_id,
                ctx.package_revision,
            ):
                raise HTTPException(409)
            live = db.scalar(
                public(refreshed).where(Agent.id == agent.id).with_for_update(read=True)
            )
            if not live or live.version != agent.version:
                raise HTTPException(409)
        answer = f"{agent.name} ({agent.id}). {passage}"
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
    source = agent.source
    if state and status == "ok" and not target and not profile:
        source = f"{state['state_type']} v{state['version']} · {state['committed_at']}"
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
