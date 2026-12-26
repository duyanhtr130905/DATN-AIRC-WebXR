"""Versioned development smoke, using scoped fixture data and an independent oracle."""

import json
from dataclasses import dataclass, replace
from pathlib import Path
from statistics import median, quantiles
from time import perf_counter
from uuid import UUID

import pytest

from app.modules.agent_planner import Observation, RoomTools, plan_journey
from app.modules.agent_routing import object_profile, reference_candidates
from app.modules.agent_simulation import (
    SCENARIO_REVISION,
    SCENARIO_SEED,
    PreferenceMemory,
    seed_observations,
)
from app.modules.agents import initial, resolve
from app.modules.p507 import UNPLACED

ROOT = Path(__file__).resolve().parents[3]
GUIDE = "P507-GUIDE"
AC1 = "P507-AC-01"
AC2 = "P507-AC-02"
PROJECTOR = "P507-PROJECTOR-01"
COMPUTER = "P507-COMPUTER-01"
LECTURER = "P507-LECTURER"
A = "Tôi muốn tìm hiểu các thiết bị phục vụ học tập đang sẵn sàng sử dụng."
B = "Hãy giới thiệu phòng, sau đó đưa tôi đến gặp giảng viên nghiên cứu WebXR."
C = "Tìm điều hòa đang sẵn sàng, cho tôi xem vị trí và giải thích chức năng."


@dataclass(frozen=True)
class Profile:
    id: str
    name: str
    kind: str
    knowledge: str
    source: str
    version: int = 1
    object_id: UUID | None = None


@pytest.fixture
def catalog():
    sidecar = json.loads((ROOT / "docs/m6/p507-r5-room-package.json").read_text())
    ids = {key: UUID(value) for key, value in sidecar["catalog"].items()}
    assert len(ids) == len(set(ids.values())) == 150
    assert "P507-CHAIR-A-09" in ids and not UNPLACED.intersection(ids)
    records = {data["id"]: Profile(**data) for data in initial("P507")}
    for key, object_id in ids.items():
        name, kind, knowledge = object_profile(key, "P507", "synthetic")
        records[key] = Profile(key, name, kind, knowledge, SCENARIO_REVISION, object_id=object_id)
    return records, ids


def tools_for(catalog, override=None):
    directory, ids = catalog
    records = {
        object_id: Observation(str(object_id), kind, 1, value, "fixture:t0")
        for kind, object_id, value in seed_observations(ids, expanded=True)
    }

    def active(profile):
        return records.get(profile.object_id)

    return RoomTools(
        directory,
        frozenset((*ids, GUIDE, LECTURER)),
        active if override is None else lambda profile: override(profile, active),
    )


@pytest.mark.parametrize(
    "question,status,target,subject",
    [
        ("Máy chiếu ở đâu?", "ok", PROJECTOR, PROJECTOR),
        ("TV ở đâu?", "clarify", None, None),
        ("Ghế ở đâu?", "clarify", None, None),
        ("Máy tính ở đâu?", "clarify", None, None),
        ("Máy in 3D ở đâu?", "unknown", None, None),
        ("P507-CHAIR-C-09 ở đâu?", "unknown", None, None),
        ("P507-CHAIR-C-10 ở đâu?", "unknown", None, None),
        ("Máy chiếu dùng để làm gì?", "ok", None, PROJECTOR),
        ("May lanh so hai o dau?", "ok", AC2, AC2),
        ("P507-AC-01 và P507-AC-02 ở đâu?", "clarify", None, None),
        ("P507-AC-01 đang bật điện à?", "unknown", None, AC1),
        ("P507-PROJECTOR-01 và TEST01-CAMERA-01", "unknown", None, None),
        ("Tàu ngầm ở đâu?", "clarify", None, None),
        ("Bạn là ai?", "ok", None, None),
    ],
)
def test_scoped_routing(catalog, question, status, target, subject):
    directory, _ = catalog
    refs = reference_candidates(question, directory)
    assert (refs[0].id if refs and len(refs) == 1 else None) == subject
    result = resolve(directory[GUIDE], question, directory, None)
    assert (result[0], result[2]) == (status, target)
    if subject and status == "ok" and not target:
        item = directory[subject]
        assert result[1] == f"{item.name} ({item.id}). {item.knowledge}"


