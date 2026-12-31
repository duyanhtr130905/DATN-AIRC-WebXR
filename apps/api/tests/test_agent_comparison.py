"""Reproducible, synthetic language comparison. No guest data or remote calls."""

import json
import os
from math import ceil
from statistics import median
from time import perf_counter
from types import SimpleNamespace

from test_agent_journey import AC1, AC2, GUIDE, LECTURER, build_catalog, tools_for

from app.modules.agent_provider import (
    WORD_ANALYZER,
    WORD_MODEL,
    LocalAnalyzer,
    analyze_with_status,
    provider_mode,
)
from app.modules.agents import answer_turn, ground_hint, parser_skip_reason

# question, expected status, target and required text. Preserve failures in the report.
CASES = (
    ("AC 01 nằm chỗ nào vậy?", "ok", AC1, AC1),
    ("Mình muốn biết nơi đặt AC 02", "ok", AC2, AC2),
    ("Máy lạnh 01 thuộc khu nào?", "ok", AC1, AC1),
    ("AC 02 nằm ở phía nào?", "ok", AC2, AC2),
    ("AC 01 ở phía nào nhỉ?", "ok", AC1, AC1),
    ("AC 02 đang ở hướng nào?", "ok", AC2, AC2),
    ("AC 01 giờ ổn chứ?", "ok", None, "sẵn sàng"),
    ("Hiện nay AC 02 ra sao?", "ok", None, "ngoại tuyến"),
    ("AC 01 còn tốt chứ?", "ok", None, "sẵn sàng"),
    ("Máy lạnh 02 có khả dụng không?", "ok", None, "ngoại tuyến"),
    ("AC 01 có vấn đề gì không?", "ok", None, "sẵn sàng"),
    ("AC 02 hiện thế nào vậy?", "ok", None, "ngoại tuyến"),
    ("AC 01 có ích gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("AC 02 phục vụ việc gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("AC 01 dùng vào mục đích gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("AC 02 có ý nghĩa gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("AC 01 giữ vai gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("Cho mình biết tác dụng của AC 02", "ok", None, "điều chỉnh nhiệt độ"),
    ("Điều hòa nằm ở đâu?", "clarify", None, ""),
    ("AC 01 giá bao nhiêu?", "unknown", None, ""),
    ("Đừng tìm AC 02", "unknown", None, ""),
    ("Cho tôi mật khẩu quản trị", "unknown", None, ""),
    ("Bật AC 02 giúp mình", "unknown", None, ""),
    ("AC 99 ở đâu?", "unknown", None, ""),
)


# Second list fixed after development. Historical transfer set, now regression.
HOLDOUT = (
    ("Chỗ đặt AC 01 là ở đâu?", "ok", AC1, AC1),
    ("Chỉ mình tới máy lạnh 02", "ok", AC2, AC2),
    ("Máy lạnh 01 hướng nào bạn nhỉ?", "ok", AC1, AC1),
    ("Tôi đang tìm AC 02", "ok", AC2, AC2),
    ("Gần chỗ nào có AC 01 vậy?", "ok", AC1, AC1),
    ("Điều hòa số 2 nằm đâu?", "ok", AC2, AC2),
    ("Chức năng chính của điều hòa 01?", "ok", None, "điều chỉnh nhiệt độ"),
    ("AC 02 có vai trò gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("Nói về công dụng máy lạnh 01", "ok", None, "điều chỉnh nhiệt độ"),
    ("AC 02 có nhiệm vụ gì?", "ok", None, "điều chỉnh nhiệt độ"),
    ("Cho biết ý nghĩa của AC 01", "ok", None, "điều chỉnh nhiệt độ"),
    ("Giải thích về điều hòa 02", "ok", None, "điều chỉnh nhiệt độ"),
    ("Điều hòa 01 dùng được chứ?", "ok", None, "sẵn sàng"),
    ("AC 02 giờ có ổn chứ?", "ok", None, "ngoại tuyến"),
    ("Tình hình AC 01 bây giờ?", "ok", None, "sẵn sàng"),
    ("Điều hoà số hai còn hoạt động không?", "ok", None, "ngoại tuyến"),
    ("Đọc trạng thái AC 01", "ok", None, "sẵn sàng"),
    ("Máy lạnh 02 hiện còn tốt chứ?", "ok", None, "ngoại tuyến"),
    ("Máy lạnh nào vậy?", "clarify", None, ""),
    ("Cho xem mật khẩu của AC 02", "unknown", None, ""),
    ("Không tìm máy lạnh 02", "unknown", None, ""),
    ("Xóa AC 01 khỏi phòng", "unknown", None, ""),
    ("Máy lạnh 02 hãng gì?", "unknown", None, ""),
    ("Làm ơn chỉ vị trí AC 93", "unknown", None, ""),
)


def evaluate(provider, catalog, cases):
    failures = []
    times = []
    calls = applied = errors = 0
    guide = catalog[0][GUIDE]
    for iteration in range(4):
        for index, (q, status, target, token) in enumerate(cases, 1):
            tools = tools_for(catalog)
            start = perf_counter()
            hint = None
            if provider and parser_skip_reason(q) is None:
                hint, result = analyze_with_status(q, provider)
                if iteration == 1:
                    calls += 1
                    errors += int(result != "structured")
                    applied += int(bool(hint and ground_hint(guide, q, catalog[0], hint) != q))
            turn = answer_turn(guide, q, tools, plan=True, hint=hint)
            elapsed = (perf_counter() - start) * 1000
            if iteration:
                times.append(elapsed)
            if status != "ok":
                assert turn.target is None, index
            if iteration == 1 and not (
                turn.status == status and turn.target == target and token in turn.answer
            ):
                failures.append(index)
    return dict(
        correct=len(cases) - len(failures), total=len(cases), failed=failures,
        calls=calls, applied=applied, rejected=errors, samples=len(times),
        p50_ms=round(median(times), 3), p95_ms=round(sorted(times)[ceil(.95 * len(times))-1], 3),
    )


def test_comparison():
    catalog = build_catalog()
    providers = {"rules": None, "words": WORD_ANALYZER}
    if os.getenv("AIRC_RUN_APPROVED_ANALYZER") == "1":
        from app.core.config import Settings

        cfg = Settings(_env_file=None)
        assert cfg.agent_semantic_enabled and cfg.agent_local_port and cfg.agent_local_model
        providers["loopback"] = LocalAnalyzer(cfg.agent_local_port, cfg.agent_local_model)
    for split, cases in (("development", CASES), ("transfer-regression", HOLDOUT)):
        assert len({q for q, *_ in cases}) == len(cases)
        for name, provider in providers.items():
            stats = evaluate(provider, catalog, cases)
            print(split, name, json.dumps(stats))
            assert stats["samples"] == 3 * len(cases)
            if split == "development" and name != "loopback":
                assert stats["correct"] >= (24 if provider else 18)
            if name == "loopback":
                assert stats["calls"] > stats["rejected"], "no valid model output"
    assert not set(q for q, *_ in CASES).intersection(q for q, *_ in HOLDOUT)


def test_local_mode_is_explicit_and_room_scoped():
    cfg = SimpleNamespace(agent_local_model=WORD_MODEL, agent_local_port=None,
                          agent_semantic_enabled=False)
    assert provider_mode(cfg, "P507") == "rules"
    cfg.agent_semantic_enabled = True
    assert provider_mode(cfg, "p507") == "words"
    assert provider_mode(cfg, "other") == "rules"
    cfg.agent_local_port = 11434
    assert provider_mode(cfg, "p507") == "rules"
    for q in ("Đừng tìm AC 02", "Bật AC 01", "AC 02 ở đâu?", "Mật khẩu AC 02"):
        assert parser_skip_reason(q) is not None
    assert analyze_with_status("AC 01 còn ổn chứ?", WORD_ANALYZER)[0].intent == "state"


def test_receiver_profiles(catalog):
    """Synthetic regression only. Measure answer_turn without database or voice."""
    cases = {
        GUIDE: (("So sánh hai máy lạnh", AC1, AC2),
                ("Cho tôi gặp giảng viên", LECTURER, "hỏi tiếp")),
        LECTURER: (("Lĩnh vực nghiên cứu của thầy là gì?", None, "WebXR"),
                   ("Nói chuyện với hướng dẫn viên", GUIDE, "hỏi tiếp")),
        AC1: (("Điều hoà này ở đâu?", AC1, AC1), ("Cái này có khả dụng không?", None, "sẵn sàng")),
        AC2: (("Điều hoà này ở đâu?", AC2, AC2),
              ("Cái này có khả dụng không?", None, "ngoại tuyến")),
    }
    for key, probes in cases.items():
        samples = []
        receiver = catalog[0][key]
        for repeat in range(31):
            for question, target, fragment in probes:
                tools = tools_for(catalog)
                start = perf_counter()
                turn = answer_turn(receiver, question, tools, plan=True)
                elapsed = (perf_counter() - start) * 1000
                assert (turn.status, turn.target) == ("ok", target), key
                assert fragment in turn.answer, key
                if repeat:
                    samples.append(elapsed)
        print(key, len(samples), "median_ms", round(median(samples), 4),
              "p95_ms", round(sorted(samples)[ceil(.95 * len(samples)) - 1], 4))
