"""Run M3 fixture operations only on a confirmed disposable local database."""

import argparse
import json
import sys
import time
from importlib import import_module
from pathlib import Path

from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.database.connection import Database
from app.database.visitor_guard import (
    database_identity,
    disposable_visitor_database,
    verified_local_server,
)
from app.modules.p507 import (
    R5_REVISION,
    REVISIONS,
    ROOM_ID,
    ROOT,
    evidence,
    ingest,
    object_id,
    parse_observation,
    r5_evidence,
    validate_mapping,
    verify_manifest,
)
from app.modules.room_packages import lock_registry, onboard


def load_pinned_package():
    # Only the versioned descriptor approved for this command can select a package.
    sys.path.insert(0, str(ROOT))
    registry = import_module("tools.room_packages.registry")

    package = registry.read(ROOT / "docs/m6/p507-r5-room-package.json")
    _, r4_ids = evidence()
    lock, _, additions = r5_evidence(r4_ids)
    ids = [*r4_ids, *additions]
    if (
        package["room"]["id"] != str(ROOM_ID)
        or package["room"]["code"] != "P507"
        or package["revision"] != R5_REVISION
        or package["asset_revision"] != "R5"
        or package["catalog"] != {key: str(object_id(key)) for key in ids}
        or package["provenance"]["verification"] != "synthetic"
    ):
        raise ValueError("Room Package differs from the pinned synthetic Catalog")
    for descriptor, filename in (
        (package["manifest"], "asset-manifest.json"),
        (package["model"], "P507_R5_PROPOSAL.glb"),
    ):
        if descriptor != {"file": filename, **lock["files"][filename]}:
            raise ValueError("Room Package differs from the pinned asset lock")
    return package


def main():
    parser = argparse.ArgumentParser(description="P507 provisional synthetic fixture")
    parser.add_argument("--confirm-database", required=True)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--seed-manifest", type=Path)
    mode.add_argument("--observation", type=Path)
    mode.add_argument("--onboard-bundle", type=Path, metavar="APPROVED_R5_DIRECTORY")
    parser.add_argument("--package-action", choices=("register", "activate", "retire"))
    parser.add_argument("--authorize-synthetic", choices=REVISIONS, required=True)
    args = parser.parse_args()
    if args.onboard_bundle is not None and args.authorize_synthetic != R5_REVISION:
        parser.error("Room Package onboarding currently supports the pinned P507 R5 only")
    if args.package_action and args.onboard_bundle is None:
        parser.error("--package-action requires --onboard-bundle")
    settings = Settings()
    if settings.database_url is None:
        parser.error("DATABASE_URL required")
    url = make_url(settings.database_url.get_secret_value())
    name = url.database or ""
    disposable = (
        disposable_visitor_database(name)
        if args.authorize_synthetic == R5_REVISION
        else name.startswith("airc_test_catalog_")
    )
    if (
        url.drivername != "postgresql+psycopg"
        or url.host not in {"localhost", "127.0.0.1"}
        or url.query
        or name != args.confirm_database
        or not (disposable or (name == "airc_foundation" and args.seed_manifest is not None))
    ):
        parser.error(
            "Use a confirmed project database for seed or a disposable database for observations"
        )
    if args.onboard_bundle is not None:
        package = load_pinned_package()
    elif args.seed_manifest:
        lock, ids = evidence()
        if args.authorize_synthetic == R5_REVISION:
            lock, _, additions = r5_evidence(ids)
            ids = [*ids, *additions]
        manifest_bytes = lock["files"]["asset-manifest.json"]["bytes"]
        with args.seed_manifest.open("rb") as stream:
            verify_manifest(stream.read(manifest_bytes + 1), lock, ids)
    else:
        with args.observation.open("rb") as stream:
            observation = parse_observation(stream.read(8193))
    database = Database(settings)
    try:
        started = time.time_ns()
        with Session(database.engine) as session, session.begin():
            actual_name, host = database_identity(session)
            if actual_name != name or not verified_local_server(url, actual_name, host):
                raise RuntimeError("Database identity mismatch")
            if args.onboard_bundle is not None:
                lock_registry(session)
            if args.seed_manifest or args.onboard_bundle is not None:
                if args.package_action == "retire":
                    mapping = None
                else:
                    mapping = validate_mapping(
                        session, seed=True, revision=args.authorize_synthetic
                    )
                result = {
                    "room_id": str(ROOM_ID),
                    "matched": len(mapping) if mapping is not None else None,
                    "unmatched": 0,
                    "duplicates": 0,
                }
                if args.onboard_bundle is not None:
                    if mapping is not None and package["catalog"] != {
                        key: str(value) for key, value in mapping.items()
                    }:
                        raise ValueError("Database mapping differs from the approved Room Package")
                    projection = onboard(
                        session, package, args.onboard_bundle,
                        action=args.package_action or "register",
                    )
                    result["package_revision"] = package["revision"]
                    result["asset_revision"] = package["asset_revision"]
                    result["model_sha256"] = package["model"]["sha256"]
                    result["manifest_sha256"] = package["manifest"]["sha256"]
                    result["package_active"] = projection.active
                    result["package_retired"] = projection.retired_at is not None
            else:
                result = ingest(session, observation, authorization=args.authorize_synthetic)
        print(
            json.dumps(
                {
                    **result,
                    "revision": args.authorize_synthetic,
                    "ingest_started_ns": started,
                    "commit_ack_ns": time.time_ns(),
                }
            )
        )
    finally:
        database.close()


if __name__ == "__main__":
    main()
