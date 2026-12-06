import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { Quaternion, Vector3 } from "three";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const web = resolve(root, "apps/web");
const out = resolve(root, process.env.R5_BROWSER_OUT || ".local/p507-r5/runtime-" + Date.now());
const missingOnly = process.argv.includes("--missing");
const scenarioPrefix = process.argv.find(argument => argument.startsWith("--scenario="))?.slice("--scenario=".length);
const useNativeRenderer = process.argv.includes("--native");
const onlyVR = process.argv.includes("--only-vr");
const report = {
    head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
    trackedChanges: Boolean(execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: root, encoding: "utf8" }).trim()),
    scope: missingOnly ? "Missing R5 and DEV middleware negatives" : "Chrome WebGL and IWER, actual R5 locked GLB",
    rendererMode: useNativeRenderer ? "Chrome default" : "SwiftShader requested",
    scenarios: [], result: "FAIL", scenarioPrefix,
};
await mkdir(out, { recursive: true });
const listener = createServer();
await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
const origin = "http://127.0.0.1:" + port;
const base = "/?mode=p507-visit&evidence=1";
const iwer = "/tests/m5-iwer.html?mode=p507-visit&evidence=1";
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--port", String(port), "--strictPort"], {
    cwd: web, stdio: ["ignore", "ignore", "pipe"], windowsHide: true,
});
const viteErrors = [];
vite.stderr.setEncoding("utf8").on("data", chunk => viteErrors.push(chunk));
let browser;
const binary = process.env.CHROME_BIN || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium"]
    .find(existsSync);
const row = async (name, run) => {
    if (scenarioPrefix && !name.startsWith(scenarioPrefix)) return;
    const result = { name, result: "FAIL" };
    report.scenarios.push(result);
    result.observation = await run();
    result.result = "PASS";
    console.log("PASS " + name);
};
const closeEnough = (actual, expected, tolerance = .005) => assert.ok(
    Math.hypot(...actual.map((value, index) => value - expected[index])) < tolerance,
    JSON.stringify({ actual, expected, tolerance }),
);

async function aim(page, position, target) {
    const direction = new Vector3(...target).sub(new Vector3(...position)).normalize();
    const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), direction).toArray();
    await page.evaluate(({ position, quaternion }) => {
        const controller = window.iwer.device.controllers.right;
        controller.position.set(...position);
        controller.quaternion.set(...quaternion);
    }, { position, quaternion });
}
async function trigger(page) {
    await page.evaluate(async () => {
        const device = window.iwer.device;
        const frame = () => new Promise(done => device.activeSession.requestAnimationFrame(done));
        device.controllers.right.updateButtonValue("trigger", 1);
        await frame();
        device.controllers.right.updateButtonValue("trigger", 0);
        await frame();
    });
}
async function event(page, name) {
    try {
        await page.waitForFunction(name => window.__P507_M5__?.events.includes(name), name);
    } catch (error) {
        const recent = await page.evaluate(() => window.__P507_M5__?.events.slice(-16)).catch(() => undefined);
        throw new Error("Missing event " + name + "; observed " + JSON.stringify(recent), { cause: error });
    }
}
const snapshot = page => page.evaluate(() => window.__P507_M5__?.snapshotR5?.());
const bound = (page, id) => page.evaluate(id => window.__P507_M5__?.r5Bounds?.(id), id);
const waitLoaded = (page, hash) => page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"][data-sha="' + hash + '"]')
    .waitFor({ timeout: 60000 });

