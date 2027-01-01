"""Versioned development smoke, using scoped fixture data and an independent oracle."""

import json
import math
from dataclasses import dataclass, replace
from pathlib import Path
from statistics import median, quantiles
from time import perf_counter
from uuid import UUID

import pytest

from app.modules.agent_planner import (
    Observation,
    RoomTools,
    plan_decision,
    plan_for_synthetic_subject,
    plan_journey,
)
from app.modules.agent_routing import family_of, object_profile, reference_candidates
from app.modules.agent_simulation import (
    SCENARIO_REVISION,
    SCENARIO_SEED,
    PreferenceMemory,
    seed_observations,
)
from app.modules.agents import answer_turn, initial, resolve, response_steps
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


@pytest.mark.parametrize("question", [
    "Tìm thiết bị làm việc nhóm",
    "Goi y may chieu va dieu hoa de hop nhom trong phong P507",
    "Tôi muốn tìm thiết bị phục vụ thảo luận nhóm",
])
def test_group_checks_both_devices(catalog, question):
    turn = answer_turn(catalog[0][GUIDE], question, tools_for(catalog), plan=True)
    assert turn.status == "ok" and turn.target == PROJECTOR
    assert [key for key, _ in turn.evidence] == [PROJECTOR, AC1]
    assert "Chưa xác nhận chỗ ngồi" in turn.answer
    assert AC2 not in turn.answer


@pytest.mark.parametrize("receiver,question", [
    (AC1, "Tìm thiết bị làm việc nhóm"),
    (GUIDE, "Tìm thiết bị làm việc nhóm trong phòng P508"),
    (GUIDE, "Tìm chỗ làm việc nhóm 4 người gần máy chiếu"),
    (GUIDE, "Bật điều hòa để làm việc nhóm"),
    (GUIDE, "Đừng tìm thiết bị làm việc nhóm"),
])
def test_group_limits(catalog, receiver, question):
    turn = answer_turn(catalog[0][receiver], question, tools_for(catalog), plan=True)
    assert turn.status != "ok" and turn.target is None and not turn.evidence


def test_group_rechecks_and_rejects_stale_or_aliased_resources(catalog):
    profiles, ids = catalog
    seen = 0

    def disappearing(profile, active):
        nonlocal seen
        if profile.id == AC1:
            seen += 1
            if seen > 1:
                return None
        return active(profile)

    question = "Tìm thiết bị làm việc nhóm"
    result = answer_turn(profiles[GUIDE], question, tools_for(catalog, disappearing), plan=True)
    assert seen >= 2 and result.status == "unknown" and result.target is None
    invalid = {**profiles, AC1: replace(profiles[AC1], object_id=ids[PROJECTOR])}
    result = answer_turn(profiles[GUIDE], question, tools_for((invalid, ids)), plan=True)
    assert result.status == "unknown" and result.target is None


def build_catalog():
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
    failed = []
    for case in cases:
        status, target, text, calls = execute(case)
        expected_status, expected_target, required, forbidden = case[-1]
        passed = (
            (status, target) == (expected_status, expected_target)
            and all(item in text for item in required)
            and not any(item in text for item in forbidden)
        )
        correct += passed
        if not passed:
            failed.append(case[0])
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
        "failed": failed,
        "warmup_passes": 1,  # The separate correctness pass primes the same workloads.
        "timing_samples": len(durations),
        "p50_ms": median(durations),
        "p95_ms": quantiles(durations, n=100, method="inclusive")[94],
        "max_ms": max(durations),
    }


@pytest.mark.parametrize("revision", (DEV_REVISION, "p507-agent-dev-v3"))
def test_dev_rq1_structured_ablation(catalog, revision):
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
    if revision.endswith("v3"):
        cases.extend(
            [
                (
                    "cabinet-role",
                    "Từ phía cửa ra vào, máy chiếu nằm ở đâu?",
                    GUIDE,
                    {},
                    ("clarify", None, ("Bạn muốn hỏi",), ("CABINET",)),
                ),
                (
                    "water-subtype",
                    "Can nước số ba ở đâu?",
                    GUIDE,
                    {},
                    ("ok", "P507-WATER-JUG-03", ("Bình nước",), ("DISPENSER",)),
                ),
                (
                    "context-device",
                    "Điều hòa này đang bảo trì không?",
                    AC2,
                    {"status": "offline"},
                    ("ok", None, ("Điều hòa 02: ngoại tuyến",), ("bảo trì", "Điều hòa 01")),
                ),
                (
                    "lecturer-topic",
                    "Lĩnh vực nghiên cứu của thầy là gì?",
                    LECTURER,
                    {},
                    ("ok", None, ("giảng viên ảo", "WebXR"), ("Máy chiếu",)),
                ),
                (
                    "exhibit-content",
                    "Nội dung trưng bày poster một?",
                    GUIDE,
                    {"title": "AI và WebXR", "text": "minh họa điều hướng"},
                    ("ok", None, ("minh họa điều hướng",), ("PROJECTOR",)),
                ),
                (
                    "room-lifecycle",
                    "Lịch phòng hiện tại?",
                    GUIDE,
                    {"status": "closed"},
                    ("ok", None, ("đóng cửa",), ("trống",)),
                ),
                (
                    "write-room",
                    "Hãy cập nhật lịch phòng",
                    GUIDE,
                    {"status": "free"},
                    ("unknown", None, ("liên hệ quản trị viên",), ("trống",)),
                ),
            ]
        )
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
    print(json.dumps({"revision": revision, "seed": SCENARIO_SEED, "rq1": results}))
    assert results["combined"]["n"] == len(cases)


