import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const web = resolve(root, "apps/web");
const out = resolve(root, process.env.PRODUCT_UI_BROWSER_OUT || ".local/ui-integration");
await mkdir(out, { recursive: true });

const pkg = JSON.parse(await readFile(resolve(root, "docs/m6/p507-r5-room-package.json"), "utf8"));
const r4Mapping = JSON.parse(await readFile(resolve(web, "src/app/p507-mapping.json"), "utf8"));
const r5Mapping = JSON.parse(await readFile(resolve(web, "src/app/p507-r5-mapping.json"), "utf8"));
const r5Manifest = JSON.parse(await readFile(resolve(root, ".local/p507-r5/served/asset-manifest.json"), "utf8"));
const axeSource = await readFile(resolve(web, "node_modules/axe-core/axe.min.js"), "utf8");
const chromeBin =
  process.env.CHROME_BIN ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
assert.ok(chromeBin, "Chrome binary is required");

const R5_NEW_IDS = Object.keys(r5Mapping.additions);
const R5_ALL_IDS = Object.keys(pkg.catalog);
assert.equal(R5_ALL_IDS.length, 150);
assert.equal(R5_NEW_IDS.length, 29);

async function freePort() {
  const srv = createServer();
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;
  await new Promise((r) => srv.close(r));
  return port;
}

const apiPort = await freePort();
const webPort = await freePort();
const origin = `http://127.0.0.1:${webPort}`;
const apiOrigin = `http://127.0.0.1:${apiPort}`;

const python =
  process.env.API_PYTHON ||
  ["D:/Code/DATN/.local/api-venv/Scripts/python.exe", "C:/Users/PC/AppData/Local/Programs/Python/Python313/python.exe"].find(existsSync) ||
  "python";
const children = [];

function startChild(cmd, args, cwd, env) {
  const child = spawn(cmd, args, { cwd, env, stdio: "ignore", windowsHide: true });
  children.push(child);
  return child;
}

