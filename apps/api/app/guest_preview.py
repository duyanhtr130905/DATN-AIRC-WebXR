"""Explicit, same-origin, read-only Guest Preview for the approved P507 fixture."""

import argparse
import json
import os
import re
from importlib import import_module
from pathlib import Path
from urllib.parse import urlsplit
from uuid import UUID

import uvicorn
from fastapi import FastAPI
from fastapi.responses import FileResponse, PlainTextResponse
from pydantic import SecretStr
from sqlalchemy import exists, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session
from starlette.datastructures import Headers, MutableHeaders, QueryParams
from starlette.types import ASGIApp, Receive, Scope, Send

from app.core.config import Settings
from app.database.connection import Database
from app.database.models import Object, Room
from app.database.session import ReadScopeUnavailable
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)
from app.main import create_app
from app.modules.p507 import ROOT
from app.modules.p507_cli import load_pinned_package
from app.modules.room_packages import (
    PACKAGE_BUNDLES,
    active_context,
    mapping_digest,
    register_room_package_reads,
)

HOST = "127.0.0.1"
PORT = 4185
LOCAL_ORIGIN = f"http://{HOST}:{PORT}"
DIST = ROOT / "apps/web/dist-guest"
ASSET_NAME = re.compile(r"[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\.(?:js|css|woff2?)")


def approved_origin(value: str) -> str:
    parsed = urlsplit(value)
    if value == LOCAL_ORIGIN:
        return value
    if (
        parsed.scheme != "https"
        or not re.fullmatch(r"[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?", parsed.netloc)
        or "." not in parsed.netloc
        or value != f"https://{parsed.netloc}"
    ):
        raise ValueError(
            "Guest origin requires one canonical HTTPS hostname or the guest loopback origin"
        )
    return value


class GuestAccess:
    def __init__(self, app: ASGIApp, origin: str, package: dict, assets: frozenset[str]):
        self.app = app
        self.origin = origin
        self.assets = assets
        self.host = urlsplit(origin).netloc
        self.room = package["room"]["id"]
        slug = package["routing"]["slug"]
        bundle = f"/api/v1/room-contexts/{slug}/bundle/{package['revision']}"
        self.pages = {"/", "/spaces", f"/visit/{slug}"}
        self.reads = {
            "/api/ready",
            "/api/v1/rooms",
            f"/api/v1/rooms/{self.room}/objects",
            f"/api/v1/rooms/{self.room}/states",
            f"/api/v1/room-contexts/{slug}",
            f"{bundle}/room-package.json",
            f"{bundle}/{package['model']['file']}",
            f"{bundle}/{package['manifest']['file']}",
        }

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        kind = scope["type"]
        if kind not in {"http", "websocket"}:
            await self.app(scope, receive, send)
            return
        headers = Headers(scope=scope)
        path = scope["path"]
        origin = headers.getlist("origin")
        trusted = (
            headers.getlist("host") == [self.host]
            and (origin == [self.origin] or (kind == "http" and not origin))
            and (
                headers.get("sec-fetch-site") != "cross-site"
                or (
                    kind == "http"
                    and path in self.pages
                    and headers.get("sec-fetch-mode") == "navigate"
                )
            )
            and scope.get("raw_path", path.encode()) == path.encode()
        )
        if kind == "websocket":
            params = QueryParams(scope["query_string"])
            if (
                not trusted
                or path != "/ws/v1/state"
                or set(params) - {"room_id", "protocol"}
                or params.getlist("room_id") != [self.room]
                or params.getlist("protocol") not in ([], ["1"], ["2"])
            ):
                await send({"type": "websocket.close", "code": 1008})
                return
        else:
            allow = path in self.pages or path in self.reads or path in self.assets
            if not trusted or scope["method"] != "GET" or not allow:
                await PlainTextResponse("Không khả dụng.", status_code=404)(scope, receive, send)
                return

        # The origin decision uses the configured public Host, never client proxy headers.
        forwarded = {b"forwarded", b"x-real-ip", b"cf-connecting-ip"}
        scope = {
            **scope,
            "headers": [
                (name, value)
                for name, value in scope["headers"]
                if name not in forwarded and not name.startswith(b"x-forwarded-")
            ],
        }

        async def respond(message):
            if message["type"] == "http.response.start":
                response_headers = MutableHeaders(scope=message)
                response_headers["X-Content-Type-Options"] = "nosniff"
                response_headers["Referrer-Policy"] = "no-referrer"
                if not path.startswith("/assets/"):
                    response_headers["Cache-Control"] = "no-store"
                response_headers["Permissions-Policy"] = "xr-spatial-tracking=(self)"
                response_headers["Content-Security-Policy"] = (
                    "default-src 'none'; script-src 'self'; "
                    "style-src 'self' 'unsafe-inline'; "
                    "img-src 'self' blob: data:; font-src 'self' data:; "
                    f"connect-src 'self' blob: {self.origin.replace('http', 'ws', 1)}; "
                    "worker-src 'self' blob:; frame-ancestors 'none'; "
                    "base-uri 'none'; form-action 'none'"
                )
            await send(message)

        await self.app(scope, receive, respond)