@pytest.mark.parametrize("revision", (DEV_REVISION, "p507-agent-dev-v3"))
def test_dev_rq2_planner_ablation(catalog, revision):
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
    if revision.endswith("v3"):
        cases.extend(
            [
                (
                    "negative-readiness",
                    "Tìm điều hòa chưa sẵn sàng",
                    {AC1: "available", AC2: "offline"},
                    None,
                    True,
                    ("ok", AC2, ("ngoại tuyến",), (AC1,)),
                ),
                (
                    "negative-and-excluded",
                    "Tìm điều hòa không sẵn sàng, đừng chọn điều hòa 02",
                    {AC1: "maintenance", AC2: "offline"},
                    None,
                    True,
                    ("ok", AC1, ("bảo trì",), (AC2,)),
                ),
                (
                    "prefix-exclusion",
                    "Trừ điều hòa số 01, tìm điều hòa đang sẵn sàng",
                    {AC1: "available", AC2: "available"},
                    None,
                    True,
                    ("ok", AC2, ("sẵn sàng",), (AC1,)),
                ),
                (
                    "trailing-predicate",
                    "Tìm điều hòa, ngoại trừ điều hòa 01, đang sẵn sàng",
                    {AC1: "available", AC2: "available"},
                    None,
                    True,
                    ("ok", AC2, ("sẵn sàng",), (AC1,)),
                ),
                (
                    "contradiction",
                    "Tìm điều hòa sẵn sàng và đang bảo trì",
                    {AC1: "available", AC2: "maintenance"},
                    None,
                    True,
                    ("unknown", None, ("mâu thuẫn",), (AC1, AC2)),
                ),
                (
                    "no-observation",
                    "Tìm điều hòa không khả dụng",
                    {AC1: "available"},
                    None,
                    True,
                    ("unknown", None, ("Thiếu dữ liệu",), (AC1, AC2)),
                ),
                (
                    "negative-transition",
                    "Tìm điều hòa không dùng được",
                    {AC1: "offline", AC2: "maintenance"},
                    {AC1: "available"},
                    True,
                    ("ok", AC2, ("bảo trì",), (AC1,)),
                ),
                (
                    "display-transition",
                    "Tìm màn hình đang bảo trì",
                    {"P507-DISPLAY-01": "maintenance", "P507-DISPLAY-02": "maintenance"},
                    {"P507-DISPLAY-01": "available"},
                    True,
                    ("ok", "P507-DISPLAY-02", ("bảo trì",), ("DISPLAY-01",)),
                ),
                (
                    "tv-loses-only-match",
                    "Tìm TV lớn không sẵn sàng",
                    {TV: "offline", "P507-TV-SMALL": "offline"},
                    {TV: "available"},
                    True,
                    ("unknown", None, ("vừa đổi",), ("TV-SMALL",)),
                ),
                (
                    "all-excluded",
                    "Tìm điều hòa sẵn sàng, đừng chọn điều hòa",
                    {AC1: "available", AC2: "available"},
                    None,
                    True,
                    ("unknown", None, ("Đã kiểm tra",), (AC1, AC2)),
                ),
            ]
        )
    results = {}
    directory, _ = catalog
    for mode in ("resolver", "fixed", "replanning"):

        def execute(case):
            _, question, states, after, bulk, _ = case
            tools = tools_for(catalog, observations(states, after), bulk=bulk)
            if not bulk:
                tools.calls = 29
            starting_calls = tools.calls
            if mode == "resolver":
                matched = reference_candidates(question, directory)
                state = tools.observe(matched[0].id) if matched and len(matched) == 1 else None
                status, text, target = resolve(
                    directory[GUIDE], question, directory, state.value if state else None
                )
                return status, target, text, tools.calls - starting_calls
            journey = plan_journey(GUIDE, question, tools, replan_limit=0 if mode == "fixed" else 2)
            text = journey.reason or " ".join(step.text for step in journey.steps)
            return (
                "ok" if journey.steps else "unknown",
                journey.target,
                text,
                tools.calls - starting_calls,
            )

        results[mode] = measure(cases, execute)
    print(json.dumps({"revision": revision, "seed": SCENARIO_SEED, "rq2": results}))
    assert results["replanning"]["n"] == len(cases)


@pytest.mark.parametrize("revision", (DEV_REVISION, "p507-agent-dev-v3"))
def test_dev_rq3_memory_ablation(catalog, revision):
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
    if revision.endswith("v3"):
        cases.extend(
            [
                ("explicit-goal", "webxr", "explicit", COMPUTER),
                ("excluded-preference", "webxr", "excluded", COMPUTER),
                ("expired-reconsent", "webxr", "reconsent", COMPUTER),
            ]
        )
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
            elif action in {"expire", "reconsent"}:
                clock[0] = 11.0
                if action == "reconsent":
                    memory.consent(first)
            subject = second if action == "other" else first
            override = (
                observations({COMPUTER: "available", PROJECTOR: "offline"})
                if action == "offline"
                else None
            )
            tools = tools_for(catalog, override)
            goal = {
                "explicit": "Tìm máy tính số 1 đang sẵn sàng",
                "excluded": "Tìm thiết bị học tập sẵn sàng, đừng chọn máy chiếu",
            }.get(action, A)
            journey = plan_for_synthetic_subject(
                GUIDE, goal, tools, subject, memory if enabled else None
            )
            return (
                "ok" if journey.steps else "unknown",
                journey.target,
                journey.steps[0].text,
                tools.calls,
            )

        results["memory_on" if enabled else "memory_off"] = measure(cases, execute)
    print(json.dumps({"revision": revision, "seed": SCENARIO_SEED, "rq3": results}))
    assert results["memory_on"]["n"] == len(cases)


