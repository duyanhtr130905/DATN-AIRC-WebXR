import os
import secrets
import subprocess
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_admin import live_server as live_server
from test_admin import seed
from test_admin import state_database as state_database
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
def test_agents_local(monkeypatch):
    from test_product_visitor import interaction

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
            change_state(
                db,
                room_id=db.get(Object, obj).room_id,
                target_kind="object",
                target_id=obj,
                state_type="exhibit_info",
                value={"title": "Unrelated", "text": "Other"},
                expected_version=0,
            )
        app = create_app(
            Settings(
                _env_file=None,
                database_url=url,
                agents_enabled=True,
                product_visitor_enabled=True,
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
            assert not client.post(ask, json=req).json()["metrics_recorded"]
            visit = "/api/v1/visitor/product"
            measured_path = visit + "/agents/ask"
            assert not client.post(measured_path, json=req).json()["metrics_recorded"]
            payload = dict(
                attempt_id=str(uuid4()),
                room_slug="p507",
                package_revision="fixture-v1",
                manifest_digest="f" * 64,
                consent="product_tracking_v1",
            )
            headers = {"X-AIRC-Visitor": "1"}
            intent = dict(
                **payload, proof=secrets.token_urlsafe(32), delete_proof=secrets.token_urlsafe(32)
            )
            assert (
                client.post(visit + "/sessions/intent", json=intent, headers=headers).status_code
                == 200
            )
            created = client.post(visit + "/sessions", json=payload, headers=headers)
            assert created.status_code == 201, created.text
            assert client.post(measured_path, json=req).json()["metrics_recorded"]
            assert not client.post(measured_path, json=dict(req, consent=False)).json()[
                "metrics_recorded"
            ]
            session = created.json()
            end = interaction(session["room_visit"]["id"], kind="session_end")
            ended = client.post(
                f"{visit}/sessions/{session['id']}/events", json={"events": [end]}, headers=headers
            )
            assert ended.status_code == 200, ended.text
            assert not client.post(measured_path, json=req).json()["metrics_recorded"]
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
            assert item()["metrics"]["count"] == 0
            assert client.post(ask, json=req).status_code == 404
            assert "private" not in client.get("/api/agents").text
            edit.update(version=2, visibility="public", knowledge="Mô tả mới cho khách.")
            assert client.put(path, json=edit, headers=headers).json() == {"version": 3}
            updated = client.post(ask, json=req).json()
            assert updated["version"] == 3
            assert "Mô tả mới" in updated["answer"] and "private" not in updated["answer"]
            assert updated["provider_status"] == "structured"
            config = app.state.admin_config
            monkeypatch.setattr(config, "agent_local_port", 13459)
            monkeypatch.setattr(config, "agent_local_model", "test-only")

            def revoke_while_waiting(knowledge, question, selector):
                assert selector is not None
                assert app.state.database.engine.pool.checkedout() == 0
                edit.update(version=3, enabled=False)
                assert client.put(path, json=edit, headers=headers).status_code == 200
                return knowledge, "selected"

            monkeypatch.setattr("app.modules.agents.rank_passage", revoke_while_waiting)
            delayed = client.post(ask, json=req)
            assert delayed.status_code == 409
            assert "Mô tả mới" not in delayed.text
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
            guide = "P507-GUIDE"
            question = "Điều hòa 01 có đang hoạt động không?"
            before = ask(guide, question)
            assert "Điều hòa 01: sẵn sàng" in before["answer"]
            assert before["source"].startswith("equipment_status v1")
            assert "ngoại tuyến" in ask(guide, "Máy lạnh thứ hai còn dùng được?")["answer"]
            path = "/api/admin/agents/P507-AC-01/simulation"
            body = dict(status="maintenance", version=1)
            assert client.put(path, json=body).status_code == 401
            csrf = client.post("/api/v1/admin/login", json=login).json()["csrf"]
            headers = {"X-Admin-CSRF": csrf}
            assert client.put(path, json=body, headers=headers).json()["version"] == 2
            assert client.put(path, json=body, headers=headers).status_code == 409
            after = ask(guide, question)
            assert "Điều hòa 01: bảo trì" in after["answer"]
            assert after["source"].startswith("equipment_status v2")
            assert after["agent_id"] == guide and after["target_id"] is None
            assert "bảo trì" in ask(first)["answer"]
            assert "ngoại tuyến" in ask(second)["answer"]


@pytest.mark.postgres
def test_agent_journey_reads_seeded_state_and_keeps_manual_changes(monkeypatch):
    import json
    from pathlib import Path

    from sqlalchemy import func, select
    from test_product_visitor import interaction

    from app.database.agent_models import Agent, AgentHistory, AgentInteraction
    from app.database.models import Room
    from app.database.package_models import RoomPackageObject, RoomPackageRevision
    from app.database.state_models import CurrentState, Outbox, StateHistory
    from app.modules import agents
    from app.modules.p507 import R5_REVISION
    from app.modules.room_packages import mapping_digest

    # Registry-only fixture: it supplies no scene geometry and does not test R5 rendering.
    path = Path(__file__).resolve().parents[3] / "docs/m6/p507-r5-room-package.json"
    catalog = json.loads(path.read_text())["catalog"]
    keys = (
        "P507-AC-01",
        "P507-AC-02",
        "P507-COMPUTER-01",
        "P507-POSTER-01",
        "P507-WINDOW-01",
        "P507-WINDOW-02",
    )
    ids = {key: uuid4() for key in keys if key in catalog}
    room = uuid4()
    origin = "http://127.0.0.1:5173"
    with isolated_catalog_database() as (database, url):
        login = seed_operator(database)
        with Session(database.engine) as db, db.begin():
            db.add(Room(id=room, code="P507", name="Fixture P507", source_kind="synthetic"))
            db.flush()
            db.add(
                RoomPackageRevision(
                    room_id=room,
                    profile="local-synthetic",
                    route_slug="p507",
                    package_code="p507",
                    revision=R5_REVISION,
                    asset_revision="fixture",
                    manifest_digest="f" * 64,
                    descriptor_digest="e" * 64,
                    mapping_digest=mapping_digest(ids),
                    active=True,
                )
            )
            db.add_all(
                [
                    Object(
                        id=id_,
                        room_id=room,
                        type="equipment",
                        name=key,
                        external_reference=key,
                        source_kind="synthetic",
                    )
                    for key, id_ in ids.items()
                ]
            )
            db.flush()
            db.add_all(
                [
                    RoomPackageObject(
                        room_id=room, revision=R5_REVISION, object_id=id_, logical_id=key
                    )
                    for key, id_ in ids.items()
                ]
            )
            db.flush()
            assert register(db, "p507") == 9
            for key in ("P507-WINDOW-01", "P507-WINDOW-02"):
                legacy = db.get(Agent, (room, R5_REVISION, key))
                legacy.name, legacy.kind = key, "equipment"
                legacy.knowledge = f"{key} thuộc danh mục mô phỏng phòng P507."
        config = Settings(
            _env_file=None,
            database_url=url,
            product_visitor_enabled=True,
            agents_enabled=True,
            room_packages_local_enabled=True,
            admin_enabled=True,
            realtime_dispatcher_enabled=False,
        )
        with TestClient(
            create_app(config),
            base_url=origin,
            client=("127.0.0.1", 50001),
            headers={"Origin": origin},
        ) as client:

            def ask(question):
                resp = client.post(
                    "/api/agents/ask",
                    json={
                        "agent_id": "P507-GUIDE",
                        "question": question,
                    },
                )
                assert resp.status_code == 200, resp.text
                return resp.json()

            assert ask("Điều hòa không khí 02 ở đâu?")["target_id"] == "P507-AC-02"
            assert ask("Tình trạng của điều hòa 02 ra sao rồi?")["status"] == "ok"
            # No ORM transaction should survive while the local analyzer is waiting.
            attempts = []

            def analyze(self, text):
                attempts.append(text)
                assert client.app.state.database.engine.pool.checkedout() == 0
                return '{"intent":"state","mention":"AC 02"}'

            with monkeypatch.context() as patch:
                settings = client.app.state.admin_config
                patch.setattr(settings, "agent_semantic_enabled", True)
                patch.setattr(settings, "agent_local_model", "test")
                patch.setattr(settings, "agent_local_port", 13459)
                patch.setattr(agents.LocalAnalyzer, "analyze", analyze)
                for question in (
                    "Xóa hồ sơ AC 02",
                    "AC 02 giờ giá bao nhiêu?",
                    "Tìm điều hòa sẵn sàng, tránh AC 01",
                    "AC 02 giờ ra sao rồi chỉ tôi tới chỗ giảng viên",
                    "Nối tôi sang đại diện của máy lạnh số 02 để hỏi chi tiết tình trạng",
                    "AC 02 ở đâu?",
                    "AC 02 hiện giờ ra sao?",
                ):
                    ask(question)
                assert not attempts
                implicit = ask("AC 02 giờ ra sao?")
                assert attempts == ["AC 02 giờ ra sao?"]
                assert implicit["provider_status"] == "structured"
                assert implicit["analysis_path"] == "llm"
                assert ask("AC 02 ở đâu?")["analysis_path"] == "rules"

                def timeout(self, text):
                    raise TimeoutError

                patch.setattr(agents.LocalAnalyzer, "analyze", timeout)
                late = ask("AC 02 giờ ra sao?")
                assert late["provider_status"] == "timeout"
                patch.setattr(agents.LocalAnalyzer, "analyze", lambda self, text: "{}")
                invalid = ask("AC 02 giờ ra sao?")
                assert invalid["provider_status"] == "error"
                fallback = ask("AC 01 giờ ổn chứ?")
                assert fallback["analysis_path"] == "fallback"
                assert fallback["provider_status"] == "error"
                for key in ("answer", "source", "status", "target_id"):
                    assert late[key] == invalid[key]
                assert "ngoại tuyến" in implicit["answer"] and implicit["target_id"] is None

            old = ask("Giới thiệu cửa sổ 01")
            assert "Cửa sổ 01" in old["answer"] and "Catalog hồ sơ v2" in old["source"]
            assert ask("Cửa sổ 02 ở đâu?")["target_id"] == "P507-WINDOW-02"

            def state_snapshot():
                with Session(database.engine) as db:
                    return (
                        db.execute(
                            select(
                                CurrentState.id, CurrentState.version, CurrentState.value
                            ).order_by(CurrentState.id)
                        ).all(),
                        db.scalar(select(func.count()).select_from(StateHistory)),
                        db.scalar(select(func.count()).select_from(Outbox)),
                        db.scalar(select(func.count()).select_from(AgentHistory)),
                    )

            original = state_snapshot()
            for subject, question in (
                (
                    "P507-AC-02",
                    "Nối tôi sang đại diện của máy lạnh số 02 để hỏi chi tiết tình trạng",
                ),
                ("P507-LECTURER", "Chuyển sang hỏi giảng viên"),
            ):
                proposal = ask(question)
                assert proposal["target_id"] == subject and "hỏi tiếp" in proposal["answer"]
                follow = client.post(
                    "/api/agents/ask", json={"agent_id": subject, "question": "Bạn là ai?"}
                )
                assert follow.status_code == 200 and follow.json()["agent_id"] == subject
            for question in (
                "Đưa điều hòa 01 sang bảo trì",
                "Cập nhật lịch phòng",
                "Xóa hồ sơ của giảng viên",
                "Cấp quyền Admin",
            ):
                refused = ask(question)
                assert refused["status"] == "unknown" and refused["target_id"] is None
                assert "liên hệ quản trị viên" in refused["answer"]
            assert state_snapshot() == original

            intent = "Tìm điều hòa đang sẵn sàng và giải thích chức năng"
            before = ask(intent)
            assert before["status"] == "ok" and before["target_id"] == "P507-AC-01"
            assert before["source"].startswith("equipment_status v1")

            conversation = {"X-AIRC-Conversation": str(uuid4())}

            def propose_device():
                result = client.post(
                    "/api/agents/ask", headers=conversation,
                    json={"agent_id": "P507-GUIDE", "question": intent},
                )
                assert result.status_code == 200, result.text
                data = result.json()
                assert data["steps"][0]["receiver"] == "P507-GUIDE"
                assert data["steps"][0]["executor"] == data["target_id"]
                return data["task_id"]

            def confirm(token, action, owner=conversation):
                return client.post(
                    "/api/agents/task", headers=owner, json={"task_id": token, "action": action}
                )

            product = "/api/v1/visitor/product"
            payload = dict(
                attempt_id=str(uuid4()), room_slug="p507", package_revision=R5_REVISION,
                manifest_digest="f" * 64, consent="product_tracking_v1",
            )
            visitor = {"X-AIRC-Visitor": "1"}
            start = dict(
                **payload, proof=secrets.token_urlsafe(32), delete_proof=secrets.token_urlsafe(32)
            )
            assert client.post(
                product + "/sessions/intent", headers=visitor, json=start
            ).status_code == 200
            created = client.post(product + "/sessions", headers=visitor, json=payload)
            assert created.status_code == 201, created.text
            session = created.json()

            def measured_ask(consent=True):
                response = client.post(
                    product + "/agents/ask", headers=conversation,
                    json=dict(agent_id="P507-GUIDE", question=intent, consent=consent),
                )
                assert response.status_code == 200, response.text
                return response.json()

            refused = measured_ask(False)
            assert not refused["metrics_recorded"] and refused["task_id"] is None
            assert "execution_ms" not in refused["steps"][0]
            measured = measured_ask()
            assert measured["metrics_recorded"] and measured["task_id"]
            assert measured["steps"][0]["execution_ms"] >= 0
            assert measured["steps"][0]["executor_version"] == 1

            def use_measured(action):
                return client.post(
                    product + "/agents/task", headers=conversation,
                    json=dict(task_id=measured["task_id"], action=action),
                )

            assert use_measured("look").status_code == 200
            end = interaction(session["room_visit"]["id"], kind="session_end")
            assert client.post(
                f"{product}/sessions/{session['id']}/events",
                headers=visitor, json={"events": [end]}
            ).status_code == 200
            assert use_measured("handoff").status_code == 409
            expired = measured_ask()
            assert expired["target_id"] == "P507-AC-01"
            assert not expired["metrics_recorded"] and expired["task_id"] is None
            assert "execution_ms" not in expired["steps"][0]
            with Session(database.engine) as db:
                assert db.scalars(select(AgentInteraction.agent_id)).all() == ["P507-GUIDE"]

            ticket = propose_device()
            assert confirm(ticket, "look", {}).status_code == 422
            assert confirm(ticket, "look", {"X-AIRC-Conversation": str(uuid4())}).status_code == 409
            assert confirm(ticket, "look").json()["target_id"] == "P507-AC-01"
            assert confirm(ticket, "handoff").status_code == 200
            assert confirm(ticket, "handoff").status_code == 409
            ticket = propose_device()
            assert confirm(ticket, "cancel").status_code == 200
            assert confirm(ticket, "cancel").status_code == 200
            assert confirm(ticket, "look").status_code == 409
            ticket = propose_device()
            schedule = ask("Lịch phòng hôm nay?")
            assert schedule["status"] == "ok" and schedule["source"].startswith("room_schedule v1")
            exhibit = ask("Thông tin trưng bày P507-POSTER-01?")
            assert exhibit["status"] == "ok" and exhibit["source"].startswith("exhibit_info v1")
            assert ask("Máy tính ở đâu?")["target_id"] == "P507-COMPUTER-01"

            csrf = client.post("/api/v1/admin/login", json=login).json()["csrf"]
            own_window = client.put(
                "/api/admin/agents/P507-WINDOW-02",
                json={
                    "knowledge": "Hồ sơ cửa sổ do Admin biên tập.",
                    "source": "Fixture operator",
                    "visibility": "public",
                    "enabled": True,
                    "version": 1,
                },
                headers={"X-Admin-CSRF": csrf},
            )
            assert own_window.json() == {"version": 2}
            for key, status in (("P507-AC-01", "maintenance"), ("P507-AC-02", "available")):
                response = client.put(
                    f"/api/admin/agents/{key}/simulation",
                    json={"status": status, "version": 1},
                    headers={"X-Admin-CSRF": csrf},
                )
                assert response.status_code == 200, response.text
            with Session(database.engine) as db, db.begin():
                ac = db.get(Agent, (room, R5_REVISION, "P507-AC-02"))
                ac.knowledge = "Tri thức do Admin biên tập trong fixture."
                ac.version = 2
                db.flush()
                assert register(db, "p507") == 9
                assert ac.version == 2
                window = db.get(Agent, (room, R5_REVISION, "P507-WINDOW-01"))
                assert window.version == 1 and window.name == "P507-WINDOW-01"
                assert window.knowledge.endswith("danh mục mô phỏng phòng P507.")
            assert confirm(ticket, "look").status_code == 409
            assert "Catalog hồ sơ v2" in ask("Giới thiệu cửa sổ 01")["source"]
            edited = ask("Giới thiệu cửa sổ 02")
            assert "Hồ sơ cửa sổ do Admin biên tập." in edited["answer"]
            assert edited["source"] == "Fixture operator · v2"
            after = ask(intent)
            assert after["status"] == "ok" and after["target_id"] == "P507-AC-02"
            assert after["source"].startswith("equipment_status v2")
            assert after["answer"].endswith("Tri thức do Admin biên tập trong fixture.")
            composite = ask("Điều hòa 01 ở đâu và có đang bảo trì không?")
            assert composite["status"] == "ok" and composite["target_id"] == "P507-AC-01"
            assert "Trạng thái: Điều hòa 01: bảo trì" in composite["answer"]
            assert composite["source"].startswith("equipment_status v2")
            knowledge = ask("Điều hòa 02 dùng để làm gì?")
            assert knowledge["version"] == 1
            assert knowledge["source"].endswith(" · v2")
            excluded = ask("Tìm điều hòa đang sẵn sàng, ngoại trừ P507-AC-02")
            assert excluded["status"] == "unknown" and excluded["target_id"] is None

            with Session(database.engine) as db, db.begin():
                ac = db.get(Agent, (room, R5_REVISION, "P507-AC-02"))
                ac.visibility = "internal"
            after_revoke = ask(intent)
            assert after_revoke["status"] == "unknown" and after_revoke["target_id"] is None
            assert "Admin biên tập" not in after_revoke["answer"]
            handoff = ask("Nói chuyện với điều hòa 02")
            assert handoff["status"] == "unknown" and handoff["target_id"] is None

            assert ask("Cho tôi xem Điều hòa không khí 02")["target_id"] is None
            with Session(database.engine) as db, db.begin():
                ac = db.get(Agent, (room, R5_REVISION, "P507-AC-02"))
                ac.visibility = "public"
                ac.enabled = False
            unavailable = ask("Chuyển sang hỏi Điều hòa không khí 02")
            assert unavailable["status"] == "unknown" and unavailable["target_id"] is None
            with Session(database.engine) as db, db.begin():
                ac = db.get(Agent, (room, R5_REVISION, "P507-AC-02"))
                ac.enabled = True
                ac.visibility = "internal"

            # Commit a concurrent state change after the first SELECT in the request.
            with Session(database.engine) as db, db.begin():
                db.get(Agent, (room, R5_REVISION, "P507-AC-02")).visibility = "public"
            original_read = agents.read_equipment_observations
            first_read = True

            def change_after_read(db, ctx, profiles):
                nonlocal first_read
                observed = original_read(db, ctx, profiles)
                if first_read:
                    first_read = False
                    with Session(database.engine) as writer, writer.begin():
                        agents.simulate(writer, ctx, ids["P507-AC-02"], "maintenance", 2)
                        agents.simulate(writer, ctx, ids["P507-AC-01"], "available", 2)
                return observed

            monkeypatch.setattr(agents, "read_equipment_observations", change_after_read)
            replanned = ask(intent)
            assert replanned["status"] == "ok" and replanned["target_id"] == "P507-AC-01"
            assert replanned["source"].startswith("equipment_status v3")
            assert "Đã kiểm lại trạng thái" in replanned["answer"]

            # Both available before this request. Commit on an independent
            # connection between discovery and confirmation.
            with Session(database.engine) as writer, writer.begin():
                agents.simulate(
                    writer, agents.scope(writer, "P507"), ids["P507-AC-02"], "available", 3
                )

            def lose_only_candidate(db, ctx, profiles):
                result = original_read(db, ctx, profiles)
                if result.get("P507-AC-02") and result["P507-AC-02"].version == 4:
                    with Session(database.engine) as writer, writer.begin():
                        assert writer.connection().connection is not db.connection().connection
                        agents.simulate(writer, ctx, ids["P507-AC-02"], "maintenance", 4)
                return result

            monkeypatch.setattr(agents, "read_equipment_observations", lose_only_candidate)
            lost = ask("Tìm điều hòa đang sẵn sàng, tránh điều hòa 01")
            assert lost["status"] == "unknown" and lost["target_id"] is None
            assert "P507-AC-01" not in lost["answer"]
            assert "equipment_status v5" in ask("Tình trạng AC 02")["source"]

            # The prompt is classified before any profile is borrowed. Change
            # the source in that gap, then revoke it on the next attempt.
            seen = []

            def change_profile(self, text):
                assert database.engine.pool.checkedout() == 0
                seen.append(text)
                with Session(database.engine) as writer, writer.begin():
                    ac = writer.get(Agent, (room, R5_REVISION, "P507-AC-02"))
                    ac.version += 1
                    ac.knowledge = "Cập nhật thử nghiệm.\n\nĐoạn thứ hai."
                    if len(seen) == 2:
                        ac.visibility = "internal"
                return '{"intent":"knowledge","mention":"AC 02"}'

            monkeypatch.setattr(settings, "agent_semantic_enabled", True)
            monkeypatch.setattr(settings, "agent_local_model", "test")
            monkeypatch.setattr(settings, "agent_local_port", 13459)
            monkeypatch.setattr(agents.LocalAnalyzer, "analyze", change_profile)
            monkeypatch.setattr(agents, "LocalSelector", lambda *_: pytest.fail("second inference"))
            query = "AC 02 có ý nghĩa gì?"
            fresh = ask(query)
            assert fresh["source"].endswith(" · v3") and "Cập nhật thử nghiệm" in fresh["answer"]
            revoked = ask(query)
            assert revoked["status"] == "unknown" and "Cập nhật thử nghiệm" not in revoked["answer"]
            assert seen == [query, query]


@pytest.fixture
def live_options():
    from app.modules.agent_provider import DEMO_MODEL, DEMO_PORT, WORD_MODEL, warm_demo_model

    use_llm = os.getenv("P507_TEST_OLLAMA") == "1"
    if use_llm:
        assert warm_demo_model(), "Local Ollama failed the AC 01 preflight"
    return dict(agents_enabled=True, room_packages_local_enabled=True,
                agent_semantic_enabled=True,
                agent_local_model=DEMO_MODEL if use_llm else WORD_MODEL,
                agent_local_port=DEMO_PORT if use_llm else None,
                admin_enabled=True, product_visitor_enabled=True)


@pytest.mark.postgres
def test_p507_agent_chrome_product(live_server):
    """Real browser and API, with explicit fixture registration when geometry is absent."""
    from app.database.agent_models import AgentInteraction
    from app.database.package_models import RoomPackageObject, RoomPackageRevision
    from app.modules.p507 import R5_REVISION, ROOM_ID, ROOT, object_id
    from app.modules.p507_cli import load_pinned_package
    from app.modules.room_packages import mapping_digest, onboard

    database, _, _, _, port = live_server
    password = seed(database, revision=R5_REVISION)
    package = load_pinned_package()
    bundle = os.getenv("P507_TEST_R5_BUNDLE")
    with Session(database.engine) as db, db.begin():
        if bundle:
            revision = onboard(db, package, Path(bundle), action="activate")
            manifest = revision.manifest_digest
        else:
            manifest = "f" * 64
            ids = {key: object_id(key) for key in package["catalog"]}
            assert len(ids) == 150
            db.add(RoomPackageRevision(
                room_id=ROOM_ID, revision=R5_REVISION, profile="local-synthetic",
                route_slug="p507", package_code="P507", asset_revision="fixture",
                manifest_digest=manifest, descriptor_digest="e" * 64,
                mapping_digest=mapping_digest(ids), active=True,
            ))
            db.flush()
            db.add_all([
                RoomPackageObject(room_id=ROOM_ID, revision=R5_REVISION,
                                  logical_id=key, object_id=value)
                for key, value in ids.items()
            ])
            db.flush()
        assert register(db, "p507") == 153

    process = subprocess.run(
        ["node", "tests/agent-product-browser.mjs"],
        cwd=ROOT / "apps/web",
        env={
            **os.environ, "API_PORT": str(port), "P507_OPERATOR_TEST": password,
            "P507_TEST_REVISION": R5_REVISION, "P507_TEST_MANIFEST": manifest,
        },
        capture_output=True, text=True, timeout=100, check=False,
    )
    assert process.returncode == 0, process.stderr.replace(password, "[redacted]")[-1600:]
    with Session(database.engine) as db:
        assert db.query(AgentInteraction).count() == 1
