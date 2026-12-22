import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database
from test_submissions import seed_operator, seed_room

from app.core.config import Settings
from app.database.models import Object
from app.main import create_app
from app.modules.agents import register
from app.modules.state.service import change_state


def test_agents_off():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/agents").status_code == 404


@pytest.mark.postgres
def test_agents_local():
    with isolated_catalog_database() as (database, url):
        login = seed_operator(database)
        with Session(database.engine) as db, db.begin():
            obj = seed_room(db, "p507")
            db.flush()
            assert register(db, "p507") == 4
            assert register(db, "p507") == 4
            change_state(
                db,
                room_id=db.get(Object, obj).room_id,
                target_kind="object",
                target_id=obj,
                state_type="equipment_status",
                value={"status": "maintenance"},
                expected_version=0,
            )
        app = create_app(
            Settings(
                _env_file=None,
                database_url=url,
                agents_enabled=True,
                room_packages_local_enabled=True,
                admin_enabled=True,
                realtime_dispatcher_enabled=False,
            )
        )
        origin = "http://127.0.0.1:5173"
        with TestClient(
            app, base_url=origin, client=("127.0.0.1", 50001), headers={"Origin": origin}
        ) as client:
            admin = "/api/admin/agents"
            ask = "/api/agents/ask"
            assert client.get(admin).status_code == 401
            assert len(client.get("/api/agents").json()["agents"]) == 4
            req = dict(agent_id="p507-object", question="Trạng thái?")
            assert "bảo trì" in client.post(ask, json=req).json()["answer"]
            req.update(consent=True, question="Giới thiệu")
            assert client.post(ask, json=req).json()["status"] == "ok"
            csrf = client.post("/api/v1/admin/login", json=login).json()["csrf"]

            def item():
                return next(
                    a for a in client.get(admin).json()["agents"] if a["id"] == "p507-object"
                )

            measured = item()["metrics"]
            assert measured["count"] == measured["successes"] == 1
            assert measured["timeouts"] == measured["errors"] == 0
            assert measured["min_ms"] == measured["max_ms"]
            path = admin + "/p507-object"
            edit = dict(
                knowledge="private",
                source="fixture",
                version=1,
                enabled=True,
                visibility="internal",
            )
            assert client.put(path, json=edit).status_code == 403
            headers = {"X-Admin-CSRF": csrf}
            assert client.put(path, json=edit, headers=headers).json() == {"version": 2}
            assert client.put(path, json=edit, headers=headers).status_code == 409
            assert item()["history"][0]["version"] == 1
            assert client.post(ask, json=req).status_code == 404
            assert "private" not in client.get("/api/agents").text
            edit.update(version=2, visibility="public", knowledge="Mô tả mới cho khách.")
            assert client.put(path, json=edit, headers=headers).json() == {"version": 3}
            updated = client.post(ask, json=req).json()
            assert updated["version"] == 3
            assert "Mô tả mới" in updated["answer"] and "private" not in updated["answer"]
            assert updated["provider_status"] == "structured"
            edit.update(version=3, enabled=False)
            assert client.put(path, json=edit, headers=headers).status_code == 200
            assert client.post(ask, json=req).status_code == 404


@pytest.mark.postgres
def test_agent_r5_isolation(monkeypatch):
    import os
    from pathlib import Path

    from sqlalchemy import select

    from app.database.agent_models import Agent
    from app.modules.p507 import R5_REVISION, ROOT, validate_mapping
    from app.modules.p507_cli import load_pinned_package
    from app.modules.room_packages import onboard

    directory = os.getenv("P507_TEST_R5_BUNDLE")
    if not directory:
        pytest.skip("Validated R5 bundle required")
    monkeypatch.syspath_prepend(str(ROOT))
    with isolated_catalog_database() as (database, url):
        login = seed_operator(database)
        with Session(database.engine) as db, db.begin():
            validate_mapping(db, seed=True, revision=R5_REVISION)
            onboard(db, load_pinned_package(), Path(directory), action="activate")
            assert register(db, "p507") == 153
            for a in db.scalars(select(Agent)):
                if a.object_id and not a.id.startswith("P507-AC-"):
                    a.knowledge = ""
        origin = "http://127.0.0.1:5173"
        app = create_app(
            Settings(
                _env_file=None,
                database_url=url,
                agents_enabled=True,
                admin_enabled=True,
                room_packages_local_enabled=True,
                realtime_dispatcher_enabled=False,
            )
        )
        with TestClient(
            app, base_url=origin, client=("127.0.0.1", 50101), headers={"Origin": origin}
        ) as client:
            agents = client.get("/api/agents").json()["agents"]
            assert len({a["object_id"] for a in agents if a["object_id"]}) == 150

            def ask(key, q="Còn bạn thì sao?"):
                return client.post("/api/agents/ask", json=dict(agent_id=key, question=q)).json()

            for a in agents:
                if a["object_id"] and not a["id"].startswith("P507-AC-"):
                    answer = ask(a["id"], "Giới thiệu")
                    assert answer["agent_id"] == a["id"] and answer["status"] == "unknown"
            first, second = "P507-AC-01", "P507-AC-02"
            assert "sẵn sàng" in ask(first)["answer"]
            assert "ngoại tuyến" in ask(second)["answer"]
            path = "/api/admin/agents/P507-AC-01/simulation"
            body = dict(status="maintenance", version=1)
            assert client.put(path, json=body).status_code == 401
            csrf = client.post("/api/v1/admin/login", json=login).json()["csrf"]
            headers = {"X-Admin-CSRF": csrf}
            assert client.put(path, json=body, headers=headers).json()["version"] == 2
            assert client.put(path, json=body, headers=headers).status_code == 409
            assert "bảo trì" in ask(first)["answer"]
            assert "ngoại tuyến" in ask(second)["answer"]