def test_unavailable_and_unplaced(catalog):
    directory, _ = catalog
    guide = directory[GUIDE]
    without_projector = {k: v for k, v in directory.items() if k != PROJECTOR}
    for q in (f"{PROJECTOR} ở đâu?", "Máy chiếu ở đâu?"):
        assert resolve(guide, q, without_projector, None)[0] == "unknown"
    result = resolve(guide, "Máy chiếu ở đâu?", directory, None, focus_ids=frozenset())
    assert result[0] == "unknown" and result[2] is None


def test_journeys_select_grounded_executors(catalog):
    learning = plan_journey(GUIDE, A, tools_for(catalog))
    assert learning and not learning.reason
    assert {s.subject for s in learning.steps} == {COMPUTER, PROJECTOR}
    assert all(
        s.receiver == GUIDE
        and s.executor == s.subject
        and s.target == s.subject
        and "equipment_status v1" in s.source
        for s in learning.steps
    )
    lecture = plan_journey(GUIDE, B, tools_for(catalog))
    assert lecture and lecture.target == LECTURER
    assert [step.executor for step in lecture.steps] == ["P507-ROOM", LECTURER]
    ac = plan_journey(GUIDE, C, tools_for(catalog))
    assert ac and ac.target == AC1 and ac.replans == 0
    assert plan_journey(GUIDE, "Không tìm thiết bị đang sẵn sàng", tools_for(catalog)) is None
    assert plan_journey(LECTURER, C, tools_for(catalog)) is None


def changing_ac(offer_alternative):
    reads = {}

    def read(profile, fallback):
        reads[profile.id] = reads.get(profile.id, 0) + 1
        if profile.id == AC1 and reads[AC1] > 1:
            return Observation(
                "one", "equipment_status", 2, {"status": "maintenance"}, "fixture:t1"
            )
        if profile.id == AC2 and offer_alternative:
            return Observation("two", "equipment_status", 2, {"status": "available"}, "fixture:t1")
        return fallback(profile)

    return read


def test_replanning_detects_version_change(catalog):
    fixed = plan_journey(GUIDE, C, tools_for(catalog, changing_ac(True)), replan_limit=0)
    assert fixed and fixed.reason and not fixed.steps
    revised = plan_journey(GUIDE, C, tools_for(catalog, changing_ac(True)))
    assert revised and revised.replans == 1 and revised.target == AC2
    assert "equipment_status v2" in revised.steps[0].source
    unavailable = plan_journey(GUIDE, C, tools_for(catalog, changing_ac(False)))
    assert unavailable and unavailable.replans == 1 and unavailable.reason and not unavailable.steps


def test_tool_budget_and_scope(catalog):
    tools = tools_for(catalog)
    assert tools.observe("OTHER-AC-01") is None
    tools.deadline = tools.clock()
    exhausted = plan_journey(GUIDE, C, tools)
    assert exhausted and exhausted.reason and not exhausted.steps


def test_preference_consent_update_forget_and_isolation(catalog):
    t = [1.0]
    memory = PreferenceMemory(ttl=10, clock=lambda: t[0])
    first, second = "synthetic:first", "synthetic:second"
    with pytest.raises(PermissionError):
        memory.update(first, "ai")
    memory.consent(first)
    memory.consent(second)
    assert memory.update(first, "ai").version == 1
    memory.update(second, "webxr")

    def first_target(subject):
        item = memory.read(subject)
        result = plan_journey(GUIDE, A, tools_for(catalog), preference=item.topic if item else None)
        return result.target

    assert first_target(first) == COMPUTER
    assert first_target(second) == PROJECTOR
    assert memory.update(first, "webxr").version == 2
    assert first_target(first) == PROJECTOR
    memory.forget(first)
    assert memory.read(first) is None
    assert memory.read(second).topic == "webxr"
    memory.revoke(second)
    assert memory.read(second) is None
    memory.update(first, "ai")
    t[0] = 12.0
    assert memory.read(first) is None
    with pytest.raises(PermissionError):
        memory.update(first, "webxr")


