"""Bounded read-only orchestration over a single verified room revision."""

import re
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from time import monotonic, perf_counter
from typing import Literal, Protocol
from uuid import UUID

from app.modules.agent_provider import fold
from app.modules.agent_routing import (
    EXCLUSION,
    SEARCH_GOAL,
    STATE_LABELS,
    family_of,
    is_negated_goal,
    is_write_request,
    journey_constraints,
    reference_candidates,
    requested_statuses,
)
from app.modules.agent_simulation import PreferenceMemory, Topic
from app.modules.p507 import UNPLACED


class Profile(Protocol):
    id: str
    name: str
    kind: str
    source: str
    knowledge: str
    version: int
    object_id: UUID | None


@dataclass(frozen=True)
class Observation:
    id: str
    state_type: str
    version: int
    value: Mapping[str, str]
    committed_at: str

    @property
    def source(self) -> str:
        return f"{self.state_type} v{self.version} · {self.committed_at}"


@dataclass(frozen=True)
class Step:
    receiver: str
    subject: str
    executor: str
    tool: Literal["knowledge", "visit", "equipment_status"]
    text: str
    source: str
    target: str | None = None
    execution_ms: float = field(default=0.0, compare=False)


@dataclass(frozen=True)
class Journey:
    steps: tuple[Step, ...] = ()
    replans: int = 0
    reason: str | None = None
    evidence: tuple[tuple[str, Observation], ...] = ()
    summary: str = ""

    @property
    def target(self) -> str | None:
        return next((step.target for step in self.steps if step.target), None)


class ToolLimit(Exception):
    pass


@dataclass
class RoomTools:
    directory: Mapping[str, Profile]
    placement: frozenset[str]
    read_current: Callable[[Profile], Observation | None]
    clock: Callable[[], float] = monotonic
    read_many_current: Callable[[tuple[Profile, ...]], Mapping[str, Observation]] | None = None
    calls: int = field(default=0, init=False)
    replans: int = field(default=0, init=False)
    deadline: float = field(init=False)
    read_seconds: float = field(default=0.0, init=False)

    def __post_init__(self):
        self.deadline = self.clock() + 2.0

    def check(self):
        if self.clock() >= self.deadline:
            raise ToolLimit

    def _take(self):
        self.check()
        if self.calls >= 30:
            raise ToolLimit
        self.calls += 1

    def candidates(
        self, matches: list[Profile], families: frozenset[str], excluded: frozenset[str]
    ) -> list[str]:
        self._take()
        rows = matches or self.directory.values()
        keys = [
            row.id
            for row in rows
            if family_of(row.id) in families
            and row.id not in excluded
            and row.kind == "equipment"
            and row.object_id
            and row.id in self.placement
            and not row.id.endswith("-MOUNT")
        ]
        return sorted(keys, key=lambda key: (key.rsplit("-", 1)[-1], key))

    def observe(self, key: str) -> Observation | None:
        self._take()
        profile = self.directory.get(key)
        start = perf_counter()
        row = self.read_current(profile) if profile else None
        self.read_seconds += perf_counter() - start
        self.check()
        return row

    def observations(self, keys: list[str]) -> dict[str, Observation]:
        if self.read_many_current is None:
            return {key: state for key in keys if (state := self.observe(key)) is not None}
        self._take()
        start = perf_counter()
        rows = self.read_many_current(tuple(self.directory[key] for key in keys))
        self.read_seconds += perf_counter() - start
        self.check()
        return {key: rows[key] for key in keys if key in rows}

    def knowledge(self, receiver: str, key: str, *, visit: bool = False) -> Step | None:
        start = perf_counter()
        self._take()
        profile = self.directory.get(key)
        role = "human" if visit else "room"
        if (
            not profile
            or profile.kind != role
            or not profile.knowledge
            or (visit and key not in self.placement)
        ):
            return None
        return Step(
            receiver,
            key,
            key,
            "visit" if visit else "knowledge",
            f"{profile.name}: {profile.knowledge[:500]}",
            f"{profile.source} · v{profile.version}",
            key if visit else None,
            (perf_counter() - start) * 1000,
        )

    def recommendation(self, receiver: str, key: str, evidence: Observation) -> Step | None:
        start = perf_counter()
        self._take()
        profile = self.directory.get(key)
        if (
            not profile
            or profile.kind != "equipment"
            or key not in self.placement
            or key in UNPLACED
            or not profile.knowledge
        ):
            return None
        return Step(
            receiver,
            key,
            key,
            "equipment_status",
            f"{profile.name} ({key}) · {STATE_LABELS[evidence.value['status']]} · "
            f"{profile.knowledge[:500]}",
            f"{evidence.source} · {profile.source} v{profile.version}",
            key,
            (perf_counter() - start) * 1000,
        )


