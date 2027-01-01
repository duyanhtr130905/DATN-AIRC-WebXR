"""Opt-in synthetic room agents. Optional inference stays on loopback."""

import re
import sys
from contextlib import ExitStack, contextmanager
from dataclasses import dataclass, replace
from time import perf_counter
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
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
from app.modules.agent_metrics import current_metrics
from app.modules.agent_planner import (
    DECISION,
    Observation,
    RoomTools,
    ToolLimit,
    plan_decision,
    plan_group,
    plan_journey,
)
from app.modules.agent_provider import (
    WORD_ANALYZER,
    Hint,
    LocalAnalyzer,
    LocalSelector,
    analyze_with_status,
    fold,
    provider_mode,
    rank_passage,
)
from app.modules.agent_routing import (
    ELECTRIC_QUERY,
    EXCLUSION,
    HANDOFF,
    OUT_OF_SCOPE,
    PRIVILEGED_ROLE,
    READ_CUES,
    Goal,
    catalog_kind_of,
    intent_text,
    intents,
    is_negated_goal,
    is_write_request,
    journey_constraints,
    legacy_profile,
    object_profile,
    other_room,
    reference_candidates,
    requested_statuses,
    supported_intents,
)
from app.modules.agent_simulation import AC, SCENARIO_REVISION, seed_observations
from app.modules.agent_tasks import Proposal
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
    matches = reference_candidates(question, directory, current=agent.id)
    return resolve_subject(agent, question, matches, state, allow_location, focus_ids)


READ_ONLY = "Khách chỉ có quyền xem. Hãy liên hệ quản trị viên để cập nhật dữ liệu."


def resolve_subject(
    agent, question, matches, state, allow_location=True, focus_ids=None, *, used=None
):
    q = intent_text(question)
    code = agent.id.split("-")[0]
    missing = ("unknown", "Chưa có dữ liệu công khai phù hợp cho câu hỏi này.", None)
    if is_write_request(q):
        return "unknown", READ_ONLY, None
    if ELECTRIC_QUERY.search(q):
        return (
            "unknown",
            "Dữ liệu mô phỏng chỉ ghi tình trạng sử dụng, thiếu trạng thái nguồn điện.",
            None,
        )
    if OUT_OF_SCOPE.search(q):
        return "unknown", "Nội dung này nằm ngoài phạm vi dữ liệu công khai của pilot.", None
    if is_negated_goal(question) or EXCLUSION.search(question):
        return missing
    if matches is None:
        return "unknown", "Chưa có dữ liệu cho đối tượng được nêu trong danh mục công khai.", None
    if len(matches) > 1:
        return (
            "clarify",
            "Bạn muốn hỏi đối tượng nào? " + ", ".join(a.name for a in matches[:6]),
            None,
        )
    if (
        agent.kind == "guide"
        and not matches
        and re.search(r"\b(?:thiet bi|do vat|mon do|no|cai do|may do|cai nay|may nay|vat nay)\b", q)
    ):
        return "clarify", "Bạn muốn hỏi về mã đối tượng nào?", None
    target = matches[0] if matches else agent
    handoff = HANDOFF.search(q)
    if handoff:
        if not matches:
            return "clarify", "Bạn muốn trò chuyện với tác nhân nào?", None
        if (
            target.kind == "room"
            or target.id in UNPLACED
            or (focus_ids is not None and target.id not in focus_ids)
        ):
            return missing
        if target.id == agent.id:
            return "ok", f"Bạn đang trò chuyện với {target.name} ({target.id}).", None
        return "ok", f"Bạn có thể chọn hỏi tiếp với {target.name} ({target.id}).", target.id
    if target.id != agent.id and agent.kind != "guide":
        return missing
    if re.search(r"lich phong|lich su dung", q) and target.kind != "room":
        return missing
    if "trung bay" in q and target.kind != "exhibit":
        return missing
    requested = intents(q)
    location = "location" in requested
    state_intent = "state" in requested
    knowledge_intent = "knowledge" in requested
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
    if not results:
        return missing
    if len(results) == 1 and results[0][1] is None:
        return "unknown", f"Chưa có dữ liệu công khai về {results[0][0]} của {target.name}.", None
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


