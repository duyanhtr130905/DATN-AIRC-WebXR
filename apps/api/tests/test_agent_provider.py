import json

import httpx
import pytest

from app.core.config import Settings
from app.modules.agent_provider import LocalSelector, rank_passage, select_passage

PROFILE = "Phòng có bàn.\r\n\r\nMáy chiếu dùng cho trình bày."
QUESTION = "Giới thiệu máy chiếu? visitor-secret"
EXPECTED = "Máy chiếu dùng cho trình bày."


def test_structured_without_http(monkeypatch):
    monkeypatch.setattr(httpx, "Client", lambda **kwargs: pytest.fail("unexpected HTTP"))
    settings = Settings(_env_file=None, agent_local_model=None, agent_local_port=None)
    assert settings.agent_local_model is None and settings.agent_local_port is None
    assert select_passage(PROFILE, QUESTION) == EXPECTED
    assert select_passage(EXPECTED, QUESTION, LocalSelector(1234, "local")) == EXPECTED


@pytest.mark.parametrize("reply", ["1", "0", "2", "-1", "invented", "timeout", "redirect", "big"])
def test_local_selection(monkeypatch, reply):
    def handler(request):
        assert str(request.url) == "http://127.0.0.1:1234/v1/chat/completions"
        assert b"visitor-secret" not in request.content
        payload = json.loads(request.content)
        assert json.loads(payload["messages"][1]["content"])["passages"][0] == EXPECTED
        if reply == "timeout":
            raise httpx.ReadTimeout("mock")
        if reply == "redirect":
            return httpx.Response(302, headers={"location": "http://example.invalid"})
        if reply == "big":
            return httpx.Response(200, stream=httpx.ByteStream(b" " * 16385))
        data = json.dumps({"choices": [{"message": {"content": reply}}]}).encode()
        return httpx.Response(200, stream=httpx.ByteStream(data))

    client = httpx.Client

    def factory(**kwargs):
        assert kwargs == dict(trust_env=False, follow_redirects=False, timeout=1.0)
        return client(transport=httpx.MockTransport(handler), **kwargs)

    monkeypatch.setattr(httpx, "Client", factory)
    answer = select_passage(PROFILE, QUESTION, LocalSelector(1234, "local"))
    assert answer == ("Phòng có bàn." if reply == "1" else EXPECTED)

    _, result = rank_passage(PROFILE, QUESTION, LocalSelector(1234, "local"))
    expected = "selected" if reply in ("1", "0") else "timeout" if reply == "timeout" else "error"
    assert result == expected
