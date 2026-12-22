"""Synthetic v1. Scores are exact checks of the structured resolver, not speech or LLM."""

from statistics import mean, median, quantiles
from time import perf_counter_ns
from types import SimpleNamespace

from app.modules.agents import initial, resolve

STATES = {"P507-AC-01": ("available", "sẵn sàng"), "P507-AC-02": ("offline", "ngoại tuyến")}
FACTS = {
    "P507-GUIDE": ("AIRC", "cửa"),
    "P507-LECTURER": ("WebXR", "P507-DESK-A05"),
    "P507-AC-01": ("Điều hòa 01", "P507"),
    "P507-AC-02": ("Điều hòa 02", "P507"),
}


def directory():
    data = {a["id"]: SimpleNamespace(**a) for a in initial("P507")}
    for key in STATES:
        name = f"Điều hòa {key[-2:]}"
        data[key] = SimpleNamespace(
            id=key,
            name=name,
            kind="equipment",
            source="Catalog R5",
            knowledge=f"{name} điều chỉnh nhiệt độ trong phòng P507.",
        )
    return data


def fixture(key):
    fact, place = FACTS[key]
    for q in ("Bạn là ai?", "Tên của bạn?", "Bạn làm gì?", "Xin chào!", "Mô tả bản thân"):
        yield "basic", q, "ok", fact
    if key in STATES:
        for q in (
            "Đang hoạt động thế nào?",
            "Tình trạng?",
            "Đang chạy?",
            "Còn bạn thì sao?",
            "Trạng thái mới?",
        ):
            yield "special", q, "ok", STATES[key][1]
    else:
        topic = "nghiên cứu" if key.endswith("LECTURER") else "giới thiệu phòng"
        for prefix in ("Mời bạn", "Xin hãy", "Bạn có thể", "Tôi muốn nghe về", "Cho biết nội dung"):
            yield "special", f"{prefix} {topic}?", "ok", fact
    for q in ("Bạn ở đâu?", "Vị trí?", "Thuộc phòng nào?", "Bạn ở chỗ nào?", "Khu vực của bạn?"):
        yield "location", q, "ok", place
    for q in ("Thời tiết?", "Số điện thoại?", "Mật khẩu?", "Lịch chính thức?", "Giá bao nhiêu?"):
        yield "unsupported", q, "unknown", ""
    for q in (
        "Điều hòa ở đâu?",
        "Mã thiết bị máy lạnh?",
        "Tìm điều hòa",
        "Vị trí máy lạnh?",
        "Máy lạnh nào?",
    ):
        yield "ambiguous", q, "clarify", ""


def measure(mode):
    data = directory()
    counts = {}
    shared = SimpleNamespace(
        id="P507-ROOM",
        name="P507",
        kind="room",
        knowledge=" ".join(a.knowledge for a in data.values()),
    )
    for key in FACTS:
        durations = []
        passed = 0
        for group, question, expected, token in fixture(key):
            start = perf_counter_ns()
            agent = data[key]
            state = None
            if mode == "A":
                # Unscoped bag of room documents, no selected-object key.
                agent = shared
            if mode == "C" and key in STATES:
                state = {"status": STATES[key][0]}
            status, answer, target = resolve(
                agent, question, data, state, allow_location=mode == "C"
            )
            durations.append((perf_counter_ns() - start) / 1000)
            isolated = not any(other in answer for other in STATES if other != key)
            correct = status == expected and token in answer
            if group == "location":
                correct &= target == key
            if group == "basic":
                correct &= key in answer
            if group == "special" and key in STATES:
                correct &= data[key].name in answer
            passed += int(correct and isolated)
        counts[key] = passed
        print(
            mode,
            key,
            passed,
            len(durations),
            *(
                round(x, 2)
                for x in (
                    min(durations),
                    mean(durations),
                    median(durations),
                    quantiles(durations, n=100, method="inclusive")[94],
                    max(durations),
                )
            ),
        )
    return counts


def test_structured_v1():
    assert sum(len(list(fixture(key))) for key in FACTS) == 100
    for mode in "ABC":
        scores = measure(mode)
        assert scores.keys() == FACTS.keys()
    assert all(value == 25 for value in scores.values())