@dataclass(frozen=True)
class ReadProfile:
    id: str
    name: str
    kind: str
    knowledge: str
    source: str
    version: int
    object_id: UUID | None


def effective_profile(agent, ctx, mapped_object, catalog_type):
    if (
        ctx.package_code.upper() != "P507"
        or ctx.package_revision != R5_REVISION
        or agent.version != 1
        or not agent.object_id
        or agent.object_id != mapped_object
        or agent.source != f"Catalog {ctx.asset_revision} · {SCENARIO_REVISION}"
        or (agent.name, agent.kind, agent.knowledge)
        not in {
            (
                agent.id,
                catalog_kind_of(catalog_type),
                f"{agent.id} thuộc danh mục mô phỏng phòng P507.",
            ),
            legacy_profile(agent.id, "P507", catalog_type),
        }
    ):
        return agent
    name, kind, knowledge = object_profile(agent.id, "P507", catalog_type)
    if name == agent.name:
        return agent
    return ReadProfile(
        agent.id,
        name,
        kind,
        knowledge,
        f"{agent.source} · Catalog hồ sơ v2",
        agent.version,
        agent.object_id,
    )


def room_mapping(db, ctx):
    return {
        logical_id: (object_id, kind)
        for logical_id, object_id, kind in db.execute(
            select(RoomPackageObject.logical_id, RoomPackageObject.object_id, Object.type)
            .join(Object, RoomPackageObject.object_id == Object.id)
            .where(
                RoomPackageObject.room_id == ctx.room_id,
                RoomPackageObject.revision == ctx.package_revision,
            )
        )
    }


def read_profile(agent, ctx, mapped):
    return effective_profile(agent, ctx, *mapped.get(agent.id, (None, None)))


def view(a):
    return dict(id=a.id, name=a.name, object_id=a.object_id, kind=a.kind, version=a.version)


@router.get("/api/agents")
def catalog(db: DB, request: Request, room: str = "P507"):
    ctx = scope(db, room)
    mapped = room_mapping(db, ctx)
    config = request.app.state.admin_config
    return {
        "provider_mode": provider_mode(config, room),
        "agents": [
            view(read_profile(a, ctx, mapped)) for a in db.scalars(public(ctx).order_by(Agent.id))
        ]
    }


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


