"""Local preview checks. No persistent data, microphone or server required."""

import json
import runpy
from io import BytesIO
from pathlib import Path

import pytest

from app.modules import agent_provider


@pytest.fixture
def launcher(monkeypatch, tmp_path):
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path))
    monkeypatch.setenv("AIRC_AGENT_DEMO", "1")
    monkeypatch.setenv("AIRC_P507_PROVIDER", "ollama")
    module = runpy.run_path(str(Path(__file__).resolve().parents[3] / "tools/airc_demo.py"))
    assert module["DEMO"] == tmp_path / "AIRC/P507-voice"
    return module


@pytest.mark.parametrize("installed", [True, False])
def test_voice_profile(launcher, monkeypatch, installed):
    monkeypatch.setattr(agent_provider, "warm_demo_model", lambda: installed)
    env = {"AGENT_LOCAL_PORT": "3333"}
    launcher["configure_provider"](env)
    assert env["AGENT_SEMANTIC_ENABLED"] == "1"
    if installed:
        assert env["AGENT_LOCAL_MODEL"] == "qwen2.5:0.5b" and env["AGENT_LOCAL_PORT"] == "11434"
    else:
        assert env["AGENT_LOCAL_MODEL"] == "p507-words-v1" and "AGENT_LOCAL_PORT" not in env


def test_untracked_probe(launcher, monkeypatch):
    def open_probe(req, timeout):
        assert req.full_url == "http://127.0.0.1:4174/api/agents/ask"
        assert json.loads(req.data)["consent"] is False
        return BytesIO(json.dumps(dict(
            agent_id="P507-GUIDE", status="ok", metrics_recorded=False,
            answer="ok", analysis_path="llm",
        )).encode())

    monkeypatch.setattr(launcher["HTTP"], "open", open_probe)
    check = launcher["check_voice_route"]
    assert check({"agents": [{"id": "P507-GUIDE"}]}) == "llm"
    with pytest.raises(launcher["DemoError"]):
        check({"agents": []})


def test_github_archive_matches_windows_line_endings_only(launcher, tmp_path):
    source, release = tmp_path / "windows", tmp_path / "github"
    original = b"api==1\r\nhash=0123\r\n"
    source.write_bytes(original)
    release.write_bytes(original.replace(b"\r\n", b"\n"))
    assert launcher["same_lockfile"](source, release)
    for changed in (b"api==2\nhash=0123\n", b"api==1\nhash=0124\n", b"api==1\rhash=0123\n"):
        release.write_bytes(changed)
        assert not launcher["same_lockfile"](source, release)
    assert source.read_bytes() == original


def test_loopback_probe(launcher):
    launcher["check_loopback"]()
    assert not launcher["DATA"].exists()


@pytest.mark.parametrize("failure", [PermissionError(10013, "Denied"), TimeoutError()])
def test_blocked_loopback_stops_before_resources(launcher, monkeypatch, failure):
    def blocked(address, timeout):
        assert address[0] == "127.0.0.1" and address[1] > 0 and timeout == 2
        raise failure

    monkeypatch.setattr(launcher["socket"], "create_connection", blocked)
    with pytest.raises(launcher["DemoError"], match="Local TCP check failed"):
        launcher["preflight"]()
    assert not launcher["DEMO"].exists()


def test_reopened_demo_does_not_report_old_inference(launcher, monkeypatch, capsys):
    show = launcher["show_site"]
    monkeypatch.setitem(show.__globals__, "read_status", lambda: {"mode": "hybrid", "probe": "llm"})
    registry = {"agents": [{"id": "P507-GUIDE"}], "provider_mode": "hybrid"}
    monkeypatch.setitem(show.__globals__, "request_json", lambda _: registry)

    def unavailable(req, timeout):
        assert json.loads(req.data)["consent"] is False
        return BytesIO(json.dumps(dict(
            agent_id="P507-GUIDE", status="unknown", metrics_recorded=False,
            answer="unknown", analysis_path="llm",
        )).encode())

    monkeypatch.setattr(launcher["HTTP"], "open", unavailable)
    show(False, refresh=True)
    output = capsys.readouterr().out
    assert "probe: unconfirmed" in output and "probe: llm" not in output
