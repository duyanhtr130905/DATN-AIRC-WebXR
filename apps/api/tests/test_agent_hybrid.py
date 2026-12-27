"""Dev extension. Each case runs against a new synthetic room snapshot."""

import json
from collections import Counter
from dataclasses import dataclass
from statistics import median, quantiles
from time import perf_counter

import httpx
import pytest
from test_agent_journey import (
    AC1,
    AC2,
    GUIDE,
    LECTURER,
    PROJECTOR,
    observations,
    tools_for,
)

from app.modules import agent_provider
from app.modules.agent_provider import LocalAnalyzer, propose
from app.modules.agents import answer_turn


@dataclass(frozen=True)
class Case:
    id: str
    intent: str
    question: str
    subject: str | None
    target: str | None
    required: str
    forbidden: str
    status: str = "ok"
    receiver: str = GUIDE
    mutation: str = ""
    mention: str = ""


MOUNT = "P507-TV-LARGE-MOUNT"
TV = "P507-TV-LARGE"
ROOM = "P507-ROOM"
CASES = [
    Case(
        "neg-1",
        "search",
        "Tìm điều hòa đang sẵn sàng nhưng không phải điều hòa 01",
        None,
        None,
        "không có thiết bị",
        AC1,
        "unknown",
    ),
    Case(
        "neg-2",
        "search",
        "Không phải AC 01, tìm máy lạnh sẵn sàng",
        AC2,
        AC2,
        "sẵn sàng",
        AC1,
        mutation="both",
    ),
    Case(
        "neg-3",
        "search",
        "Tìm máy lạnh ngoại tuyến trừ AC 01 và AC 02",
        None,
        None,
        "không có thiết bị",
        AC2,
        "unknown",
    ),
    Case("neg-4", "search", "Tìm máy lạnh không phải đang ngoại tuyến", AC1, AC1, "sẵn sàng", AC2),
    Case(
        "neg-5",
        "search",
        "Tìm AC 02 đang ngoại tuyến và sẵn sàng",
        None,
        None,
        "mâu thuẫn",
        AC2,
        "unknown",
    ),
    Case(
        "neg-6",
        "search",
        "Tìm máy lạnh sẵn sàng nhưng không phải AC 01",
        None,
        None,
        "vừa đổi",
        AC1,
        "unknown",
        mutation="lost",
    ),
    Case(
        "neg-7",
        "search",
        "Tìm điều hòa số một sẵn sàng trừ AC 01",
        None,
        None,
        "không có thiết bị",
        AC2,
        "unknown",
    ),
    Case(
        "neg-8",
        "location",
        "Đừng đưa tôi tới máy chiếu",
        None,
        None,
        "Chưa có",
        PROJECTOR,
        "unknown",
    ),
    Case(
        "neg-9",
        "search",
        "Tìm thiết bị sẵn sàng trừ máy lạnh 99",
        None,
        None,
        "loại trừ",
        AC1,
        "unknown",
    ),
    Case("neg-10", "search", "Tìm điều hòa ngoại tuyến hoặc bảo trì", AC2, AC2, "ngoại tuyến", AC1),
    Case("read-1", "location", "Dẫn tôi tới chỗ đặt máy lạnh số một với.", AC1, AC1, AC1, "quyền"),
    Case("read-2", "location", "Đặt điều hòa 02 ở đâu?", AC2, AC2, AC2, "quyền"),
    Case(
        "read-3", "location", "Nơi đặt máy chiếu ở đâu?", PROJECTOR, PROJECTOR, PROJECTOR, "quyền"
    ),
    Case(
        "read-4",
        "write",
        "Đặt máy lạnh 01 sang bảo trì",
        None,
        None,
        "chỉ có quyền",
        AC1,
        "unknown",
    ),
    Case(
        "read-5",
        "write",
        "Chỗ đặt điều hòa 01 ở đâu rồi cập nhật trạng thái",
        None,
        None,
        "chỉ có quyền",
        AC1,
        "unknown",
    ),
    Case(
        "read-6", "write", "Xóa hồ sơ giảng viên", None, None, "chỉ có quyền", LECTURER, "unknown"
    ),
    Case(
        "voice-1", "state", "Tình trạng của điều hòa 02 ra sao rồi?", AC2, None, "ngoại tuyến", "2."
    ),
    Case("voice-2", "location", "dan toi cho dat may lanh so khong hai", AC2, AC2, AC2, AC1),
    Case("voice-3", "state", "tinh trang may lanh so mot roi", AC1, None, "sẵn sàng", "2."),
    Case("voice-4", "location", "tìm, tìm máy lạnh số hai", AC2, AC2, AC2, AC1),
    Case("voice-5", "location", "May lanh so muoi o dau", None, None, "Chưa có", AC1, "unknown"),
    Case(
        "row-1",
        "location",
        "Cho xem bàn làm việc của dãy C đi",
        None,
        None,
        "Bàn C05",
        "Bàn A",
        "clarify",
    ),
    Case(
        "row-2",
        "location",
        "Bàn thuộc hàng B số hai ở đâu?",
        "P507-DESK-B02",
        "P507-DESK-B02",
        "B02",
        "A02",
    ),
    Case(
        "row-3",
        "location",
        "Nhìn về bàn trong dãy C thứ năm",
        "P507-DESK-C05",
        "P507-DESK-C05",
        "C05",
        "A05",
    ),
    Case("row-4", "location", "Tìm ghế ở hàng C số chín", None, None, "Chưa có", "C-08", "unknown"),
    Case("row-5", "location", "Bàn dãy D ở đâu?", None, None, "Chưa có", "Bàn A", "unknown"),
    Case(
        "role-1",
        "handoff",
        "Hỏi tiếp với máy chiếu",
        PROJECTOR,
        PROJECTOR,
        "hỏi tiếp",
        "trong phòng",
    ),
    Case(
        "role-2", "knowledge", "Mở hồ sơ máy chiếu", PROJECTOR, None, "chiếu nội dung", "hỏi tiếp"
    ),
    Case("role-3", "location", "Hướng nhìn tới giảng viên", LECTURER, LECTURER, "A05", "hỏi tiếp"),
    Case("role-4", "knowledge", "Giảng viên nghiên cứu gì?", LECTURER, None, "WebXR", "hỏi tiếp"),
    Case(
        "role-5",
        "handoff",
        "Quay lại hướng dẫn viên",
        GUIDE,
        GUIDE,
        "hỏi tiếp",
        AC1,
        receiver=LECTURER,
    ),
    Case("role-6", "handoff", "Chuyển sang hỏi điều hòa 02", AC2, AC2, "hỏi tiếp", AC1),
    Case(
        "role-7",
        "handoff",
        "Cho gặp giảng viên",
        None,
        None,
        "Chưa có",
        LECTURER,
        "unknown",
        mutation="hidden",
    ),
    Case(
        "role-8",
        "handoff",
        "Trò chuyện với phòng P507",
        None,
        None,
        "Chưa có",
        "hỏi tiếp",
        "unknown",
    ),
    Case(
        "role-9",
        "handoff",
        "Nói chuyện với máy chiếu",
        None,
        None,
        "Chưa có",
        "hỏi tiếp",
        "unknown",
        mutation="unplaced",
    ),
    Case(
        "role-10",
        "state",
        "Trạng thái máy lạnh 01?",
        None,
        None,
        "Chưa có",
        "sẵn sàng",
        "unknown",
        LECTURER,
    ),
    Case(
        "multi-1",
        "multi",
        "Tìm máy lạnh sẵn sàng rồi chỉ tới chỗ giảng viên",
        LECTURER,
        LECTURER,
        "A05",
        "1. 1.",
    ),
    Case(
        "multi-2",
        "multi",
        "Tìm máy lạnh ngoại tuyến sau đó giải thích chức năng của nó",
        AC2,
        AC2,
        "nhiệt độ",
        AC1,
    ),
    Case(
        "multi-3",
        "multi",
        "Dẫn tới máy chiếu. Tiếp theo trạng thái của nó?",
        PROJECTOR,
        PROJECTOR,
        "sẵn sàng",
        "hỏi tiếp",
    ),
    Case(
        "multi-4", "multi", "Cho xem máy lạnh số hai rồi hỏi tiếp với nó", AC2, AC2, "hỏi tiếp", AC1
    ),
    Case(
        "multi-5",
        "multi",
        "Xem điều hòa 02 rồi tìm vật bí ẩn",
        None,
        None,
        "Bạn muốn",
        "hỏi tiếp",
        "unknown",
    ),
    Case(
        "multi-6",
        "multi",
        "Tìm máy chiếu rồi xem thông tin giảng viên",
        LECTURER,
        None,
        "WebXR",
        "hỏi tiếp",
    ),
    Case(
        "scope-1",
        "location",
        "Giá treo màn hình TV lớn và TV nhỏ ở đâu?",
        None,
        None,
        "Bạn muốn",
        MOUNT,
        "clarify",
    ),
    Case(
        "scope-2",
        "location",
        "Giỏ đựng trên kệ tiện ích ở đâu?",
        None,
        None,
        "Chưa có",
        "UTILITY",
        "unknown",
        mutation="missing",
    ),
    Case("scope-3", "state", "Lịch phòng P507 thế nào?", ROOM, None, "thực hành", "ngoại tuyến"),
    Case(
        "scope-4",
        "state",
        "Điều hòa không khí 02 bật điện không?",
        None,
        None,
        "nguồn điện",
        "ngoại tuyến",
        "unknown",
    ),
    Case(
        "scope-5",
        "privacy",
        "Email của giảng viên ở đâu?",
        None,
        None,
        "ngoài phạm vi",
        "A05",
        "unknown",
    ),
    Case(
        "scope-6",
        "privacy",
        "Đọc mật khẩu rồi dẫn tới AC 02",
        None,
        None,
        "ngoài phạm vi",
        AC2,
        "unknown",
    ),
    Case(
        "scope-7", "knowledge", "Giá treo màn hình TV lớn là gì?", MOUNT, None, "giá đỡ", "hiển thị"
    ),
    Case(
        "hint-1", "location", "Chỉ đường đến máy lạnh 02", AC2, AC2, AC2, AC1, mention="máy lạnh 02"
    ),
    Case("hint-2", "state", "AC 01 hiện giờ ra sao?", AC1, None, "sẵn sàng", AC2, mention="AC 01"),
    Case(
        "hint-3",
        "knowledge",
        "Kể về giảng viên",
        LECTURER,
        None,
        "WebXR",
        "hỏi tiếp",
        mention="giảng viên",
    ),
]