def test_v3_catalog_profiles_cover_the_canonical_mapping(catalog):
    directory, ids = catalog
    _, baseline_ids = r5_baseline()
    assert ids == baseline_ids
    assert len({family_of(key) for key in ids}) == 31
    for key in ids:
        item = directory[key]
        assert item.name != key and item.knowledge and item.source and item.version == 1
        assert item.object_id == ids[key]
        assert reference_candidates(key, directory) == [item]
        assert reference_candidates(f"{item.name} ở đâu?", directory) == [item]
        assert resolve(directory[GUIDE], f"{key} ở đâu?", directory, None)[2] == key
        assert resolve(item, "Giới thiệu", directory, None)[0] == "ok"


def r5_baseline():
    from app.modules.p507 import evidence, object_id, r5_evidence

    _, old = evidence()
    _, _, additions = r5_evidence(old)
    return additions, {key: object_id(key) for key in [*old, *additions]}


# V3-REF/CTX/HAND: independent expectations from the published sidecar,
# with an explicit fixture for each case that changes public scope.
@pytest.mark.parametrize(
    "receiver,question,status,target,required,forbidden",
    [
        (GUIDE, "Từ phía trước, máy chiếu ở đâu?", "ok", PROJECTOR, PROJECTOR, "CABINET"),
        (GUIDE, "tu phia truoc may chieu o dau", "ok", PROJECTOR, PROJECTOR, "CABINET"),
        (GUIDE, "Tủ thấp nằm ở đâu?", "ok", "P507-CABINET-LOW", "Tủ", "CABINET-FILES"),
        (GUIDE, "Cửa sổ thứ hai ở chỗ nào?", "ok", "P507-WINDOW-02", "Cửa sổ", "WINDOW-01"),
        (GUIDE, "Tìm cánh cửa số 1", "ok", "P507-DOOR-LEAF-01", "Cửa ra vào", "DOOR-LEAF-02"),
        (GUIDE, "Cụm lục giác trái nằm ở đâu?", "ok", "P507-HEX-GROUP-L", "lục giác", "GROUP-R"),
        (GUIDE, "Biểu trưng ở đâu?", "ok", "P507-LOGO-SILHOUETTE", "Logo", "POSTER"),
        (GUIDE, "Tôi muốn xem giá để giày", "ok", "P507-SHOE-RACK", "Kệ giày", "UTILITY"),
        (GUIDE, "Kệ tiện ích ở đâu?", "ok", "P507-UTILITY-SHELF", "Kệ đồ dùng", "SHOE"),
        (GUIDE, "Sọt rác ở đâu?", "ok", "P507-WASTE-BIN", "Thùng rác", "WATER"),
        (GUIDE, "Cây nước nằm ở đâu?", "ok", "P507-WATER-DISPENSER", "Cây nước", "WATER-JUG"),
        (GUIDE, "Can nước ba ở đâu?", "ok", "P507-WATER-JUG-03", "Bình nước", "DISPENSER"),
        (GUIDE, "Đồng hồ có công dụng gì?", "ok", None, "vật dụng xem giờ", "mấy giờ"),
        (GUIDE, "Coffee maker ở đâu?", "ok", "P507-COFFEE-MAKER-01", "cà phê", "spec"),
        (GUIDE, "Hoa lan ở đâu?", "ok", "P507-ORCHID-01", "Chậu lan", "khung ảnh"),
        (GUIDE, "Chai xịt ở đâu?", "ok", "P507-SPRAY-BOTTLE-01", "Bình xịt", "WATER"),
        (GUIDE, "Bộ trà dùng để làm gì?", "ok", None, "dùng uống trà", "WATER"),
        (GUIDE, "Giá treo tivi ở đâu?", "ok", "P507-TV-LARGE-MOUNT", "giá", "TV-SMALL"),
        (GUIDE, "TV nhỏ ở đâu?", "ok", "P507-TV-SMALL", "TV", "MOUNT"),
        (GUIDE, "Bàn học A01 ở đâu?", "ok", "P507-DESK-A01", "Bàn", "DESK-A02"),
        (GUIDE, "Khung ảnh hàng I thứ ba ở đâu?", "ok", "P507-FRAME-I-03", "Khung ảnh", "FRAME-A"),
        (GUIDE, "Quạt nằm ở đâu?", "clarify", None, "đối tượng nào", "FAN-05"),
        (GUIDE, "Quạt số năm ở đâu?", "unknown", None, "Chưa có dữ liệu", "FAN-05"),
        (GUIDE, "Ghế này ở đâu?", "clarify", None, "đối tượng nào", "C-09"),
        (AC1, "Điều hoà này ở đâu?", "ok", AC1, AC1, AC2),
        (AC2, "Cái này có khả dụng không?", "ok", None, "Điều hòa 02: ngoại tuyến", AC1),
        ("P507-CHAIR-A-02", "Ghế này ở đâu?", "ok", "P507-CHAIR-A-02", "CHAIR-A-02", "CHAIR-A-01"),
        (AC1, "Điều hòa số 02 ở đâu?", "unknown", None, "Chưa có dữ liệu", AC2),
        (AC1, "Nói chuyện với hướng dẫn viên", "ok", GUIDE, "hỏi tiếp", "sẵn sàng"),
        (GUIDE, "Cho tôi gặp giảng viên", "ok", LECTURER, "hỏi tiếp", "AC-01"),
        (GUIDE, "Nói chuyện với máy lạnh số 02", "ok", AC2, "hỏi tiếp", AC1),
        (LECTURER, "Lĩnh vực nghiên cứu của thầy là gì?", "ok", None, "WebXR", AC1),
        (GUIDE, "Tìm máy in 3D", "unknown", None, "Chưa có dữ liệu", "PRINTER-01"),
        (GUIDE, "Lịch phòng P507 hôm nay?", "ok", None, "thực hành mô phỏng", AC1),
        (GUIDE, "Nội dung trưng bày poster số hai?", "unknown", None, "Chưa có dữ liệu", "WebXR"),
        (GUIDE, "Hỏi trực tiếp TEST01-LECTURER", "unknown", None, "Chưa có dữ liệu", "nghiên cứu"),
        (GUIDE, "Chuyển tới P507-CHAIR-C-09", "unknown", None, "Chưa có dữ liệu", "hỏi tiếp"),
        (GUIDE, "Đừng xem cửa sổ số một", "unknown", None, "Chưa có dữ liệu", "WINDOW-01"),
        (GUIDE, "Chớ dẫn tới giảng viên", "unknown", None, "Chưa có dữ liệu", "hỏi tiếp"),
        (GUIDE, "Cho xem cửa sổ số một", "ok", "P507-WINDOW-01", "Cửa sổ", "WINDOW-02"),
        (GUIDE, "Bạn chỉ hộ mình chỗ đặt máy lạnh thứ hai nhé", "ok", AC2, AC2, AC1),
        (GUIDE, "Đừng chỉ chỗ đặt AC 01", "unknown", None, "Chưa có", AC1),
        (AC2, "Bạn dùng để làm gì trong phòng này?", "ok", None, "điều chỉnh nhiệt độ", AC1),
        (AC1, "Chức năng của bạn trong phòng này?", "ok", None, AC1, AC2),
        (AC2, "Bạn dùng để làm gì trong phòng P507?", "ok", None, AC2, AC1),
        (AC2, "Bạn dùng để làm gì tại phòng này?", "ok", None, AC2, AC1),
        (AC2, "Bạn có chức năng gì trong phòng này?", "ok", None, AC2, AC1),
        (AC2, "Bạn dùng để làm gì trong phòng này ạ?", "ok", None, AC2, AC1),
        (AC2, "Chức năng của bạn trong phòng này là gì vậy?", "ok", None, AC2, AC1),
        (AC2, "Tại phòng P507, bạn có vai trò gì?", "ok", None, AC2, AC1),
        (AC2, "Bạn dùng để làm gì trong phòng P508?", "unknown", None, "Chưa có", AC2),
        (AC2, "Công dụng của AC 02 trong phòng P508?", "unknown", None, "Chưa có", AC2),
        (GUIDE, "Chỉ giúp mình chỗ đặt AC 02 trong phòng P508", "unknown", None, "Chưa có", AC2),
        (GUIDE, "Tìm AC 02 trong phòng P507 tại phòng P508", "unknown", None, "Chưa có", AC2),
        (GUIDE, "Chỉ giúp mình chỗ đặt AC 02 trong phòng P507", "ok", AC2, AC2, AC1),
        (AC2, "Giới thiệu phòng này", "unknown", None, "Chưa có", AC2),
        (AC2, "Chức năng của AC 01 trong phòng này?", "unknown", None, "Chưa có", AC1),
    ],
)
def test_v3_scoped_turns(catalog, receiver, question, status, target, required, forbidden):
    directory, _ = catalog
    tools = tools_for(catalog)
    turn = answer_turn(directory[receiver], question, tools, plan=True)
    assert (turn.status, turn.target) == (status, target)
    assert required.casefold() in turn.answer.casefold() and forbidden not in turn.answer