DECISION = re.compile(r"\b(?:so sanh|thay the)\b")
_COMPARE = re.compile(
    r"(?:hay |giup toi )?so sanh (?:trang thai )?(.+?) (?:va|voi) (.+)"
)
_REPLACE = re.compile(
    r"(?:hay |can |(?:toi|minh|em) can |giup (?:to|toi|minh|em) )?"
    r"(?:(?:tim|goi y|de xuat|tu van|chon) (?:mot )?(?:thiet bi |may )?|"
    r"mot thiet bi |may nao )"
    r"thay the (?:cho )?(.+)"
)


def _device(text: str, tools: RoomTools) -> str | None:
    code = re.sub(r"^(?:may lanh|dieu hoa|a c) ", "ac ", text.removeprefix("p507 "))
    spoken = re.fullmatch(r"ac (?:so )?([0-9]{1,2})", code)
    if spoken:
        code = "ac " + spoken[1].zfill(2)
    key = "P507-" + code.replace(" ", "-").upper()
    row = tools.directory.get(key)
    if (
        row and row.kind == "equipment" and row.object_id and key in tools.placement
        and key not in UNPLACED and not key.endswith("-MOUNT")
    ):
        return key
    return None


def _status(state: Observation | None) -> str | None:
    if (
        state and state.state_type == "equipment_status"
        and isinstance(state.value, Mapping)
        and type(state.version) is int and state.version > 0
        and isinstance(state.committed_at, str) and state.committed_at.strip()
    ):
        value = state.value.get("status")
        if isinstance(value, str) and value in STATE_LABELS:
            return value
    return None


def _decision_snapshot(
    receiver: str, keys: list[str], replacing: bool, rows: Mapping[str, Observation]
) -> Journey:
    origin = keys[0]
    status = _status(rows.get(origin))
    if not status or (not replacing and not _status(rows.get(keys[1]))):
        return Journey(reason="Thiếu trạng thái công khai để đối chiếu hai thiết bị.")
    selected = None
    compared = [origin]
    if replacing:
        if status == "available":
            summary = "Máy đang sẵn sàng nên chưa cần đề xuất máy thay thế."
        else:
            selected = next(
                (k for k in keys[1:] if _status(rows.get(k)) == "available"), None
            )
            if selected:
                compared.append(selected)
                summary = f"Có thể xem {selected}, thiết bị cùng loại đang sẵn sàng."
            elif any(not _status(rows.get(k)) for k in keys[1:]):
                summary = "Chưa đủ dữ liệu để xác nhận máy thay thế."
            else:
                summary = "Chưa tìm thấy máy cùng loại sẵn sàng trong danh mục công khai."
    else:
        compared.append(keys[1])
        ready = [k for k in compared if _status(rows[k]) == "available"]
        if len(ready) == 1:
            selected = ready[0]
            summary = f"Chỉ {selected} được ghi nhận sẵn sàng."
        elif ready:
            summary = "Cả hai đều sẵn sàng. Bạn muốn xem máy nào?"
        else:
            summary = "Cả hai đều chưa sẵn sàng."

    steps = []
    for key in compared:
        start = perf_counter()
        row = rows[key]
        steps.append(Step(
            receiver, key, key, "equipment_status",
            f"{key} · {STATE_LABELS[row.value['status']]}",
            row.source, key if key == selected else None, (perf_counter() - start) * 1000,
        ))
    return Journey(
        tuple(steps), evidence=tuple((k, rows[k]) for k in compared), summary=summary
    )


