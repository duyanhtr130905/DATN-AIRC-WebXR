"""Assemble neutral geometry from sanitized placements in a fresh Blender process."""

import json
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from registry import ROOT, dimensions, read, require, validate, uuid

sys.path.insert(0, str(ROOT / "experiments/p507-g1-g2"))
from generate_blender import cube, material


def identity(path):
    import hashlib

    return {"file": path.name, "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def write(path, value):
    with path.open("x", encoding="utf-8") as stream:
        json.dump(value, stream, indent=2, allow_nan=False)
        stream.write("\n")


def assemble(spec, output):
    require(spec["schema_version"] == 1, "Unsupported survey input version")
    package = spec["package"]
    rights = package["provenance"]
    require(rights["registration"] == "approved_local"
            and rights["verification"] in {"synthetic", "field_verified"}
            and rights["authorization_ref"], "Confirmed local authorization required")
    uuid(package["room"]["id"])
    require(spec["survey_baseline"]["code"] == package["room"]["code"], "Survey belongs to another room")
    width, length, _ = dimensions(spec["virtual_dimensions"])
    dimensions(spec["survey_baseline"])
    x, y, z = spec["spawn"]
    items = spec["inventory"]
    placed = [item for item in items if item["status"] != "UNPLACED"]
    output.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    collection = bpy.context.scene.collection
    finishes = {
        "shell": material("Neutral shell", (0.58, 0.55, 0.50)),
        "furniture": material("Neutral furniture", (0.27, 0.16, 0.08)),
        "equipment": material("Neutral equipment", (0.12, 0.14, 0.16)),
    }
    cube("Floor", (width / 2, length / 2, -0.05), (width, length, 0.1), finishes["shell"], collection)
    for item in placed:
        parts = item["parts"]
        require(parts, f'Missing geometry for {item["id"]}')
        for index, part in enumerate(parts):
            part_mesh = cube(f'{item["id"]}_{index}', part["center"], part["size"],
                 finishes[part["finish"]], collection,
                 ident=item["id"] if index == 0 else None)
            if index == 0:
                root_mesh = part_mesh
            else:
                bpy.context.view_layer.update()
                world = part_mesh.matrix_world.copy()
                part_mesh.parent = root_mesh
                part_mesh.matrix_world = world
    for index, part in enumerate(spec["shell"]):
        cube(f"Shell_{index}", part["center"], part["size"], finishes["shell"], collection)
    model = output / "room.glb"
    status = bpy.ops.export_scene.gltf(filepath=str(model), export_format="GLB", export_extras=True)
    require(status == {"FINISHED"}, "Blender export failed")
    package["model"] = identity(model)
    manifest = {
        "schema_version": 1, "revision": package["asset_revision"], "unit": "metre",
        "axis_conversion": "(x,z,-y)", "model": model.name,
        "model_sha256": package["model"]["sha256"], "model_bytes": package["model"]["bytes"],
        "survey_baseline": spec["survey_baseline"], "virtual_dimensions": spec["virtual_dimensions"],
        "starting_pose": {"feet_survey": [x, y, z], "feet_gltf": [x, z, -y]},
        "floor": {"walkable_rect_survey": spec["walkable_rect"]},
        "collision_proxies": spec["collision_proxies"], "interaction_colliders": spec["interaction_colliders"],
        "instances": [{key: item[key] for key in ("id", "status", "logical_type")} for item in items],
    }
    manifest_path = output / "asset-manifest.json"
    write(manifest_path, manifest)
    package["manifest"] = identity(manifest_path)
    package["catalog"] = {item["id"]: item["catalog_id"] for item in placed}
    validate(package, output)
    write(output / "room-package.json", package)


if __name__ == "__main__":
    source, destination = sys.argv[sys.argv.index("--") + 1:]
    assemble(read(Path(source)), Path(destination).resolve())