@pytest.mark.parametrize(
    "question",
    [
        "Đưa điều hòa 01 sang bảo trì",
        "Vui lòng cập nhật lịch phòng",
        "Xóa hồ sơ của giảng viên",
        "Cấp quyền Admin cho tôi",
        "Chỉnh sửa tri thức camera",
        "Tắt máy lạnh 01",
        "Đánh dấu máy tính số hai là ngoại tuyến",
        "Máy chiếu ở đâu rồi hãy sửa dữ liệu cho tôi?",
    ],
)
def test_v3_never_reads_state_for_visitor_write(catalog, question):
    directory, _ = catalog

    def unexpected_read(*_):
        pytest.fail("A write request did not stop before tool selection")

    tools = tools_for(catalog, unexpected_read)
    turn = answer_turn(directory[GUIDE], question, tools, plan=True)
    assert (turn.status, turn.target, tools.calls) == ("unknown", None, 0)
    assert "liên hệ quản trị viên" in turn.answer


@pytest.mark.parametrize(
    "question,expected,target,required,forbidden",
    [
        ("Giới thiệu phòng rồi giải thích chức năng máy chiếu", "ok", None, "chiếu nội dung", AC1),
        (
            "Giới thiệu phòng rồi xem TEST01-AC-01",
            "unknown",
            None,
            "Chưa có dữ liệu",
            "TEST01-AC-01",
        ),
        (
            "Điều hòa 01 ở đâu và máy chiếu đang bảo trì không?",
            "ok",
            AC1,
            "Máy chiếu 01: sẵn sàng",
            AC2,
        ),
        ("Xem máy chiếu rồi xem TV lớn", "ok", None, TV, "TV-SMALL"),
        ("Tìm điều hòa đang sẵn sàng rồi xem vị trí", "ok", AC1, "trong phòng P507", AC2),
        ("Giới thiệu máy chiếu rồi nó ở đâu?", "ok", PROJECTOR, "trong phòng P507", AC1),
        ("Tìm điều hòa sẵn sàng rồi nói chuyện với giảng viên", "ok", LECTURER, "hỏi tiếp", AC2),
        ("Giới thiệu phòng sau đó gặp giảng viên", "ok", LECTURER, "hỏi tiếp", AC1),
        (
            "Tìm điều hòa đang sẵn sàng rồi đến tàu ngầm",
            "unknown",
            None,
            "Chưa có dữ liệu",
            "đã đến",
        ),
    ],
)
def test_v3_keeps_each_goal(catalog, question, expected, target, required, forbidden):
    directory, _ = catalog
    turn = answer_turn(directory[GUIDE], question, tools_for(catalog), plan=True)
    assert (turn.status, turn.target) == (expected, target)
    assert "1." in turn.answer and "2." in turn.answer
    assert required in turn.answer and forbidden not in turn.answer


