"""Activate an explicitly approved local synthetic Room Package without replacing Catalog rows."""

import argparse
import sys
from importlib import import_module
from pathlib import Path
from uuid import UUID

from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.database.connection import Database
from app.database.models import Object, Room
from app.database.visitor_guard import disposable_visitor_database, verified_local_server
from app.modules.room_packages import (
    PACKAGE_BUNDLES,
    PRODUCT_PROFILE,
    is_disposable,
    lock_registry,
    onboard,
)


def activate(db: Session, slug: str, revision: str, *, seed_catalog: bool = False):
    """Validate the approved server-side bundle and project its immutable mapping."""
    sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
    registry = import_module("tools.room_packages.registry")
    if not registry.label(revision) or not registry.label(slug) or slug == "p507":
        raise ValueError("Use a local Room Package slug/revision and the dedicated P507 CLI for R5")
    base = PACKAGE_BUNDLES.resolve()
    directory = base / slug / revision
    descriptor = directory / "room-package.json"
    if directory.resolve() != directory or descriptor.resolve() != descriptor:
        raise ValueError("Room Package must be in the local bundle directory")
    package = registry.Registry().register(registry.read(descriptor), directory)
    routing = package.get("routing", {})
    if (
        (routing.get("slug"), package["revision"], routing.get("profile"))
        != (slug, revision, PRODUCT_PROFILE)
        or package["provenance"]["verification"] != "synthetic"
        or not is_disposable(db)
    ):
        raise ValueError("Expected a local-synthetic package and verified disposable database")

    lock_registry(db)
    if seed_catalog:
        room_id = UUID(package["room"]["id"])
        if db.get(Room, room_id) is None:
            db.add(Room(id=room_id, code=routing["catalog_code"], name=package["room"]["name"],
                        source_kind="synthetic"))
            db.flush()
        manifest = registry.read(directory / package["manifest"]["file"])
        items = {item["id"]: item for item in manifest["instances"]}
        for logical, raw_uuid in package["catalog"].items():
            object_id = UUID(raw_uuid)
            if db.get(Object, object_id) is None:
                db.add(Object(
                    id=object_id, room_id=room_id, name=logical, source_kind="synthetic",
                    type=items[logical].get("logical_type") or "fixture",
                    external_reference=logical,
                ))
        db.flush()
    return onboard(db, package, directory, action="activate")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--confirm-database", required=True)
    parser.add_argument("--slug", required=True)
    parser.add_argument("--authorize-synthetic", required=True, metavar="REVISION")
    parser.add_argument(
        "--seed-catalog", action="store_true", help="Insert missing synthetic rows only"
    )
    args = parser.parse_args()
    settings = Settings()
    if settings.database_url is None:
        parser.error("DATABASE_URL required")
    url = make_url(settings.database_url.get_secret_value())
    name = args.confirm_database
    if (
        url.drivername != "postgresql+psycopg"
        or not disposable_visitor_database(name)
        or not verified_local_server(url, name, url.host)
    ):
        parser.error("Use a confirmed disposable loopback PostgreSQL database")
    database = Database(settings)
    try:
        with Session(database.engine) as db, db.begin():
            activate(db, args.slug, args.authorize_synthetic, seed_catalog=args.seed_catalog)
    finally:
        database.close()
    print(f"Active local synthetic package {args.slug}/{args.authorize_synthetic}")


if __name__ == "__main__":
    main()
