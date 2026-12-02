import {
    CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry, type Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function artwork(
    width: number,
    height: number,
    pixels: [number, number],
    paint: (ctx: CanvasRenderingContext2D) => void,
) {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = pixels;
    const context = canvas.getContext("2d");
    if (!context) return;
    paint(context);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return new Mesh<BufferGeometry, MeshBasicMaterial>(
        new PlaneGeometry(width, height),
        new MeshBasicMaterial({ map, alphaTest: .45, toneMapped: false }),
    );
}

export function aircLettering() {
    const mesh = artwork(3.17, 1.34, [1536, 608], ctx => {
        ctx.fillStyle = ctx.strokeStyle = "#663a34";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(768, 149, 114, .20, Math.PI * 2 - .26);
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.font = "bold 77px Arial";
        ctx.fillText("AIRC", 768, 177);
        ctx.font = "bold 55px Arial";
        ctx.fillText("ARTIFICIAL INTELLIGENCE RESEARCH CENTER", 768, 393, 1500);
        ctx.font = "bold 58px Arial";
        ctx.fillText("TRUNG TÂM NGHIÊN CỨU TIÊN TIẾN QUỐC TẾ", 768, 474, 1500);
        ctx.fillText("VỀ TRÍ TUỆ NHÂN TẠO ỨNG DỤNG", 768, 552);
    });
    mesh?.position.set(3.63, 2.30, -.115);
    if (mesh) mesh.rotation.y = Math.PI;
    return mesh;
}

const palettes = [
    ["#5f7a8b", "#d4b886", "#8c554a", "#334559"],
    ["#888c67", "#e3d2aa", "#415059", "#a16a52"],
    ["#9caaa9", "#a46a5b", "#d0b985", "#445f67"],
    ["#747d9f", "#c89778", "#cbc5ac", "#506255"],
];

// Original illustrations of generic lab scenes, with no private pixels or writing.
function vignette(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
    const [wall, light, accent, dark] = palettes[seed % palettes.length];
    ctx.fillStyle = wall;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = light;
    ctx.fillRect(x + w * .05, y + h * .12, w * .56, h * .36);
    ctx.fillStyle = dark;
    ctx.fillRect(x + w * .10, y + h * .16, w * .45, h * .26);
    for (let i = 0; i < 4; i++) {
        const offset = ((seed * 29 + i * 17) % 17) / 100;
        const left = x + w * (.15 + i * .20);
        const top = y + h * (.40 + offset);
        ctx.fillStyle = i % 2 ? accent : dark;
        ctx.fillRect(left - w * .07, top + h * .10, w * .14, h * .35);
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.arc(left, top, h * .08, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = dark;
    ctx.fillRect(x, y + h * .84, w, h * .16);
}

export function aircCollage(centerX: number, seed: number) {
    const mesh = artwork(1.08, .91, [540, 455], ctx => {
        const rows = [3, 4, 4, 4, 3];
        rows.forEach((count, row) => {
            for (let i = 0; i < count; i++) {
                const x = 270 + (i - (count - 1) / 2) * 120;
                const y = 57 + row * 83;
                ctx.save();
                ctx.beginPath();
                for (let corner = 0; corner < 6; corner++) {
                    const angle = (corner - .5) * Math.PI / 3;
                    ctx.lineTo(x + 55 * Math.cos(angle), y + 55 * Math.sin(angle));
                }
                ctx.closePath();
                ctx.clip();
                vignette(ctx, x - 53, y - 55, 106, 110, seed + row * 3 + i);
                ctx.strokeStyle = "#e9e3d6";
                ctx.lineWidth = 9;
                ctx.stroke();
                ctx.restore();
            }
        });
    });
    mesh?.position.set(centerX, 2.03, -.116);
    if (mesh) mesh.rotation.y = Math.PI;
    return mesh;
}

export function photoWall(centers: Vector3[]) {
    if (!centers.length) return;
    const columns = 8, rows = Math.ceil(centers.length / columns);
    const tileWidth = 128, tileHeight = 96;
    const mesh = artwork(.242, .174, [columns * tileWidth, rows * tileHeight], ctx => {
        centers.forEach((_, i) => {
            vignette(ctx, (i % columns) * tileWidth, Math.floor(i / columns) * tileHeight, tileWidth, tileHeight, i);
        });
    });
    if (!mesh) return;
    const panels = centers.map(({ x, y, z }, i) => {
        const panel = mesh.geometry.clone().translate(x, y, z + .022);
        const uv = panel.getAttribute("uv");
        for (let v = 0; v < uv.count; v++) {
            const u = (i % columns + .02 + .96 * uv.getX(v)) / columns;
            const t = 1 - (Math.floor(i / columns) + .98 - .96 * uv.getY(v)) / rows;
            uv.setXY(v, u, t);
        }
        return panel;
    });
    mesh.geometry.dispose();
    mesh.geometry = mergeGeometries(panels);
    panels.forEach(panel => panel.dispose());
    return mesh;
}

export function utilityBoard() {
    const mesh = artwork(1.385, 1.025, [960, 710], ctx => {
        ctx.fillStyle = "#e5e7e3";
        ctx.fillRect(0, 0, 960, 710);
        ctx.fillStyle = "#343d52";
        ctx.font = "italic 29px Arial";
        ctx.fillText("KẾ HOẠCH PHÒNG LAB", 38, 53);
        ctx.strokeStyle = "#6f7883";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(34, 70);
        ctx.lineTo(919, 70);
        for (const x of [325, 632]) {
            ctx.moveTo(x, 95);
            ctx.lineTo(x, 658);
        }
        ctx.stroke();
        ctx.font = "italic 25px Arial";
        for (const [x, title] of [[40, "Trong tuần"], [354, "Thiết bị"], [661, "Ghi chú"]] as const) {
            ctx.fillText(title, x, 135);
        }
        for (const [x, y, label] of [
            [46, 189, "Lịch sử dụng"], [164, 385, "Tài liệu mẫu"],
            [385, 256, "Kiểm tra định kỳ"], [683, 182, "Ghi chú chung"],
            [723, 416, "Vật tư"],
        ] as const) {
            ctx.fillStyle = "#c8ccc7";
            ctx.fillRect(x + 4, y + 4, 141, 168);
            ctx.fillStyle = "#faf9f2";
            ctx.fillRect(x, y, 141, 168);
            ctx.fillStyle = "#475367";
            ctx.font = "14px Arial";
            ctx.fillText(label, x + 12, y + 42);
            ctx.fillStyle = "#aab3bf";
            for (let i = 0; i < 5; i++) ctx.fillRect(x + 12, y + 59 + i * 14, 105 - (i % 3) * 12, 2);
            ctx.fillStyle = "#c38b31";
            ctx.beginPath();
            ctx.arc(x + 70, y + 8, 6, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    mesh?.position.set(.141, 1.85, -6.445);
    if (mesh) mesh.rotation.y = Math.PI / 2;
    return mesh;
}