def guest_read_scope(package: dict):
    """Fail closed when the current transaction no longer contains the pinned fixture."""
    room = UUID(package["room"]["id"])
    mapping = {logical: UUID(value) for logical, value in package["catalog"].items()}
    expected_objects = frozenset(mapping.values())
    registry = import_module("tools.room_packages.registry")
    expected_descriptor = registry.descriptor_digest(package)
    expected_mapping = mapping_digest(mapping)
    revision = package["revision"]
    slug = package["routing"]["slug"]

    def verify(session: Session) -> None:
        context = active_context(
            session, slug, approved_digests=(expected_descriptor, expected_mapping)
        )
        if (
            context is None
            or context.room_id != room
            or context.package_revision != revision
            or context.asset_revision != package["asset_revision"]
            or context.mapping != "ready"
            or context.catalog_code != package["routing"]["catalog_code"]
            or context.package_code != package["room"]["code"]
            or context.manifest_digest != package["manifest"]["sha256"]
        ):
            raise ReadScopeUnavailable("Guest fixture scope changed")
        extra_room, extra_object = session.execute(
            select(
                exists().where(Room.id != room),
                exists().where(Object.id.not_in(expected_objects)),
            )
        ).one()
        if extra_room or extra_object:
            raise ReadScopeUnavailable("Guest fixture scope changed")

    return verify


def verify_fixture(database: Database, package: dict):
    if database.engine is None:
        raise ValueError("Guest requires a dedicated disposable database")
    with Session(database.engine) as session, session.begin():
        name, host = database_identity(session)
        if (
            host != HOST
            or not disposable_visitor_database(name)
            or not verified_local_server(database.engine.url, name, host)
        ):
            raise ValueError("Guest database identity is invalid")
        database.engine.get_execution_options()["airc_read_scope"](session)
    registry = import_module("tools.room_packages.registry")
    folder = PACKAGE_BUNDLES / package["routing"]["slug"] / package["revision"]
    descriptor = folder / "room-package.json"
    if (
        folder.resolve() != folder
        or descriptor.resolve() != descriptor
        or descriptor.stat().st_size > 256_000
        or registry.descriptor_digest(registry.read(descriptor))
        != registry.descriptor_digest(package)
        or any(
            (folder / package[key]["file"]).resolve() != folder / package[key]["file"]
            for key in ("manifest", "model")
        )
    ):
        raise ValueError("Guest bundle differs from the approved P507 fixture")
    registry.Registry().register(package, folder)


def frontend_assets(dist: Path) -> frozenset[str]:
    manifest = json.loads((dist / ".vite/manifest.json").read_bytes())
    files = {
        path
        for chunk in manifest.values()
        for path in (chunk["file"], *chunk.get("css", []), *chunk.get("assets", []))
    }
    # Non-executable inlined files and development metadata cannot be requested separately.
    return frozenset(
        "/" + path
        for path in files
        if path.startswith("assets/") and ASSET_NAME.fullmatch(path.removeprefix("assets/"))
    )


def create_guest(origin: str, database_url: SecretStr, dist: Path = DIST) -> FastAPI:
    origin = approved_origin(origin)
    package = load_pinned_package()
    index = dist / "index.html"
    if (
        index.resolve() != index
        or '<meta name="airc-profile" content="guest-preview">'
        not in index.read_text(encoding="utf-8")
    ):
        raise ValueError("Build the Guest Preview frontend first")
    url = make_url(database_url.get_secret_value())
    if (
        url.host != HOST
        or url.query
        or url.port in (None, 5432, 55497)
        or not disposable_visitor_database(url.database)
    ):
        raise ValueError(
            "Use a dedicated guarded Guest PostgreSQL instance on a separate loopback port"
        )

    def guest_database(config: Settings):
        database = Database(config)
        try:
            if database.engine is not None:
                database.engine.update_execution_options(
                    postgresql_readonly=True,
                    isolation_level="REPEATABLE READ",
                    airc_read_scope=guest_read_scope(package),
                )
            verify_fixture(database, package)
        except Exception:
            database.close()
            raise
        return database

    config = Settings(
        _env_file=None,
        database_url=database_url,
        cors_origins=origin,
        admin_enabled=False,
        room_packages_local_enabled=False,
        visitor_synthetic_enabled=False,
        product_visitor_enabled=False,
        product_questions_enabled=False,
        product_feedback_enabled=False,
        product_reports_enabled=False,
        product_reports_export_enabled=False,
        realtime_dispatcher_enabled=False,
    )
    app = create_app(config, guest_database, expose_docs=False)
    app.add_middleware(GuestAccess, origin=origin, package=package, assets=frontend_assets(dist))

    register_room_package_reads(app, [])

    def page():
        return FileResponse(index, headers={"Cache-Control": "no-store"})

    for path in ("/", "/spaces", f"/visit/{package['routing']['slug']}"):
        app.add_api_route(path, page, methods=["GET"])

    @app.get("/assets/{name}")
    def asset(name: str):
        file = dist / "assets" / name
        if file.resolve() != file or not file.is_file():
            return PlainTextResponse("Không khả dụng.", status_code=404)
        return FileResponse(file, headers={"Cache-Control": "public, max-age=31536000, immutable"})

    return app


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin", required=True)
    parser.add_argument("--enable-guest-preview", action="store_true", required=True)
    parser.add_argument("--confirm-publication", action="store_true")
    args = parser.parse_args()
    if args.origin != LOCAL_ORIGIN and not args.confirm_publication:
        parser.error("An HTTPS origin requires confirmed publication authorization")
    value = os.environ.get("AIRC_GUEST_DATABASE_URL")
    if not value:
        parser.error("Set AIRC_GUEST_DATABASE_URL for the dedicated disposable fixture")
    try:
        app = create_guest(args.origin, SecretStr(value))
    except (ValueError, OSError):
        parser.error("Review Guest origin, build and dedicated database settings")
    uvicorn.run(
        app, host=HOST, port=PORT, proxy_headers=False, server_header=False, access_log=False
    )


if __name__ == "__main__":
    main()