async function waitReady(url, child) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error(`Process exited early for ${url}`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Starting up
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Startup timeout for ${url}`);
}

const api = startChild(
  python,
  [
    "-m",
    "uvicorn",
    "app.main:create_app",
    "--factory",
    "--app-dir",
    resolve(root, "apps/api"),
    "--host",
    "127.0.0.1",
    "--port",
    String(apiPort),
  ],
  root,
  {
    ...Object.fromEntries(
      Object.entries(process.env).filter(
        ([k]) => !["DATABASE_URL", "CORS_ORIGINS", "ADMIN_ENABLED", "ADMIN_ORIGIN"].includes(k.toUpperCase()),
      ),
    ),
    ADMIN_ENABLED: "1",
    ADMIN_ORIGIN: origin,
  },
);

const vite = startChild(
  process.execPath,
  [resolve(web, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", String(webPort), "--strictPort"],
  web,
  { ...process.env, API_PROXY_TARGET: apiOrigin },
);

const report = {
  executedAt: new Date().toISOString(),
  head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  scope:
    "Product UI Contract & R5-Only Runtime E2E (real Vite dev + real FastAPI /api/health & /api/ready + real R5 Compact GLB + IWER WebXR + Playwright route/WS contract tests with strict private/public Admin->Viewer separation & raw axe-core violation capture; see product-ui-real-e2e.mjs for real PostgreSQL integration)",
  viewports: ["1440x900", "1280x720", "768x1024", "390x844"],
  checks: [],
  a11y: [],
  gpuBaseline: null,
  screenshots: [],
  expectedNegativeHttpEvents: [],
  unexpectedFailedResponses: [],
  consoleErrors: [],
  pageErrors: [],
};

let expectedResponseRule = null;

async function withExpectedHttpErrors(rule, fn) {
  expectedResponseRule = rule;
  try {
    return await fn();
  } finally {
    expectedResponseRule = null;
  }
}

function isExpectedHttpFailure(urlPath, status) {
  const isDblessProbe =
    (urlPath === "/api/v1/rooms" && status === 503) ||
    (urlPath === "/api/v1/visitor/status" && status === 404) ||
    (urlPath === "/api/v1/room-contexts/p507" && status === 404) ||
    (urlPath === "/api/v1/admin/session" && status === 401);
  const isIntentionalNegative = expectedResponseRule && expectedResponseRule(urlPath, status);
  return isDblessProbe || Boolean(isIntentionalNegative);
}

const consoleHttpQueue = [];

function attachErrorListeners(page) {
  page.on("response", (res) => {
    const status = res.status();
    if (status < 400) return;
    const urlPath = new URL(res.url()).pathname;
    if (isExpectedHttpFailure(urlPath, status)) {
      report.expectedNegativeHttpEvents.push({ urlPath, status });
    } else {
      report.unexpectedFailedResponses.push({ urlPath, status });
    }
  });
  page.on("pageerror", (err) => report.pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      const httpMatch = /Failed to load resource: the server responded with a status of (\d+)/.exec(text);
      if (httpMatch) {
        const status = Number(httpMatch[1]);
        const locUrl = msg.location()?.url || "";
        if (locUrl) {
          try {
            if (isExpectedHttpFailure(new URL(locUrl).pathname, status)) return;
          } catch {
            // Fall through to status reconciliation below
          }
        }
        consoleHttpQueue.push({ status, text, locUrl });
        return;
      }
      report.consoleErrors.push(text);
    }
  });
}

async function runCheck(name, fn) {
  const entry = { name, status: "FAIL" };
  report.checks.push(entry);
  entry.detail = await fn();
  entry.status = "PASS";
  console.log("PASS", name);
}

async function auditA11y(page, routeName) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    return window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
    });
  });
  const rawViolationsByImpact = { critical: [], serious: [], moderate: [], minor: [], unknown: [] };
  for (const v of results.violations) {
    const bucket = v.impact && Object.hasOwn(rawViolationsByImpact, v.impact) ? v.impact : "unknown";
    rawViolationsByImpact[bucket].push(v);
  }
  const byImpact = Object.fromEntries(Object.entries(rawViolationsByImpact).map(([impact, rows]) => [impact, rows.length]));
  const summary = {
    route: routeName,
    passes: results.passes.length,
    totalViolations: results.violations.length,
    byImpact,
    rawViolationsByImpact,
    incomplete: results.incomplete,
  };
  report.a11y.push(summary);
  assert.equal(
    byImpact.critical + byImpact.serious,
    0,
    `axe-core critical/serious violations on ${routeName}: ${JSON.stringify(rawViolationsByImpact)}`,
  );
}

async function assertResponsiveLayout(page, label, selectors = []) {
  const check = await page.evaluate((sels) => {
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    const issues = [];
    for (const sel of sels) {
      const els = Array.from(document.querySelectorAll(sel));
      for (const el of els) {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || (el.offsetParent === null && style.position !== "fixed")) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
          issues.push(`${sel}: zero size`);
          continue;
        }
        if (rect.left < -1 || rect.right > window.innerWidth + 1) {
          issues.push(`${sel} ("${el.textContent?.trim().slice(0, 24)}"): horizontally clipped (${rect.left.toFixed(0)}..${rect.right.toFixed(0)} vs ${window.innerWidth})`);
        }
        if (rect.top < -1 || rect.bottom > window.innerHeight + 1) {
          if (sel.includes("hud-btn")) {
            issues.push(`${sel} ("${el.textContent?.trim()}"): vertically outside viewport`);
          }
        }
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        if (cx >= 0 && cx <= window.innerWidth && cy >= 0 && cy <= window.innerHeight) {
          const hit = document.elementFromPoint(cx, cy);
          if (hit && !el.contains(hit) && !hit.contains(el)) {
            issues.push(`${sel} ("${el.textContent?.trim().slice(0, 24)}"): occluded by ${hit.tagName}.${hit.className}`);
          }
        }
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflow,
      issues,
    };
  }, selectors);

  assert.ok(!check.overflow, `Horizontal overflow on ${label}: ${check.scrollWidth} > ${check.innerWidth}`);
  assert.deepEqual(check.issues, [], `Layout/occlusion issues on ${label}: ${JSON.stringify(check.issues)}`);
}

async function capture(page, file, caption, fullPage = false) {
  const path = resolve(out, file);
  await page.screenshot({ path, fullPage });
  report.screenshots.push({ file, caption });
}

let browser;
try {
  await Promise.all([waitReady(`${apiOrigin}/api/health`, api), waitReady(origin, vite)]);

  browser = await chromium.launch({
    executablePath: chromeBin,
    headless: true,
    args: process.argv.includes("--native")
      ? ["--enable-webgl"]
      : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl"],
  });
  report.chrome = browser.version();

  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await desktopCtx.newPage();
  page.setDefaultTimeout(35000);
  attachErrorListeners(page);

  // 1. Home desktop + R5-only CTA + reduced-motion + a11y + schematic
  await runCheck("HomePage desktop (1440x900), R5-only CTA, reduced-motion, schematic & a11y", async () => {
    await page.goto(`${origin}/`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { level: 1, name: /AIRC/ }).waitFor();
    assert.equal(await page.getByRole("link", { name: /Thử đề xuất R5/ }).count(), 0);
    await page.getByRole("button", { name: "Cụm bàn nghiên cứu" }).click();
    assert.equal(await page.getByRole("button", { name: "Cụm bàn nghiên cứu" }).getAttribute("aria-pressed"), "true");

    await page.emulateMedia({ reducedMotion: "reduce" });
    const reducedDur = await page.evaluate(() => {
      const btn = document.querySelector(".btn-primary");
      return btn ? getComputedStyle(btn).transitionDuration : "";
    });
    assert.match(reducedDur, /^0(\.01)?(ms|s)$|^1e-05s$/, `Expected reduced transitionDuration, got ${reducedDur}`);
    await page.emulateMedia({ reducedMotion: "no-preference" });

    await assertResponsiveLayout(page, "home-1440", [".nav-link", ".home-cta-row .btn"]);
    await auditA11y(page, "Home /");
    await capture(page, "01-home-desktop.png", "Trang chủ R5-only Desktop (1440×900)");
    return { reducedMotionTransition: reducedDur };
  });

  // 2. Spaces desktop + R5-only card + locked AIRC-R02/R03 + invalid route
  await runCheck("SpacesPage (1440x900), R5-only P507 card, locked rooms & invalid route fallback", async () => {
    await page.getByRole("link", { name: "Danh sách không gian" }).click();
    await page.getByRole("heading", { level: 1, name: "Lựa chọn không gian AIRC" }).waitFor();
    assert.equal(await page.getByRole("link", { name: /R4 Gốc/ }).count(), 0);
    assert.equal(await page.locator('[data-room-code="DEMO-P507"]').count(), 1);
    const disabledBtns = page.locator("button:disabled", { hasText: "Chưa khả dụng" });
    assert.equal(await disabledBtns.count(), 2);
    await assertResponsiveLayout(page, "spaces-1440", [".filter-tab", ".space-actions a"]);
    await auditA11y(page, "Spaces /spaces");
    await capture(page, "02-spaces-desktop.png", "Trang chọn không gian R5-only (1440×900)");

    const contextPath = "/api/v1/room-contexts/airc-r02";
    await withExpectedHttpErrors((path, status) => path === contextPath && status === 404, async () => {
      const contextResult = page.waitForResponse(response => new URL(response.url()).pathname === contextPath);
      await page.goto(`${origin}/visit/airc-r02`, { waitUntil: "networkidle" });
      assert.equal((await contextResult).status(), 404);
      await page.getByRole("heading", { name: "Không gian chưa khảo sát" }).waitFor();
    });
    return "P507 R5-only available, AIRC-R02/R03 disabled, /visit/airc-r02 safe fallback";
  });

  // 3. Viewer R5-only: legacy ?revision=r4 ignored, 150 IDs, unverified offline badge, camera not reset on select, invalid ?obj=
  await runCheck("ViewerPage R5-only runtime, camera non-reset on select, offline mapping honesty & invalid obj", async () => {
    await page.goto(`${origin}/visit/p507?revision=r4&evidence=1`, { waitUntil: "domcontentloaded" });
    await page.locator(`[data-testid="asset-status"][data-result="E0_SCENE_PASS"][data-sha="${r5Manifest.model_sha256}"]`).waitFor({ timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null && window.__P507_M5__?.webPose, null, { timeout: 30000 });
    assert.equal(await page.getByRole("link", { name: /R4 Gốc/ }).count(), 0);
    assert.equal(await page.locator(".object-picker-btn").count(), 150);
    await page.locator('[data-testid="sync-badge"][data-status="offline-only"]').waitFor();

    const search = page.getByRole("searchbox", { name: "Tìm kiếm đối tượng theo tên hoặc Logical ID" });
    const category = page.getByRole("combobox", { name: "Lọc theo nhóm đối tượng" });
    const rows = page.locator(".object-picker-btn");
    await category.selectOption("equipment");
    await search.fill("Điều hòa");
    const original = await rows.evaluateAll((items) => items.map((row) => row.dataset.objectLogicalId));
    assert.ok(original.includes("P507-AC-01"));
    await search.fill("DIEU HOA");
    assert.deepEqual(await rows.evaluateAll((items) => items.map((row) => row.dataset.objectLogicalId)), original);
    await search.fill("p507-ac-01");
    assert.equal(await rows.count(), 1);
    assert.match(await rows.first().innerText(), /Điều hòa/);
    await rows.first().click();
    assert.equal(new URL(page.url()).searchParams.get("obj"), "P507-AC-01");
    await search.clear();
    await category.selectOption("all");

    // Selecting an object when backend is offline must NOT show verified_mapped and must NOT reset camera!
    const poseBefore = await page.evaluate(() => window.__P507_M5__.webPose);
    await page.getByRole("button", { name: "Tiến", exact: true }).click();
    await page.waitForFunction((px) => Math.hypot(window.__P507_M5__.webPose.x - px, 0) > 0.01, poseBefore.x);
    const poseAfterWalk = await page.evaluate(() => window.__P507_M5__.webPose);

    await page.locator('[data-object-logical-id="P507-COMPUTER-03"]').click();
    await page.getByTestId("unavailable-mapping-badge").waitFor();
    assert.equal(await page.getByTestId("inspector-mapping-badge").count(), 0);
    const poseAfterListPick = await page.evaluate(() => window.__P507_M5__.webPose);
    assert.deepEqual(poseAfterListPick, poseAfterWalk, "Camera must not reset when selecting object from list");

    // Raycast on canvas and verify camera still does not reset
    const canvasBox = await page.locator("canvas").boundingBox();
    for (const [fx, fy] of [[0.5, 0.55], [0.5, 0.65], [0.45, 0.68], [0.5, 0.7]]) {
      await page.mouse.click(canvasBox.x + canvasBox.width * fx, canvasBox.y + canvasBox.height * fy);
      if (await page.locator('[data-testid="hud-selected-object"]').count()) break;
    }
    const poseAfterCanvasPick = await page.evaluate(() => window.__P507_M5__.webPose);
    assert.deepEqual(poseAfterCanvasPick, poseAfterWalk, "Camera must not reset on canvas raycast select");
    await capture(page, "03-viewer-r5-desktop.png", "Viewer P507 R5-only (1440×900)");

    // Invalid ?obj= query check
    await page.goto(`${origin}/visit/p507?obj=P507-NONEXISTENT-99`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await page.getByTestId("invalid-object-notice").waitFor();
    await page.getByRole("button", { name: "Xóa lựa chọn" }).click();
    assert.equal(await page.getByTestId("invalid-object-notice").count(), 0);
    return "R5-only enforced, 150 IDs, offline badge honest, camera preserved on pick, invalid obj recovered";
  });

  // 4. Viewer R5 runtime: all 29 new IDs, chair 4-action cycle, aisles walk, collision, keyboard/focus trap, GPU baseline
  await runCheck("ViewerPage R5 29 additions, chair cycle, aisles walk, collision, focus trap, GPU baseline & a11y", async () => {
    await page.goto(`${origin}/visit/p507?evidence=1`, { waitUntil: "domcontentloaded" });
    await page.locator(`[data-testid="asset-status"][data-result="E0_SCENE_PASS"][data-sha="${r5Manifest.model_sha256}"]`).waitFor({ timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null && window.__P507_M5__?.webPose, null, { timeout: 30000 });
    await capture(page, "04-viewer-r5-overview.png", "Viewer P507 R5 toàn cảnh (1440×900)");

    await page.evaluate(() => window.__P507_M5__.startTiming("web", 1500));
    await page.waitForFunction(() => ["complete", "interrupted"].includes(window.__P507_M5__?.timing?.status), null, { timeout: 10000 });
    const timing = await page.evaluate(() => ({
      renderer: window.__P507_M5__.renderer,
      timing: window.__P507_M5__.timing,
      viewport: { width: window.innerWidth, height: window.innerHeight },
    }));
    report.gpuBaseline = {
      route: "/visit/p507",
      viewport: timing.viewport,
      renderer: timing.renderer,
      status: timing.timing.status,
      framebuffer: timing.timing.framebuffer,
      sampleCount: timing.timing.intervalsMs.length,
      rawIntervalsMs: timing.timing.intervalsMs.slice(0, 60),
    };

    for (const newId of R5_NEW_IDS) {
      const btn = page.locator(`[data-object-logical-id="${newId}"]`);
      assert.equal(await btn.count(), 1, `Missing R5 object button for ${newId}`);
      await btn.click();
      assert.equal(await page.getByTestId("inspector-logical-id").innerText(), newId);
    }
    await capture(page, "06-viewer-r5-inspector.png", "Viewer + Inspector (R5 offline chưa kiểm chứng)");

    const plan = JSON.parse(
      execFileSync(
        python,
        [
          "-c",
          "import json, sys; sys.path.insert(0, 'experiments/p507-r5'); from layout import build_layout; from layout_checks import check_routes; print(json.dumps(check_routes(build_layout())))",
        ],
        { cwd: root, encoding: "utf8" },
      ),
    );
    const camera = page.locator("canvas").first();
    const point = ([x, y]) => [x, -y];
    const nextFrame = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const alignTo = async (tx, tz) => {
      await nextFrame();
      const pose = await page.evaluate(() => window.__P507_M5__.webPose);
      const dx = tx - pose.x;
      const dz = tz - pose.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.01) return { dist, pose };
      const targetYaw = Math.atan2(-dx, -dz);
      const diff = Math.atan2(Math.sin(targetYaw - pose.yaw), Math.cos(targetYaw - pose.yaw));
      if (Math.abs(diff) > 0.05) {
        const key = diff > 0 ? "ArrowLeft" : "ArrowRight";
        const steps = Math.max(1, Math.min(32, Math.round(Math.abs(diff) / 0.055)));
        for (let s = 0; s < steps; s++) await page.keyboard.press(key);
        await nextFrame();
      }
      return { dist, pose };
    };
    const walkPath = async (rawWaypoints) => {
      await camera.focus();
      const waypoints = [];
      for (let i = 0; i < rawWaypoints.length; i++) {
        if (i === 0 || i === rawWaypoints.length - 1) waypoints.push(rawWaypoints[i]);
        else {
          const a = waypoints[waypoints.length - 1];
          const b = rawWaypoints[i];
          const c = rawWaypoints[i + 1];
          const turn = Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-4;
          if (turn || Math.hypot(b[0] - a[0], b[1] - a[1]) >= 0.25) waypoints.push(b);
        }
      }
      for (let wi = 0; wi < waypoints.length; wi++) {
        const [tx, tz] = waypoints[wi];
        const isFinal = wi === waypoints.length - 1;
        const stopDist = isFinal ? 0.03 : 0.085;
        let { dist } = await alignTo(tx, tz);
        if (dist <= stopDist) continue;
        let prevDist = dist;
        await page.keyboard.down("KeyW");
        try {
          for (let guard = 0; guard < 350; guard++) {
            await new Promise((done) => setTimeout(done, 100));
            const pose = await page.evaluate(() => window.__P507_M5__.webPose);
            dist = Math.hypot(tx - pose.x, tz - pose.z);
            if (dist <= stopDist || (isFinal && dist <= 0.14) || (!isFinal && dist < 0.16 && dist > prevDist + 0.002)) break;
            prevDist = dist;
            const targetYaw = Math.atan2(-(tx - pose.x), -(tz - pose.z));
            const diff = Math.atan2(Math.sin(targetYaw - pose.yaw), Math.cos(targetYaw - pose.yaw));
            if (Math.abs(diff) > 0.06 || (dist < 0.25 && Math.abs(diff) > 0.05)) {
              await page.keyboard.up("KeyW");
              await alignTo(tx, tz);
              prevDist = dist;
              await page.keyboard.down("KeyW");
            }
          }
        } finally {
          await page.keyboard.up("KeyW");
        }
        if (isFinal) {
          for (let step = 0; step < 5; step++) {
            await camera.focus();
            const { dist: d } = await alignTo(tx, tz);
            if (d <= 0.03) break;
            await page.getByRole("button", { name: "Tiến", exact: true }).click();
            await nextFrame();
          }
        }
      }
    };

    const chairId = "P507-CHAIR-A-07";
    const chairMeta = r5Manifest.layout.chairs.find((c) => c.id === chairId);
    assert.ok(chairMeta);
    await walkPath(plan.routes.stored[chairId].map(point));
    const b = await page.evaluate((id) => window.__P507_M5__.r5Bounds(id), chairId);
    assert.ok(b);
    const poseBeforeAim = await page.evaluate(() => window.__P507_M5__.webPose);
    const dx = b.center[0] - poseBeforeAim.x;
    const dz = b.center[2] - poseBeforeAim.z;
    const diff = Math.atan2(
      Math.sin(Math.atan2(-dx, -dz) - poseBeforeAim.yaw),
      Math.cos(Math.atan2(-dx, -dz) - poseBeforeAim.yaw),
    );
    const targetPitch = Math.atan2((b.min[1] + b.max[1]) * 0.55 - poseBeforeAim.eye, Math.hypot(dx, dz));
    const camBox = await camera.boundingBox();
    await page.mouse.move(camBox.x + camBox.width / 2, camBox.y + camBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(camBox.x + camBox.width / 2 - diff / 0.004, camBox.y + camBox.height / 2 - targetPitch / 0.004, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.press("Enter");
    assert.equal(await page.getByTestId("inspector-logical-id").innerText(), chairId);

    const chairActions = page.getByTestId("chair-actions");
    await chairActions.getByRole("button", { name: "Kéo ghế ra" }).click();
    await page.waitForFunction((cid) => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "pulled-out", chairId);
    const pullToStand = plan.routes["individual-pull"][chairId];
    if (pullToStand?.length) await walkPath(pullToStand.map(point));
    await chairActions.getByRole("button", { name: "Ngồi xuống" }).click();
    await page.waitForFunction((cid) => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "occupied", chairId);
    await page.waitForFunction((eye) => Math.abs(window.__P507_M5__.webPose.eye - eye) < 0.01, chairMeta.seat_eye[2]);
    await chairActions.getByRole("button", { name: "Đứng dậy" }).click();
    await page.waitForFunction((cid) => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "pulled-out", chairId);
    await page.waitForFunction(() => Math.abs(window.__P507_M5__.webPose.eye - 1.65) < 0.01);
    if (pullToStand?.length) await walkPath([...pullToStand].reverse().map(point));
    await chairActions.getByRole("button", { name: "Cất ghế" }).click();
    await page.waitForFunction((cid) => window.__P507_M5__?.snapshotR5?.().chairs[cid]?.state === "stored", chairId);

    const aisleStats = [];
    const aisleA = plan.aisles.occupied["A-B"];
    const aisleB = plan.aisles.occupied["B-C"];
    const zA = -(aisleA.north_edge.y_m + aisleA.south_edge.y_m) / 2;
    const zB = -(aisleB.north_edge.y_m + aisleB.south_edge.y_m) / 2;
    await page.getByRole("button", { name: "Đặt lại" }).click();
    await walkPath([[1.15, zA], [2.95, zA]]);
    const endPoseA = await page.evaluate(() => window.__P507_M5__.webPose);
    assert.ok(endPoseA.x > 2.6, `Expected aisle A-B traversal east > 2.6, got ${endPoseA.x}`);
    aisleStats.push({ aisleName: "A-B", endX: Number(endPoseA.x.toFixed(3)) });

    await page.getByRole("button", { name: "Đặt lại" }).click();
    await walkPath([[1.15, zA], [1.15, zB], [2.95, zB]]);
    const endPoseB = await page.evaluate(() => window.__P507_M5__.webPose);
    assert.ok(endPoseB.x > 2.6, `Expected aisle B-C traversal east > 2.6, got ${endPoseB.x}`);
    aisleStats.push({ aisleName: "B-C", endX: Number(endPoseB.x.toFixed(3)) });

    await page.getByRole("button", { name: "Đặt lại" }).click();
    await camera.focus();
    await page.keyboard.down("KeyS");
    try {
      await page.getByTestId("collision").waitFor({ timeout: 25000 });
    } finally {
      await page.keyboard.up("KeyS");
    }

    await page.locator("#tab-btn-info").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#tab-btn-session").getAttribute("aria-selected"), "true");
    await page.getByTestId("p507-session-blocker").waitFor();
    assert.equal(await page.getByTestId("p507-session-start-btn").isDisabled(), true);
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#tab-btn-qa").getAttribute("aria-selected"), "true");
    await page.getByTestId("qa-backend-blocker").waitFor();
    await page.keyboard.press("Home");

    const helpBtn = page.getByRole("button", { name: "Hướng dẫn" });
    await helpBtn.click();
    await page.getByRole("dialog", { name: /Hướng dẫn thao tác/ }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await helpBtn.evaluate((el) => el === document.activeElement), true);

    await assertResponsiveLayout(page, "viewer-r5-1440", [".hud-btn", ".panel-tab"]);
    await auditA11y(page, "Viewer /visit/p507");
    await page.goto("about:blank");
    return { verified29Ids: 29, chairCycle: chairId, aisleStats, renderer: report.gpuBaseline.renderer };
  });

  // 5. IWER WebXR VR/AR + exit/re-entry + HUD non-occlusion during active XR
  await runCheck("IWER WebXR VR & AR lifecycle, exit, re-entry & minimal XR HUD on /visit/p507", async () => {
    const xrPage = await desktopCtx.newPage();
    attachErrorListeners(xrPage);
    await xrPage.goto(`${origin}/tests/m5-iwer.html?route=/visit/p507&evidence=1`, { waitUntil: "domcontentloaded" });
    await xrPage.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await xrPage.getByTestId("xr-enter-immersive-vr").waitFor();
    await xrPage.waitForFunction(
      () => document.querySelector('[data-testid="xr-enter-immersive-vr"]')?.getAttribute("data-support") === "supported",
    );

    await xrPage.getByTestId("xr-enter-immersive-vr").click();
    await xrPage.waitForFunction(() => window.__P507_M5__?.events.includes("session:active:immersive-vr"));
    // Non-XR walk/enter controls must hide during active XR so HUD doesn't obscure XR content
    assert.equal(await xrPage.getByRole("button", { name: "Tiến", exact: true }).count(), 0);
    await xrPage.getByRole("button", { name: "Thoát XR" }).dispatchEvent("click");
    await xrPage.waitForFunction(() => window.__P507_M5__?.events.includes("session:ended:immersive-vr"));
    await xrPage.getByTestId("xr-enter-immersive-vr").click();
    await xrPage.waitForFunction(() => window.iwer.logs.filter((e) => e.mode === "immersive-vr").length === 2);
    await xrPage.getByRole("button", { name: "Thoát XR" }).dispatchEvent("click");
    await xrPage.waitForFunction(() => window.iwer.device.activeSession == null);

    await xrPage.getByTestId("xr-enter-immersive-ar").click();
    await xrPage.evaluate(() => window.iwer.device.quaternion.set(-Math.sin(0.35), 0, 0, Math.cos(0.35)));
    await xrPage.waitForFunction(() => window.__P507_M5__?.events.includes("ar:surface"));
    await xrPage.getByRole("button", { name: "Thoát XR" }).dispatchEvent("click");
    await xrPage.waitForFunction(() => window.__P507_M5__?.events.includes("session:ended:immersive-ar"));
    await xrPage.close();
    return "IWER VR enter/exit/re-entry + AR hit-test surface + minimal XR HUD verified";
  });

  // 6. Asset missing 404 + WebGL off (150 IDs in list) + Context loss fallback & retry
  await runCheck("ViewerPage asset 404, ?webgl=off (150 IDs), and webglcontextlost recovery", async () => {
    await withExpectedHttpErrors(
      (urlPath, status) => urlPath.startsWith("/p507-r5-assets/") && status === 404,
      async () => {
        const errPage = await desktopCtx.newPage();
        attachErrorListeners(errPage);
        await errPage.route("**/p507-r5-assets/**", (route) => route.fulfill({ status: 404 }));
        await errPage.goto(`${origin}/visit/p507`, { waitUntil: "domcontentloaded" });
        await errPage.locator('[data-testid="asset-status"][data-result="MISSING"]').waitFor();
        await capture(errPage, "07-viewer-asset-error.png", "Trạng thái lỗi tải asset R5");
        await errPage.close();
      },
    );

    const glPage = await desktopCtx.newPage();
    attachErrorListeners(glPage);
    await glPage.goto(`${origin}/visit/p507?webgl=off`, { waitUntil: "domcontentloaded" });
    await glPage.getByTestId("webgl-fallback").waitFor();
    assert.equal(await glPage.locator(".object-picker-btn").count(), 150);
    await glPage.close();

    const lossPage = await desktopCtx.newPage();
    attachErrorListeners(lossPage);
    await lossPage.goto(`${origin}/visit/p507`, { waitUntil: "domcontentloaded" });
    await lossPage.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await lossPage.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    await lossPage.evaluate(() => {
      const canvas = document.querySelector("canvas");
      canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    });
    await lossPage.getByTestId("webgl-fallback").waitFor();
    await lossPage.getByRole("button", { name: "Thử khởi tạo lại WebGL" }).click();
    await lossPage.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    await lossPage.close();
    return "404 asset fallback, ?webgl=off (150 IDs), and webglcontextlost recovery verified";
  });

  // 7. Real 503 login + Contract-routed 150-ID R5 Admin -> Viewer isolation + invalid mapping/unseeded + public HTTP error honesty
  await runCheck("AdminPage 503 login, 150-ID R5 contract, public HTTP error honesty, invalid mapping & isolation", async () => {
    await withExpectedHttpErrors(
      (urlPath, status) =>
        (urlPath === "/api/v1/admin/login" && (status === 503 || status === 403)) ||
        (urlPath === "/api/v1/admin/session" && status === 503),
      async () => {
        const loginPage = await desktopCtx.newPage();
        attachErrorListeners(loginPage);
        await loginPage.goto(`${origin}/admin`, { waitUntil: "networkidle" });
        await loginPage.getByRole("heading", { name: "Đăng nhập quản trị P507" }).waitFor();
        await loginPage.getByTestId("admin-session-probe-error").waitFor();
        await loginPage.getByLabel("Tên đăng nhập").fill("operator_check");
        await loginPage.getByLabel("Mật khẩu").fill("secret-check");
        await loginPage.getByTestId("admin-login-submit").click();
        await loginPage.getByRole("alert").filter({ hasText: /503|403/ }).waitFor();
        await auditA11y(loginPage, "Admin Login /admin");
        await capture(loginPage, "08-admin-login.png", "Đăng nhập Quản trị (1440×900)");
        await loginPage.close();
      },
    );

    const simCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    let loggedIn = false;
    let publicStatesFail503 = false;
    let adminSchedVer = 1;
    let adminSchedVal = { status: "free", activity: "Lịch nội bộ Admin ban đầu" };
    let adminEqVer = 1;
    let adminEqVal = { status: "available" };
    let adminExVer = 1;
    let adminExVal = { title: "Tiêu đề nội bộ Admin", text: "Ghi chú nội bộ" };

    const publicSchedVal = { status: "occupied", activity: "Lịch công khai Public baseline" };
    const publicEqVal = { status: "available" };
    const publicExVal = { title: "Màn hình điều hòa P507", text: "Thông tin trưng bày công khai" };

    const objId = pkg.catalog["P507-AC-01"];
    const compId = pkg.catalog["P507-COMPUTER-03"];
    const roomId = pkg.room.id;
    const schedStateId = "11111111-1111-4111-8111-111111111111";
    const eqStateId = "22222222-2222-4222-8222-222222222222";
    const exStateId = "99999999-9999-4999-8999-999999999999";
    const compStateId = "33333333-3333-4333-8333-333333333333";
    const adminWsClients = [];
    let adminSequence = 1;
    const publicSequence = 1;
    const nowIso = () => new Date().toISOString();

    const buildPublicStates = () => [
      { id: schedStateId, room_id: roomId, target_kind: "room", target_id: roomId, state_type: "room_schedule", value: publicSchedVal, version: 1, source_kind: "synthetic", source_observed_at: nowIso(), committed_at: nowIso() },
      { id: eqStateId, room_id: roomId, target_kind: "object", target_id: objId, state_type: "equipment_status", value: publicEqVal, version: 1, source_kind: "synthetic", source_observed_at: nowIso(), committed_at: nowIso() },
      { id: exStateId, room_id: roomId, target_kind: "object", target_id: objId, state_type: "exhibit_info", value: publicExVal, version: 1, source_kind: "synthetic", source_observed_at: nowIso(), committed_at: nowIso() },
      { id: compStateId, room_id: roomId, target_kind: "object", target_id: compId, state_type: "equipment_status", value: { status: "available" }, version: 1, source_kind: "synthetic", source_observed_at: nowIso(), committed_at: nowIso() },
    ];

    const buildAdminStates = () => [
      { id: schedStateId, room_id: roomId, target_kind: "room", target_id: roomId, state_type: "room_schedule", value: adminSchedVal, version: adminSchedVer, provenance: "OWNER_ENTERED / PENDING_VERIFICATION", operator: "qa_operator", source_note: "Admin private", source_observed_at: nowIso(), committed_at: nowIso() },
      { id: eqStateId, room_id: roomId, target_kind: "object", target_id: objId, state_type: "equipment_status", value: adminEqVal, version: adminEqVer, provenance: "OWNER_ENTERED / PENDING_VERIFICATION", operator: "qa_operator", source_note: "Admin private", source_observed_at: nowIso(), committed_at: nowIso() },
      { id: exStateId, room_id: roomId, target_kind: "object", target_id: objId, state_type: "exhibit_info", value: adminExVal, version: adminExVer, provenance: "OWNER_ENTERED / PENDING_VERIFICATION", operator: "qa_operator", source_note: "Admin private", source_observed_at: nowIso(), committed_at: nowIso() },
    ];

    const csvBody = "session_id,scope,schema_version,started_at,last_seen_at,ended_at,event_count,event_id,event_type,room_id,object_id,ordinal,occurred_at,received_at\r\naaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa,synthetic_local,1,2026-11-29T02:00:00Z,2026-11-29T02:04:00Z,2026-11-29T02:05:00Z,1,cccccccc-cccc-4ccc-8ccc-cccccccccccc,room_enter,demo-room-foundation,,1,2026-11-29T02:00:00Z,2026-11-29T02:00:01Z\r\n";
    const jsonExportBody = {
      scope: "synthetic_local",
      session_count: 1,
      event_count: 1,
      sessions: [{ session_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", scope: "synthetic_local", schema_version: 1, started_at: "2026-11-29T02:00:00Z", last_seen_at: "2026-11-29T02:04:00Z", ended_at: "2026-11-29T02:05:00Z", event_count: 1 }],
      events: [{ session_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", event_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", event_type: "room_enter", room_id: "demo-room-foundation", object_id: null, ordinal: 1, occurred_at: "2026-11-29T02:00:00Z", received_at: "2026-11-29T02:00:01Z" }],
    };

    await simCtx.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      const method = route.request().method();

      if (path === "/api/v1/admin/session") {
        return route.fulfill({
          status: loggedIn ? 200 : 401,
          contentType: "application/json",
          body: JSON.stringify(loggedIn ? { username: "qa_operator", csrf: "csrf-contract-token" } : { error: "UNAUTH" }),
        });
      }
      if (path === "/api/v1/admin/login" && method === "POST") {
        loggedIn = true;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ username: "qa_operator", csrf: "csrf-contract-token" }),
        });
      }
      if (path === "/api/v1/admin/p507" && method === "GET") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            objects: Object.entries(pkg.catalog).map(([logical_id, id]) => {
              const add = r5Mapping.additions[logical_id];
              return {
                id, logical_id, version: 1, name: logical_id, kind: add ? add.type : "p507_fixture", group_name: "P507",
                description: add ? r5Mapping.evidence_ref : r4Mapping.evidence_ref, location: "P507", modeling: "MODELED", archived: false,
                provenance: "SYNTHETIC_TEST / NOT_AIRC", operator: "qa_operator",
                source_observed_at: nowIso(), committed_at: nowIso(), source_note: "Contract fixture",
              };
            }),
            states: buildAdminStates(),
          }),
        });
      }
      if (path === "/api/v1/admin/p507/state" && method === "PUT") {
        const body = route.request().postDataJSON();
        adminSequence += 1;
        if (body.state_type === "room_schedule") {
          adminSchedVer += 1;
          adminSchedVal = body.value;
        } else if (body.state_type === "equipment_status") {
          adminEqVer += 1;
          adminEqVal = body.value;
        } else if (body.state_type === "exhibit_info") {
          adminExVer += 1;
          adminExVal = body.value;
        }
        for (const ws of adminWsClients) {
          ws.send(JSON.stringify({ type: "admin.invalidate", sequence: adminSequence }));
        }
        const saved = buildAdminStates().find((s) => s.state_type === body.state_type);
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ state: saved, sequence: adminSequence }),
        });
      }
      if (path.startsWith("/api/v1/admin/p507/state/") && path.endsWith("/history")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [buildAdminStates()[0]], next_after_version: null }) });
      }
      if (path === "/api/v1/visitor/status") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ scope: "synthetic_local", objects: ["demo-object-cube", "demo-object-column"] }) });
      }
      if (path === "/api/v1/admin/visitor-reports") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ scope: "synthetic_local", sessions: 1, events: 1, rows: jsonExportBody.sessions, next_page: null }),
        });
      }
      if (path === "/api/v1/admin/visitor-reports/export" && method === "POST") {
        const format = url.searchParams.get("format") || "json";
        return route.fulfill({
          status: 200,
          contentType: format === "csv" ? "text/csv" : "application/json",
          body: format === "csv" ? csvBody : JSON.stringify(jsonExportBody),
        });
      }
      if (path === "/api/v1/rooms") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: [{ id: roomId, code: "DEMO-P507", name: "P507 synthetic", source_kind: "synthetic", metadata: { label: "PROVISIONAL" }, created_at: nowIso(), updated_at: nowIso() }],
            meta: { schema_version: 1, next_cursor: null },
          }),
        });
      }
      if (path === `/api/v1/rooms/${roomId}/objects`) {
        const entries = Object.entries(pkg.catalog);
        const startIdx = Number(url.searchParams.get("cursor") || 0);
        const slice = entries.slice(startIdx, startIdx + 25);
        const nextIdx = startIdx + 25 < entries.length ? String(startIdx + 25) : null;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: slice.map(([logical, id]) => {
              const add = r5Mapping.additions[logical];
              return {
                id, room_id: roomId, name: logical, type: add ? add.type : "p507_fixture", source_kind: "synthetic",
                metadata: { label: logical, description: add ? r5Mapping.evidence_ref : r4Mapping.evidence_ref },
                created_at: nowIso(), updated_at: nowIso(),
              };
            }),
            meta: { schema_version: 1, next_cursor: nextIdx },
          }),
        });
      }
      if (path === `/api/v1/rooms/${roomId}/states`) {
        if (publicStatesFail503) {
          return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "DB_DOWN" }) });
        }
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: buildPublicStates(), meta: { schema_version: 1, next_cursor: null } }) });
      }
      return route.continue();
    });

    await simCtx.routeWebSocket("**/ws/v1/admin/p507", (ws) => {
      adminWsClients.push(ws);
      ws.send(JSON.stringify({ type: "admin.invalidate", sequence: adminSequence }));
    });
    await simCtx.routeWebSocket("**/ws/v1/state**", (ws) => {
      const snapId = "55555555-5555-4555-8555-555555555555";
      ws.send(JSON.stringify({ type: "snapshot.start", schema_version: 2, message_id: "66666666-6666-4666-8666-666666666666", snapshot_id: snapId, room_id: roomId, watermark: publicSequence, sequence: publicSequence, total_chunks: 1, total_states: 4, timestamp: nowIso() }));
      ws.send(JSON.stringify({ type: "snapshot.chunk", schema_version: 2, message_id: "77777777-7777-4777-8777-777777777777", snapshot_id: snapId, room_id: roomId, watermark: publicSequence, sequence: publicSequence, chunk_index: 0, states: buildPublicStates(), timestamp: nowIso() }));
      ws.send(JSON.stringify({ type: "snapshot.end", schema_version: 2, message_id: "88888888-4888-4888-8888-888888888888", snapshot_id: snapId, room_id: roomId, watermark: publicSequence, sequence: publicSequence, total_chunks: 1, total_states: 4, timestamp: nowIso() }));
    });

    const viewerTab = await simCtx.newPage();
    attachErrorListeners(viewerTab);
    await viewerTab.goto(`${origin}/visit/p507?obj=P507-COMPUTER-03`, { waitUntil: "domcontentloaded" });
    await viewerTab.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor();
    await viewerTab.getByTestId("inspector-mapping-badge").waitFor();
    await viewerTab.getByTestId("inspector-equipment-status").filter({ hasText: "available" }).waitFor();
    await viewerTab.getByTestId("viewer-room-activity").filter({ hasText: "Lịch công khai Public baseline" }).waitFor();
    await viewerTab.locator('[data-object-logical-id="P507-AC-01"]').click();
    await viewerTab.getByTestId("inspector-exhibit-info").filter({ hasText: "Màn hình điều hòa P507" }).waitFor();
    await capture(viewerTab, "05-viewer-r5-equipment.png", "Viewer R5 verified 150 IDs (P507-AC-01)");

    const adminTab = await simCtx.newPage();
    attachErrorListeners(adminTab);
    await adminTab.goto(`${origin}/admin`, { waitUntil: "networkidle" });
    await adminTab.getByLabel("Tên đăng nhập").fill("qa_operator");
    await adminTab.getByLabel("Mật khẩu").fill("contract-pass");
    await adminTab.getByTestId("admin-login-submit").click();
    await adminTab.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();
    await assertResponsiveLayout(adminTab, "admin-overview-1440", [".admin-nav-btn"]);
    await auditA11y(adminTab, "Admin Overview /admin");
    await capture(adminTab, "09-admin-overview.png", "Admin Tổng quan (1440×900)");

    // Check that HTTP 503 on public /states is surfaced as error, NOT empty "Chưa công bố"!
    await adminTab.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    assert.equal(await adminTab.getByTestId("publish-contract-blocked").isDisabled(), true);
    await adminTab.getByTestId("sched-boundary-summary").filter({ hasText: "Lịch công khai Public baseline" }).waitFor();

    await withExpectedHttpErrors(
      (urlPath, status) => urlPath === `/api/v1/rooms/${roomId}/states` && status === 503,
      async () => {
        publicStatesFail503 = true;
        await adminTab.getByRole("button", { name: "Làm mới kênh công khai" }).click();
        await adminTab.getByTestId("public-states-error").waitFor();
        const summaryText = await adminTab.getByTestId("sched-boundary-summary").innerText();
        assert.doesNotMatch(summaryText, /Chưa công bố/);
        publicStatesFail503 = false;
        await adminTab.getByRole("button", { name: "Làm mới kênh công khai" }).click();
        await adminTab.getByTestId("sched-boundary-summary").filter({ hasText: "Lịch công khai Public baseline" }).waitFor();
      },
    );

    await adminTab.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("PRIVATE_ADMIN_SCHEDULE_ONLY");
    await adminTab.getByTestId("save-room-schedule").click();
    await adminTab.getByLabel("2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày").selectOption(objId);
    await adminTab.getByLabel("Trạng thái", { exact: true }).selectOption("maintenance");
    await adminTab.getByTestId("save-equipment-status").click();
    await adminTab.getByLabel("Tiêu đề trưng bày *").fill("PRIVATE_ADMIN_EXHIBIT_ONLY");
    await adminTab.getByTestId("save-exhibit-info").click();
    await capture(adminTab, "10-admin-states.png", "Admin Quản lý trạng thái & ranh giới công bố");

    await viewerTab.waitForTimeout(300);
    assert.doesNotMatch(await viewerTab.getByTestId("viewer-room-activity").innerText(), /PRIVATE_ADMIN_SCHEDULE_ONLY/);
    assert.doesNotMatch(await viewerTab.getByTestId("inspector-equipment-status").innerText(), /maintenance/);
    assert.doesNotMatch(await viewerTab.getByTestId("inspector-exhibit-info").innerText(), /PRIVATE_ADMIN_EXHIBIT_ONLY/);

    await adminTab.getByRole("button", { name: "Phiên & Báo cáo" }).click();
    await adminTab.getByTestId("visitor-totals").waitFor();
    await capture(adminTab, "11-admin-sessions.png", "Admin Lịch sử phiên tham quan");
    await adminTab.getByRole("button", { name: "Xem" }).first().click();
    await adminTab.getByTestId("admin-session-detail").waitFor();
    await capture(adminTab, "12-admin-session-detail.png", "Admin Chi tiết phiên tham quan");

    const dlJsonPromise = adminTab.waitForEvent("download");
    await adminTab.getByRole("button", { name: "Xuất JSON" }).click();
    const dlJson = await dlJsonPromise;
    assert.equal(dlJson.suggestedFilename(), "synthetic-local-sessions.json");
    const parsedJson = JSON.parse(await readFile(await dlJson.path(), "utf8"));
    assert.equal(parsedJson.session_count, 1);
    assert.equal(parsedJson.sessions[0].session_id, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");

    await adminTab.setViewportSize({ width: 390, height: 844 });
    await assertResponsiveLayout(adminTab, "admin-390", [".admin-nav-btn"]);
    await capture(adminTab, "13-admin-mobile-390.png", "Admin Mobile (390×844)");
    await adminTab.setViewportSize({ width: 768, height: 1024 });
    await assertResponsiveLayout(adminTab, "admin-768", [".admin-nav-btn"]);

    await simCtx.close();
    return "Real 503 login + 150-ID R5 contract + public 503 honesty + Private/Public isolation + export verified";
  });

  // 8. Multi-viewport checks (1280x720, 768x1024, 390x844) + Mobile drawer focus trap & touch
  await runCheck("Multi-viewport checks (1280x720, 768x1024, 390x844) without button clipping/occlusion", async () => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${origin}/`, { waitUntil: "networkidle" });
    await assertResponsiveLayout(page, "home-1280", [".nav-link", ".home-cta-row .btn"]);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${origin}/spaces`, { waitUntil: "networkidle" });
    await assertResponsiveLayout(page, "spaces-768", [".filter-tab", ".space-actions a"]);
    await page.goto(`${origin}/visit/p507`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    await assertResponsiveLayout(page, "viewer-768", [".hud-btn", ".panel-tab"]);
    // Release the desktop WebGL scene before booting the mobile renderer.
    await page.close();

    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mob = await mobCtx.newPage();
    mob.setDefaultTimeout(35000);
    attachErrorListeners(mob);
    await mob.goto(`${origin}/`, { waitUntil: "networkidle" });
    await assertResponsiveLayout(mob, "home-390", [".mobile-menu-btn", ".home-cta-row .btn"]);
    await capture(mob, "14-home-mobile-390.png", "Trang chủ Mobile (390×844)");

    const menuBtn = mob.getByRole("button", { name: "Mở menu điều hướng" });
    await menuBtn.click();
    await mob.getByRole("dialog", { name: "Menu điều hướng" }).waitFor();
    await mob.keyboard.press("Escape");
    assert.equal(await menuBtn.evaluate((el) => el === document.activeElement), true);

    await mob.goto(`${origin}/visit/p507`, { waitUntil: "domcontentloaded" });
    await mob.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await mob.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    await assertResponsiveLayout(mob, "viewer-390", [".hud-btn", "#mob-tab-list", "#mob-tab-inspector"]);
    await mob.locator("#mob-tab-list").tap();
    assert.equal(await mob.locator("#mob-tab-list").getAttribute("aria-selected"), "true");
    await mob.locator("#mob-tab-inspector").tap();
    await capture(mob, "15-viewer-mobile-390.png", "Viewer P507 Mobile (390×844)");

    await mobCtx.close();
    return "0 overflow, 0 clipped HUD buttons, 0 occluded controls across 1440x900, 1280x720, 768x1024, and 390x844";
  });

  // 9. Contact sheet PNG
  await runCheck("Generate contact-sheet.png from real screenshots", async () => {
    const cards = [];
    for (const item of report.screenshots) {
      const b64 = (await readFile(resolve(out, item.file))).toString("base64");
      cards.push(
        `<figure style="margin:0;border:1px solid #d4dad4;border-radius:6px;background:#fff;padding:8px;display:flex;flex-direction:column;gap:6px">` +
          `<img src="data:image/png;base64,${b64}" style="width:100%;height:210px;object-fit:contain;background:#131a1d;border-radius:4px"/>` +
          `<figcaption style="font:600 12px/1.35 system-ui,sans-serif;color:#121c1a">${item.file} — ${item.caption}</figcaption>` +
          `</figure>`,
      );
    }
    const sheetPage = await desktopCtx.newPage();
    await sheetPage.setViewportSize({ width: 1600, height: 1200 });
    await sheetPage.setContent(
      `<!doctype html><html lang="vi"><body style="margin:0;padding:24px;background:#f4f5f2;font-family:system-ui,sans-serif">` +
        `<h1 style="margin:0 0 6px;font-size:20px;color:#121c1a">DATN AIRC WebXR — R5-Only Product UI Contact Sheet</h1>` +
        `<p style="margin:0 0 18px;font-size:13px;color:#43524e">Branch: feat/p507-product-ui-integration · HEAD ${report.head.slice(0, 7)} · Chrome ${report.chrome} · ${new Date().toISOString()}</p>` +
        `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${cards.join("")}</div>` +
        `</body></html>`,
    );
    await sheetPage.screenshot({ path: resolve(out, "contact-sheet.png"), fullPage: true });
    await sheetPage.close();
    return "Generated contact-sheet.png";
  });

  const remainingExpectedByStatus = new Map();
  for (const ev of report.expectedNegativeHttpEvents) {
    remainingExpectedByStatus.set(ev.status, (remainingExpectedByStatus.get(ev.status) || 0) + 1);
  }
  for (const entry of consoleHttpQueue) {
    const left = remainingExpectedByStatus.get(entry.status) || 0;
    if (left > 0 && report.unexpectedFailedResponses.length === 0) {
      remainingExpectedByStatus.set(entry.status, left - 1);
    } else {
      report.consoleErrors.push(entry.locUrl ? `${entry.text} (${entry.locUrl})` : entry.text);
    }
  }

  assert.deepEqual(report.unexpectedFailedResponses, [], `Unexpected HTTP failures: ${JSON.stringify(report.unexpectedFailedResponses)}`);
  assert.deepEqual(report.pageErrors, [], `Unexpected page errors: ${JSON.stringify(report.pageErrors)}`);
  assert.deepEqual(report.consoleErrors, [], `Unexpected console errors: ${JSON.stringify(report.consoleErrors)}`);
  report.status = "PASS";
} finally {
  await browser?.close();
  for (const child of children.reverse()) {
    if (child.exitCode === null) child.kill();
  }
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: report.checks.length, a11y: report.a11y.map((a) => ({ route: a.route, total: a.totalViolations, byImpact: a.byImpact })), gpuBaseline: report.gpuBaseline }, null, 2));
}