try {
    for (let i = 0; !await fetch(origin).then(r => r.ok).catch(() => false); i++) {
        assert.ok(i < 100 && vite.exitCode === null, "Vite startup failed");
        await new Promise(done => setTimeout(done, 150));
    }
    assert.ok(binary, "Chrome not found");
    browser = await chromium.launch({ executablePath: binary, headless: true,
        args: useNativeRenderer ? ["--enable-webgl"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl"] });
    report.chrome = browser.version();
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await row("DEV-only allowlist and explicit R5 missing fallback", async () => {
        const forbidden = [
            "/p507-r5-assets/asset-lock.json",
            "/p507-r5-assets/%61sset-manifest.json",
            "/p507-r5-assets/%2e%2e%2fasset-manifest.json",
            "/p507-r5-assets/P507_R5_PROPOSAL.blend",
            "/@fs/" + resolve(root, ".local/p507-r5/served/asset-manifest.json").replaceAll("\\", "/"),
        ];
        const statuses = {};
        for (const target of forbidden) {
            const response = await fetch(origin + target);
            statuses[target] = response.status;
            assert.ok([403, 404].includes(response.status), target);
        }
        const deniedHost = await new Promise((done, reject) => {
            request(origin + "/p507-r5-assets/asset-manifest.json", { headers: { Host: "non-loopback.invalid" } }, response => {
                response.resume();
                done(response.statusCode);
            }).on("error", reject).end();
        });
        assert.ok([403, 404].includes(deniedHost), "non-loopback host must be denied: " + deniedHost);
        statuses.nonLoopbackHost = deniedHost;
        const page = await context.newPage();
        await page.route("**/p507-r5-assets/**", route => route.fulfill({ status: 404 }));
        await page.goto(origin + base);
        await page.getByTestId("asset-status").filter({ hasText: "R5 không khả dụng" }).waitFor();
        assert.equal(await page.getByTestId("asset-status").getAttribute("data-result"), "MISSING");
        await page.getByRole("button", { name: "Thử tải R5 lại" }).click();
        assert.equal(await page.getByRole("link", { name: "Trở về R4" }).count(), 0);
        await page.getByTestId("asset-status").filter({ hasText: "R5 không khả dụng" }).waitFor();
        await page.close();
        return statuses;
    });
    if (!missingOnly) {
        const manifest = JSON.parse(await readFile(resolve(root, ".local/p507-r5/served/asset-manifest.json"), "utf8"));
        const hash = manifest.model_sha256;
        report.modelSha256 = hash;
        if (!onlyVR) await row("Product Viewer rejects corrupted R5 bytes and recovers on explicit retry", async () => {
            const page = await context.newPage();
            const model = "**/p507-r5-assets/P507_R5_PROPOSAL.glb";
            await page.route(model, async route => {
                const response = await route.fetch({ maxRetries: 0 });
                assert.equal(response.status(), 200);
                const body = await response.body();
                body[body.length - 1] ^= 1;
                await route.fulfill({ response, body });
            });
            await page.goto(origin + "/visit/p507?evidence=1");
            await page.locator('[data-testid="asset-status"][data-result="HASH_MISMATCH"]').waitFor();
            assert.equal(await page.locator("canvas").count(), 0);
            await page.unroute(model);
            await page.getByRole("button", { name: "Thử tải R5 lại" }).click();
            await waitLoaded(page, hash);
            await page.locator('[data-scene-rendered="true"]').waitFor();
            await page.close();
            return { rejected: "HASH_MISMATCH", recoveredHash: hash };
        });
        if (!onlyVR) await row("Product Viewer reacts to XR capability changes and denies a trusted request", async () => {
            const page = await context.newPage();
            await page.addInitScript(() => {
                const xr = new EventTarget();
                window.xrFixture = { supported: false, requests: [] };
                xr.isSessionSupported = async mode => mode === "immersive-vr" && window.xrFixture.supported;
                xr.requestSession = async mode => {
                    window.xrFixture.requests.push({ mode, activated: navigator.userActivation.isActive });
                    throw new DOMException("Denied by test fixture", "NotAllowedError");
                };
                Object.defineProperty(navigator, "xr", { value: xr });
            });
            await page.goto(origin + "/visit/p507?evidence=1");
            await waitLoaded(page, hash);
            const vr = page.getByTestId("xr-enter-immersive-vr");
            const unsupported = vr.and(page.locator('[data-support="unsupported"]'));
            await unsupported.waitFor();
            assert.equal(await vr.isDisabled(), true);
            await page.evaluate(() => {
                window.xrFixture.supported = true;
                navigator.xr.dispatchEvent(new Event("devicechange"));
            });
            await vr.and(page.locator('[data-support="supported"][type="button"]:enabled')).waitFor();
            await vr.click();
            await page.getByRole("button", { name: "Xem trạng thái WebXR AR và VR" }).click();
            await page.getByTestId("xr-status").and(page.locator('[data-status="denied"]')).waitFor();
            const requests = await page.evaluate(() => window.xrFixture.requests);
            assert.deepEqual(requests, [{ mode: "immersive-vr", activated: true }]);
            await page.locator('[data-scene-rendered="true"]').waitFor();
            await page.close();
            return { fixture: "WebXR API mock", requests };
        });
        if (!onlyVR) await row("Product Viewer IWER handles AR without hit test, visibility, input changes and cleanup", async () => {
            const page = await context.newPage();
            await page.addInitScript(() => { window.iwerOptions = { noHitTest: true }; });
            await page.goto(origin + "/tests/m5-iwer.html?evidence=1&route=%2Fvisit%2Fp507");
            // The fixture retains its own shell but must select the product route.
            assert.equal(new URL(page.url()).pathname, "/visit/p507");
            await waitLoaded(page, hash);
            await page.getByTestId("xr-enter-immersive-ar").click();
            await event(page, "session:active:immersive-ar");
            await event(page, "ar:unavailable");
            await page.waitForFunction(() => Array.from(window.iwer.device.activeSession?.inputSources ?? [])
                .some(source => source.handedness === "right" && source.gamepad));
            const sample = () => page.evaluate(() => ({
                inputs: window.iwer.device.activeSession.inputSources.length,
                events: window.__P507_M5__.events.length,
            }));
            const initial = await sample();
            assert.ok(initial.inputs > 0, "IWER must attach a controller");
            await page.evaluate(() => { window.iwer.device.controllers.right.connected = false; });
            await page.waitForFunction(({ inputs, events }) =>
                window.__P507_M5__.events.slice(events).includes("inputs:" + (inputs - 1)), initial);
            const disconnected = await sample();
            await page.evaluate(() => { window.iwer.device.controllers.right.connected = true; });
            await page.waitForFunction(({ inputs, events }) =>
                window.__P507_M5__.events.slice(events).includes("inputs:" + (inputs + 1)), disconnected);
            await page.evaluate(() => window.__P507_M5__.startTiming("ar", 10_000));
            await page.waitForFunction(() => window.__P507_M5__.timing.status === "recording");
            await page.evaluate(() => window.iwer.device.updateVisibilityState("visible-blurred"));
            await event(page, "visibility:visible-blurred");
            assert.equal(await page.evaluate(() => window.__P507_M5__.timing.status), "interrupted");
            await page.evaluate(() => window.iwer.device.updateVisibilityState("visible"));
            await event(page, "visibility:visible");
            await page.evaluate(() => window.iwer.device.activeSession.end());
            await event(page, "session:ended:immersive-ar");
            await page.waitForFunction(() => Object.keys(window.iwer.listeners()).length === 8);
            const runtime = await page.evaluate(() => ({
                calls: window.iwer.logs, listeners: window.iwer.listeners(),
                events: window.__P507_M5__.events, hasSession: Boolean(window.iwer.device.activeSession),
            }));
            assert.equal(runtime.hasSession, false);
            assert.equal(runtime.events.includes("ar:placed"), false);
            for (const type of ["select", "selectend", "visibilitychange", "inputsourceschange"]) {
                assert.equal(runtime.listeners[`1:${type}:addEventListener`], 1);
                assert.equal(runtime.listeners[`1:${type}:removeEventListener`], 1);
            }
            await page.close();
            return { fixture: "IWER without hit-test capability", ...runtime };
        });
        if (!onlyVR) await row("Web 3D uses real R5 scene, stored chair identities, capsule input and fallback", async () => {
            const page = await context.newPage();
            await page.goto(origin + base);
            await waitLoaded(page, hash);
            await page.waitForFunction(() => window.__P507_M5__?.webPose);
            const before = await snapshot(page);
            assert.equal(Object.keys(before.chairs).length, 34);
            for (const chair of manifest.layout.chairs) {
                assert.equal(before.chairs[chair.id].state, "stored");
                closeEnough(before.chairs[chair.id].pose, chair.stored);
                assert.ok(await bound(page, chair.id), chair.id + " real scene geometry");
            }
            const start = await page.evaluate(() => window.__P507_M5__.webPose);
            await page.getByRole("button", { name: "Tiến", exact: true }).click();
            await page.waitForFunction(({ x, z }) => {
                const p = window.__P507_M5__?.webPose;
                return p && Math.hypot(p.x - x, p.z - z) > 0.035;
            }, start);
            const moved = await page.evaluate(() => window.__P507_M5__.webPose);
            await page.getByRole("button", { name: "Về điểm bắt đầu", exact: true }).click();
            await page.waitForFunction(start => window.__P507_M5__?.webPose?.x === start.x &&
                window.__P507_M5__?.webPose?.z === start.z, start);
            await page.screenshot({ path: resolve(out, "r5-web.png") });
            const pageRenderer = await page.evaluate(() => window.__P507_M5__?.renderer);
            await page.close();
            return { chairs: Object.keys(before.chairs).length, start, moved, renderer: pageRenderer };
        });
        if (!onlyVR) await row("All 34 actual GLB chairs animate and complete the four-action Web 3D cycle", async () => {
            const page = await context.newPage();
            await page.goto(origin + "/tests/r5-walk.html?mode=p507-visit&evidence=1");
            await waitLoaded(page, hash);
            await page.waitForFunction(() => window.__P507_R5_TEST__ && window.__P507_M5__?.webPose);
            const picker = page.getByLabel("Đối tượng P507");
            const chairActions = page.getByTestId("chair-actions");
            const result = [];
            const point = ([x, y]) => [x, -y];
            const place = coordinates => page.evaluate(point => window.__P507_R5_TEST__.place(point, -Math.PI / 2), coordinates);
            const state = async (id, wanted) => {
                try {
                    await page.waitForFunction(({ id, wanted }) =>
                        window.__P507_M5__?.snapshotR5?.().chairs[id]?.state === wanted, { id, wanted });
                } catch (error) {
                    const current = await snapshot(page);
                    const detail = await chairActions.allTextContents();
                    throw new Error(`${id} expected ${wanted}; observed ${JSON.stringify(current?.chairs[id])}; ${detail.join(" ")}`, { cause: error });
                }
            };
            const pose = () => page.evaluate(() => window.__P507_M5__.webPose);
            for (const chair of manifest.layout.chairs) {
                await picker.selectOption(chair.id);
                const original = await bound(page, chair.id);
                assert.ok(original, chair.id);
                const shift = chair.pulled.map((value, i) => value - chair.stored[i]);
                const pulledCenter = original.center.map((value, i) => value + [shift[0], shift[2], -shift[1]][i]);
                const approach = await page.evaluate(choices => choices.find(point => !window.__P507_R5_TEST__.blocked(point, point)),
                    [chair.approach, ...chair.approach_alternatives].map(point));
                assert.ok(approach, chair.id + " valid approach fixture");
                await place(approach);
                await chairActions.getByRole("button", { name: "Kéo ghế ra" }).click();
                await state(chair.id, "pulled-out");
                const pulledBounds = await bound(page, chair.id);
                closeEnough(pulledBounds.center, pulledCenter);
                await place(point(chair.stand));
                await chairActions.getByRole("button", { name: "Ngồi xuống" }).click();
                await state(chair.id, "occupied");
                await page.waitForFunction(eye => Math.abs(window.__P507_M5__.webPose.eye - eye) < .003, chair.seat_eye[2]);
                const seated = await pose();
                closeEnough([seated.x, seated.z], point(chair.seat_eye));
                if (result.length === 0) await page.screenshot({ path: resolve(out, "r5-web-seated.png") });
                await chairActions.getByRole("button", { name: "Đứng dậy" }).click();
                await state(chair.id, "pulled-out");
                await page.waitForFunction(() => Math.abs(window.__P507_M5__.webPose.eye - 1.65) < .003);
                const standing = await pose();
                closeEnough([standing.x, standing.z], point(chair.stand));
                await place(approach);
                await chairActions.getByRole("button", { name: "Cất ghế" }).click();
                await state(chair.id, "stored");
                const restored = await bound(page, chair.id);
                closeEnough(restored.center, original.center);
                result.push({ id: chair.id, approach, seated, standing, storedBounds: original, pulledBounds, restoredBounds: restored });
            }
            await page.reload();
            await waitLoaded(page, hash);
            await page.waitForFunction(() => window.__P507_M5__?.snapshotR5);
            const afterReload = await snapshot(page);
            assert.equal(Object.values(afterReload.chairs).filter(({ state }) => state === "stored").length, 34);
            await page.close();
            return { fixture: "Placement at validated approach/stand anchors. Chair UI, state, mesh and camera exercised in actual R5.", chairs: result };
        });
        if (!onlyVR) await row("Real WASD walk from spawn to hardest chairs, real raycast pick, cycle, and collision negative", async () => {
            const plan = JSON.parse(execFileSync(process.env.API_PYTHON || "python", [
                "-c", "import json, sys; sys.path.insert(0, 'experiments/p507-r5'); from layout import build_layout; from layout_checks import check_routes; print(json.dumps(check_routes(build_layout())))",
            ], { cwd: root, encoding: "utf8" }));
            const page = await context.newPage();
            await page.goto(origin + "/tests/r5-walk.html?mode=p507-visit&evidence=1");
            await waitLoaded(page, hash);
            await page.waitForFunction(() => window.__P507_R5_TEST__ && window.__P507_M5__?.webPose);
            const camera = page.locator("canvas").first();
            await camera.focus();
            const point = ([x, y]) => [x, -y];

            // Real keyboard events drive InputState. Advance only the fixture's input
            // frames to prevent delayed Playwright key-up from overshooting tight turns.
            const frame = seconds => page.evaluate(seconds => window.__P507_R5_TEST__.advanceKeyboardFrame(seconds), seconds);
            const walkPath = async rawWaypoints => {
                const waypoints = rawWaypoints.filter((b, i) => {
                    if (i === 0 || i === rawWaypoints.length - 1) return true;
                    const a = rawWaypoints[i - 1], c = rawWaypoints[i + 1];
                    return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-6;
                });
                await camera.focus();
                let pose = await page.evaluate(() => window.__P507_R5_TEST__.useManualKeyboardFrames());
                for (const [x, z] of waypoints) {
                    let distance = Math.hypot(x - pose.x, z - pose.z);
                    for (let attempt = 0; distance > .008; attempt++) {
                        if (attempt >= 4) {
                            const blocked = await page.getByTestId("collision").allTextContents();
                            throw new Error(`Waypoint ${x}, ${z}; pose=${JSON.stringify(pose)} collision=${blocked.join(",")}`);
                        }
                        const targetYaw = Math.atan2(pose.x - x, pose.z - z);
                        const delta = Math.atan2(Math.sin(targetYaw - pose.yaw), Math.cos(targetYaw - pose.yaw));
                        const keys = Math.round(Math.abs(delta) / .055);
                        for (let i = 0; i < keys; i++) await page.keyboard.press(delta > 0 ? "ArrowLeft" : "ArrowRight");
                        await page.keyboard.down("KeyW");
                        try {
                            pose = await page.evaluate(distance => {
                                const step = window.__P507_R5_TEST__.advanceKeyboardFrame;
                                const speed = 1.2;
                                let result;
                                for (let seconds = distance / speed; seconds > 1e-6; seconds -= .025) {
                                    result = step(Math.min(.025, seconds));
                                }
                                return result;
                            }, distance);
                        } finally {
                            await page.keyboard.up("KeyW");
                        }
                        distance = Math.hypot(x - pose.x, z - pose.z);
                    }
                }
                await page.waitForFunction(({ x, z }) => {
                    const drawn = window.__P507_M5__?.webPose;
                    return drawn && Math.hypot(drawn.x - x, drawn.z - z) < .008;
                }, { x: pose.x, z: pose.z });
            };

            const aimAtWorld = async (wx, wy, wz) => {
                const pose = await page.evaluate(() => window.__P507_M5__.webPose);
                const dx = wx - pose.x, dz = wz - pose.z;
                const targetYaw = Math.atan2(-dx, -dz);
                const diff = Math.atan2(Math.sin(targetYaw - pose.yaw), Math.cos(targetYaw - pose.yaw));
                const box = await camera.boundingBox();
                const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
                // Drag horizontally so camera faces chair horizontally, and pitch down slightly toward seat/back
                const horzDist = Math.hypot(dx, dz);
                const targetPitch = Math.atan2(wy - pose.eye, horzDist);
                const dragDx = -diff / 0.004;
                const dragDy = -targetPitch / 0.004;
                await page.mouse.move(cx, cy);
                await page.mouse.down();
                await page.mouse.move(cx + dragDx, cy + dragDy, { steps: 6 });
                await page.mouse.up();
            };

            const hardestIds = ["P507-CHAIR-A-07", "P507-CHAIR-B-11", "P507-CHAIR-B-06", "P507-CHAIR-B-09", "P507-CHAIR-C-01"];
            const chairActions = page.getByTestId("chair-actions");
            const verified = [];
            for (const id of hardestIds) {
                await page.getByRole("button", { name: "Về điểm bắt đầu", exact: true }).click();
                await camera.focus();
                const chair = manifest.layout.chairs.find(c => c.id === id);
                assert.ok(chair, id);
                const route = plan.routes.stored[id].map(point);
                await walkPath(route);
                const b = await bound(page, id);
                await aimAtWorld(b.center[0], (b.min[1] + b.max[1]) * 0.55, b.center[2]);
                await page.keyboard.press("Enter");
                await page.getByTestId("visitor-detail").getByRole("heading", { name: id }).waitFor();

                // Negative: cannot pull if standing inside sweep? Here we are at approach outside sweep, so pull succeeds
                await chairActions.getByRole("button", { name: "Kéo ghế ra" }).click();
                await page.waitForFunction(cid => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "pulled-out", id);
                const pullToStand = plan.routes["individual-pull"][id];
                if (pullToStand && pullToStand.length > 0) await walkPath(pullToStand.map(point));
                await chairActions.getByRole("button", { name: "Ngồi xuống" }).click();
                await page.waitForFunction(cid => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "occupied", id);
                await chairActions.getByRole("button", { name: "Đứng dậy" }).click();
                await page.waitForFunction(cid => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "pulled-out", id);
                if (pullToStand && pullToStand.length > 0) await walkPath([...pullToStand].reverse().map(point));
                await chairActions.getByRole("button", { name: "Cất ghế" }).click();
                await page.waitForFunction(cid => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "stored", id);
                verified.push(id);
            }

            // Real KeyS from spawn must stop at the west boundary.
            await page.getByRole("button", { name: "Về điểm bắt đầu", exact: true }).click();
            await camera.focus();
            await page.keyboard.down("KeyS");
            try {
                for (let i = 0; i < 50 && !await page.getByTestId("collision").isVisible(); i++) await frame(.05);
                await page.getByTestId("collision").waitFor();
            } finally {
                await page.keyboard.up("KeyS");
            }
            const blockedText = await page.getByTestId("collision").textContent();
            await page.close();
            return { walkedFromSpawnWithRealInputAndRaycast: verified, collisionStop: blockedText };
        });
        if (!onlyVR) await row("Real keyboard capsule traverses both fully occupied R5 aisles in both directions", async () => {
            const plan = JSON.parse(execFileSync(process.env.API_PYTHON || "python", ["experiments/p507-r5/layout_checks.py"],
                { cwd: root, encoding: "utf8" }));
            const page = await context.newPage();
            await page.goto(origin + "/tests/r5-walk.html?mode=p507-visit&evidence=1");
            await waitLoaded(page, hash);
            await page.waitForFunction(() => window.__P507_R5_TEST__ && window.__P507_M5__?.webPose);
            await page.evaluate(() => window.__P507_R5_TEST__.occupyAll());
            const fixture = await snapshot(page);
            assert.equal(Object.values(fixture.chairs).filter(({ state }) => state === "occupied").length, 34);
            assert.equal(fixture.seated, undefined);
            const camera = page.locator("canvas").first();
            const west = 1.10, east = manifest.layout.walkable_rect[2] - .40;
            const stop = async (key, threshold, increasing) => {
                await page.keyboard.down(key);
                try {
                    await page.waitForFunction(({ threshold, increasing }) => {
                        const { x } = window.__P507_M5__.webPose;
                        return increasing ? x >= threshold : x <= threshold;
                    }, { threshold, increasing }, { timeout: 100000 });
                } finally {
                    await page.keyboard.up(key);
                }
                return page.evaluate(() => window.__P507_M5__.webPose);
            };
            const travelled = [];
            for (const [aisle, geometry] of Object.entries(plan.aisles.occupied)) {
                assert.ok(geometry.width_m >= .90);
                const z = -(geometry.north_edge.y_m + geometry.south_edge.y_m) / 2;
                await page.evaluate(({ west, z }) => window.__P507_R5_TEST__.place([west, z], -Math.PI / 2), { west, z });
                await camera.focus();
                const eastPose = await stop("w", east - .05, true);
                const westPose = await stop("s", west + .05, false);
                closeEnough([eastPose.z], [z]);
                closeEnough([westPose.z], [z]);
                travelled.push({ aisle, measuredWidth: geometry.width_m, start: [west, z], eastPose, westPose });
                await page.screenshot({ path: resolve(out, "r5-aisle-" + aisle + ".png") });
            }
            await page.close();
            return { fixture: "All 34 synthetic seated envelopes active; place at west aisle entry only; travel via W/S and capsule.", travelled };
        });
        if (!onlyVR) await row("Mobile touch selects an actual R5 object and resets", async () => {
            const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
            try {
                const page = await mobile.newPage();
                await page.goto(origin + base);
                await waitLoaded(page, hash);
                await page.waitForFunction(() => window.__P507_M5__?.webPose);
                const canvas = page.locator("canvas");
                await canvas.scrollIntoViewIfNeeded();
                const box = await canvas.boundingBox();
                const picker = page.getByLabel("Đối tượng P507");
                for (const y of [.5, .65, .35, .8, .2]) {
                    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * y);
                    if (await picker.inputValue()) break;
                }
                const selected = await picker.inputValue();
                assert.ok(manifest.instances.some(item => item.id === selected && item.status !== "UNPLACED"));
                await page.getByRole("button", { name: "Về điểm bắt đầu", exact: true }).tap();
                assert.equal(await picker.inputValue(), "");
                return { selected, viewport: [390, 844] };
            } finally {
                await mobile.close();
            }
        });
        if (!onlyVR) await row("R5 context loss, restore, and repeated mount cleanup", async () => {
            const page = await context.newPage();
            await page.addInitScript(() => {
                const counts = new WeakMap();
                const kindCounts = gl => {
                    if (!counts.has(gl)) {
                        const resources = { Buffer: new Set(), Texture: new Set(), Program: new Set() };
                        counts.set(gl, resources);
                        gl.canvas.addEventListener("webglcontextlost", () =>
                            Object.values(resources).forEach(set => set.clear()));
                    }
                    return counts.get(gl);
                };
                for (const kind of ["Buffer", "Texture", "Program"]) {
                    const prototype = WebGL2RenderingContext.prototype;
                    const create = prototype["create" + kind];
                    const remove = prototype["delete" + kind];
                    prototype["create" + kind] = function (...args) {
                        const resource = create.apply(this, args);
                        if (resource) kindCounts(this)[kind].add(resource);
                        return resource;
                    };
                    prototype["delete" + kind] = function (resource) {
                        kindCounts(this)[kind].delete(resource);
                        return remove.call(this, resource);
                    };
                }
                window.r5TestResources = gl => Object.fromEntries(
                    Object.entries(kindCounts(gl)).map(([kind, set]) => [kind, set.size]));
            });
            const runs = [];
            try {
                for (let cycle = 0; cycle < 3; cycle++) {
                    await page.goto(origin + "/tests/r5-walk.html?mode=p507-visit&evidence=1");
                    await waitLoaded(page, hash);
                    await page.waitForFunction(() => window.__P507_M5__?.webPose);
                    const status = page.getByTestId("xr-status");
                    if (cycle === 0) {
                        await page.evaluate(() => {
                            const gl = document.querySelector("canvas").getContext("webgl2");
                            const extension = gl.getExtension("WEBGL_lose_context");
                            if (!extension) throw new Error("WEBGL_lose_context unavailable");
                            window.restoreR5Context = () => extension.restoreContext();
                            extension.loseContext();
                        });
                        await status.and(page.locator('[data-status="context-lost"]')).waitFor();
                        await page.evaluate(() => window.restoreR5Context());
                        await status.and(page.locator('[data-status="idle"]')).waitFor();
                        await page.waitForFunction(() => !document.querySelector("canvas").getContext("webgl2").isContextLost());
                    }
                    const loadedResources = await page.evaluate(() => {
                        window.r5TestGL = document.querySelector("canvas").getContext("webgl2");
                        return window.r5TestResources(window.r5TestGL);
                    });
                    assert.ok(loadedResources.Buffer > 0, "actual GL buffers were allocated");
                    await page.evaluate(() => window.unmountVisitor());
                    await page.locator("canvas").waitFor({ state: "detached" });
                    await page.waitForFunction(() => !window.__P507_M5__ && !window.__P507_R5_TEST__);
                    await page.waitForFunction(() => window.r5TestGL.isContextLost());
                    const releasedResources = await page.evaluate(() => window.r5TestResources(window.r5TestGL));
                    assert.deepEqual(releasedResources, { Buffer: 0, Texture: 0, Program: 0 });
                    runs.push({ cycle, contextRecovered: cycle === 0, loadedResources, releasedResources });
                }
                return runs;
            } finally {
                await page.close();
            }
        });
        if (!onlyVR) await row("IWER AR tabletop hit test, actual chair ray and adjustment", async () => {
            const page = await context.newPage();
            await page.goto(origin + iwer);
            await waitLoaded(page, hash);
            await page.getByRole("button", { name: "Trải nghiệm AR" }).click();
            await page.evaluate(() => window.iwer.device.quaternion.set(-Math.sin(.35), 0, 0, Math.cos(.35)));
            await event(page, "ar:surface");
            await aim(page, [0, 1.45, 0], [0, .7, -1]);
            await trigger(page);
            await event(page, "ar:placed");
            await page.evaluate(() => window.iwer.device.quaternion.set(0, 0, 0, 1));
            const picker = page.getByLabel("Đối tượng P507");
            let chosen, before;
            for (const candidate of manifest.layout.chairs) {
                before = await bound(page, candidate.id);
                assert.ok(before);
                const [x, , z] = before.center;
                await aim(page, [x, 1.42, z], [x, before.max[1], z]);
                await trigger(page);
                if (await picker.inputValue() === candidate.id) { chosen = candidate; break; }
            }
            assert.ok(chosen, "actual R5 tabletop ray must resolve a chair");
            const actionButton = [-.311, 1.806, -1.35];
            await aim(page, [0, 1.65, 0], actionButton);
            await trigger(page);
            await event(page, "chair:pull:" + chosen.id);
            await page.waitForFunction(id => window.__P507_M5__?.snapshotR5?.().chairs[id]?.state === "pulled-out", chosen.id);
            const after = await bound(page, chosen.id);
            closeEnough(after.center, before.center.map((v, i) =>
                v + [.08 * (chosen.pulled[0] - chosen.stored[0]), 0, -.08 * (chosen.pulled[1] - chosen.stored[1])][i]));
            await aim(page, [0, 1.65, 0], actionButton);
            await trigger(page);
            await event(page, "chair:store:" + chosen.id);
            await page.waitForFunction(id => window.__P507_M5__?.snapshotR5?.().chairs[id]?.state === "stored", chosen.id);
            await page.screenshot({ path: resolve(out, "r5-ar.png") });
            await page.evaluate(() => window.iwer.device.activeSession.end());
            await event(page, "session:ended:immersive-ar");
            assert.equal((await snapshot(page)).moving, undefined);
            await page.close();
            return { id: chosen.id, source: "R5 GLB actual controller ray", before, pulled: after };
        });
        await row("IWER VR controller selects and seats in real R5, preserves tracking, and re-enters", async () => {
            const page = await context.newPage();
            await page.goto(origin + "/tests/r5-walk.html?mode=p507-visit&evidence=1");
            await waitLoaded(page, hash);
            await page.getByRole("button", { name: "Vào VR" }).click();
            await event(page, "session:active:immersive-vr");
            await page.evaluate(() => { window.iwer.device.position.x = -2; });
            await event(page, "physical-boundary:ROOM_BOUNDARY_OUTSIDE_UNSURVEYED");
            await page.evaluate(() => { window.iwer.device.position.x = 0; });
            await event(page, "physical-boundary:clear");
            await page.waitForFunction(() => window.__P507_R5_VR_TEST__);
            const point = ([x, y]) => [x, -y];
            const place = anchor => page.evaluate(anchor => window.__P507_R5_VR_TEST__.place(anchor), point(anchor));
            const tracker = () => page.evaluate(() => window.__P507_R5_VR_TEST__.tracker());
            const panelAction = async index => {
                const [position, target] = await page.evaluate(index => {
                    const test = window.__P507_R5_VR_TEST__;
                    return [test.tracker().reference, test.actionTarget(index)];
                }, index);
                await aim(page, position, target);
                await trigger(page);
            };
            const chair = manifest.layout.chairs.find(chair => chair.id === "P507-CHAIR-A-07");
            assert.ok(chair);
            const validApproach = await page.evaluate(choices =>
                choices.find(([x, y]) => window.__P507_R5_VR_TEST__.valid([x, -y])),
            [chair.approach, ...chair.approach_alternatives]);
            assert.ok(validApproach, "VR approach checkpoint");
            await place(validApproach);
            const bounds = await bound(page, chair.id);
            const [x, , z] = bounds.center;
            const [source, target] = await page.evaluate(({ x, z, top }) => {
                const test = window.__P507_R5_VR_TEST__;
                return [[x, 1.6, z], [x, top - .1, z]].map(point => test.toReference(point));
            }, { x, z, top: bounds.max[1] });
            await aim(page, source, target);
            await trigger(page);
            await event(page, "select:" + chair.id);
            await panelAction(0);
            await event(page, "chair:pull:" + chair.id);
            await page.waitForFunction(id => window.__P507_M5__?.snapshotR5?.().chairs[id]?.state === "pulled-out", chair.id);
            await place(chair.stand);
            await page.evaluate(() => {
                const yaw = .35;
                window.iwer.device.quaternion.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
            });
            const standingBefore = await tracker();
            await panelAction(0);
            await event(page, "chair:sit:" + chair.id);
            await page.waitForFunction(id => window.__P507_M5__?.snapshotR5?.().seated === id, chair.id);
            const seated = await tracker();
            closeEnough(seated.world, [chair.seat_eye[0], chair.seat_eye[2], -chair.seat_eye[1]]);
            closeEnough(seated.reference, standingBefore.reference);
            const expectedYaw = chair.orientation_deg * Math.PI / 180 - .35;
            assert.ok(Math.abs(Math.sin(seated.originYaw - expectedYaw)) < .005 &&
                Math.cos(seated.originYaw - expectedYaw) > .99, "seat yaw must compensate tracked head yaw once");
            await page.evaluate(async () => {
                const controller = window.iwer.device.controllers.right;
                controller.updateAxes("thumbstick", 0, -1);
                for (let i = 0; i < 8; i++) {
                    await new Promise(done => window.iwer.device.activeSession.requestAnimationFrame(done));
                }
                controller.updateAxes("thumbstick", 0, 0);
            });
            closeEnough((await tracker()).world, seated.world);
            await page.screenshot({ path: resolve(out, "r5-vr-seated.png") });
            await panelAction(0);
            await event(page, "chair:stand:" + chair.id);
            await page.waitForFunction(id => window.__P507_M5__?.snapshotR5?.().chairs[id]?.state === "pulled-out", chair.id);
            const standingAfter = await tracker();
            closeEnough(standingAfter.world, [chair.stand[0], standingBefore.reference[1], -chair.stand[1]]);
            await page.screenshot({ path: resolve(out, "r5-vr.png") });
            await page.evaluate(() => window.iwer.device.activeSession.end());
            await event(page, "session:ended:immersive-vr");
            await page.getByRole("button", { name: "Vào VR" }).click();
            await page.waitForFunction(() => window.iwer.logs.filter(entry => entry.mode === "immersive-vr").length === 2);
            await page.evaluate(() => window.iwer.device.activeSession.end());
            await page.close();
            return { room: "R5", runtime: "IWER", boundary: "ROOM_BOUNDARY_OUTSIDE_UNSURVEYED", chair: chair.id, standingBefore, seated, standingAfter, locomotionLocked: true };
        });
    }
    assert.ok(report.scenarios.length, "No scenarios matched the requested selection");
    report.result = "PASS";
} catch (error) {
    report.error = error.stack;
    if (error.cause) report.cause = String(error.cause);
    process.exitCode = 1;
} finally {
    await browser?.close();
    vite.kill();
    report.viteStderr = viteErrors.join("");
    await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify({ head: report.head, result: report.result, error: report.error,
        scenarios: report.scenarios.map(({ name, result }) => ({ name, result })) }, null, 2));
}
