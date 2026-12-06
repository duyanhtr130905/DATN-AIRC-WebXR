import hashlib
import json
import os
import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.orm import Session
from starlette.websockets import WebSocketDisconnect
from test_catalog_postgres import isolated_catalog_database

from app.guest_preview import LOCAL_ORIGIN, create_guest
from app.main import create_app
from app.modules.p507 import R5_REVISION, validate_mapping
from app.modules.p507_cli import load_pinned_package
from app.modules.room_packages import onboard

ORIGIN = "https://guest.example.test"
VALID_URL = SecretStr("postgresql+psycopg://fixture@127.0.0.1:55581/airc_test_catalog_" + "a" * 32)
CONTEXT = "/api/v1/room-contexts/p507"
MARKER = '<meta name="airc-profile" content="guest-preview">'


@pytest.fixture
def static_build(tmp_path):
    (tmp_path / "index.html").write_text(MARKER, encoding="utf-8")
    (tmp_path / ".vite").mkdir()
    (tmp_path / ".vite/manifest.json").write_text(
        json.dumps({"index.html": {"file": "assets/index-12345678.js"}}), encoding="utf-8"
    )
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "unlisted-12345678.js").write_text("export {}", encoding="utf-8")
    (tmp_path / "assets" / "index-12345678.js").write_text("export {}", encoding="utf-8")
    (tmp_path / "assets" / "internal.txt").write_text("private fixture", encoding="utf-8")
    return tmp_path


def test_default_app_cannot_serve_guest_preview():
    with TestClient(create_app()) as client:
        assert client.get("/visit/p507").status_code == 404
        assert client.get(CONTEXT).status_code == 404


def test_guest_serves_only_the_approved_frontend_and_methods(static_build):
    client = TestClient(create_guest(ORIGIN, VALID_URL, static_build), base_url=ORIGIN)
    for path in ("/", "/spaces", "/visit/p507"):
        response = client.get(path)
        assert response.status_code == 200
        assert MARKER in response.text
        assert response.headers["permissions-policy"] == "xr-spatial-tracking=(self)"
        assert "wss://guest.example.test" in response.headers["content-security-policy"]
        assert response.headers["cache-control"] == "no-store"
    assert client.get("/assets/index-12345678.js").status_code == 200
    assert (
        client.get(
            "/visit/p507", headers={"Sec-Fetch-Site": "cross-site", "Sec-Fetch-Mode": "navigate"}
        ).status_code
        == 200
    )
    for path in (
        "/admin",
        "/api/v1/admin",
        "/api/v1/admin/login",
        "/api/v1/visitor/status",
        "/api/v1/reports",
        "/api/v1/visitor/reports",
        "/api/v1/feedback",
        "/api/v1/rooms/another-room/states",
        CONTEXT + "/bundle/old-revision/room-package.json",
        "/api/v1/room-contexts/testroom",
        "/visit/testroom",
        "/visit/%70507",
        "/assets/%2e%2e%2fadmin",
        "/assets/internal.txt",
        "/assets/unlisted-12345678.js",
        "/.local/demo",
        "/.env",
        "/docs",
        "/openapi.json",
        "/backup.sql",
        "/p507-r5-assets/P507_R5_PROPOSAL.glb",
    ):
        assert client.get(path).status_code == 404, path
    for method in ("POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"):
        assert client.request(method, CONTEXT).status_code == 404
    assert client.get("/spaces", headers={"Origin": "https://bad.example.test"}).status_code == 404
    assert client.get("/spaces", headers={"Sec-Fetch-Site": "cross-site"}).status_code == 404


