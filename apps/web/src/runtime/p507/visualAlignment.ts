import {
    Box3, BoxGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3,
    type BufferGeometry, type Object3D,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { aircCollage, aircLettering, photoWall, utilityBoard } from "./visualArtwork.ts";
import type { Layout, SurveyCollider } from "./chairs.ts";

// Three.js world coordinates in metres. The frozen GLB and its surveyed IDs are
// checked before any visual changes are applied.
const storageFits = [
    { id: "P507-CABINET-FILES", zPivot: -.85, zShift: -.05, widthScale: 1.24, heightScale: 1.26 },
    { id: "P507-SHOE-RACK", zPivot: -6.47, zShift: 0, widthScale: 1.12, heightScale: 1.22 },
];

function resizeStorage(root: Group, objects: Map<string, Object3D>, layout: Layout): Layout {
    const transforms = new Map<string, Matrix4>();
    for (const fit of storageFits) {
        const node = objects.get(fit.id);
        if (!node?.parent) continue;
        const transform = new Matrix4().makeTranslation(0, 0, fit.zPivot + fit.zShift)
            .multiply(new Matrix4().makeScale(1, fit.heightScale, fit.widthScale))
            .multiply(new Matrix4().makeTranslation(0, 0, -fit.zPivot));
        node.parent.updateWorldMatrix(true, false);
        const world = node.parent.matrixWorld;
        node.updateMatrix();
        node.matrix.premultiply(world.clone().invert().multiply(transform).multiply(world));
        node.matrixAutoUpdate = false;
        node.matrixWorldNeedsUpdate = true;
        transforms.set(fit.id, transform);

        const contact = root.getObjectByName(fit.id.replaceAll("-", "_") + "_CONTACT_SHADOW");
        if (contact?.parent && !node.getObjectById(contact.id)) {
            contact.parent.updateWorldMatrix(true, false);
            const contactWorld = contact.parent.matrixWorld;
            contact.updateMatrix();
            contact.matrix.premultiply(contactWorld.clone().invert().multiply(transform).multiply(contactWorld));
            contact.matrixAutoUpdate = false;
            contact.matrixWorldNeedsUpdate = true;
        }
    }
    const adjustCollider = (collider: SurveyCollider): SurveyCollider => {
        const transform = transforms.get(collider.id);
        if (!transform) return collider;
        const points = collider.polygon.map(([x, y]) => new Vector3(x, 0, -y).applyMatrix4(transform));
        const top = new Vector3(0, collider.top_z, 0).applyMatrix4(transform);
        return { ...collider, polygon: points.map(({ x, z }) => [x, -z]), top_z: top.y };
    };
    return {
        ...layout,
        static_walk_colliders: layout.static_walk_colliders.map(adjustCollider),
        static_interaction_colliders: layout.static_interaction_colliders.map(adjustCollider),
    };
}

function installArtwork(root: Group, objects: Map<string, Object3D>) {
    const mount = (id: string, art: Mesh | undefined, replace = false) => {
        const previous = objects.get(id);
        if (!art || !previous?.parent) return;
        art.name = id + "-ARTWORK";
        if (replace) {
            // A replacement still resolves to the existing selection ID across its surface.
            previous.visible = false;
            art.userData = { ...previous.userData };
            delete previous.userData.survey_instance_id;
            root.add(art);
        } else {
            root.add(art);
            previous.attach(art);
        }
    };
    mount("P507-LOGO-SILHOUETTE", aircLettering(), true);
    mount("P507-HEX-GROUP-L", aircCollage(1.70, 1), true);
    mount("P507-HEX-GROUP-R", aircCollage(5.56, 3), true);
    mount("P507-WHITEBOARD", utilityBoard());

    const frameCenters = [...objects].filter(([id]) => /^P507-FRAME-/.test(id))
        .map(([, node]) => new Box3().setFromObject(node).getCenter(new Vector3()));
    const frames = photoWall(frameCenters);
    if (frames) {
        // Each original frame remains the selection target behind the atlas.
        frames.raycast = () => {};
        root.add(frames);
    }
}

const colors = {
    charcoal: 0x262d37, sole: 0xbbb4a4, gray: 0x616a6c, navy: 0x32485f,
    screen: 0x18242e, glass: 0x314858, aluminum: 0xa4adb1,
    cream: 0xe7dfc8, paper: 0xf6f4ea, tan: 0x956f52, blue: 0x3a718d,
    teal: 0x387b78, maroon: 0x713e3e, gold: 0xba965b, plant: 0x47704f,
};

function addProps(root: Group) {
    const batches = new Map<number, BufferGeometry[]>();
    const piece = (geometry: BufferGeometry, color: number, x: number, y: number, z: number, yaw = 0, tilt = 0) => {
        geometry.rotateX(tilt).rotateY(yaw).translate(x, y, z);
        const batch = batches.get(color) ?? [];
        batch.push(geometry);
        batches.set(color, batch);
    };
    const box = (color: number, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, tilt = 0) =>
        piece(new BoxGeometry(w, h, d), color, x, y, z, yaw, tilt);
    const cup = (color: number, x: number, surface: number, z: number, r = .046, h = .095) => {
        piece(new CylinderGeometry(r, r * .81, h, 12), color, x, surface + h / 2, z);
        piece(new CylinderGeometry(r * .79, r * .79, .002, 12), colors.charcoal, x, surface + h + .001, z);
    };
    const monitor = (x: number, z: number, side: 1 | -1) => {
        box(colors.charcoal, x, .912, z, .24, .024, .185);
        box(colors.gray, x, 1.065, z, .065, .29, .052);
        box(colors.charcoal, x, 1.25, z, .49, .29, .040);
        box(colors.screen, x, 1.252, z + side * .021, .463, .253, .002);
        box(colors.glass, x, 1.357, z + side * .023, .455, .014, .002);
        box(colors.charcoal, x, .911, z + side * .162, .29, .022, .095, .04);
        box(colors.gray, x + .185, .916, z + side * .151, .049, .032, .074, -.1);
    };
    const laptop = (x: number, z: number, side: 1 | -1) => {
        box(colors.aluminum, x, .911, z, .322, .022, .23);
        box(colors.charcoal, x, .924, z - side * .018, .272, .004, .111);
        const screenZ = z - side * .137;
        box(colors.charcoal, x, 1.025, screenZ, .32, .221, .016, 0, -side * .22);
        box(colors.glass, x, 1.026, screenZ + side * .010, .286, .190, .004, 0, -side * .22);
    };
    monitor(2.49, -1.83, 1);
    monitor(3.17, -2.01, -1);
    monitor(4.09, -1.82, 1);
    monitor(4.68, -2.02, -1);
    laptop(2.45, -2.27, -1);
    laptop(3.80, -2.31, -1);
    laptop(3.17, -1.57, 1);
    laptop(3.49, -4.86, 1);
    laptop(4.17, -5.43, -1);

    for (const [x, z, tint] of [
        [2.83, -1.55, colors.blue], [4.82, -1.55, colors.cream], [4.49, -2.38, colors.cream],
        [3.07, -5.54, colors.maroon], [2.76, -8.57, colors.navy], [3.72, -8.19, colors.cream],
    ]) {
        box(tint, x, .911, z, .235, .022, .165, .18);
        box(colors.paper, x, .924, z, .174, .005, .114, .28);
        box(colors.charcoal, x + .033, .930, z + .026, .109, .008, .009, -.28);
    }
    cup(colors.teal, 2.15, .90, -1.67);
    cup(colors.cream, 4.46, .90, -1.55);
    cup(colors.navy, 4.91, .90, -2.36);
    cup(colors.cream, 3.65, .90, -5.38);
    cup(colors.blue, 2.56, .90, -8.51);

    // Closed lower bays and open glass above, as in the photographed cabinet.
    for (const z of [-.49, -.90, -1.31]) {
        box(colors.aluminum, .576, .35, z, .020, .60, .375);
        box(colors.charcoal, .590, .49, z - .123, .012, .082, .024);
    }
    // Upper cabinet bins, fridge-top supplies, middle shelf service items.
    box(colors.tan, .32, 2.386, -.52, .32, .235, .35);
    box(colors.cream, .33, 2.347, -.91, .31, .16, .31);
    box(colors.gray, .34, 2.326, -1.24, .29, .12, .22);
    cup(colors.blue, .30, 1.20, -1.86, .111, .28);
    cup(colors.cream, .30, 1.20, -2.11, .045, .11);
    box(colors.teal, .36, 1.501, -3.25, .28, .062, .22);
    box(colors.tan, .35, .795, -3.23, .29, .05, .23);
    cup(colors.cream, .45, 1.47, -3.92, .04, .09);
    cup(colors.cream, .39, 1.47, -4.01, .04, .10);
    cup(colors.teal, .44, 1.47, -3.16, .045, .118);
    cup(colors.navy, .41, .77, -2.59, .06, .23);
    cup(colors.cream, .45, .77, -4.54, .044, .115);

    // Top rail and gaps on the lower two tiers of the enlarged rack.
    const shoes = (z: number, surface: number, color: number) => {
        for (const offset of [-.047, .047]) {
            box(colors.sole, .283, surface + .010, z + offset, .233, .020, .080);
            box(color, .303, surface + .039, z + offset, .185, .041, .075);
            box(color, .232, surface + .066, z + offset, .081, .068, .076);
        }
    };
    shoes(-5.97, .938, colors.charcoal);
    shoes(-6.22, .938, colors.cream);
    shoes(-6.48, .938, colors.navy);
    shoes(-6.76, .938, colors.gray);
    shoes(-7.02, .938, colors.tan);
    shoes(-6.99, .479, colors.maroon);
    shoes(-5.96, .106, colors.gray);

    // Small cabinet-top display and the fold of a red-and-gold wall ornament.
    box(colors.tan, 1.61, 1.065, -10.42, .17, .030, .13);
    box(colors.navy, 1.61, 1.178, -10.45, .127, .217, .018, -.12, -.13);
    box(colors.gold, 2.02, 1.146, -10.41, .13, .16, .033, .08);
    box(colors.maroon, 2.91, 1.127, -10.40, .112, .153, .027, -.18);
    cup(colors.cream, 2.79, 1.05, -10.29, .038, .069);
    for (const i of [-1, 0, 1]) {
        box(colors.plant, 2.79 + i * .03, 1.154, -10.29, .032, .108, .024, i * .5, i * .37);
    }
    for (let i = -3; i <= 3; i++) {
        const fan = new BoxGeometry(.045, .215, .012);
        fan.translate(0, .08, 0).rotateZ(i * .26);
        piece(fan, i % 2 ? colors.maroon : colors.gold, 3.67, 1.64, -10.632);
    }
    box(colors.maroon, 3.67, 1.498, -10.632, .036, .225, .012);

    const group = new Group();
    group.name = "P507 visual furnishings";
    for (const [color, parts] of batches) {
        const geometry = mergeGeometries(parts);
        parts.forEach(part => part.dispose());
        const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: .68 }));
        // Keep tabletop and wall detailing out of interaction and teleport rays.
        mesh.raycast = () => {};
        mesh.receiveShadow = true;
        group.add(mesh);
    }
    root.add(group);
}

export function alignP507Visuals(root: Group, layout: Layout): Layout {
    const objects = new Map<string, Object3D>();
    root.traverse(node => {
        const id = node.userData.survey_instance_id;
        if (typeof id === "string" && !objects.has(id)) objects.set(id, node);
    });
    const alignedLayout = resizeStorage(root, objects, layout);
    installArtwork(root, objects);
    addProps(root);
    return alignedLayout;
}