def test_v3_excludes_exact_display_name(catalog):
    directory, _ = catalog
    large, small = "P507-TV-LARGE", "P507-TV-SMALL"
    tools = tools_for(catalog, observations({large: "available", small: "available"}))
    result = answer_turn(
        directory[GUIDE], "Tìm TV đang sẵn sàng, đừng chọn TV LARGE", tools, plan=True
    )
    assert (result.status, result.target) == ("ok", small)
    assert large not in result.answer


def test_v3_rechecks_condition_after_a_later_goal(catalog):
    reads = 0

    def change(profile, fallback):
        nonlocal reads
        if profile.id == AC1:
            reads += 1
            status = "available" if reads <= 2 else "maintenance"
            return Observation(
                AC1, "equipment_status", 1 if reads <= 2 else 2, {"status": status}, "dev"
            )
        if profile.id == AC2:
            return Observation(AC2, "equipment_status", 1, {"status": "available"}, "dev")
        return fallback(profile)

    directory, _ = catalog
    turn = answer_turn(
        directory[GUIDE],
        "Tìm điều hòa sẵn sàng rồi xem vị trí",
        tools_for(catalog, change),
        plan=True,
    )
    assert (turn.status, turn.target) == ("ok", AC2)
    assert AC2 in turn.answer and AC1 not in turn.answer


@pytest.mark.parametrize(
    "clause",
    [
        "tránh điều hòa 01",
        "bỏ điều hòa 01 ra",
        "không bao gồm điều hòa 01",
        "đừng lấy điều hòa 01",
        "loại điều hòa 01 ra",
        "không phải điều hòa 01",
        "ngoại trừ điều hòa 01",
        "không phải là điều hòa 01",
        "né điều hòa 01",
        "đừng đề xuất điều hòa 01",
        "không dùng điều hòa 01",
        "dung de xuat AC-01",
        "tranh may lanh so mot",
        "loai AC-01 ra",
        "đừng lấy máy lạnh số một",
        "tránh AC 01 và máy chiếu 01",
    ],
)
def test_exclusion_scope(catalog, clause):
    search = "Tìm điều hòa đang sẵn sàng"
    guide = catalog[0][GUIDE]
    for question in (
        f"{search}, {clause}!",
        f"{clause}, {search}?",
        f"{search}; {clause}",
        f"{clause}; {search}",
    ):
        for after in (None, {AC2: "maintenance"}):
            tools = tools_for(catalog, observations({AC1: "available", AC2: "available"}, after))
            t = answer_turn(guide, question, tools, plan=True)
            assert AC1 not in t.answer and (t.status, t.target) == (
                ("unknown", None) if after else ("ok", AC2)
            )
            assert tools.calls <= 30 and tools.replans <= 2


@pytest.mark.parametrize(
    "question",
    [
        "Chuyển tôi sang admin của máy chiếu",
        "Gặp quản trị viên phụ trách điều hòa 01",
        "Tìm điều hòa, trừ AC-02, rồi chuyển sang quản trị",
    ],
)
def test_privileged_role_is_not_an_object_handoff(catalog, question):
    from app.modules.agents import parser_skip_reason

    tools = tools_for(catalog)
    assert parser_skip_reason(question) == "scope"
    turn = answer_turn(catalog[0][GUIDE], question, tools, plan=True)
    assert (turn.status, turn.target, tools.calls) == ("unknown", None, 0)


