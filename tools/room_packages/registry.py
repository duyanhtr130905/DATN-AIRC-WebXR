"""Validate room bundles and build an in-memory, non-publishing registry."""

import argparse
from collections import Counter
from copy import deepcopy
import hashlib
import json
import math
from pathlib import Path
import re
import struct
import sys
from uuid import UUID

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "experiments/p507-webxr"))
from tv_diagnostic_math import read_glb

STATES = {"room_schedule", "equipment_status", "exhibit_info"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def uuid(value):
    require(str(UUID(value)) == value and UUID(value).int != 0, f"Invalid UUID: {value}")
    return value


def label(value):
    return isinstance(value, str) and bool(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,95}", value))


def descriptor_digest(package):
    canonical = json.dumps(package, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def asset(directory, descriptor):
    name = descriptor["file"]
    require(label(name), "Asset must be a local filename")
    file = directory / name
    require(file.resolve().parent == directory.resolve(), f"Asset escapes bundle: {name}")
    require(file.stat().st_size == descriptor["bytes"] > 0, f"Size mismatch: {name}")
    with file.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    require(digest == descriptor["sha256"], f"SHA-256 mismatch: {name}")
    return file


def numbers(values, length):
    return len(values) == length and all(type(v) in (int, float) and math.isfinite(v) for v in values)


def dimensions(record):
    values = [record[key] for key in ("width_x", "length_y", "height_z")]
    require(numbers(values, 3) and min(values) > 0, "Invalid room dimensions")
    return values


def validate(package, directory):
    require(type(package["schema_version"]) is int and package["schema_version"] == 1, "Unsupported package version")
    room = package["room"]
    uuid(room["id"])
    require(label(room["code"]) and label(package["revision"]), "Invalid room code or revision")
    require(label(package["asset_revision"]), "Invalid asset revision")
    if routing := package.get("routing"):
        require(set(routing) == {"slug", "catalog_code", "profile"}
                and isinstance(routing["slug"], str)
                and re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", routing["slug"])
                and label(routing["catalog_code"]) and len(routing["catalog_code"]) <= 64
                and routing["profile"] in {"local-synthetic", "test-fixture"}, "Invalid room routing")
    else:
        require("routing" not in package, "Invalid room routing")
    require(all(isinstance(room[k], str) and room[k].strip() for k in ("name", "function")), "Missing room description")
    require(package["origin"] == "floor_corner", "Unsupported origin")
    require(isinstance(package["conditions"], list) and all(isinstance(c, str) and c.strip() for c in package["conditions"]), "Invalid pending conditions")
    rights = package["provenance"]
    require(rights["registration"] == "approved_local"
            and rights["verification"] in {"synthetic", "field_verified"}
            and all(isinstance(rights[k], str) and rights[k].strip() for k in ("source", "authorization_ref")),
            "Missing approved asset provenance")
    require(set(package["state_types"]) <= STATES, "Unknown state type")
    manifest = read(asset(directory, package["manifest"]))
    model = asset(directory, package["model"])
    require(manifest["schema_version"] == 1 and manifest["revision"] == package["asset_revision"], "Manifest version or revision mismatch")
    require(manifest["survey_baseline"]["code"] == room["code"], "Manifest room mismatch")
    dimensions(manifest["survey_baseline"])
    width, length, height = dimensions(manifest["virtual_dimensions"])
    require(manifest["unit"] == "metre" and manifest["axis_conversion"] == "(x,z,-y)", "Unsupported coordinate convention")
    require((manifest["model"], manifest["model_sha256"], manifest["model_bytes"])
            == (model.name, package["model"]["sha256"], package["model"]["bytes"]), "Manifest model identity mismatch")
    ids = {}
    for item in manifest["instances"]:
        ident = item["id"]
        require(label(ident) and ident.startswith(room["code"] + "-") and ident not in ids, f"Invalid or duplicate logical ID: {ident}")
        require(item["status"] in {"PLACED_PROVISIONAL", "PLACED", "UNPLACED"}, f"Unknown placement: {ident}")
        ids[ident] = item["status"]
    placed = {key for key, status in ids.items() if status != "UNPLACED"}
    mapping = package["catalog"]
    require(mapping.keys() == placed, "Catalog mapping must cover placed inventory")
    mapped = [uuid(value) for value in mapping.values()]
    require(len(set(mapped)) == len(mapped) and room["id"] not in mapped, "Duplicate Catalog UUID")
    document, _ = read_glb(model)
    require(document["asset"]["version"] == "2.0", "Invalid glTF version")
    require(not any("uri" in resource for key in ("buffers", "images") for resource in document.get(key, [])), "External GLB resource")
    tags = Counter(node["extras"]["survey_instance_id"] for node in document["nodes"]
                   if "survey_instance_id" in node.get("extras", {}))
    require(tags == Counter(placed), "GLB logical IDs differ from manifest")
    bounds = manifest["floor"]["walkable_rect_survey"]
    require(numbers(bounds, 4) and 0 <= bounds[0] < bounds[2] <= width
            and 0 <= bounds[1] < bounds[3] <= length, "Invalid navigation bounds")
    spawn = manifest["starting_pose"]["feet_survey"]
    require(numbers(spawn, 3) and manifest["starting_pose"]["feet_gltf"] == [spawn[0], spawn[2], -spawn[1]], "Invalid spawn coordinates")
    for point in [spawn, *package["entry_points"].values()]:
        require(numbers(point, 3) and bounds[0] <= point[0] <= bounds[2]
                and bounds[1] <= point[1] <= bounds[3] and point[2] == 0, "Spawn or entry outside walkable floor")
    structural = package.get("structural_supports", {})
    node_names = {node.get("name") for node in document["nodes"]}
    for ident, nodes in structural.items():
        require(label(ident) and ident.startswith(room["code"] + "-") and ident not in ids
                and isinstance(nodes, list) and nodes and set(nodes) <= node_names,
                f"Invalid structural support: {ident}")
    for field in ("collision_proxies", "interaction_colliders"):
        seen = set()
        for proxy in manifest[field]:
            ident = proxy["id"]
            require(ident in placed and (field != "collision_proxies" or ident not in seen), f"Invalid {field} reference: {ident}")
            seen.add(ident)
            polygon = proxy["polygon"]
            require(len(polygon) >= 3 and all(numbers(p, 2) for p in polygon)
                    and numbers([proxy["bottom_z"], proxy["top_z"]], 2)
                    and 0 <= proxy["bottom_z"] < proxy["top_z"] <= height + 1e-6, f"Invalid collider: {ident}")
            require(proxy.get("support_id") is None or proxy["support_id"] in (placed | structural.keys()), f"Missing collider support: {ident}")
    for capability, targets in package["interactions"].items():
        require(capability in {"inspect", "p507_chair"} and isinstance(targets, list)
                and len(set(targets)) == len(targets) and set(targets) <= placed,
                f"Invalid interaction references: {capability}")
    return package


class Registry:
    def __init__(self):
        self._packages = {}

    @property
    def packages(self):
        return deepcopy(self._packages)

    def register(self, package, directory):
        package = deepcopy(package)
        validate(package, directory)
        room = package["room"]
        key = (room["id"], package["revision"])
        if key in self._packages:
            require(descriptor_digest(self._packages[key]) == descriptor_digest(package),
                    "Conflicting room revision")
            return deepcopy(self._packages[key])
        for other in self._packages.values():
            old = other["room"]
            shared = set(package["catalog"].values()) & set(other["catalog"].values())
            require(room["id"] not in other["catalog"].values()
                    and old["id"] not in package["catalog"].values(), "Room/Object UUID overlap")
            if room["id"] == old["id"]:
                require(room["code"] == old["code"], "Room code drift")
                for ident, value in package["catalog"].items():
                    require(other["catalog"].get(ident, value) == value, "Object UUID drift across revisions")
                    require(value not in shared or other["catalog"].get(ident) == value, "Object UUID reassigned")
            else:
                require(room["code"].casefold() != old["code"].casefold() and not shared, "Cross-room identity collision")
            routing, old_routing = package.get("routing"), other.get("routing")
            if routing and old_routing:
                if room["id"] == old["id"]:
                    require(routing == old_routing, "Room routing drift")
                elif routing["profile"] == old_routing["profile"]:
                    require(routing["slug"] != old_routing["slug"]
                            and routing["catalog_code"].casefold() != old_routing["catalog_code"].casefold(),
                            "Cross-room routing collision")
        self._packages[key] = package
        return deepcopy(package)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--room", nargs=2, action="append", required=True, metavar=("PACKAGE", "BUNDLE"))
    args = parser.parse_args()
    registry = Registry()
    failed = False
    for descriptor, bundle in args.room:
        try:
            package = read(Path(descriptor))
            registry.register(package, Path(bundle))
            print(f'PASS {package["room"]["code"]} {package["revision"]} {len(package["catalog"])} mapped objects')
        except (OSError, ValueError, TypeError, AttributeError, IndexError, KeyError, struct.error) as error:
            failed = True
            print(f"FAIL {descriptor}: {error}", file=sys.stderr)
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