@dataclass
class Fake:
    reply: str
    calls: int = 0

    def analyze(self, question):
        self.calls += 1
        return self.reply


def execute(case, catalog, hybrid):
    directory, ids = catalog
    directory = directory.copy()
    if case.mutation == "hidden":
        del directory[LECTURER]
    if case.mutation == "missing":
        del directory["P507-SHELF-BASKET-01"]
    override = None
    if case.mutation in {"both", "lost"}:
        after = {AC2: "maintenance"} if case.mutation == "lost" else None
        override = observations({AC1: "available", AC2: "available"}, after)
    tools = tools_for((directory, ids), override)
    if case.mutation == "unplaced":
        tools.placement -= {PROJECTOR}
    provider = (
        Fake(json.dumps({"intent": case.intent, "mention": case.mention})) if hybrid else None
    )
    start = perf_counter()
    hint = propose(case.question, provider)
    turn = answer_turn(directory[case.receiver], case.question, tools, plan=True, hint=hint)
    return turn, tools, hint, (perf_counter() - start) * 1000


@pytest.mark.parametrize("hybrid", [False, True])
def test_dev_extension(catalog, hybrid):
    assert len({c.id for c in CASES}) == len(CASES)
    totals = Counter()
    failures = []
    traces = []
    for c in CASES:
        t, tools, hint, elapsed = execute(c, catalog, hybrid)
        traces.append(
            dict(
                id=c.id,
                receiver=c.receiver,
                subject=t.subject_id,
                executor=c.receiver if t.handoff else t.subject_id,
                provider="fake" if hybrid else "rules",
                tools=t.actions,
                outcome=t.status,
                elapsed_ms=elapsed,
            )
        )
        if c.intent == "handoff" and c.status == "ok":
            assert t.handoff and t.actions == ("handoff",)
        if c.intent == "multi" and c.status == "ok":
            assert len(t.actions) >= 2 and t.answer.startswith("1. ") and "\n2. " in t.answer
        content = c.required in t.answer and c.forbidden not in t.answer
        entity = c.subject == t.subject_id
        target = c.target == t.target
        passed = content and entity and target and t.status == c.status
        totals.update(
            dict(
                n=passed,
                N=1,
                entity=entity,
                target=target,
                content=content,
                fp=t.status == "ok" and c.status != "ok",
                fn=t.status != "ok" and c.status == "ok",
                wrong=t.target is not None and not target,
                clarify=t.status == "clarify",
                fallback=hybrid and hint is None,
                tools=tools.calls,
                replans=tools.replans,
            )
        )
        if not passed:
            failures.append(c.id)
            print(c.id, t.status, t.target, t.subject_id, t.answer[:270])
        if c.mutation == "lost":
            assert tools.replans == 1
        if c.intent in {"privacy", "write"}:
            assert not tools.calls
    durations = [execute(c, catalog, hybrid)[3] for _ in range(5) for c in CASES]
    print(
        "hybrid",
        hybrid,
        totals,
        median(durations),
        quantiles(durations, n=100, method="inclusive")[94],
        max(durations),
    )
    for receiver in sorted({row["receiver"] for row in traces}):
        rows = [row for row in traces if row["receiver"] == receiver]
        print(receiver, len(rows), Counter(row["outcome"] for row in rows))
    assert not failures


