"""Compare the real browser metadata entry point with the separate R5 UUID oracle."""

import hashlib
import json
import subprocess
from collections import Counter

import pytest
from test_agent_journey import GUIDE, ROOT, r5_baseline, tools_for

from app.modules.agent_provider import fold
from app.modules.agent_routing import LABEL_IDS, legacy_profile, reference_candidates
from app.modules.agents import answer_turn


@pytest.fixture(scope="module")
def viewer():
    script = """
    import * as c from './apps/web/src/features/p507/catalogMetadata.ts';
    import {buildAdminViewerProjection} from './apps/web/src/features/p507/adminViewerAdapter.ts';
    const objects = c.P507_PLACED_IDS.map(k => ({
        id:c.expectedCatalogUuidForLogical(k), logical_id:k, name:k
    }));
    const admin = buildAdminViewerProjection({
        snapshot:{objects,states:[]}, snapshotStatus:'ready',hasSyncedOnce:true,
        sync:'CONNECTED',
        sceneIds:new Set(c.P507_PLACED_IDS)
    });
    const custom = buildAdminViewerProjection({
        snapshot:{objects:objects.map(o=>o.logical_id==="P507-AC-02"
            ? {...o,name:"Gió xanh 02"}:o),states:[]},
        snapshotStatus:'ready',hasSyncedOnce:true,sync:'CONNECTED',
        sceneIds:new Set(c.P507_PLACED_IDS)
    });
    const edited = custom.entryByKey.get("P507-AC-02");
    if (edited.label!=="Gió xanh 02" ||
        edited.catalogUuid!==c.expectedCatalogUuidForLogical("P507-AC-02"))
        throw Error("Admin name");
    console.log(JSON.stringify(c.P507_PLACED_IDS.map(k => [
        k,c.describeLogicalId(k),c.expectedCatalogUuidForLogical(k),c.categorizeLogicalId(k),
        admin.entryByKey.get(k).label,admin.entryByKey.get(k).catalogUuid
    ])));
    """
    return json.loads(
        subprocess.check_output(
            ["node", "--experimental-strip-types", "--input-type=module", "-e", script], cwd=ROOT
        )
    )


@pytest.mark.parametrize(
    "template",
    [
        "Dẫn tôi tới chỗ đặt {}",
        "{} nằm ở đâu?",
        "Vị trí của {} là ở đâu?",
        "{} ở đâu?",
        "Cho tôi xem {}",
        "Hướng tới {}",
    ],
)
def test_viewer_round_trip(catalog, viewer, template):
    directory, ids = catalog
    assert ids == r5_baseline()[1]
    assert len(viewer) == len(LABEL_IDS) == len(ids) == 150
    assert {row[0] for row in viewer} == set(ids)
    results = Counter()
    errors = []
    # Freeze the Viewer labels observed at 14df703 independently of the new resource.
    labels = {row[0]: row[1] for row in viewer}
    data = json.dumps(labels, ensure_ascii=False, indent=2) + "\n"
    assert hashlib.sha256(data.encode()).hexdigest() == (
        "e1aa72207b560df6ad254afcad93666215894e08b0cdba8dcca1648182ca543b"
    )
    for key, label, uuid, category, admin_label, admin_uuid in viewer:
        assert (admin_label, admin_uuid) == (label, uuid)
        assert str(ids[key]) == uuid and LABEL_IDS[fold(label)] == key
        assert category and directory[key].source and directory[key].knowledge
        tools = tools_for(catalog)
        assert key in tools.placement
        turn = answer_turn(directory[GUIDE], template.format(label), tools, plan=True)
        if (turn.status, turn.subject_id, turn.target) != ("ok", key, key):
            errors.append((key, label, turn.status, turn.target))
            continue
        assert turn.source == f"{directory[key].source} · v{directory[key].version}"
        assert key in turn.answer and directory[turn.target].object_id == ids[key]
        results[category] += 1
        old = legacy_profile(key, "P507", "synthetic")[0]
        assert reference_candidates(old, directory) == [directory[key]]
    outcomes = Counter(
        "clarify" if status == "clarify" else "wrong" if target else "missing"
        for _, _, status, target in errors
    )
    print(template, results, outcomes, errors)
    assert not errors


def test_missing_accessory_cannot_fall_back_to_parent(catalog):
    tools = tools_for(catalog)
    del tools.directory["P507-TV-LARGE-MOUNT"]
    t = answer_turn(tools.directory[GUIDE], "Giá treo màn hình TV lớn ở đâu?", tools)
    assert (t.status, t.target) == ("unknown", None)
    assert "P507-TV-LARGE" not in t.answer


def test_seed_projection_is_exact_and_read_only(catalog):
    from dataclasses import replace
    from types import SimpleNamespace

    from app.modules.agent_simulation import SCENARIO_REVISION
    from app.modules.agents import effective_profile
    from app.modules.p507 import R5_REVISION

    ctx = SimpleNamespace(package_code="P507", package_revision=R5_REVISION, asset_revision="test")
    directory, ids = catalog
    key = "P507-CABINET-FILES"
    name, kind, knowledge = legacy_profile(key, "P507", "furniture")
    old = replace(
        directory[key],
        name=name,
        kind=kind,
        knowledge=knowledge,
        source=f"Catalog test · {SCENARIO_REVISION}",
    )
    shown = effective_profile(old, ctx, ids[key], "furniture")
    assert "hồ sơ" in shown.name and old.name == "Tủ FILES" and shown.version == old.version
    for changed in (
        replace(old, version=2),
        replace(old, knowledge="Biên tập"),
        replace(old, source="Admin"),
    ):
        assert effective_profile(changed, ctx, ids[key], "furniture") is changed
    assert effective_profile(old, ctx, ids["P507-AC-01"], "furniture") is old
    ctx.package_revision = "other"
    assert effective_profile(old, ctx, ids[key], "furniture") is old


def test_public_name_is_request_scoped(catalog):
    from dataclasses import replace

    directory, ids = catalog
    key = "P507-AC-02"
    edited = replace(directory[key], name="Gió xanh 02", version=3, source="fixture")
    public = {**directory, key: edited}
    for snapshot in (public, directory, public):
        t = answer_turn(
            directory[GUIDE], "Gió xanh 02 ở đâu?", tools_for((snapshot, ids)), plan=True
        )
        if snapshot is public:
            assert t.target == key and t.source == "fixture · v3"
            assert t.answer.count("02 02") == 0 and edited.object_id == ids[key]
        else:
            assert t.target is None
