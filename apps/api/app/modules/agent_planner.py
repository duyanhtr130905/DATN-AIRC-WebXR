"""Bounded read-only orchestration over a single verified room revision."""

import re
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from time import monotonic
from typing import Literal, Protocol
from uuid import UUID

from app.modules.agent_provider import fold
from app.modules.agent_routing import (
    EXCLUSION,
    NEGATED_GOAL,
    family_of,
    journey_constraints,
    reference_candidates,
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
    tool: Literal["knowledge", "visit", "available"]
    text: str
    source: str
    target: str | None = None


@dataclass(frozen=True)
class Journey:
    steps: tuple[Step, ...] = ()
    replans: int = 0
    reason: str | None = None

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
    deadline: float = field(init=False)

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
        row = self.read_current(profile) if profile else None
        self.check()
        return row

    def observations(self, keys: list[str]) -> dict[str, Observation]:
        if self.read_many_current is None:
            return {key: state for key in keys if (state := self.observe(key)) is not None}
        self._take()
        rows = self.read_many_current(tuple(self.directory[key] for key in keys))
        self.check()
        return {key: rows[key] for key in keys if key in rows}

    def knowledge(self, receiver: str, key: str, *, visit: bool = False) -> Step | None:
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
        )

    def available(self, receiver: str, key: str, evidence: Observation) -> Step | None:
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
            "available",
            f"{profile.name} ({key}) · sẵn sàng · {profile.knowledge[:500]}",
            f"{evidence.source} · {profile.source} v{profile.version}",
            key,
        )


LEARNING = frozenset({"COMPUTER", "PROJECTOR", "DISPLAY", "TV", "CAMERA"})


def plan_journey(
    receiver: str,
    question: str,
    tools: RoomTools,
    *,
    preference: Topic | None = None,
    replan_limit: int = 2,
) -> Journey | None:
    """A request-local policy. None delegates ordinary questions to the resolver."""
    if not receiver.endswith("-GUIDE"):
        return None
    constraints = journey_constraints(question, tools.directory)
    if constraints is None:
        if EXCLUSION.search(question):
            return Journey(reason="Không xác định được điều kiện loại trừ hợp lệ.")
        return None
    positive, excluded = constraints
    goal = fold(positive)
    if NEGATED_GOAL.search(goal):
        return None
    if not 0 <= replan_limit <= 2:
        raise ValueError("Unsupported replan budget")
    prefix = receiver.removesuffix("-GUIDE")
    lecture = re.search(r"\b(?:gioi thieu|tham quan) phong\b", goal) and re.search(
        r"\b(?:gap|den|dan)\b.*\bgiang vien\b", goal
    )
    available = re.search(r"\b(?:tim|tim hieu|goi y|cho xem|cho toi)\b", goal) and re.search(
        r"\b(?:san sang|dung duoc|su dung duoc)\b", goal
    )
    if not lecture and not available:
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
        families = frozenset(family_of(row.id) for row in selected) if selected else LEARNING
        if not selected and not re.search(r"\b(?:hoc tap|thiet bi)\b", goal):
            return None
        candidates = tools.candidates(selected, families, excluded)
        if preference:
            preferred = "COMPUTER" if preference == "ai" else "PROJECTOR"
            candidates.sort(key=lambda key: family_of(key) != preferred)
        limit = 1 if families == {"AC"} else 3
        for attempt in range(replan_limit + 1):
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
                if state.value["status"] == "available":
                    step = tools.available(receiver, key, state)
                    if step:
                        steps.append(step)
                        evidence[key] = state
                    else:
                        missing = True
                if len(steps) == limit:
                    break
            if not steps:
                if missing:
                    reason = "Thiếu dữ liệu để xác nhận thiết bị sẵn sàng."
                elif attempt:
                    reason = "Trạng thái vừa đổi. Đã kiểm lại và không còn thiết bị phù hợp."
                else:
                    reason = "Đã kiểm tra và không có thiết bị sẵn sàng phù hợp."
                return Journey(replans=attempt, reason=reason)
            if tools.observations(list(evidence)) == evidence:
                return Journey(tuple(steps), replans=attempt)
        return Journey(replans=replan_limit, reason="Trạng thái vừa đổi. Vui lòng hỏi lại.")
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
