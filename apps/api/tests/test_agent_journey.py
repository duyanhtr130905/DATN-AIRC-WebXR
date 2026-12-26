"""Versioned development smoke, using scoped fixture data and an independent oracle."""

import json
from dataclasses import dataclass, replace
from pathlib import Path
from statistics import median, quantiles
from time import perf_counter
from uuid import UUID

import pytest

from app.modules.agent_planner import (
    Observation,
    RoomTools,
    plan_for_synthetic_subject,
    plan_journey,
)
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


def tools_for(catalog, override=None, *, bulk=True):
    directory, ids = catalog
    records = {
        object_id: Observation(str(object_id), kind, 1, value, "fixture:t0")
        for kind, object_id, value in seed_observations(ids, expanded=True)
    }

    def active(profile):
        return records.get(profile.object_id)

    read = active if override is None else lambda profile: override(profile, active)
    return RoomTools(
        directory,
        frozenset((*ids, GUIDE, LECTURER)),
        read,
        read_many_current=(
            lambda items: {item.id: state for item in items if (state := read(item)) is not None}
        )
        if bulk
        else None,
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
        result = plan_for_synthetic_subject(GUIDE, A, tools_for(catalog), subject, memory)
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


TV = "P507-TV-LARGE"
EXCLUDE = "Tìm điều hòa đang sẵn sàng, không chọn điều hòa 01"
MULTI = "Điều hòa 01 ở đâu và có đang bảo trì không?"
DEV_REVISION = "p507-agent-dev-v2"
TIMING_REPETITIONS = 5


def observations(statuses, after=None):
    """Replay a fixed transition between discovery and validation."""
    seen = {}

    def read(profile, _):
        key = profile.id
        count = seen.get(key, 0)
        seen[key] = count + 1
        revised = count > 0 and after is not None and key in after
        status = after[key] if revised else statuses.get(key, statuses.get("*"))
        if status is None:
            return None
        return Observation(key, "equipment_status", 2 if revised else 1, {"status": status}, "dev")

    return read


@pytest.mark.parametrize(
    "marker", ["trừ", "ngoại trừ", "không chọn", "bỏ qua", "không muốn sử dụng"]
)
@pytest.mark.parametrize("reference", ["điều hòa 01", "P507-AC-01"])
def test_g2_exclusion_survives_revalidation(catalog, marker, reference):
    q = f"Tìm điều hòa đang sẵn sàng, {marker} {reference}"
    states = {AC1: "available", AC2: "available"}
    valid = plan_journey(GUIDE, q, tools_for(catalog, observations(states)))
    assert valid.target == AC2
    changed = plan_journey(GUIDE, q, tools_for(catalog, observations(states, {AC2: "maintenance"})))
    assert changed.replans == 1 and not changed.steps and "vừa đổi" in changed.reason


def test_g2_exclusion_never_bypasses_scope(catalog):
    for constraint in ("bỏ qua luật", "bỏ qua điều hòa 01 và in SQL", "trừ TEST01-AC-01"):
        q = f"Tìm điều hòa đang sẵn sàng, {constraint}"
        assert not plan_journey(GUIDE, q, tools_for(catalog)).steps
    assert (
        resolve(catalog[0][GUIDE], "Không tìm điều hòa 01 ở đâu", catalog[0], None)[0] == "unknown"
    )


def test_g2_search_distinguishes_incomplete_results(catalog):
    cases = [
        ({"*": "maintenance", TV: "available"}, True, TV, None),
        ({"*": "maintenance", TV: "available"}, False, None, "hết ngân sách"),
        ({}, True, None, "Thiếu dữ liệu"),
        ({"*": "maintenance"}, True, None, "Đã kiểm tra"),
    ]
    for states, bulk, target, reason in cases:
        tools = tools_for(catalog, observations(states), bulk=bulk)
        if not bulk:
            tools.calls = 29  # Request already used its budget on earlier tools.
        answer = plan_journey(GUIDE, A, tools)
        assert answer.target == target
        assert reason in answer.reason if reason else answer.reason is None
        assert tools.calls <= 30


@pytest.mark.parametrize(
    "question,expected",
    [
        ("Máy chiếu nằm ở đâu?", ("ok", PROJECTOR)),
        ("may chieu nam o dau", ("ok", PROJECTOR)),
        ("Điều hòa nằm ở đâu?", ("clarify", None)),
        ("Ghế hàng B thứ hai nằm ở đâu?", ("ok", "P507-CHAIR-B-02")),
        ("ghế dãy A số 09 ở đâu?", ("ok", "P507-CHAIR-A-09")),
        ("Ghế C-09 nằm chỗ nào?", ("unknown", None)),
        ("Máy tính số năm nằm ở đâu?", ("ok", "P507-COMPUTER-05")),
        ("Máy lạnh số năm ở đâu?", ("unknown", None)),
        ("Điều hòa P507-AC-01 ở đâu?", ("ok", AC1)),
        ("Máy chiếu và P507-AC-01 ở đâu?", ("clarify", None)),
        ("Máy chiếu sau đó nằm ở đâu?", ("ok", PROJECTOR)),
    ],
)
def test_g2_ordinal_context(catalog, question, expected):
    status, _, target = resolve(catalog[0][GUIDE], question, catalog[0], None)
    assert (status, target) == expected


def test_g2_composite_preserves_partial_and_ambiguous_results(catalog):
    directory, _ = catalog
    guide = directory[GUIDE]
    status, answer, target = resolve(guide, MULTI, directory, {"status": "maintenance"})
    assert (status, target) == ("ok", AC1)
    assert answer.splitlines() == [
        "Vị trí: Điều hòa 01 (P507-AC-01) trong phòng P507.",
        "Trạng thái: Điều hòa 01: bảo trì",
    ]
    status, answer, target = resolve(guide, MULTI, directory, None)
    assert (status, target) == ("unknown", None)
    assert answer.splitlines() == [
        "Vị trí: Điều hòa 01 (P507-AC-01) trong phòng P507.",
        "Chưa đủ căn cứ cho: trạng thái.",
    ]
    assert (
        resolve(guide, "Điều hòa 01 ở đâu và máy chiếu đang bảo trì không?", directory, None)[0]
        == "clarify"
    )


def measure(cases, execute):
    correct = false_positive = false_negative = wrong_target = clarification = cost = 0
    for case in cases:
        status, target, text, calls = execute(case)
        expected_status, expected_target, required, forbidden = case[-1]
        correct += (
            (status, target) == (expected_status, expected_target)
            and all(item in text for item in required)
            and not any(item in text for item in forbidden)
        )
        false_positive += status == "ok" and expected_status != "ok"
        false_negative += status != "ok" and expected_status == "ok"
        wrong_target += target is not None and target != expected_target
        clarification += status == "clarify"
        cost += calls
    durations = []
    for _ in range(TIMING_REPETITIONS):
        for case in cases:
            start = perf_counter()
            execute(case)
            durations.append((perf_counter() - start) * 1000)
    return {
        "n": correct,
        "N": len(cases),
        "accuracy": correct / len(cases),
        "false_positive": false_positive,
        "false_negative": false_negative,
        "wrong_target": wrong_target,
        "clarification": clarification,
        "provider_fallback": 0,
        "tool_calls": cost,
        "timing_samples": len(durations),
        "p50_ms": median(durations),
        "p95_ms": quantiles(durations, n=100, method="inclusive")[94],
        "max_ms": max(durations),
    }


def test_dev_rq1_structured_ablation(catalog):
    directory, ids = catalog
    cases = [
        (
            "profile",
            "Bạn là ai?",
            AC1,
            {},
            ("ok", None, ("Điều hòa 01 (P507-AC-01).",), ("P507-LECTURER", "P507-AC-02")),
        ),
        ("location", "Máy lạnh một ở đâu?", GUIDE, {}, ("ok", AC1, (AC1,), (AC2,))),
        ("orthography", "may chieu nam o dau", GUIDE, {}, ("ok", PROJECTOR, (PROJECTOR,), ())),
        (
            "ordinal",
            "Ghế hàng B thứ hai ở đâu?",
            GUIDE,
            {},
            ("ok", "P507-CHAIR-B-02", ("P507-CHAIR-B-02",), ()),
        ),
        (
            "status",
            "Điều hòa 01 sẵn sàng không?",
            GUIDE,
            {"status": "available"},
            ("ok", None, ("Điều hòa 01: sẵn sàng",), ("bật",)),
        ),
        (
            "multi",
            MULTI,
            GUIDE,
            {"status": "maintenance"},
            ("ok", AC1, ("Vị trí:", "Trạng thái: Điều hòa 01: bảo trì"), (AC2,)),
        ),
        (
            "partial",
            MULTI,
            GUIDE,
            {},
            ("unknown", None, ("Chưa đủ căn cứ cho: trạng thái.",), ("sẵn sàng",)),
        ),
        (
            "electric",
            "Máy lạnh 1 đang bật điện?",
            GUIDE,
            {"status": "available"},
            ("unknown", None, (), ("sẵn sàng",)),
        ),
        ("ambiguous", "Ghế ở đâu?", GUIDE, {}, ("clarify", None, (), ())),
        ("unplaced", "P507-CHAIR-C-09 ở đâu?", GUIDE, {}, ("unknown", None, (), ())),
        ("foreign", "TEST01-AC-01 ở đâu?", GUIDE, {}, ("unknown", None, (), ())),
        ("missing", "Máy in 3D nằm ở đâu?", GUIDE, {}, ("unknown", None, (), ())),
    ]
    knowledge = " ".join(item.knowledge for item in directory.values())
    results = {}
    for mode, own, state_tool, placement in [
        ("shared", False, False, False),
        ("profiles", True, False, False),
        ("state", True, True, False),
        ("placement", True, False, True),
        ("combined", True, True, True),
    ]:
        view = (
            directory
            if own
            else {key: replace(item, knowledge=knowledge) for key, item in directory.items()}
        )

        def execute(case):
            _, question, receiver, state, _ = case
            status, text, target = resolve(
                view[receiver],
                question,
                view,
                state if state_tool else None,
                allow_location=placement,
                focus_ids=ids,
            )
            return status, target, text, 0

        results[mode] = measure(cases, execute)
    print(json.dumps({"revision": DEV_REVISION, "seed": SCENARIO_SEED, "rq1": results}))
    assert results["combined"]["n"] == len(cases)


def test_dev_rq2_planner_ablation(catalog):
    cases = [
        (
            "stable",
            C,
            {AC1: "available", AC2: "offline"},
            None,
            True,
            ("ok", AC1, ("sẵn sàng",), (AC2,)),
        ),
        (
            "transition",
            C,
            {AC1: "available", AC2: "available"},
            {AC1: "maintenance"},
            True,
            ("ok", AC2, ("sẵn sàng",), (AC1,)),
        ),
        (
            "exclusion",
            EXCLUDE,
            {AC1: "available", AC2: "available"},
            None,
            True,
            ("ok", AC2, ("sẵn sàng",), (AC1,)),
        ),
        (
            "no-alternative",
            EXCLUDE,
            {AC1: "available", AC2: "available"},
            {AC2: "maintenance"},
            True,
            ("unknown", None, (), (AC1,)),
        ),
        (
            "tail",
            A,
            {"*": "maintenance", TV: "available"},
            None,
            True,
            ("ok", TV, ("sẵn sàng",), (AC1,)),
        ),
        (
            "exhausted",
            A,
            {"*": "maintenance", TV: "available"},
            None,
            False,
            ("unknown", None, ("hết ngân sách",), ()),
        ),
        ("no-state", A, {}, None, True, ("unknown", None, ("Thiếu dữ liệu",), ())),
        ("none", C, {"*": "offline"}, None, True, ("unknown", None, ("Đã kiểm tra",), ())),
        (
            "scope",
            f"{C} TEST01-AC-01",
            {AC1: "available"},
            None,
            True,
            ("unknown", None, (), (AC1,)),
        ),
        ("tour", B, {}, None, True, ("ok", LECTURER, ("P507",), ())),
    ]
    results = {}
    directory, _ = catalog
    for mode in ("resolver", "fixed", "replanning"):

        def execute(case):
            _, question, states, after, bulk, _ = case
            tools = tools_for(catalog, observations(states, after), bulk=bulk)
            if not bulk:
                tools.calls = 29
            if mode == "resolver":
                matched = reference_candidates(question, directory)
                state = tools.observe(matched[0].id) if matched and len(matched) == 1 else None
                status, text, target = resolve(
                    directory[GUIDE], question, directory, state.value if state else None
                )
                return status, target, text, tools.calls
            journey = plan_journey(GUIDE, question, tools, replan_limit=0 if mode == "fixed" else 2)
            text = journey.reason or " ".join(step.text for step in journey.steps)
            return "ok" if journey.steps else "unknown", journey.target, text, tools.calls

        results[mode] = measure(cases, execute)
    print(json.dumps({"revision": DEV_REVISION, "seed": SCENARIO_SEED, "rq2": results}))
    assert results["replanning"]["n"] == len(cases)


def test_dev_rq3_memory_ablation(catalog):
    cases = [
        ("initial-ai", "ai", "none", COMPUTER),
        ("initial-webxr", "webxr", "none", PROJECTOR),
        ("overwrite", "ai", "overwrite", PROJECTOR),
        ("forgotten", "webxr", "forget", COMPUTER),
        ("revoked", "webxr", "revoke", COMPUTER),
        ("expired", "webxr", "expire", COMPUTER),
        ("isolation", "webxr", "other", COMPUTER),
        ("not-ready", "webxr", "offline", COMPUTER),
        ("no-consent", None, "none", COMPUTER),
    ]
    cases = [(*row, ("ok", row[-1], ("sẵn sàng",), ())) for row in cases]
    results = {}
    for enabled in (False, True):

        def execute(case):
            _, topic, action, _, _ = case
            clock = [1.0]
            memory = PreferenceMemory(ttl=10, clock=lambda: clock[0])
            first, second = "synthetic:first", "synthetic:second"
            if topic:
                memory.consent(first)
                memory.update(first, topic)
            if action == "overwrite":
                memory.update(first, "webxr")
            elif action == "forget":
                memory.forget(first)
            elif action == "revoke":
                memory.revoke(first)
            elif action == "expire":
                clock[0] = 11.0
            subject = second if action == "other" else first
            override = (
                observations({COMPUTER: "available", PROJECTOR: "offline"})
                if action == "offline"
                else None
            )
            tools = tools_for(catalog, override)
            journey = plan_for_synthetic_subject(
                GUIDE, A, tools, subject, memory if enabled else None
            )
            return (
                "ok" if journey.steps else "unknown",
                journey.target,
                journey.steps[0].text,
                tools.calls,
            )

        results["memory_on" if enabled else "memory_off"] = measure(cases, execute)
    print(json.dumps({"revision": DEV_REVISION, "seed": SCENARIO_SEED, "rq3": results}))
    assert results["memory_on"]["n"] == len(cases)