def test_guest_uses_actual_host_and_checks_websocket_scope(static_build):
    package = load_pinned_package()
    client = TestClient(create_guest(ORIGIN, VALID_URL, static_build), base_url=ORIGIN)
    spoof = {
        "Forwarded": "for=192.0.2.1;host=guest.example.test;proto=https",
        "X-Forwarded-Host": "guest.example.test",
        "X-Forwarded-Proto": "https",
    }
    assert client.get("https://wrong.example.test/", headers=spoof).status_code == 404
    assert client.get("/", headers={**spoof, "Host": "wrong.example.test"}).status_code == 404
    assert client.get("/", headers={**spoof, "X-Forwarded-Host": "wrong"}).status_code == 200
    p507 = f"/ws/v1/state?room_id={package['room']['id']}"
    for path, headers in (
        (p507, {}),
        (p507, {"Origin": "https://wrong.example.test"}),
        (p507 + "&room_id=duplicate", {"Origin": ORIGIN}),
        (p507 + "&protocol=3", {"Origin": ORIGIN}),
        ("/ws/v1/state?room_id=another-room", {"Origin": ORIGIN}),
        ("/ws/v1/admin/state", {"Origin": ORIGIN}),
    ):
        with (
            pytest.raises(WebSocketDisconnect) as error,
            client.websocket_connect("wss://guest.example.test" + path, headers=headers),
        ):
            pytest.fail("Guest accepted a disallowed upgrade")
        assert error.value.code == 1008


def test_guest_requires_approved_origin_build_and_disposable_db(static_build):
    for invalid in ("http://guest.example.test", ORIGIN + "/path", "https://*.example.test"):
        with pytest.raises(ValueError, match="origin"):
            create_guest(invalid, VALID_URL, static_build)
    for invalid in (
        VALID_URL.get_secret_value().replace("55581", "5432"),
        VALID_URL.get_secret_value().replace("55581", "55497"),
        VALID_URL.get_secret_value().replace("127.0.0.1", "192.0.2.1"),
        "postgresql+psycopg://fixture@127.0.0.1:55581/airc_foundation_test",
    ):
        with pytest.raises(ValueError, match="dedicated guarded"):
            create_guest(ORIGIN, SecretStr(invalid), static_build)
    (static_build / "index.html").write_text("local build", encoding="utf-8")
    with pytest.raises(ValueError, match="frontend first"):
        create_guest(ORIGIN, VALID_URL, static_build)


@pytest.mark.postgres
def test_guest_reads_validated_r5_with_real_db_and_rejects_corruption(
    static_build, tmp_path, monkeypatch
):
    source = os.environ.get("P507_TEST_R5_BUNDLE")
    if not source:
        pytest.skip("Requires an owner-local validated P507 R5 bundle and isolated test instance")
    package = load_pinned_package()
    bundles = tmp_path / "bundles"
    folder = bundles / "p507" / R5_REVISION
    folder.mkdir(parents=True)
    from tools.room_packages.registry import descriptor_digest, read

    descriptor = Path(source) / "room-package.json"
    if descriptor.exists():
        assert descriptor_digest(read(descriptor)) == descriptor_digest(package)
    (folder / "room-package.json").write_text(json.dumps(package), encoding="utf-8")
    for key in ("manifest", "model"):
        filename = package[key]["file"]
        shutil.copyfile(Path(source) / filename, folder / filename)
    monkeypatch.setattr("app.guest_preview.PACKAGE_BUNDLES", bundles)
    monkeypatch.setattr("app.modules.room_packages.PACKAGE_BUNDLES", bundles)
    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            validate_mapping(db, revision=R5_REVISION, seed=True)
            onboard(db, package, folder, action="activate")
        with TestClient(
            create_guest(LOCAL_ORIGIN, url, static_build), base_url=LOCAL_ORIGIN
        ) as guest:
            context = guest.get(CONTEXT).json()
            assert context["mapping"] == "ready"
            assert all(
                not context[f"{name}_enabled"] for name in ("visitor", "questions", "feedback")
            )
            room = context["room_id"]
            assert [row["id"] for row in guest.get("/api/v1/rooms").json()["data"]] == [room]
            assert guest.get(f"/api/v1/rooms/{room}/objects").json()["data"]
            assert guest.get(f"/api/v1/rooms/{room}/states").status_code == 200
            with guest.websocket_connect(
                LOCAL_ORIGIN.replace("http:", "ws:") + f"/ws/v1/state?room_id={room}",
                headers={"Origin": LOCAL_ORIGIN},
            ) as ws:
                assert ws.receive_json()["room_id"] == room
                ws.send_text("fixture")
                assert ws.receive_json()["code"] == "READ_ONLY"
            prefix = f"{CONTEXT}/bundle/{R5_REVISION}"
            assert guest.get(prefix + "/room-package.json").json() == package
            for key in ("manifest", "model"):
                reply = guest.get(f"{prefix}/{package[key]['file']}")
                assert reply.status_code == 200
                assert hashlib.sha256(reply.content).hexdigest() == package[key]["sha256"]
            manifest = folder / package["manifest"]["file"]
            manifest.write_bytes(b"corrupt")
            assert guest.get(f"{prefix}/{manifest.name}").status_code == 404