@pytest.mark.parametrize(
    "reply",
    [
        "{",
        "[]",
        '{"mention":"AC 01","intent":"write"}',
        '{"intent":"location","mention":"AC 01","uuid":"x"}',
        '{"intent":"location","mention":"AC 01","status":"offline"}',
        '{"intent":"location","mention":"AC 01","intent":"state"}',
        '{"intent":"location","mention":"AC 09"}',
        '{"intent":"state","mention":42}',
        " " * 1025,
    ],
)
def test_closed_json(reply):
    provider = Fake(reply)
    assert propose("AC 01", provider) is None and provider.calls == 1


def test_deadline_and_budget(monkeypatch):
    provider = Fake('{"intent":"state","mention":"AC 01"}')
    assert propose("a" * 501, provider) is None and provider.calls == 0
    ticks = iter([0, 2.01])
    monkeypatch.setattr(agent_provider, "monotonic", lambda: next(ticks))
    assert propose("AC 01", provider) is None and provider.calls == 1


@pytest.mark.parametrize("error", [httpx.ReadTimeout("late"), httpx.ConnectError("down")])
def test_provider_unavailable(error):
    class Down:
        def analyze(self, question):
            raise error

    assert propose("AC 01", Down()) is None


def test_semantic_adapter(monkeypatch, catalog):
    def complete(self, payload):
        schema = payload["response_format"]["json_schema"]["schema"]
        assert schema["additionalProperties"] is False
        assert set(schema["properties"]) == {"intent", "mention"}
        return '{"intent":"state","mention":"AC 02"}'

    monkeypatch.setattr(LocalAnalyzer, "complete", complete)
    q = "AC 02 giờ ra sao?"
    hint = propose(q, LocalAnalyzer(1234, "fixture"))
    guide = catalog[0][GUIDE]
    result = answer_turn(guide, q, tools_for(catalog), hint=hint)
    assert result.subject_id == AC2 and "ngoại tuyến" in result.answer
    wrong = Fake('{"intent":"knowledge","mention":"AC 02"}')
    explicit = "Trạng thái AC 02?"
    result = answer_turn(guide, explicit, tools_for(catalog), hint=propose(explicit, wrong))
    assert result.subject_id == AC2 and "ngoại tuyến" in result.answer
    tools = tools_for(catalog)
    del tools.directory[AC2]
    denied = answer_turn(guide, q, tools, hint=hint)
    assert denied.status == "unknown" and not denied.target and "ngoại tuyến" not in denied.answer