def plan_decision(receiver: str, question: str, tools: RoomTools) -> Journey:
    """Exact, read-only requests. Never expand an unresolved code to an entire family."""
    q = fold(question)
    # Strip only a trailing local scope. A foreign or compound scope
    # must never be silently discarded by the decision parser.
    q = re.sub(r" (?:o|tai|trong) (?:phong )?p ?507$", "", q)
    q = re.sub(r"^(?:xin |nho |vui long |ban hay |cho minh |de nghi )(?=tim |goi y )", "", q)
    pair = _COMPARE.fullmatch(q)
    replacement = _REPLACE.fullmatch(q)
    invalid = Journey(reason=(
        "Hãy hỏi hướng dẫn viên với hai mã cùng loại để so sánh "
        "hoặc một mã để tìm thiết bị thay thế."
    ))
    if receiver != "P507-GUIDE" or is_write_request(q):
        return invalid
    request = pair or replacement
    if request:
        names = request.groups()
    elif re.fullmatch(
        r"(?:hay )?so sanh (?:ca )?(?:hai|2) (?:may lanh|dieu hoa)(?: may nao dung duoc)?", q
    ):
        names = tuple(sorted(
            fold(k) for k, profile in tools.directory.items()
            if re.fullmatch(r"P507-AC-[0-9]{2}", k) and profile.kind == "equipment"
        ))
        if len(names) != 2:
            return invalid
    else:
        return invalid
    keys = []
    for name in names:
        key = _device(name, tools)
        if key is None:
            return invalid
        keys.append(key)
    family = family_of(keys[0])
    devices = tools.directory
    if not replacement and (
        family_of(keys[1]) != family
        or devices[keys[0]].object_id == devices[keys[1]].object_id
    ):
        return invalid
    try:
        if replacement:
            others = tools.candidates([], frozenset({family}), frozenset(keys))
            keys.extend(
                k for k in others if k.startswith("P507-") and k not in UNPLACED
                and devices[k].object_id != devices[keys[0]].object_id
            )
        while True:
            rows = tools.observations(keys)
            decision = _decision_snapshot(receiver, keys, bool(replacement), rows)
            if decision.reason:
                return decision
            if tools.observations(keys) == rows:
                return decision
            if tools.replans >= 2:
                return Journey(reason="Trạng thái vừa đổi. Vui lòng hỏi lại.")
            tools.replans += 1
    except ToolLimit:
        return Journey(reason="Đã hết ngân sách kiểm tra. Vui lòng hỏi lại.")


LEARNING = frozenset({"COMPUTER", "PROJECTOR", "DISPLAY", "TV", "CAMERA"})


def plan_group(receiver: str, question: str, tools: RoomTools) -> Journey | None:
    q = fold(question)
    if not re.search(r"\b(?:lam viec|hop|thao luan|hoc) nhom\b", q):
        return None
    if receiver != "P507-GUIDE" or is_write_request(q) or is_negated_goal(question):
        return Journey(reason="Hãy hỏi hướng dẫn viên về thiết bị làm việc nhóm.")
    if not re.fullmatch(
        r"(?:(?:toi|minh|em) (?:muon |can )?)?(?:hay |giup toi )?"
        r"(?:tim|goi y|de xuat|can) (?:cho (?:toi|minh|em) )?"
        r"(?:thiet bi|may chieu va (?:dieu hoa|may lanh)) "
        r"(?:(?:de|cho|phuc vu) )?(?:lam viec|hop|thao luan|hoc) nhom"
        r"(?: (?:trong|tai) phong (?:nay|p507))?(?: nhe| a)?", q,
    ):
        return Journey(reason=(
            "Chưa thể xác nhận số chỗ, khoảng cách hoặc điều kiện bổ sung. "
            "Bạn có thể hỏi “Tìm thiết bị làm việc nhóm” tại P507."
        ))
    try:
        families = ("PROJECTOR", "AC")
        keys = [
            key for key in tools.candidates([], frozenset(families), frozenset())
            if key.startswith("P507-") and key not in UNPLACED
        ]
        for attempt in range(3):
            rows = tools.observations(keys)
            steps: list[Step] = []
            evidence: dict[str, Observation] = {}
            for family in families:
                for key in keys:
                    if family_of(key) != family or _status(rows.get(key)) != "available":
                        continue
                    step = tools.recommendation(receiver, key, rows[key])
                    if step:
                        steps.append(step)
                        evidence[key] = rows[key]
                        break
                else:
                    return Journey(reason=(
                        "Chưa xác nhận được cả máy chiếu và điều hòa cùng sẵn sàng tại P507."
                    ))
            objects = {tools.directory[k].object_id for k in evidence}
            if len(objects) != 2 or len({row.id for row in evidence.values()}) != 2:
                return Journey(reason="Cần kiểm tra lại ánh xạ hai thiết bị.")
            if tools.observations(list(evidence)) == evidence:
                return Journey(
                    tuple(steps), replans=attempt, evidence=tuple(evidence.items()),
                    summary="Chưa xác nhận chỗ ngồi, khoảng cách hay lịch sử dụng phòng.",
                )
            if tools.replans >= 2:
                break
            tools.replans += 1
    except ToolLimit:
        return Journey(reason="Đã hết ngân sách kiểm tra. Vui lòng hỏi lại.")
    return Journey(reason="Trạng thái vừa đổi. Vui lòng hỏi lại.")