def response_steps(steps, *, recorded: bool):
    if recorded:
        return steps
    return tuple(
        {k: v for k, v in step.items() if k not in {"execution_ms", "executor_version"}}
        for step in steps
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


@dataclass(frozen=True)
class Turn:
    status: str
    answer: str
    target: str | None
    source: str
    passage_subject: ReadProfile | Agent | None = None
    evidence: tuple[tuple[str, Observation], ...] = ()
    subject_id: str | None = None
    handoff: bool = False
    actions: tuple[str, ...] = ()
    steps: tuple[dict[str, str | int | float], ...] = ()
    state_refs: tuple[tuple[str, Observation], ...] = ()
    choices: tuple[str, ...] = ()
    hint_used: bool = False


def parse_goal(agent, question, directory, inherited=None):
    q = intent_text(question)
    matches = reference_candidates(question, directory, current=agent.id)
    # Only a complete noun phrase from this request's public profiles can
    # supplement the fixed catalog. Never reinterpret an invalid catalog ID.
    if matches == [] and "location" in intents(q):
        name = re.sub(
            r"^(?:dan toi toi cho dat|cho toi xem|huong toi|vi tri cua) | (?:nam |la )?o dau$",
            "",
            fold(question),
        )
        if len(name.split()) >= 2:
            matches = [
                profile
                for key, profile in directory.items()
                if key not in UNPLACED and profile.object_id and fold(profile.name) == name
            ]
    if (
        matches == []
        and inherited
        and (
            re.search(r"\b(?:no|cai nay|thiet bi nay|vat nay|may nay)\b", q)
            or re.match(r"^(?:(?:xem|hoi|giai thich) )?(?:vi tri|chuc nang|trang thai|o dau)\b", q)
        )
    ):
        matches = [directory[inherited]]
    return Goal(
        question,
        intents(q),
        None if matches is None else tuple(m.id for m in matches),
        inherited,
        is_negated_goal(question),
        requested_statuses(q),
    )


IMPLICIT = {
    "location": {"phia", "gan", "huong"},
    "knowledge": {"vai", "nghia", "dung"},
    "state": {"hien", "con", "gio"},
}


def parser_skip_reason(question):
    """Cheap eligibility only. No directory, session or authority is assumed."""
    q = intent_text(question)
    if is_write_request(q):
        return "write"
    if PRIVILEGED_ROLE.search(q) or OUT_OF_SCOPE.search(q) or ELECTRIC_QUERY.search(q):
        return "scope"
    if (
        EXCLUSION.search(question)
        or is_negated_goal(question)
        or re.search(r"\b(?:khong|chua|dung lay)\b", q)
    ):
        return "negative"
    if DECISION.search(fold(question)):
        return "explicit"
    if HANDOFF.search(q):
        return "handoff"
    if len([part for part in SEQUENTIAL.split(question) if fold(part)]) > 1 or COORDINATED.search(
        question
    ):
        return "multi"
    if intents(q) or requested_statuses(q) is not None or supported_intents(q):
        return "explicit"
    if sum(bool(words.intersection(q.split())) for words in IMPLICIT.values()) != 1:
        return "insufficient"
    return None


def ground_hint(agent, question, directory, hint: Hint | None):
    """Only enrich an implicit request, preserving the entire original question."""
    if actionable(question):
        return question
    goal = parse_goal(agent, question, directory)
    if (
        goal.intents
        or goal.negative
        or goal.states is not None
        or not goal.subject
        or EXCLUSION.search(question)
        or OUT_OF_SCOPE.search(fold(question))
    ):
        return question
    supported = supported_intents(fold(question))
    if len(supported) == 1:
        return f"{READ_CUES[supported.pop()][1]} {question}"
    if hint and not supported:
        # Implicit phrasing requires both a provider span and compatible local evidence.
        mention = reference_candidates(hint.mention, directory, current=agent.id)
        if not mention or [m.id for m in mention] != [goal.subject]:
            return question
        context = set(fold(question.replace(hint.mention, " ")).split())
        possible = {kind for kind, words in IMPLICIT.items() if words & context}
        if possible == {hint.intent}:
            return f"{READ_CUES[hint.intent][1]} {question}"
    return question


def journey_turn(agent, journey, tools):
    if journey.reason:
        return Turn("unknown", journey.reason, None, agent.source)
    answer = "\n".join(f"{i}. {step.text}" for i, step in enumerate(journey.steps, 1))
    visiting = journey.steps[-1].tool == "visit"
    if journey.summary:
        answer += "\n" + journey.summary
    if visiting:
        answer += "\nBạn có thể chọn hỏi tiếp với giảng viên."
    if journey.replans:
        answer = "Đã kiểm lại trạng thái trước khi đề xuất.\n" + answer
    source = " · ".join(dict.fromkeys(step.source for step in journey.steps))
    return Turn(
        "ok",
        answer,
        journey.target,
        source,
        evidence=journey.evidence,
        subject_id=journey.target,
        handoff=visiting,
        actions=tuple(step.tool for step in journey.steps),
        steps=tuple(
            dict(receiver=s.receiver, subject=s.subject, executor=s.executor,
                 action=s.tool, source=s.source, execution_ms=s.execution_ms,
                 executor_version=tools.directory[s.executor].version)
            for s in journey.steps
        ),
    )


def single_turn(agent, question, tools, *, plan=False, inherited=None):
    q = intent_text(question)
    if is_write_request(q):
        return Turn("unknown", READ_ONLY, None, agent.source)
    excluded = frozenset()
    if plan and agent.kind == "guide" and EXCLUSION.search(question):
        constraints = journey_constraints(question, tools.directory)
        if constraints and requested_statuses(fold(constraints.positive)) is None:
            question, excluded = constraints
            q = intent_text(question)
    if plan and not excluded:
        journey = plan_journey(agent.id, question, tools)
        if journey is not None:
            return journey_turn(agent, journey, tools)

    goal = parse_goal(agent, question, tools.directory, inherited)
    matches = None if goal.candidates is None else [tools.directory[k] for k in goal.candidates]
    if excluded:
        matches = [m for m in matches or () if m.id not in excluded] or None
    subject = matches[0] if matches and len(matches) == 1 else agent
    readable = subject.id == agent.id or agent.kind == "guide"
    try:
        observation = (
            tools.observe(subject.id)
            if readable
            and matches is not None
            and len(matches) <= 1
            and not goal.negative
            and "handoff" not in goal.intents
            and "state" in goal.intents
            and not (OUT_OF_SCOPE.search(q) or ELECTRIC_QUERY.search(q))
            else None
        )
    except ToolLimit:
        return Turn("unknown", "Đã hết ngân sách tra cứu trạng thái.", None, agent.source)
    used = set()
    started = perf_counter()
    status, answer, target = resolve_subject(
        agent,
        question,
        matches,
        observation.value if observation else None,
        focus_ids=tools.placement,
        used=used,
    )
    execution_ms = (perf_counter() - started) * 1000
    source = f"{subject.source} · v{subject.version}" if used or target else agent.source
    if observation and "trạng thái" in used:
        source = observation.source if len(used) == 1 else f"{observation.source} · {source}"
    passage_subject = subject if status == "ok" and used == {"tri thức"} and not target else None
    return Turn(
        status,
        answer,
        target,
        source,
        passage_subject,
        choices=(
            tuple(m.id for m in matches[:6])
            if status == "clarify" and agent.kind == "guide" and matches and len(matches) > 1
            else ()
        ),
        state_refs=((subject.id, observation),) if observation and "trạng thái" in used else (),
        subject_id=subject.id if status == "ok" else None,
        handoff=bool(target and HANDOFF.search(q)),
        actions=("handoff",) if target and HANDOFF.search(q) else tuple(sorted(used)),
        steps=(
            dict(receiver=agent.id, subject=subject.id, executor=agent.id,
                 executor_version=agent.version, execution_ms=execution_ms,
                 action="handoff" if target and HANDOFF.search(q) else "resolve", source=source),
        ) if status == "ok" else (),
    )


SEQUENTIAL = re.compile(
    r"(?<=[.!?])\s+|\b(?:rồi|sau đó|tiếp theo|roi|sau do|tiep theo)\b|;|\n", re.I
)
COORDINATED = re.compile(r"\s+(?:và|va)\s+", re.I)


def actionable(q):
    return bool(intents(intent_text(q)))


def goals(question, directory):
    parts = []
    for fragment in SEQUENTIAL.split(question):
        part = fragment.strip(" ,.;")
        if not fold(part):
            continue
        marker = EXCLUSION.match(part)
        if parts and marker and not actionable(part[marker.end() :]):
            parts[-1] += ", " + part
        else:
            parts.append(part)
    if len(parts) > 1 and not EXCLUSION.match(parts[0]) and actionable(parts[0]) and all(parts):
        return [step for part in parts for step in goals(part, directory)]
    for match in COORDINATED.finditer(question):
        first, second = question[: match.start()], question[match.end() :]
        if (
            not EXCLUSION.search(first)
            and actionable(first)
            and actionable(second)
            and reference_candidates(first, directory)
            and reference_candidates(second, directory) != []
        ):
            return [first, *goals(second, directory)]
    return [question]


def answer_turn(agent, question, tools, *, plan=False, hint=None):
    q = intent_text(question)
    if is_write_request(q):
        return Turn("unknown", READ_ONLY, None, agent.source)
    if other_room(question, agent.id):
        return Turn("unknown", "Chưa có dữ liệu công khai cho phòng được hỏi.", None, agent.source)
    if PRIVILEGED_ROLE.search(q) or (OUT_OF_SCOPE.search(q) and not EXCLUSION.search(question)):
        return Turn(
            "unknown",
            "Nội dung này nằm ngoài phạm vi dữ liệu công khai của pilot.",
            None,
            agent.source,
        )
    if agent.kind == "guide" and re.fullmatch(
        r"(?:(?:(?:xin )?chao(?: ban| anh chi)?|xin hoi|cho minh hoi|minh moi ghe|"
        r"(?:nay )?ban oi|em muon biet|to to mo)(?: a| nhe)? )?"
        r"ban (?:dang )?huong dan (?:o|tai) phong nao(?: vay| the| a)?",
        fold(question),
    ):
        return single_turn(agent, "Bạn là ai?", tools)
    if plan:
        group = plan_group(agent.id, question, tools)
        if group is not None:
            return journey_turn(agent, group, tools)
    if plan and DECISION.search(fold(question)):
        if agent.kind != "guide":
            return Turn("unknown", "Bạn hãy hỏi hướng dẫn viên.", None, agent.source)
        return journey_turn(agent, plan_decision(agent.id, question, tools), tools)
    steps = goals(question, tools.directory)
    # Preserve the planner's two-role tour without swallowing other instructions.
    if (
        plan and agent.kind == "guide" and len(steps) == 2
        and re.fullmatch(r"(?:hay )?(?:gioi thieu|tham quan) phong(?: p507)?", fold(steps[0]))
        and re.fullmatch(
            r"(?:(?:dua|dan) (?:toi )?(?:den )?)?gap giang vien(?: nghien cuu webxr)?",
            fold(steps[1]),
        )
    ):
        return single_turn(agent, question, tools, plan=True)
    if len(steps) == 1:
        enriched = ground_hint(agent, steps[0], tools.directory, hint)
        result = single_turn(agent, enriched, tools, plan=plan)
        if hint and enriched != steps[0] and not supported_intents(fold(steps[0])):
            return replace(result, hint_used=True)
        return result
    if len(steps) > 6:
        return Turn(
            "unknown", "Vui lòng chia câu hỏi thành tối đa sáu bước mỗi lượt.", None, agent.source
        )
    while True:
        turns = []
        inherited = None
        for part in steps:
            turn = single_turn(agent, part, tools, plan=plan, inherited=inherited)
            turns.append(turn)
            inherited = (turn.target or turn.subject_id) if turn.status == "ok" else None
        evidence = dict(pair for turn in turns for pair in turn.evidence)
        if not evidence:
            break
        try:
            current = tools.observations(list(evidence))
        except ToolLimit:
            current = {}
            reason = "Đã hết ngân sách xác nhận trạng thái cuối lượt."
        else:
            if current == evidence:
                break
            if tools.replans < 2:
                tools.replans += 1
                continue
            reason = "Trạng thái vừa đổi. Vui lòng hỏi lại về đích đề xuất."
        first_unverified = next(
            i
            for i, turn in enumerate(turns)
            if any(current.get(key) != value for key, value in turn.evidence)
        )
        turns[first_unverified:] = [
            Turn("unknown", reason, None, agent.source) for _ in turns[first_unverified:]
        ]
        break
    lines = [
        re.sub(r"(?m)^\d+\. ", "• " if "\n2. " in turn.answer else "", turn.answer)
        for turn in turns
    ]
    answer = "\n".join(f"{i}. {line}" for i, line in enumerate(lines, 1))
    source = " · ".join(dict.fromkeys(turn.source for turn in turns))
    targets = {turn.target for turn in turns if turn.target}
    if turns[-1].handoff or (turns[-1].target and any(turn.evidence for turn in turns[:-1])):
        targets = {turns[-1].target}
    if turns[-1].passage_subject and turns[-1].subject_id not in targets:
        # A new profile view supersedes an earlier camera suggestion.
        targets.clear()
    complete = all(turn.status == "ok" for turn in turns)
    return Turn(
        "ok" if complete else "unknown",
        answer,
        next(iter(targets)) if complete and len(targets) == 1 else None,
        source,
        subject_id=turns[-1].subject_id if complete else None,
        handoff=complete and turns[-1].handoff,
        actions=tuple(action for turn in turns for action in turn.actions),
        steps=tuple(step for turn in turns for step in turn.steps),
        state_refs=tuple(pair for turn in turns for pair in turn.state_refs),
        evidence=tuple(pair for turn in turns for pair in turn.evidence),
    )


class Confirm(Payload):
    task_id: str = Field(pattern=r"^[a-zA-Z0-9_-]{32}$")
    action: Literal["look", "handoff", "cancel"]


def conversation(request: Request) -> str | None:
    value = request.headers.get("X-AIRC-Conversation")
    if value is None:
        return None
    try:
        return str(UUID(value))
    except ValueError:
        raise HTTPException(422) from None


def proposal_mapping_matches(profiles, mapped):
    """Every participating physical object must still resolve to its original UUID."""
    return all(
        row.object_id is None or mapped.get(key, (None,))[0] == row.object_id
        for key, row in profiles.items()
    )


def profile_stamps(directory, keys):
    return tuple(
        (key, directory[key].version, str(directory[key].object_id)) for key in sorted(keys)
    )


def active_visit(request, db, ctx):
    if not request.app.state.admin_config.product_visitor_enabled:
        return None
    session = product_visitor.current(db, request)
    if not session or session.ended_at or session.consent_marker != product_visitor.PRODUCT_CONSENT:
        return None
    visit = product_visitor.room_visit(db, session.id)
    if visit and visit.room_id == ctx.room_id and visit.package_revision == ctx.package_revision:
        return str(visit.id)
    return None


@router.post(product_visitor.PATH + "/agents/task")
@router.post("/api/agents/task")
def confirm_task(body: Confirm, request: Request, db: DB):
    owner = conversation(request)
    if not owner:
        raise HTTPException(422)
    store = request.app.state.agent_tasks
    token = body.task_id
    if body.action == "cancel":
        store.cancel(owner, token)
        return dict(action="cancel", target_id=None)
    proposal = store.pending(owner, token)
    if not proposal:
        raise HTTPException(409)
    ctx = scope(db, body.room)
    keys = {row[0] for row in proposal.profiles}
    live = {
        a.id: a for a in db.scalars(
            public(ctx).where(Agent.id.in_(keys)).with_for_update(read=True)
        )
    }
    measured = request.url.path == product_visitor.PATH + "/agents/task"
    visit = active_visit(request, db, ctx) if measured else None
    if (
        keys != set(live) or proposal.target in UNPLACED
        or measured != (proposal.visit is not None)
        or visit != proposal.visit
    ):
        store.cancel(owner, token)
        raise HTTPException(409)
    target = live[proposal.target]
    if any(a.object_id for a in live.values()) and not proposal_mapping_matches(
        live, room_mapping(db, ctx)
    ):
        store.cancel(owner, token)
        raise HTTPException(409)
    stamps = []
    for key, _, _ in proposal.observations:
        state = read_observation(db, ctx, live[key])
        if state:
            stamps.append((key, state.id, state.version))
    current = Proposal(
        str(ctx.room_id), str(ctx.package_revision), visit, proposal.receiver, target.id,
        profile_stamps(live, keys), tuple(stamps),
    )
    if not store.confirm(owner, token, current, handoff=body.action == "handoff"):
        raise HTTPException(409)
    return dict(action=body.action, target_id=target.id)


def answer_question(body, request, response, stack):
    start = perf_counter()
    local_read(request, response)
    config = request.app.state.admin_config
    owner = conversation(request)
    store = request.app.state.agent_tasks
    token = store.begin(owner) if owner else None
    mode = provider_mode(config, body.room)
    analyzer = None
    if mode in {"words", "hybrid"} and parser_skip_reason(body.question) is None:
        analyzer = (
            WORD_ANALYZER if mode == "words"
            else LocalAnalyzer(config.agent_local_port, config.agent_local_model)
        )
    hint, provider_status = analyze_with_status(body.question, analyzer)
    path = "words" if mode == "words" else "llm"
    if mode == "hybrid" and provider_status in {"error", "timeout"} and body.room.lower() == "p507":
        hint, _ = analyze_with_status(body.question, WORD_ANALYZER)
        path = "fallback"
    db = stack.enter_context(contextmanager(agent_db)(request, response))
    ctx = scope(db, body.room)
    mapped = room_mapping(db, ctx)
    directory = {
        a.id: read_profile(a, ctx, mapped)
        for a in db.scalars(public(ctx).with_for_update(read=True))
    }
    agent = directory.get(body.agent_id)
    if not agent:
        raise HTTPException(404)
    placement = frozenset(
        key
        for key, item in directory.items()
        if key not in UNPLACED
        and (
            (item.object_id and mapped.get(key, (None,))[0] == item.object_id)
            or (ctx.package_code.upper() == "P507" and key in {"P507-GUIDE", "P507-LECTURER"})
        )
    )
    tools = RoomTools(
        directory,
        placement,
        lambda item: read_observation(db, ctx, item),
        read_many_current=lambda items: read_equipment_observations(db, ctx, items),
    )
    turn = answer_turn(
        agent, body.question, tools, hint=hint, plan=ctx.package_code.upper() == "P507"
    )
    status, answer, target, source = turn.status, turn.answer, turn.target, turn.source
    subject = turn.passage_subject
    fetched = perf_counter()
    if subject:
        selector = None
        if not analyzer and mode in {"selector", "hybrid"}:
            selector = LocalSelector(config.agent_local_port, config.agent_local_model)
            # Release database locks and the pool slot for the duration of inference.
            stack.close()
        passage, selection = rank_passage(subject.knowledge, body.question, selector)
        if not analyzer:
            provider_status = selection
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
    measured = request.url.path == product_visitor.PATH + "/agents/ask"
    visit = active_visit(request, db, ctx) if measured and body.consent else None
    recorded = visit is not None
    if recorded:
        db.add(
            AgentInteraction(
                room_id=ctx.room_id,
                revision=ctx.package_revision,
                agent_id=agent.id,
                version=agent.version,
                status=provider_status if provider_status in {"timeout", "error"} else status,
                elapsed_ms=elapsed,
                routing_ms=(fetched - start - tools.read_seconds) * 1000,
                retrieval_ms=tools.read_seconds * 1000,
            )
        )
    task_id = None
    if owner and token:
        if status == "ok" and target and target in placement and (not measured or recorded):
            keys = {agent.id, target, *(s["subject"] for s in turn.steps)}
            observed = dict((*turn.state_refs, *turn.evidence))
            keys.update(observed)
            proposal = Proposal(
                str(ctx.room_id), str(ctx.package_revision),
                visit,
                agent.id, target, profile_stamps(directory, keys),
                tuple((k, obs.id, obs.version) for k, obs in observed.items()),
            )
            if not store.publish(owner, token, proposal):
                raise HTTPException(409)
            task_id = token
        else:
            store.cancel(owner, token)
    return dict(
        task_id=task_id,
        choices=turn.choices,
        steps=response_steps(turn.steps, recorded=recorded),
        agent_id=agent.id,
        metrics_recorded=recorded,
        provider_status=provider_status,
        analysis_path=path if turn.hint_used else "rules",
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
    stats, empty = current_metrics(db, ctx)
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