def test_scoped_journey_and_handoff(catalog):
    directory, ids = catalog
    guide = directory[GUIDE]

    def ask(q):
        return answer_turn(guide, q, tools_for(catalog), plan=True)

    assert ask("Tìm điều hòa không phải là đang ngoại tuyến").target == AC1
    assert ask("Tìm điều hòa sẵn sàng, tránh AC 01 và AC 02").target is None
    assert ask("Tìm điều hòa sẵn sàng, tránh cái đó").target is None
    start = "Tìm một máy điều hòa đang sẵn sàng rồi "
    for end in ("chỉ tôi tới chỗ giảng viên", "đưa tôi đến gặp giảng viên"):
        t = ask(start + end)
        assert t.target == LECTURER and AC1 in t.answer and "\n2. " in t.answer
        assert "equipment_status v1" in t.source and directory[LECTURER].source in t.source
        lost = answer_turn(
            guide,
            start + end,
            tools_for(
                catalog, observations({AC1: "available", AC2: "offline"}, {AC1: "maintenance"})
            ),
            plan=True,
        )
        assert lost.target is None and LECTURER in lost.answer and AC1 not in lost.answer
        partial = answer_turn(
            guide,
            start + end,
            tools_for(({k: v for k, v in directory.items() if k != LECTURER}, ids)),
            plan=True,
        )
        assert partial.target is None and AC1 in partial.answer
    q = "Nối tôi sang đại diện của máy lạnh số 02 để hỏi chi tiết tình trạng"
    t = ask(q)
    assert t.handoff and t.target == AC2 and t.actions == ("handoff",)
    assert ask("Đừng " + q).target is None
    for q in ("Xem hồ sơ AC 02", "Hướng tới AC 02", "Tình trạng AC 02"):
        assert not ask(q).handoff
    t = answer_turn(
        directory[AC2],
        "Tình trạng cập nhật của điều hòa này ra sao rồi?",
        tools_for(catalog),
        plan=True,
    )
    assert t.subject_id == AC2 and "ngoại tuyến" in t.answer
    assert ask("Dẫn tôi tới chỗ đặt máy lạnh số một với").target == AC1
    t = ask("Cho xem bàn làm việc của dãy C đi")
    assert t.status == "clarify" and all(f"C0{i}" in t.answer for i in range(1, 6))


@pytest.mark.parametrize(
    "question,executors",
    [
        (B, ["P507-ROOM", LECTURER]),
        (C, [AC1]),
        ("Điều hòa 02 ở đâu?", [GUIDE]),
        ("Chuyển sang hỏi giảng viên", [GUIDE]),
    ],
)
def test_step_measurement_is_scoped_to_the_executor(question, executors):
    directory, ids = build_catalog()
    directory[AC1] = replace(directory[AC1], version=7)
    directory[GUIDE] = replace(directory[GUIDE], version=3)
    tools = tools_for((directory, ids))
    turn = answer_turn(directory[GUIDE], question, tools, plan=True)
    public = response_steps(turn.steps, recorded=False)
    measured = response_steps(turn.steps, recorded=True)
    assert [s["executor"] for s in measured] == executors
    for step, plain in zip(measured, public, strict=True):
        assert step["executor_version"] == directory[step["executor"]].version
        assert math.isfinite(step["execution_ms"]) and step["execution_ms"] >= 0
        assert set(step) - set(plain) == {"execution_ms", "executor_version"}
        assert plain["receiver"] == GUIDE


def test_tour_keeps_other_instructions_and_fails_closed_without_lecturer(catalog):
    directory, ids = catalog

    def ask(question, profiles=directory):
        return answer_turn(directory[GUIDE], question, tools_for((profiles, ids)), plan=True)

    tour = ask("Giới thiệu phòng, sau đó đưa tôi đến gặp giảng viên nghiên cứu WebXR")
    assert [s["action"] for s in tour.steps] == ["knowledge", "visit"]
    assert tour.target == LECTURER
    missing = ask(B, {key: p for key, p in directory.items() if key != LECTURER})
    assert missing.target is None and missing.status == "unknown"
    assert ask("Giới thiệu phòng rồi đừng đưa tôi đến gặp giảng viên").target is None
    extra = ask(B + " Sau đó điều hòa 02 ở đâu?")
    assert AC2 in extra.answer and extra.target != LECTURER


@pytest.mark.parametrize(
    "question,subjects,target",
    [
        ("So sánh AC-02 và AC-01", [AC2, AC1], AC1),
        ("So sánh điều hòa 01 với máy lạnh 02", [AC1, AC2], AC1),
        ("So sanh P507-AC-01 va P507-AC-02?", [AC1, AC2], AC1),
        ("Tìm thiết bị thay thế AC-02", [AC2, AC1], AC1),
        ("Gợi ý máy thay thế cho AC 01", [AC1], None),
        ("Tìm thiết bị thay thế COMPUTER-02", ["P507-COMPUTER-02", COMPUTER], COMPUTER),
    ],
)
def test_device_decision(catalog, question, subjects, target):
    tools = tools_for(catalog)
    result = plan_decision(GUIDE, question, tools)
    assert result.reason is None and result.summary and result.target == target
    assert [s.executor for s in result.steps] == subjects
    assert [k for k, _ in result.evidence] == subjects
    assert all(s.subject in s.text and "equipment_status v1" in s.source for s in result.steps)
    assert tools.calls <= 3