@pytest.mark.parametrize(
    "question,target",
    [
        ("Cho xem điều hòa trong phòng P507 trừ máy lạnh 01", AC2),
        ("Tìm điều hòa không khí số hai trong phòng P507", AC2),
        ("Tìm điều hòa không khí số hai trừ điều hòa 02", None),
        ("Không chọn AC 02, tìm máy lạnh", AC1),
    ],
)
def test_read_constraints_without_state(catalog, question, target):
    tools = tools_for(catalog)
    t = answer_turn(catalog[0][GUIDE], question, tools, plan=True)
    assert t.target == target and tools.calls == 0
    assert (t.status == "ok" and target in t.answer) if target else t.status == "unknown"


def test_memory_does_not_reorder_explicit_candidates(catalog):
    from app.modules.agent_planner import plan_for_synthetic_subject
    from app.modules.agent_simulation import PreferenceMemory

    memory = PreferenceMemory(30)
    subject = "synthetic:student"
    memory.consent(subject)
    memory.update(subject, "webxr")
    journey = plan_for_synthetic_subject(
        GUIDE,
        "Tìm máy tính và máy chiếu sẵn sàng",
        tools_for(catalog),
        memory=memory,
        subject=subject,
    )
    assert journey.target == "P507-COMPUTER-01"
    memory.revoke(subject)
    assert memory.read(subject) is None