def plan_journey(
    receiver: str,
    question: str,
    tools: RoomTools,
    *,
    preference: Topic | None = None,
    replan_limit: int = 2,
) -> Journey | None:
    """A request-local policy. None delegates ordinary questions to the resolver."""
    if not receiver.endswith("-GUIDE") or is_write_request(fold(question)):
        return None
    constraints = journey_constraints(question, tools.directory)
    if constraints is None:
        if EXCLUSION.search(question):
            return Journey(
                reason="Không xác định được điều kiện loại trừ hợp lệ. Bạn muốn loại mã nào?"
            )
        return None
    positive, excluded = constraints
    goal = fold(positive)
    if is_negated_goal(positive):
        return None
    if not 0 <= replan_limit <= 2:
        raise ValueError("Unsupported replan budget")
    prefix = receiver.removesuffix("-GUIDE")
    lecture = re.search(r"\b(?:gioi thieu|tham quan) phong\b", goal) and re.search(
        r"\b(?:gap|den|dan)\b.*\bgiang vien\b", goal
    )
    states = requested_statuses(goal)
    search = (
        states is not None
        and SEARCH_GOAL.search(goal)
        and not re.search(r"\bco (?:dang )?[^?]*\bkhong$", goal)
    )
    if search and not states:
        return Journey(reason="Các điều kiện trạng thái mâu thuẫn.")
    if not lecture and not search:
        if excluded:
            return Journey(reason="Chưa xác định được mục tiêu áp dụng điều kiện loại trừ.")
        return None
    selected = reference_candidates(positive, tools.directory)
    if selected is None:
        return Journey(reason="Không có đối tượng công khai phù hợp.")
    try:
        if lecture:
            room = tools.knowledge(receiver, f"{prefix}-ROOM")
            lecturer = tools.knowledge(receiver, f"{prefix}-LECTURER", visit=True)
            if not room or not lecturer or {room.subject, lecturer.subject} & excluded:
                return Journey(reason="Thiếu nguồn giới thiệu hoặc đích giảng viên.")
            return Journey((room, lecturer))
        if selected:
            families = frozenset(family_of(row.id) for row in selected)
        elif re.search(r"\bhoc tap\b", goal):
            families = LEARNING
        elif re.search(r"\bthiet bi\b", goal):
            families = frozenset(
                family_of(row.id) for row in tools.directory.values() if row.kind == "equipment"
            )
        else:
            return None
        candidates = tools.candidates(selected, families, excluded)
        if preference and not selected:
            preferred = "COMPUTER" if preference == "ai" else "PROJECTOR"
            candidates.sort(key=lambda key: family_of(key) != preferred)
        limit = 1 if families == {"AC"} else 3
        remaining = min(replan_limit, 2 - tools.replans)
        for attempt in range(remaining + 1):
            observations = tools.observations(candidates)
            steps: list[Step] = []
            evidence: dict[str, Observation] = {}
            missing = False
            for key in candidates:
                state = observations.get(key)
                if (
                    not state
                    or state.state_type != "equipment_status"
                    or state.value.get("status") not in {"available", "offline", "maintenance"}
                ):
                    missing = True
                    continue
                if state.value["status"] in states:
                    step = tools.recommendation(receiver, key, state)
                    if step:
                        steps.append(step)
                        evidence[key] = state
                    else:
                        missing = True
                if len(steps) == limit:
                    break
            if not steps:
                if missing:
                    reason = "Thiếu dữ liệu để xác nhận thiết bị theo điều kiện."
                elif attempt:
                    reason = "Trạng thái vừa đổi. Đã kiểm lại và không còn thiết bị phù hợp."
                else:
                    reason = "Đã kiểm tra và không có thiết bị phù hợp với điều kiện."
                return Journey(replans=attempt, reason=reason)
            if tools.observations(list(evidence)) == evidence:
                return Journey(tuple(steps), replans=attempt, evidence=tuple(evidence.items()))
            if attempt < remaining:
                tools.replans += 1
        return Journey(replans=remaining, reason="Trạng thái vừa đổi. Vui lòng hỏi lại.")
    except ToolLimit:
        return Journey(
            reason="Đã hết ngân sách tra cứu trước khi kiểm tra đủ. Vui lòng thu hẹp mục tiêu."
        )


def plan_for_synthetic_subject(
    receiver: str, question: str, tools: RoomTools, subject: str, memory: PreferenceMemory | None
) -> Journey | None:
    if not subject.startswith("synthetic:") or not 10 < len(subject) <= 64:
        raise ValueError("Synthetic subject required")
    preference = memory.read(subject) if memory is not None else None
    return plan_journey(
        receiver, question, tools, preference=preference.topic if preference else None
    )