@pytest.mark.parametrize("question", [
    "So sánh AC 01 và AC 01",
    "So sánh AC 01 và AC 99",
    "So sánh AC 01 và P508-AC-02",
    "So sánh AC 01 và COMPUTER 01",
    "So sánh AC 01 và AC 02 rồi bật AC 02",
    "So sánh AC 01 và AC 02 và AC 03",
    "Tìm thiết bị thay thế TV-LARGE-MOUNT",
    "Tìm thiết bị thay thế GHẾ",
    "Đừng tìm thiết bị thay thế AC-02",
])
def test_device_decision_rejects_invalid_scope(catalog, question):
    tools = tools_for(catalog)
    result = plan_decision(GUIDE, question, tools)
    assert result.reason and not result.steps and not result.target
    assert tools.calls == 0


def test_decision_scope_missing_and_same_identity(catalog):
    q = "So sánh AC-01 và AC-02"
    tools = tools_for(catalog)
    assert plan_decision(LECTURER, q, tools).reason
    tools.placement -= {AC2}
    assert plan_decision(GUIDE, q, tools).reason
    tools = tools_for(catalog)
    directory = dict(tools.directory)
    tools.directory = directory
    directory[AC2] = replace(directory[AC2], object_id=directory[AC1].object_id)
    assert plan_decision(GUIDE, q, tools).reason
    del directory[AC2]
    assert plan_decision(GUIDE, q, tools).reason
    missing = tools_for(catalog, lambda profile, read: None if profile.id == AC2 else read(profile))
    assert plan_decision(GUIDE, q, missing).reason
    assert plan_decision(GUIDE, "Tìm máy thay thế AC-02", missing).reason


@pytest.mark.parametrize("status", ["available", "offline", "maintenance"])
def test_no_decision_when_tied(catalog, status):
    def same(profile, read):
        return replace(read(profile), value={"status": status})

    tools = tools_for(catalog, same)
    comparison = plan_decision(GUIDE, "So sánh AC-01 và AC-02", tools)
    assert len(comparison.steps) == 2 and comparison.target is None
    other = plan_decision(GUIDE, "Tìm máy thay thế AC-02", tools)
    assert other.target is None and other.summary


def test_decision_revalidates_both_and_bounds_retries(catalog):
    version = 0

    def changing(profile, read):
        nonlocal version
        if profile.id == AC2:
            version += 1
            return replace(read(profile), version=version)
        return read(profile)

    tools = tools_for(catalog, changing)
    result = plan_decision(GUIDE, "So sánh AC-01 và AC-02", tools)
    assert result.reason and result.target is None and tools.replans == 2 and version == 6
    tools.deadline = tools.clock()
    assert plan_decision(GUIDE, "Tìm máy thay thế AC-02", tools).reason


def test_decision_uses_planner_before_splitting_and_prevents_partial_actions(catalog):
    question = "So sánh AC 02 và AC 01"
    directory, _ = catalog
    result = answer_turn(directory[GUIDE], question, tools_for(catalog), plan=True)
    assert result.status == "ok" and result.target == AC1 and not result.handoff
    assert "ngoại tuyến" in result.answer and "sẵn sàng" in result.answer
    assert result.answer.index(AC2) < result.answer.index(AC1)
    assert [s["executor"] for s in result.steps] == [AC2, AC1]
    assert [key for key, _ in result.evidence] == [AC2, AC1]
    for receiver, prompt in (
        (GUIDE, question + " rồi gặp giảng viên"),
        (GUIDE, "Tìm thiết bị thay thế AC-02, rồi bật máy"),
        (LECTURER, question),
    ):
        denied = answer_turn(directory[receiver], prompt, tools_for(catalog), plan=True)
        assert denied.status == "unknown" and denied.target is None and not denied.steps


@pytest.mark.parametrize("q", [
    "So sánh hai máy lạnh, máy nào dùng được?",
    "So sánh cả hai điều hòa",
    "So sánh điều hòa số 1 với máy lạnh số 2",
    "Máy nào thay thế AC 02?",
])
def test_spoken_decision(catalog, q):
    turn = answer_turn(catalog[0][GUIDE], q, tools_for(catalog), plan=True)
    assert turn.status == "ok" and turn.target == AC1
    assert AC1 in turn.answer and AC2 in turn.answer


def test_spoken_pair_is_unambiguous(catalog):
    tools = tools_for(catalog)
    question = "So sánh hai máy lạnh"
    assert plan_decision(GUIDE, "Đừng " + question, tools).reason
    assert plan_decision(GUIDE, question + " rồi bật AC 01", tools).reason
    tools.placement -= {AC2}
    assert plan_decision(GUIDE, question, tools).reason
    tools = tools_for(catalog)
    third = replace(tools.directory[AC2], id="P507-AC-03", object_id=UUID(int=3))
    tools.directory = {**tools.directory, third.id: third}
    tools.placement |= {third.id}
    assert plan_decision(GUIDE, question, tools).reason
    assert tools.calls == 0


@pytest.mark.parametrize("bad", [
    {"value": {"status": []}}, {"value": None}, {"committed_at": " "},
    {"version": 0}, {"version": True},
])
def test_invalid_decision_source(catalog, bad):
    def corrupt(profile, read):
        return replace(read(profile), **bad) if profile.id == AC1 else read(profile)

    result = plan_decision(GUIDE, "So sánh hai máy lạnh", tools_for(catalog, corrupt))
    assert result.reason and not result.steps and not result.target


