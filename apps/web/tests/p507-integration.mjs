import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { installP507DrawProbe } from "./p507-draw-probe.mjs";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const output = resolve(root, process.env.P507_TWIN_BROWSER_OUT || ".local/m3-browser");
const mapping = JSON.parse(await readFile(resolve(root, "docs/m6/p507-r5-room-package.json")));
const database = new URL(process.env.DATABASE_URL.replace("postgresql+psycopg:", "postgresql:")).pathname.slice(1);
assert.match(database, /^airc_test_catalog_[0-9a-f]{32}$/);
const assetExpected = process.env.P507_REQUIRE_R5 === "1";
const origin = "http://127.0.0.1:5173";
const report = {
    status: "FAIL", scope: "PROVISIONAL / SYNTHETIC",
    build: spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", windowsHide: true }).stdout.trim(),
    assetExpected, samples: [],
};
await mkdir(output, { recursive: true });
const frontend = spawn(process.execPath, [
    resolve(root, "apps/web/node_modules/vite/bin/vite.js"), "--host", "127.0.0.1",
    "--port", "5173", "--strictPort",
], {
    cwd: resolve(root, "apps/web"), windowsHide: true, stdio: "ignore",
    env: { ...process.env, DATABASE_URL: "", API_PROXY_TARGET: `http://127.0.0.1:${process.env.API_PORT}`, VITE_TEST_DIAGNOSTICS: "1" },
});
let browser;
try {
    for (let attempt = 0; ; attempt++) {
        assert.equal(frontend.exitCode, null, "Dedicated Vite exited");
        if (await fetch(origin).then(response => response.ok).catch(() => false)) break;
        assert.ok(attempt < 60, "Vite unavailable");
        await new Promise(done => setTimeout(done, 250));
    }
    const executablePath = process.env.CHROME_BIN || [
        "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome",
    ].find(existsSync);
    assert.ok(executablePath, "Installed Chrome required");
    const args = assetExpected ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
    browser = await chromium.launch({ executablePath, args });
    report.chrome = browser.version();
    const page = await browser.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    if (assetExpected) await installP507DrawProbe(page);
    else {
        await page.route("**/p507-r5-assets/asset-manifest.json", route => route.fulfill({ status: 404 }));
    }
    // The HTTP navigation and the application readiness are separate gates.
    await page.goto(origin + "/?mode=p507", { waitUntil: "commit" });
    report.navigation = "committed";
    const realtime = page.getByTestId("realtime");
    const connected = page.locator('[data-testid="realtime"][data-status="connected"]');
    await connected.waitFor();
    report.catalogAndRealtime = "connected";
    if (assetExpected) {
        await page.locator("canvas").scrollIntoViewIfNeeded();
        await page.waitForFunction(() => window.p507DrawProbe.hasDrawn());
        report.frame = "WebGL draw observed";
    } else await page.getByRole("alert").filter({ hasText: "asset R5" }).waitFor();
    const picker = page.getByLabel("Đối tượng P507");
    const panel = page.getByTestId("object-panel");
    const schedule = page.getByTestId("schedule-panel");
    const ids = Object.keys(mapping.catalog);
    assert.equal(await picker.locator("option").count(), 151);
    if (assetExpected) {
        const canvas = await page.locator("canvas").boundingBox();
        for (const fraction of [0.5, 0.65, 0.35, 0.8, 0.2]) {
            await page.mouse.click(canvas.x + canvas.width * 0.5, canvas.y + canvas.height * fraction);
            if (await picker.inputValue()) break;
        }
        const picked = await picker.inputValue();
        assert.ok(mapping.catalog[picked], "R5 mesh ray must select a known logical ID");
        assert.match(await panel.innerText(), new RegExp(mapping.catalog[picked]));
        report.meshSelection = picked;
        const manifest = JSON.parse(await readFile(resolve(root, ".local/p507-r5/served/asset-manifest.json")));
        const { feet_survey: [x, y, z] } = manifest.starting_pose;
        const { width_x, length_y } = manifest.virtual_dimensions;
        const added = JSON.parse(await readFile(resolve(root, "apps/web/src/app/p507-r5-mapping.json"))).additions;
        const camera = new PerspectiveCamera(48, canvas.width / canvas.height, 0.1, 1000);
        camera.position.set(x, z + 1.65, -y);
        camera.lookAt(width_x / 2, 1.2, -length_y / 2);
        camera.updateMatrixWorld();
        for (const item of manifest.instances) {
            if (!added[item.id]) continue;
            const [x0, y0, z0, x1, y1, z1] = item.authored_bounds_survey;
            const projected = new Vector3((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2).project(camera);
            if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) >= 1 || Math.abs(projected.y) >= 1) continue;
            await picker.selectOption("");
            await page.mouse.click(canvas.x + canvas.width * (projected.x + 1) / 2,
                canvas.y + canvas.height * (1 - projected.y) / 2);
            if (await picker.inputValue() !== item.id) continue;
            assert.match(await panel.innerText(), new RegExp(mapping.catalog[item.id]));
            report.addedMeshSelection = item.id;
            break;
        }
        assert.ok(report.addedMeshSelection, "Actual R5 ray must select a newly mapped logical ID");
    }
    for (const id of ids) {
        await picker.selectOption(id);
        assert.match(await panel.innerText(), new RegExp(mapping.catalog[id]));
    }
    const [other, target, exhibit] = ["P507-AC-02", "P507-CLOCK-01", "P507-POSTER-01"];
    await picker.selectOption(target);
    assert.match(await panel.innerText(), new RegExp(mapping.catalog[target]));
    assert.match(await panel.innerText(), /UNKNOWN/);
    await panel.screenshot({ path: resolve(output, "panel-before.png") });

    async function update(type, logical, expected, value, visiblePanel, expectedText) {
        const file = resolve(output, "observation.json");
        const observed = new Date().toISOString();
        await writeFile(file, JSON.stringify({
            state_type: type, logical_id: logical, expected_version: expected, observed_at: observed, value,
        }));
        const result = spawnSync(process.env.API_PYTHON, [
            "-m", "app.modules.p507_cli", "--confirm-database", database,
            "--authorize-synthetic", mapping.revision, "--observation", file,
        ], { cwd: resolve(root, "apps/api"), encoding: "utf8", windowsHide: true, timeout: 10000 });
        assert.equal(result.status, 0, "Guarded ingest failed");
        const row = JSON.parse(result.stdout);
        const route = logical ? `objects/${mapping.catalog[logical]}` : `rooms/${mapping.room.id}`;
        const response = await fetch(`${origin}/api/v1/${route}/states`);
        assert.ok(response.ok);
        const table = await response.json();
        assert.ok(table.data.some(state => state.id === row.state.id && state.version === expected + 1));
        const events = await page.waitForFunction(sequence => {
            const trace = window.__AIRC_TEST__.events;
            const receive = trace.find(event => event.kind === "received" && event.sequence === sequence && event.type === "state.updated");
            const render = trace.find(event => event.kind === "react.applied" && event.sequence === sequence);
            return receive && render ? { receive, render, timeOrigin: performance.timeOrigin } : null;
        }, row.sequence).then(handle => handle.jsonValue());
        assert.ok(events.render.at >= events.receive.at);
        assert.match(await visiblePanel.innerText(), expectedText);
        report.samples.push({ type, logical, observed, ...row, ...events });
    }

    await update("room_schedule", null, 0, { status: "free", activity: "Synthetic schedule" }, schedule, /free/);
    await update("room_schedule", null, 1, { status: "occupied", activity: "Synthetic class" }, schedule, /occupied/);
    await update("equipment_status", target, 0, { status: "available" }, panel, /available/);
    await update("equipment_status", target, 1, { status: "maintenance" }, panel, /maintenance/);
    await update("equipment_status", target, 2, { status: "offline" }, panel, /offline/);
    await update("equipment_status", other, 0, { status: "available" }, panel, /offline/);
    assert.doesNotMatch(await panel.innerText(), /status: available/);
    await picker.selectOption(exhibit);
    await update("exhibit_info", exhibit, 0, { title: "Synthetic exhibit A", text: "Fixture" }, panel, /exhibit A/);
    await update("exhibit_info", exhibit, 1, { title: "Synthetic exhibit B", text: "Revised fixture" }, panel, /exhibit B/);
    await panel.screenshot({ path: resolve(output, "panel-after.png") });

    const gapAt = await page.evaluate(() => {
        const probe = window.__AIRC_TEST__;
        probe.inject(probe.lastDelta);
        probe.inject({ ...probe.lastDelta, sequence: probe.lastDelta.sequence - 1 });
        const since = performance.now();
        probe.inject({ ...probe.lastDelta, sequence: probe.lastDelta.sequence + 2 });
        return since;
    });

    async function waitForRecovery(since, phase) {
        await page.waitForFunction(({ since, phase }) => {
            const events = window.__AIRC_TEST__.events.filter(event => event.kind === "connection");
            const transition = events.findIndex(event => event.at >= since && event.status === phase);
            return transition >= 0 && events.slice(transition + 1).some(event => event.status === "connected");
        }, { since, phase });
        await connected.waitFor();
    }

    await waitForRecovery(gapAt, "resync_required");
    const disconnectedAt = await page.evaluate(() => {
        const since = performance.now();
        window.__AIRC_TEST__.disconnect();
        return since;
    });
    await waitForRecovery(disconnectedAt, "stale");
    assert.match(await panel.innerText(), /exhibit B/);
    assert.match(await realtime.innerText(), /connected/);
    const reloadAt = await page.evaluate(() => performance.now());
    await page.getByRole("button", { name: "Tải lại P507" }).click();
    await waitForRecovery(reloadAt, "connecting");
    await page.waitForFunction(({ since, sequence }) => window.__AIRC_TEST__.events.some(event =>
        event.kind === "react.applied" && event.at >= since && event.sequence === sequence,
    ), { since: reloadAt, sequence: report.samples.at(-1).sequence });
    assert.match(await panel.innerText(), /exhibit B/);
    report.recovery = await page.evaluate(() => window.__AIRC_TEST__.events.filter(event => event.kind === "connection"));
    await page.goto(origin + "/?mode=offline");
    assert.equal(await page.getByTestId("realtime").count(), 0);
    assert.deepEqual(errors, []);

    report.mapping = { placed: 150, matched: ids.length, unmatched: 0, duplicate: 0, revision: mapping.revision };
    report.status = "PASS";
} catch (error) {
    report.error = String(error);
    throw error;
} finally {
    await browser?.close();
    frontend.kill();
    await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2));
}
