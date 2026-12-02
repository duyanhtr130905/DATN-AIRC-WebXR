import json
import os
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from test_catalog_postgres import isolated_catalog_database

from app.core.config import Settings
from app.database.models import Object, Room
from app.database.package_models import RoomPackageObject, RoomPackageRevision
from app.main import create_app
from app.modules.p507 import R5_REVISION, ROOT, validate_mapping
from app.modules.p507_cli import load_pinned_package
from app.modules.room_packages import active_context, onboard

PATH = "/api/v1/room-contexts/"
ORIGIN = "http://127.0.0.1:5173"


def client_for(url=None, *, enabled=True):
    app = create_app(
        Settings(
            _env_file=None,
            database_url=url,
            realtime_dispatcher_enabled=False,
            room_packages_local_enabled=enabled,
        )
    )
    return TestClient(app, base_url=ORIGIN, client=("127.0.0.1", 55000))


def test_profile_is_off_by_default_and_has_distinct_unavailable_response():
    with client_for(enabled=False) as client:
        assert PATH + "{slug}" not in client.get("/openapi.json").json()["paths"]
        assert client.get(PATH + "p507").status_code == 404
    with client_for() as client:
        assert PATH + "{slug}" in client.get("/openapi.json").json()["paths"]
        response = client.get(PATH + "p507")
        assert response.status_code == 503
        assert response.json()["error"]["code"] == "DATABASE_UNAVAILABLE"
        assert (
            client.get(PATH + "p507", headers={"Origin": "https://external.test"}).status_code
            == 403
        )
        assert client.get("http://127.0.0.1:5174" + PATH + "p507").status_code == 403


@pytest.mark.postgres
def test_local_product_readiness_distinguishes_schema_and_database():
    with isolated_catalog_database(migrate=False) as (_, empty_url):
        with client_for(empty_url) as client:
            reply = client.get("/api/ready")
            assert reply.status_code == 503
            assert reply.json()["database"] == "ready"
            assert reply.json()["schema"] == "migration_mismatch"
    with isolated_catalog_database() as (_, migrated_url):
        with client_for(migrated_url) as client:
            reply = client.get("/api/ready")
            assert reply.status_code == 200
            assert reply.json()["schema"] == "ready"


@pytest.mark.postgres
def test_p507_and_fixture_isolation_revision_swap_and_retire(monkeypatch):
    r5_directory = os.environ.get("P507_TEST_R5_BUNDLE")
    fixture_directory = os.environ.get("AIRC_ROOM_TEST_BUNDLE")
    if not r5_directory or not fixture_directory:
        pytest.skip("Requires validated R5 bundle and assembled M6 test fixture")
    monkeypatch.syspath_prepend(str(ROOT))
    r5_dir, fixture_dir = Path(r5_directory), Path(fixture_directory)
    p507 = load_pinned_package()
    fixture = json.loads((fixture_dir / "room-package.json").read_bytes())
    # Earlier equivalent Blender outputs predate routing metadata.
    fixture["routing"] = json.loads((ROOT / "tools/room_packages/test-survey.json").read_bytes())[
        "package"
    ]["routing"]
    fixture_id = UUID(fixture["room"]["id"])
    fixture_object = UUID(next(iter(fixture["catalog"].values())))
    with isolated_catalog_database() as (database, url):
        with Session(database.engine) as db, db.begin():
            validate_mapping(db, seed=True, revision=R5_REVISION)
            db.add(
                Room(
                    id=fixture_id,
                    code=fixture["routing"]["catalog_code"],
                    name=fixture["room"]["name"],
                    source_kind="synthetic",
                )
            )
            db.flush()
            db.add(
                Object(
                    room_id=fixture_id,
                    id=fixture_object,
                    name="Fixture object",
                    external_reference=next(iter(fixture["catalog"])),
                    type="equipment",
                    source_kind="synthetic",
                )
            )
            db.flush()
            first = onboard(db, p507, r5_dir)
            assert not first.active
            assert onboard(db, p507, r5_dir) is first
            assert active_context(db, "p507") is None
            onboard(db, p507, r5_dir, action="activate")
            onboard(db, fixture, fixture_dir, action="activate")
            test_context = active_context(db, "testroom", profile="test-fixture")
            assert test_context.room_id == fixture_id and test_context.mapping == "ready"
            assert active_context(db, "testroom") is None

        with client_for(url) as client:
            response = client.get(PATH + "p507", headers={"Origin": ORIGIN})
            assert response.status_code == 200, response.text
            assert response.headers["cache-control"] == "no-store"
            assert response.json() == {
                "room_id": p507["room"]["id"],
                "catalog_code": p507["routing"]["catalog_code"],
                "package_code": p507["room"]["code"],
                "route_slug": "p507",
                "package_revision": R5_REVISION,
                "asset_revision": "R5",
                "manifest_digest": p507["manifest"]["sha256"],
                "provenance": "synthetic",
                "mapping": "ready",
                "visitor_enabled": False,
                "questions_enabled": False,
                "feedback_enabled": False,
            }
            assert client.get(PATH + "testroom").status_code == 404

        with Session(database.engine) as db, db.begin():
            with pytest.raises(ValueError, match="Conflicting Room Package revision"):
                onboard(db, {**p507, "conditions": ["Changed descriptor"]}, r5_dir)
            second = {**fixture, "revision": "test-v2"}
            with pytest.raises(ValueError, match="profile drift"):
                onboard(
                    db,
                    {**second, "routing": {**second["routing"], "profile": "local-synthetic"}},
                    fixture_dir,
                )
            onboard(db, second, fixture_dir, action="activate")
            assert (
                active_context(db, "testroom", profile="test-fixture").package_revision == "test-v2"
            )
            onboard(db, second, fixture_dir / "unavailable", action="retire")
            assert active_context(db, "testroom", profile="test-fixture") is None
            with pytest.raises(ValueError, match="Retired Room Package revision"):
                onboard(db, second, fixture_dir, action="activate")
            assert db.scalar(select(func.count()).select_from(RoomPackageRevision)) == 3
            assert db.scalar(select(func.count()).select_from(RoomPackageObject)) == 152

            with pytest.raises(IntegrityError), db.begin_nested():
                db.add(
                    RoomPackageObject(
                        room_id=UUID(p507["room"]["id"]),
                        revision=R5_REVISION,
                        object_id=fixture_object,
                        logical_id="WRONG-ROOM",
                    )
                )
                db.flush()

            mapping = db.scalars(
                select(RoomPackageObject).where(
                    RoomPackageObject.room_id == UUID(p507["room"]["id"])
                )
            ).first()
            db.delete(mapping)
            db.flush()
            assert active_context(db, "p507").mapping == "unavailable"