def test_synthetic_seed_replay(catalog):
    _, ids = catalog
    first = list(seed_observations(ids, expanded=True))
    assert first == list(seed_observations(ids, expanded=True))
    assert {kind for kind, _, _ in first} == {"equipment_status", "room_schedule", "exhibit_info"}
    assert {value["status"] for kind, _, value in first if kind == "equipment_status"} == {
        "available",
        "maintenance",
        "offline",
    }


def test_dev_smoke_comparisons(catalog):
    directory, _ = catalog
    configs = {
        "resolver": lambda: resolve(directory[GUIDE], C, directory, None)[2] == AC2,
        "planner_fixed": lambda: (
            plan_journey(GUIDE, C, tools_for(catalog, changing_ac(True)), replan_limit=0).target
            == AC2
        ),
        "planner_replanning": lambda: (
            plan_journey(GUIDE, C, tools_for(catalog, changing_ac(True))).target == AC2
        ),
        "memory_off_webxr_goal": lambda: (
            plan_journey(GUIDE, A, tools_for(catalog)).target == PROJECTOR
        ),
        "memory_on_webxr_goal": lambda: (
            plan_journey(GUIDE, A, tools_for(catalog), preference="webxr").target == PROJECTOR
        ),
    }
    results = {}
    for name, execute in configs.items():
        readings = []
        successes = 0
        for _ in range(20):
            start = perf_counter()
            successes += int(execute())
            readings.append((perf_counter() - start) * 1000)
        results[name] = {
            "matches": successes,
            "runs": len(readings),
            "p50_ms": median(readings),
            "p95_ms": quantiles(readings, n=100, method="inclusive")[94],
            "max_ms": max(readings),
        }
    print(json.dumps({"fixture": SCENARIO_REVISION, "seed": SCENARIO_SEED, "dev": results}))
    assert [row["matches"] for row in results.values()] == [0, 0, 20, 0, 20]


def test_dev_rq1_structured_ablation(catalog):
    directory, _ = catalog
    questions = [
        ("Bạn là ai?", AC1, "ok", None),
        ("Máy lạnh một ở đâu?", GUIDE, "ok", AC1),
        ("Điều hòa 01 sẵn sàng không?", GUIDE, "ok", None),
        ("Máy lạnh 1 đang bật điện?", GUIDE, "unknown", None),
        ("Ghế ở đâu?", GUIDE, "clarify", None),
        ("P507-CHAIR-C-09 ở đâu?", GUIDE, "unknown", None),
    ]
    shared = replace(
        directory[GUIDE], knowledge=" ".join(item.knowledge for item in directory.values())
    )
    results = {}
    for mode, own_profile, state_tool, placement_tool in [
        ("shared", False, False, False),
        ("per_object", True, False, False),
        ("state", True, True, False),
        ("placement", True, False, True),
        ("combined", True, True, True),
    ]:
        scores = []
        durations = []
        for question, receiver, expected_status, expected_target in questions:
            start = perf_counter()
            profile = directory[receiver] if own_profile else shared
            state = {"status": "available"} if state_tool else None
            status, answer, target = resolve(
                profile,
                question,
                directory,
                state,
                allow_location=placement_tool,
            )
            right = (status, target) == (expected_status, expected_target)
            if question == "Bạn là ai?":
                item = directory[AC1]
                right &= answer == f"{item.name} ({item.id}). {item.knowledge}"
            elif question == "Điều hòa 01 sẵn sàng không?":
                right &= answer == f"{directory[AC1].name}: sẵn sàng"
            scores.append(int(right))
            durations.append((perf_counter() - start) * 1000)
        results[mode] = {
            "matches": sum(scores),
            "cases": len(scores),
            "p50_ms": median(durations),
            "p95_ms": quantiles(durations, n=100, method="inclusive")[94],
            "max_ms": max(durations),
        }
    print(json.dumps({"fixture": SCENARIO_REVISION, "seed": SCENARIO_SEED, "rq1_dev": results}))
    assert [item["matches"] for item in results.values()] == [3, 4, 5, 5, 6]