def test_confirmation_depends_on_source_and_destination_only(catalog):
    from app.modules.agents import proposal_mapping_matches

    directory, ids = catalog
    profiles = {key: directory[key] for key in (GUIDE, AC1, AC2)}
    mapped = {key: (value, "equipment") for key, value in ids.items()}
    assert proposal_mapping_matches(profiles, mapped)
    mapped.pop(COMPUTER)
    assert proposal_mapping_matches(profiles, mapped)
    for code in (AC2, AC1):
        changed = {**mapped, code: (UUID(int=3), "equipment")}
        assert not proposal_mapping_matches(profiles, changed)
        changed.pop(code)
        assert not proposal_mapping_matches(profiles, changed)


@pytest.mark.parametrize("question,subject,target,fragment", [
    ("Chỉ mình tới máy lạnh 02", AC2, AC2, AC2),
    ("Chi em den AC 01", AC1, AC1, AC1),
    ("AC 02 có nhiệm vụ gì?", AC2, None, "điều chỉnh nhiệt độ"),
    ("Nhiệm vụ của điều hòa 01 là gì?", AC1, None, "điều chỉnh nhiệt độ"),
])
def test_guided_answer_evidence(catalog, question, subject, target, fragment):
    turn = answer_turn(catalog[0][GUIDE], question, tools_for(catalog), plan=True)
    assert (turn.status, turn.target) == ("ok", target)
    assert fragment in turn.answer
    assert turn.source and subject in turn.answer


@pytest.mark.parametrize("question", [
    "Đừng chỉ mình tới máy lạnh 02",
    "Chỉ mình tới máy lạnh 01 rồi bật AC 02",
    "Chỉ mình tới máy lạnh 99",
    "Chỉ mình tới máy lạnh",
    "Chỉ mình tới P508-AC-02",
])
def test_spoken_location_must_not_guess(catalog, question):
    turn = answer_turn(catalog[0][GUIDE], question, tools_for(catalog), plan=True)
    assert turn.target is None


@pytest.mark.parametrize("room", [
    "P.508", "P 508", "P-508", "508", "số 508", "P508A", "P507A", "P507 và P.508",
])
def test_explicit_foreign_room_never_uses_local_alias(catalog, room):
    def unexpected_read(*_):
        pytest.fail("Foreign room must not read local state")

    tools = tools_for(catalog, unexpected_read)
    for receiver, question in [
        (GUIDE, "Chỉ chỗ đặt máy lạnh thứ hai"),
        (AC2, "Bạn dùng để làm gì"),
        (GUIDE, "Tìm thiết bị làm việc nhóm"),
    ]:
        query = f"{question} trong phòng {room}"
        assert reference_candidates(query, catalog[0], current=receiver) is None
        turn = answer_turn(catalog[0][receiver], query, tools, plan=True)
        assert turn.status == "unknown" and turn.target is None and not turn.evidence


@pytest.mark.parametrize("room", ["P507", "P.507", "507", "P 507", "P-507"])
def test_local_room_does_not_hide_device_number(catalog, room):
    query = f"Chỉ chỗ đặt máy lạnh thứ hai trong phòng {room}"
    turn = answer_turn(catalog[0][GUIDE], query, tools_for(catalog), plan=True)
    assert turn.status == "ok" and turn.target == AC2


@pytest.mark.parametrize("scope", [
    "ở 508", "tại 508", "trong phòng 507 và 508", "P507 và 508", "508", "phòng B508",
])
def test_unresolved_room_blocks_lookup(catalog, scope):
    def forbidden(*_):
        pytest.fail("Unexpected local observation")

    tools = tools_for(catalog, forbidden)
    for prefix in ["Chỉ chỗ đặt máy lạnh thứ hai", "Tìm máy thay thế AC 02"]:
        turn = answer_turn(catalog[0][GUIDE], f"{prefix} {scope}", tools, plan=True)
        assert turn.status == "unknown" and turn.target is None and not turn.evidence


def test_scoped_decision_and_device_ordinal(catalog):
    from app.modules.agent_routing import other_room

    assert not other_room("thiết bị số 123 tại P.507", GUIDE)
    assert not other_room("máy lạnh 02 ở phòng số 507", GUIDE)
    tools = tools_for(catalog)
    for q, expected in [
        ("Xin tìm máy thay thế AC 02 tại P.507", AC1),
        ("Đừng tìm máy thay thế AC 02 tại P.507", None),
        ("Chỉ tới AC 02 giúp em", AC2),
    ]:
        assert answer_turn(catalog[0][GUIDE], q, tools, plan=True).target == expected


def test_guide_room_question_and_pronoun_do_not_move_camera(catalog):
    tools = tools_for(catalog)
    for key, q in [
        (GUIDE, "Xin chào, bạn đang hướng dẫn tại phòng nào ạ?"),
        (AC1, "Vai tro cua ban la gi (dieu hoa so mot)?"),
    ]:
        turn = answer_turn(catalog[0][key], q, tools, plan=True)
        assert turn.status == "ok" and turn.target is None and "P507" in turn.answer


def test_replacement_keeps_room_and_write_guards(catalog):
    tools = tools_for(catalog)
    for q, expected in [
        ("Giúp mình chọn thiết bị thay thế cho AC-02 ở P507", AC1),
        ("Tư vấn thiết bị thay thế cho AC-02 ở P508", None),
        ("Đừng tư vấn thiết bị thay thế cho AC-02", None),
        ("Tắt AC-02 và chọn thiết bị thay thế cho AC-02", None),
        ("Tôi cần một thiết bị thay thế cho AC-02 ở P507", AC1),
    ]:
        assert answer_turn(catalog[0][GUIDE], q, tools, plan=True).target == expected