@pytest.mark.postgres
@pytest.mark.guest_fixture
def test_guest_scope_rechecked_in_rest_bundle_snapshot_and_delta(
    static_build, tmp_path, monkeypatch
):
    """Uses the neutral M6 fixture. The application still pins P507 in production."""
    from datetime import UTC, datetime
    from uuid import UUID, uuid4

    from sqlalchemy import delete, update

    from app.core.config import Settings
    from app.database.models import Object, Room
    from app.database.package_models import RoomPackageObject, RoomPackageRevision
    from app.database.state_models import Outbox
    from app.modules.catalog.service import encode_cursor
    from app.modules.p507 import ROOT
    from app.modules.state.service import change_state

    monkeypatch.syspath_prepend(str(ROOT))
    source = Path(os.environ.get("AIRC_ROOM_TEST_BUNDLE", ROOT / ".local/m6/test-room"))
    if not (source / "room-package.json").is_file():
        pytest.fail("Assemble the neutral M6 bundle with the repository assembler first")
    package = json.loads((source / "room-package.json").read_bytes())
    template = json.loads((ROOT / "tools/room_packages/test-survey.json").read_bytes())
    package["routing"] = {**template["package"]["routing"], "profile": "local-synthetic"}
    slug = package["routing"]["slug"]
    revision = package["revision"]
    room = UUID(package["room"]["id"])
    unexpected_room, unexpected_object = uuid4(), uuid4()
    root = tmp_path / "bundles"
    folder = root / slug / revision
    shutil.copytree(source, folder)
    (folder / "room-package.json").write_text(json.dumps(package), encoding="utf-8")
    monkeypatch.setattr("app.guest_preview.load_pinned_package", lambda: package)
    monkeypatch.setattr("app.guest_preview.PACKAGE_BUNDLES", root)
    monkeypatch.setattr("app.modules.room_packages.PACKAGE_BUNDLES", root)

    def observation(db, target, *, version=0):
        change_state(
            db,
            room_id=room,
            target_kind="object",
            target_id=target,
            state_type="equipment_status",
            value={"status": "available"},
            expected_version=version,
        )
        db.execute(
            update(Outbox).where(Outbox.room_id == room).values(published_at=datetime.now(UTC))
        )

    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            db.add(
                Room(
                    id=room,
                    code=package["routing"]["catalog_code"],
                    name="Neutral CI room",
                    source_kind="synthetic",
                )
            )
            db.flush()
            for logical, value in package["catalog"].items():
                db.add(
                    Object(
                        id=UUID(value),
                        room_id=room,
                        external_reference=logical,
                        name=logical,
                        type="equipment",
                        source_kind="synthetic",
                    )
                )
            db.flush()
            onboard(db, package, folder, action="activate")
        target = UUID(next(iter(package["catalog"].values())))
        context = f"/api/v1/room-contexts/{slug}"
        model = f"{context}/bundle/{revision}/{package['model']['file']}"
        paths = (
            "/api/v1/rooms?limit=1",
            f"/api/v1/rooms/{room}/objects?limit=1",
            f"/api/v1/rooms/{room}/states?limit=1",
            context,
            model,
        )
        ws_url = f"wss://guest.example.test/ws/v1/state?room_id={room}"
        local = create_app(
            Settings(_env_file=None, database_url=url, realtime_dispatcher_enabled=False)
        )
        with (
            TestClient(create_guest(ORIGIN, url, static_build), base_url=ORIGIN) as guest,
            TestClient(local) as existing,
        ):
            assert [guest.get(path).status_code for path in paths] == [200] * len(paths)
            assert guest.get(model).content == (source / package["model"]["file"]).read_bytes()
            end_cursor = encode_cursor("rooms", room)
            assert guest.get(f"{paths[0]}&cursor={end_cursor}").json()["data"] == []
            assert guest.get(f"{paths[1]}&cursor={end_cursor}").status_code == 422
            assert guest.get(f"{context}/bundle/outside/room-package.json").status_code == 404
            with Session(database.engine) as db, db.begin():
                db.add(
                    Room(
                        id=unexpected_room,
                        code="OUTSIDE",
                        name="Outside room",
                        source_kind="synthetic",
                    )
                )
            assert guest.get(paths[0]).status_code == 503
            assert len(existing.get("/api/v1/rooms").json()["data"]) == 2
            with Session(database.engine) as db, db.begin():
                db.execute(delete(Room).where(Room.id == unexpected_room))
                db.execute(
                    update(RoomPackageObject)
                    .where(RoomPackageObject.object_id == target)
                    .values(logical_id="UNAPPROVED-MAPPING")
                )
            assert guest.get(context).status_code == 503
            with Session(database.engine) as db, db.begin():
                logical = next(iter(package["catalog"]))
                db.execute(
                    update(RoomPackageObject)
                    .where(RoomPackageObject.object_id == target)
                    .values(logical_id=logical)
                )
                revision_row = db.get(RoomPackageRevision, (room, revision))
                revision_row.active = False
            assert guest.get(model).status_code == 503
            with Session(database.engine) as db, db.begin():
                db.get(RoomPackageRevision, (room, revision)).active = True
            assert guest.get(context).status_code == 200
            binary = folder / package["model"]["file"]
            original = binary.read_bytes()
            binary.write_bytes(b"invalid fixture binary")
            assert guest.get(model).status_code == 404
            binary.write_bytes(original)
            assert guest.get(model).status_code == 200
            descriptor = folder / "room-package.json"
            saved = descriptor.read_bytes()
            descriptor.write_text(
                json.dumps({**package, "conditions": ["forged"]}), encoding="utf-8"
            )
            assert guest.get(model).status_code == 404
            descriptor.write_bytes(saved)
            with Session(database.engine) as db, db.begin():
                change_state(
                    db,
                    room_id=room,
                    target_kind="object",
                    target_id=target,
                    state_type="equipment_status",
                    value={"status": "available"},
                    expected_version=0,
                    source_observed_at=datetime.now(UTC),
                    audience="admin",
                )
            assert guest.get(paths[2]).json()["data"] == []
            with guest.websocket_connect(
                ws_url,
                headers={"Origin": ORIGIN},
            ) as socket:
                assert socket.receive_json()["states"] == []
                with Session(database.engine) as db, db.begin():
                    observation(db, target)
                assert socket.receive_json()["state"]["target_id"] == str(target)
                public_rows = guest.get(paths[2]).json()["data"]
                assert [(state["target_id"], state["source_kind"]) for state in public_rows] == [
                    (str(target), "synthetic")
                ]
                with Session(database.engine) as db, db.begin():
                    db.add(
                        Object(
                            id=unexpected_object,
                            room_id=room,
                            name="Outside package",
                            type="equipment",
                            source_kind="synthetic",
                        )
                    )
                    db.flush()
                    observation(db, unexpected_object)
                assert socket.receive_json()["code"] == "STATE_UNAVAILABLE"
            for path in paths:
                assert guest.get(path).status_code == 503, path
            with guest.websocket_connect(
                f"wss://guest.example.test/ws/v1/state?room_id={room}&protocol=2",
                headers={"Origin": ORIGIN},
            ) as socket:
                assert socket.receive_json()["code"] == "STATE_UNAVAILABLE"
