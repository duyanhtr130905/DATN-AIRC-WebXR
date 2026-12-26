import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { closeSync, existsSync, openSync } from "node:fs";
import { tmpdir } from "node:os";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import axe from "axe-core";
import { observationTrace } from "./observation-trace.mjs";

const tracing = process.env.M6_TRACE === "1";

const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const web = resolve(root, "apps/web");
const apiDir = resolve(root, "apps/api");
const out = resolve(root, process.env.M3_ADMIN_VIEWER_OUT || ".local/m3-admin-viewer-e2e");
const clusterId = randomUUID().replace(/-/g, "");
const pgClusterDir = resolve(tmpdir(), `admin-viewer-${clusterId}`);
const pgOwnerMarker = resolve(pgClusterDir, ".ui-e2e-owner.json");
const pgLogFile = resolve(pgClusterDir, "postgres.log");

await mkdir(out, { recursive: true });


const pkg = JSON.parse(await readFile(resolve(root, "docs/m6/p507-r5-room-package.json"), "utf8"));
const r5Bundle = resolve(root, ".local/p507-r5/served");
assert.ok(existsSync(resolve(r5Bundle, "P507_R5_PROPOSAL.glb")), `R5 GLB bundle required at ${r5Bundle}`);

const python =
  process.env.API_PYTHON ||
  [
    resolve(root, ".local/api-venv/Scripts/python.exe"),
    "D:/Code/DATN/.local/api-venv/Scripts/python.exe",
    "C:/Users/PC/AppData/Local/Programs/Python/Python313/python.exe",
  ].find(existsSync) ||
  "python";
const pgBinDir = process.env.PG_BIN_DIR || "D:/Code/DATN/.local/m3-postgres-embedded/package/native/bin";
const initdbBin = resolve(pgBinDir, "initdb.exe");
const pgCtlBin = resolve(pgBinDir, "pg_ctl.exe");
assert.ok(existsSync(initdbBin) && existsSync(pgCtlBin), `PostgreSQL binaries required at ${pgBinDir}`);

const chromeBin =
  process.env.CHROME_BIN ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
assert.ok(chromeBin, "Chrome binary is required");

async function freePort() {
  const srv = createServer();
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;
  await new Promise((r) => srv.close(r));
  return port;
}

const pgPort = await freePort();
const apiPort = await freePort();
const webPort = await freePort();
const origin = `http://127.0.0.1:${webPort}`;
const apiOrigin = `http://127.0.0.1:${apiPort}`;
const pgUser = "airc_admin_e2e";
const dbName = `airc_test_catalog_${clusterId}`;
const adminDbUrl = `postgresql+psycopg://${pgUser}@127.0.0.1:${pgPort}/postgres`;
const targetDbUrl = `postgresql+psycopg://${pgUser}@127.0.0.1:${pgPort}/${dbName}`;

const baseEnv = {
  ...process.env,
  AIRC_ALLOW_TEST_DATABASES: "1",
  ADMIN_ENABLED: "true",
  PRODUCT_VISITOR_ENABLED: "true",
  VISITOR_SYNTHETIC_ENABLED: "true",
  ROOM_PACKAGES_LOCAL_ENABLED: "true",
  REALTIME_DISPATCHER_ENABLED: "true",
  ADMIN_ORIGIN: origin,
  CORS_ORIGINS: origin,
};

const report = {
  executedAt: new Date().toISOString(),
  head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  node: process.version,
  platform: process.platform,
  revision: pkg.revision,
  manifestSha256: pkg.manifest.sha256,
  postgres: execFileSync(resolve(pgBinDir, "postgres.exe"), ["--version"], { encoding: "utf8" }).trim(),
  scope: "REAL R5 Compact GLB + REAL FastAPI + REAL Disposable PostgreSQL 18 + REAL /ws/v1/admin/p507 + REAL Chrome",
  checks: [],
  screenshots: [],
  a11y: [],
  pageErrors: [],
  consoleErrors: [],
  unexpectedFailedResponses: [],
  status: "FAIL",
};

let pgStarted = false;
let apiProc = null;
let viteProc = null;
let browser = null;
let expectedHttpMatcher = null;

function withExpectedHttpErrors(matcher, fn) {
  expectedHttpMatcher = matcher;
  return fn().finally(() => {
    expectedHttpMatcher = null;
  });
}

function attachListeners(page, label) {
  page.on("pageerror", (err) => report.pageErrors.push(`[${label}] ${err.message}`));
  page.on("response", (res) => {
    if (res.status() < 400) return;
    const urlPath = new URL(res.url()).pathname;
    if (expectedHttpMatcher && expectedHttpMatcher(urlPath, res.status())) return;
    report.unexpectedFailedResponses.push({ label, url: res.url(), status: res.status() });
  });
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (expectedHttpMatcher && /status of 4\d\d|ERR_FAILED/.test(text)) return;
    report.consoleErrors.push(`[${label}] ${text}`);
  });
}

async function runCheck(name, fn) {
  console.log(`[M3-ADMIN-VIEWER] -> ${name}`);
  const detail = await fn();
  report.checks.push({ name, status: "PASS", detail });
  console.log(`[M3-ADMIN-VIEWER] PASS: ${name}`);
}

async function capture(page, file, caption) {
  await page.screenshot({ path: resolve(out, file) });
  report.screenshots.push({ file, caption });
}

async function assertNoHorizontalOverflow(page, label) {
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    layout.scrollWidth <= layout.innerWidth,
    `${label}: horizontal overflow (${layout.scrollWidth} > ${layout.innerWidth})`,
  );
  return layout;
}

async function bounded(promise, reason) {
  let timeout;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error(reason)), 25000);
    })]);
  } finally {
    clearTimeout(timeout);
  }
}

async function waitReady(url, proc) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (proc && proc.exitCode !== null) {
      throw new Error(`Process exited early with ${proc.exitCode} while waiting for ${url}`);
    }
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

try {
  assert.ok(existsSync(resolve(web, "dist-p507-local/index.html")), "Run build:p507-local before admin-viewer-real-e2e");

  execFileSync(
    python,
    ["tools/room_packages/registry.py", "--room", "docs/m6/p507-r5-room-package.json", r5Bundle],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  execFileSync(
    initdbBin,
    ["-D", pgClusterDir, "-U", pgUser, "-A", "trust", "--encoding=UTF8", "--locale=C"],
    { cwd: root, env: baseEnv, stdio: "ignore" },
  );
  await writeFile(pgOwnerMarker, JSON.stringify({ owner: "admin-viewer-real-e2e", clusterId, dbName, pid: process.pid }));
  if (tracing) {
    await writeFile(resolve(pgClusterDir, "postgresql.conf"), "\ntrack_commit_timestamp = on\n", { flag: "a" });
  }
  if (process.env.PG_DIRECT_START === "1") {
    // Some restricted Windows accounts cannot create a second restricted token via pg_ctl.
    const log = openSync(pgLogFile, "a");
    const pg = spawn(resolve(pgBinDir, "postgres.exe"), ["-D", pgClusterDir, "-p", String(pgPort), "-h", "127.0.0.1"],
      { cwd: pgClusterDir, env: baseEnv, windowsHide: true, stdio: ["ignore", log, log] });
    closeSync(log);
    const deadline = Date.now() + 30000;
    while (true) {
      assert.equal(pg.exitCode, null, "PostgreSQL exited before readiness");
      const pid = await readFile(resolve(pgClusterDir, "postmaster.pid"), "utf8").catch(error => {
        if (error.code === "ENOENT") return "";
        throw error;
      });
      const lines = pid.split(/\r?\n/);
      if (Number(lines[0]) === pg.pid) {
        pgStarted = true;
        if (lines[7]?.trim() === "ready") break;
      }
      assert.ok(Date.now() < deadline, "PostgreSQL readiness timeout");
      await new Promise(done => setTimeout(done, 100));
    }
  } else {
    execFileSync(pgCtlBin, ["-D", pgClusterDir, "-l", pgLogFile, "-o", `-p ${pgPort} -h 127.0.0.1`, "-w", "start"],
      { cwd: root, env: baseEnv, stdio: "pipe" });
    pgStarted = true;
  }

  execFileSync(
    python,
    [
      "-c",
      `import psycopg; conn = psycopg.connect(${JSON.stringify(adminDbUrl.replace("postgresql+psycopg://", "postgresql://"))}, autocommit=True); conn.execute('CREATE DATABASE "${dbName}"'); conn.close()`,
    ],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  const adminUser = "m3_viewer_admin";
  const adminPassword = `M3Admin!${randomUUID()}`;
  execFileSync(
    python,
    [
      "-c",
      `
import sys
sys.path.insert(0, ${JSON.stringify(apiDir)})
from alembic import command
from alembic.config import Config
from sqlalchemy.orm import Session
from app.core.config import Settings
from app.database.admin_models import AdminAccount
from app.database.connection import Database
from app.modules.admin_auth import hash_password
from app.database.visitor_guard import database_identity, disposable_visitor_database, verified_local_server

db = Database(Settings(_env_file=None, database_url=${JSON.stringify(targetDbUrl)}))
with db.engine.begin() as conn:
    name, host = database_identity(conn)
    if name != "${dbName}" or not disposable_visitor_database(name) or not verified_local_server(db.engine.url, name, host):
        raise RuntimeError("Unexpected test database identity")
    cfg = Config(${JSON.stringify(resolve(apiDir, "alembic.ini"))})
    cfg.attributes["connection"] = conn
    command.upgrade(cfg, "head")
with Session(db.engine) as s, s.begin():
    s.add(AdminAccount(username=${JSON.stringify(adminUser)}, password_hash=hash_password(${JSON.stringify(adminPassword)})))
db.close()
      `,
    ],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  execFileSync(
    python,
    ["-m", "app.modules.p507_cli", "--confirm-database", dbName, "--authorize-synthetic", pkg.revision, "--onboard-bundle", r5Bundle, "--package-action", "activate"],
    { cwd: apiDir, env: { ...baseEnv, DATABASE_URL: targetDbUrl }, stdio: "pipe" },
  );

  const apiLog = openSync(resolve(out, `fastapi-${clusterId.slice(0, 8)}.log`), "a");
  apiProc = spawn(
    python,
    ["-m", "uvicorn", "app.main:create_app", "--factory", "--host", "127.0.0.1", "--port", String(apiPort), "--no-proxy-headers"],
    { cwd: apiDir, windowsHide: true, stdio: ["ignore", apiLog, apiLog], env: { ...baseEnv, DATABASE_URL: targetDbUrl } },
  );
  closeSync(apiLog);

  viteProc = spawn(
    process.execPath,
    [resolve(web, "node_modules/vite/bin/vite.js"), "preview", "--mode", "p507-local", "--outDir", "dist-p507-local", "--host", "127.0.0.1", "--port", String(webPort), "--strictPort"],
    { cwd: web, windowsHide: true, stdio: "ignore", env: { ...baseEnv, API_PROXY_TARGET: apiOrigin } },
  );
  await Promise.all([waitReady(`${apiOrigin}/api/ready`, apiProc), waitReady(origin, viteProc)]);

  browser = await chromium.launch({
    executablePath: chromeBin,
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl"],
  });

  report.chrome = browser.version();
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // Start a real synthetic Product Visitor session in the same browser storage as Admin.
  await runCheck("Public records selection and reopens exactly once per visible transition", async () => {
    const page = await adminCtx.newPage();
    page.setDefaultTimeout(30000);
    await page.goto(origin + "/visit/p507?webgl=off");
    await page.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor();
    await page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    await panel.getByRole("checkbox").check();
    await panel.getByRole("button", { name: "Bắt đầu ghi phiên" }).click();
    await panel.getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    await page.locator("#tab-btn-info").click();
    const pick = id => page.locator('[data-object-key="' + id + '"]').click();
    const hide = () => page.getByRole("button", { name: "Ẩn thông tin" }).click();
    const record = async action => {
      const ack = page.waitForResponse(r => r.url().endsWith("/events") && r.request().method() === "POST");
      await action();
      assert.ok((await ack).ok(), "Public Visitor events were not accepted");
    };
    await record(() => pick("P507-AC-01"));
    await record(hide);
    await record(() => pick("P507-TV-LARGE"));
    await record(hide);
    await record(() => pick("P507-TV-LARGE"));
    await pick("P507-TV-LARGE");
    await record(hide);
    await page.close();
    return { expectedSelections: 2, expectedOpens: 3 };
  });

  const adminWrites = [];
  adminCtx.on("request", request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/visitor/product/") && request.method() !== "GET") adminWrites.push(request.method());
  });
  const tab1 = await adminCtx.newPage();
  const tab2 = await adminCtx.newPage();
  tab1.setDefaultTimeout(25000);
  tab2.setDefaultTimeout(25000);
  attachListeners(tab1, "admin-tab1");
  attachListeners(tab2, "admin-tab2");

  const acUuid = pkg.catalog["P507-AC-01"];
  const trace = tracing ? observationTrace({ tab1, tab2, targetDbUrl, python, out, report, acUuid, pkg }) : null;
  const tvUuid = pkg.catalog["P507-TV-LARGE"];
  const wsFrames = [];
  tab2.on("websocket", (ws) => {
    if (ws.url().endsWith("/ws/v1/admin/p507")) {
      ws.on("framereceived", ({ payload }) => {
        try {
          const parsed = JSON.parse(String(payload));
          if (parsed?.type === "admin.invalidate") wsFrames.push(parsed);
        } catch {
          // ignore
        }
      });
    }
  });

  // Check 1: Login + open Shared Viewer in Tab 2 + initial "Chưa có quan sát"
  await runCheck("Login Admin & verify Shared Viewer initial state (Chưa có quan sát + R5 150 IDs)", async () => {
    await withExpectedHttpErrors(
      (path, status) => path === "/api/v1/admin/session" && status === 401,
      async () => {
        await tab1.goto(`${origin}/admin`, { waitUntil: "networkidle" });
      },
    );
    await tab1.getByLabel("Tên đăng nhập").fill(adminUser);
    await tab1.getByLabel("Mật khẩu").fill(adminPassword);
    await tab1.getByTestId("admin-login-submit").click();
    await tab1.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();

    await tab2.goto(`${origin}/admin?tab=viewer&evidence=1`, { waitUntil: "domcontentloaded" });
    await tab2.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });
    await tab2.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await tab2.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null && window.__P507_M5__?.webPose, null, { timeout: 30000 });

    await tab2.getByTestId("room-schedule-empty-badge").filter({ hasText: "Chưa có quan sát" }).waitFor();
    await tab2.locator('[data-object-logical-id="P507-AC-01"]').click();
    await tab2.getByTestId("inspector-mapping-badge").filter({ hasText: "Đã ánh xạ Catalog" }).waitFor();
    await tab2.getByTestId("equipment-empty-badge").filter({ hasText: "Chưa có quan sát" }).waitFor();
    await tab2.getByTestId("exhibit-empty-badge").filter({ hasText: "Chưa có quan sát" }).waitFor();
    return { initialWsFrames: wsFrames.length };
  });

  // Check 2: Admin write -> PG -> WS admin.invalidate -> GET /api/v1/admin/p507 -> Shared Viewer (Two tabs, camera & selection preserved)
  let walkedPose;
  await runCheck("Two-tab sync: Admin write -> PG -> WS -> snapshot -> Shared Viewer (camera & selection preserved)", async () => {
    const p0 = await tab2.evaluate(() => window.__P507_M5__.webPose);
    await tab2.getByRole("button", { name: "Tiến", exact: true }).click();
    await tab2.waitForFunction((px) => Math.abs(window.__P507_M5__.webPose.x - px) > 0.01, p0.x);
    walkedPose = await tab2.evaluate(() => window.__P507_M5__.webPose);

    await tab1.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    await trace?.begin("sched", "room_schedule", { status: "occupied", activity: "Hội thảo M3 P507 (Admin)" });
    await tab1.getByLabel("Trạng thái phòng").selectOption("occupied");
    await tab1.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("Hội thảo M3 P507 (Admin)");
    await tab1.getByTestId("save-room-schedule").click();
    // The success notice is transient. Watch it while the trace joins audit rows.
    await Promise.all([
      tab1.getByRole("status").filter({ hasText: /v1/ }).first().waitFor(),
      trace?.end("viewer-room-activity"),
    ]);

    await tab1.getByLabel("2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày").selectOption(acUuid);
    await trace?.begin("eq", "equipment_status", { status: "maintenance" });
    await tab1.getByLabel("Trạng thái", { exact: true }).selectOption("maintenance");
    await tab1.getByTestId("save-equipment-status").click();
    await trace?.end("inspector-equipment-status");

    await trace?.begin("ex", "exhibit_info", { title: "Điều hòa P507 (M3)", text: "Đang kiểm tra định kỳ qua Shared Viewer Admin" });
    await tab1.getByLabel("Tiêu đề trưng bày *").fill("Điều hòa P507 (M3)");
    await tab1.getByLabel("Nội dung mô tả").fill("Đang kiểm tra định kỳ qua Shared Viewer Admin");
    await tab1.getByTestId("save-exhibit-info").click();
    await trace?.end("inspector-exhibit-info");
    await tab2.getByTestId("viewer-room-activity").filter({ hasText: "Hội thảo M3 P507 (Admin)" }).waitFor();
    await tab2.getByTestId("inspector-equipment-status").filter({ hasText: "maintenance" }).waitFor();
    await tab2.getByTestId("inspector-exhibit-info").filter({ hasText: "Điều hòa P507 (M3)" }).waitFor();

    const panelText = await tab2.getByTestId("digital-twin-panel").innerText();
    assert.match(panelText, /Chờ xác minh/);
    assert.match(panelText, /Giờ quan sát/);
    assert.match(panelText, /Giờ ghi nhận/);
    assert.match(panelText, /Chưa rõ độ mới/);
    assert.doesNotMatch(panelText, /real_verified/i);

    const poseAfter = await tab2.evaluate(() => window.__P507_M5__.webPose);
    assert.deepEqual(poseAfter, walkedPose);
    assert.equal(await tab2.getByTestId("inspector-logical-id").innerText(), "P507-AC-01");

    // Verify PostgreSQL committed rows directly
    const pgCounts = execFileSync(
      python,
      [
        "-c",
        `import json, psycopg; conn = psycopg.connect(${JSON.stringify(targetDbUrl.replace("postgresql+psycopg://", "postgresql://"))}); row = conn.execute("SELECT count(*) FROM current_states WHERE audience='admin'").fetchone(); print(json.dumps({"admin_states": row[0]}))`,
      ],
      { cwd: root, env: baseEnv, encoding: "utf8" },
    );
    const parsedPg = JSON.parse(pgCounts);
    assert.equal(parsedPg.admin_states, 3);

    await assertNoHorizontalOverflow(tab2, "admin-viewer-desktop-1440");
    await capture(tab2, "01-admin-viewer-desktop-mapped.png", "Admin Shared Viewer 1440x900 (đối tượng đã liên kết UUID)");
    return { pgStates: parsedPg.admin_states, posePreserved: true, wsFrames: wsFrames.length };
  });

  // Check 3: Rename by UUID + Unlinked NOT_MODELED object + MODELED without UUID mapping fixture
  let sensorUuid;
  await runCheck("UUID-keyed rename, unlinked NOT_MODELED lookup, and MODELED-without-mapping guard", async () => {
    // Rename P507-AC-01 in Tab 1 -> Tab 2 must still link it to P507-AC-01 by UUID!
    await tab1.getByRole("button", { name: "Quản lý đối tượng" }).click();
    await tab1.locator('[data-object-logical-id], tr').filter({ hasText: "P507-AC-01" }).first().click();
    await tab1.getByLabel("Tên đối tượng *").fill("Điều hòa chính P507 (đổi tên)");
    await tab1.getByTestId("save-object-btn").click();
    await tab2.getByTestId("inspector-object-name").filter({ hasText: "Điều hòa chính P507 (đổi tên)" }).waitFor();
    assert.equal(await tab2.getByTestId("inspector-logical-id").innerText(), "P507-AC-01");

    // Create unlinked NOT_MODELED object in Tab 1 and record observation
    await tab1.getByRole("button", { name: "Thêm đối tượng" }).click();
    await tab1.getByLabel("Tên đối tượng *").fill("Cảm biến CO2 tường Bắc");
    await tab1.getByLabel("Loại *").fill("sensor");
    await tab1.getByLabel("Nhóm *").fill("Environment");
    await tab1.getByLabel("Vị trí mô tả").fill("Tường Bắc P507");
    await tab1.getByTestId("save-object-btn").click();
    await tab1.locator("td", { hasText: "Cảm biến CO2 tường Bắc" }).waitFor();

    const snap = await tab1.evaluate(async () => (await fetch("/api/v1/admin/p507")).json());
    sensorUuid = snap.objects.find((o) => o.name === "Cảm biến CO2 tường Bắc")?.id;
    assert.ok(sensorUuid);

    await tab1.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    await tab1.getByLabel("2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày").selectOption(sensorUuid);
    await tab1.getByLabel("Trạng thái", { exact: true }).selectOption("available");
    await tab1.getByTestId("save-equipment-status").click();

    await tab2.getByLabel("Tìm kiếm đối tượng theo tên, Logical ID hoặc UUID").fill("Cảm biến CO2");
    await tab2.locator(`[data-object-key="${sensorUuid}"]`).click();
    await tab2.getByTestId("unlinked-mapping-badge").waitFor();
    await tab2.getByTestId("unlinked-object-notice").waitFor();
    await tab2.getByTestId("inspector-equipment-status").filter({ hasText: "available" }).waitFor();
    assert.equal(await tab2.getByTestId("inspector-catalog-uuid").innerText(), sensorUuid);
    await capture(tab2, "02-admin-viewer-desktop-unlinked.png", "Đối tượng chưa liên kết tra cứu theo UUID");

    // Verify MODELED label without UUID mapping does NOT enable 3D link (labeled fixture)
    const spoofUuid = "dddddddd-4444-4444-8444-444444444444";
    const injectSpoofedModeled = async (route) => {
      const upstream = await route.fetch();
      const body = await upstream.json();
      body.objects.push({
        id: spoofUuid,
        logical_id: null,
        version: 1,
        name: "P507-DESK-A01",
        kind: "fixture",
        group_name: "Fixture",
        description: "Fixture nhãn MODELED không có mapping UUID",
        location: "",
        archived: false,
        modeling: "MODELED",
        provenance: "SYNTHETIC_TEST / NOT_AIRC",
        operator: adminUser,
        source_observed_at: new Date().toISOString(),
        committed_at: new Date().toISOString(),
        source_note: "Labeled fixture",
      });
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    };
    await tab2.route("**/api/v1/admin/p507", injectSpoofedModeled);
    await tab2.getByRole("button", { name: "Đồng bộ lại" }).click();
    await tab2.getByLabel("Tìm kiếm đối tượng theo tên, Logical ID hoặc UUID").fill("");
    await tab2.locator(`[data-object-key="${spoofUuid}"]`).waitFor();
    await tab2.locator(`[data-object-key="${spoofUuid}"]`).click();
    await tab2.getByTestId("unlinked-modeled-notice").waitFor();
    await tab2.unroute("**/api/v1/admin/p507", injectSpoofedModeled);
    await tab2.getByRole("button", { name: "Đồng bộ lại" }).click();

    return { sensorUuid, spoofedModeledRejected: true };
  });

  // Check 4: Archived object keeps history, explains stopped receiving new observations, and preserves R5 geometry
  await runCheck("Archived object keeps history & explanation; R5 geometry unchanged", async () => {
    // Exercise real cursor boundaries on the disposable synthetic asset before archiving.
    await tab1.evaluate(async id => {
      const { csrf } = await (await fetch("/api/v1/admin/session")).json();
      for (let version = 2; version <= 101; version++) {
        const response = await fetch("/api/v1/admin/p507/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json", "X-Admin-CSRF": csrf },
          body: JSON.stringify({ target_id: id, state_type: "equipment_status",
            value: { status: version % 2 ? "available" : "maintenance" },
            observed_at: new Date().toISOString(), expected_version: version - 1,
            provenance: "SYNTHETIC_TEST", source_note: "Synthetic pagination fixture" }),
        });
        if (!response.ok || (await response.json()).state.version !== version) {
          throw new Error("Unexpected synthetic revision " + version + " HTTP " + response.status);
        }
      }
    }, sensorUuid);
    await tab1.getByRole("button", { name: "Quản lý đối tượng" }).click();
    await tab1.locator("tr", { hasText: "Cảm biến CO2 tường Bắc" }).first().click();
    await tab1.getByLabel(/Lưu trữ đối tượng/).check();
    await tab1.getByTestId("save-object-btn").click();
    await tab1.getByRole("alertdialog").waitFor();
    await tab1.getByRole("button", { name: "Xác nhận lưu trữ" }).click();

    await tab2.getByLabel("Tìm kiếm đối tượng theo tên, Logical ID hoặc UUID").fill("Cảm biến CO2");
    await tab2.locator(`[data-object-key="${sensorUuid}"]`).click();
    await tab2.getByTestId("inspector-archived-badge").waitFor();
    await tab2.getByTestId("inspector-archived-notice").filter({ hasText: "ngừng nhận quan sát mới" }).waitFor();

    const badgeCount = await tab2.locator(`[data-object-key="${sensorUuid}"]`).evaluate(row => {
      const bounds = row.getBoundingClientRect();
      const badges = [...row.querySelectorAll(".badge")];
      return badges.filter(badge => {
        const box = badge.getBoundingClientRect();
        return box.width > 0 && box.left >= bounds.left && box.right <= bounds.right
          && box.top >= bounds.top && box.bottom <= bounds.bottom;
      }).length;
    });
    assert.equal(badgeCount, 3, "archived, unlinked and equipment badges must fit inside the row");

    // Open history on the archived object's equipment_status
    const eqHistoryToggle = tab2.locator('[data-testid="inspector-equipment-status"] [data-testid^="history-toggle-"]');
    await eqHistoryToggle.click();
    await tab2.locator('[data-testid="inspector-equipment-status"] [data-testid^="history-list-"]').filter({ hasText: "v1 · available" }).waitFor();

    const history = tab2.locator('[data-testid="inspector-equipment-status"] [data-testid^="history-list-"]');
    assert.equal(await history.locator("strong").count(), 100);
    const pageTwo = tab2.waitForResponse(r => r.url().endsWith("/history?after_version=100") && r.status() === 200);
    await history.getByRole("button", { name: "Tải thêm lịch sử" }).click();
    assert.equal((await (await pageTwo).json()).next_after_version, null);
    await history.getByText("v101 · available", { exact: true }).waitFor();
    assert.deepEqual(await history.locator("strong").allTextContents(), Array.from({ length: 101 },
      (_, i) => "v" + (i + 1) + " · " + (i % 2 ? "maintenance" : "available")));
    assert.equal(await history.getByRole("button").count(), 0);
    await capture(tab2, "history-101.png", "Archived fixture, two pages, 101 versions");

    // Verify R5 geometry & mapped TV still intact
    await tab2.getByLabel("Tìm kiếm đối tượng theo tên, Logical ID hoặc UUID").fill("");
    await tab2.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor();
    assert.equal(await tab2.locator(`[data-object-logical-id="P507-TV-LARGE"]`).count(), 1);
    assert.ok(tvUuid);
    await capture(tab2, "03-admin-viewer-desktop-archived.png", "Đối tượng đã lưu trữ giữ lịch sử và giải thích ngừng nhận quan sát mới");
    return { archivedUuid: sensorUuid, historyPreserved: true, badgeCount, historyPages: [100, 1] };
  });

  // Check 5: Late HTTP response discarded + WebSocket reconnect recovery + camera/selection preserved
  await runCheck("Late HTTP response discarded & WS reconnect recovers state while preserving camera/selection", async () => {
    await tab2.locator('[data-object-logical-id="P507-AC-01"]').click();
    await tab2.getByTestId("inspector-logical-id").filter({ hasText: "P507-AC-01" }).waitFor();

    const pose = await tab2.evaluate(() => window.__P507_M5__.webPose);
    const held = Promise.withResolvers();
    const release = Promise.withResolvers();
    const completed = Promise.withResolvers();
    const settled = Promise.withResolvers();
    let first;
    let count = 0;
    const finished = request => { if (request === first) settled.resolve("delivered"); };
    const failed = request => { if (request === first) settled.resolve(request.failure()?.errorText); };
    tab2.on("requestfinished", finished);
    tab2.on("requestfailed", failed);
    const lateRoute = async route => {
      const ordinal = ++count;
      if (ordinal !== 1) return route.continue();
      first = route.request();
      try {
        const upstream = await route.fetch();
        assert.equal(upstream.status(), 200);
        const body = await upstream.json();
        body.states.find(s => s.state_type === "room_schedule").value.activity = "STALE_LATE_RESPONSE_V1";
        held.resolve();
        await release.promise;
        await route.fulfill({ response: upstream, json: body });
        completed.resolve();
      } catch (error) {
        held.reject(error);
        completed.resolve(error);
      }
    };
    await tab2.route("**/api/v1/admin/p507", lateRoute);
    let firstOutcome;
    try {
      await tab2.getByRole("button", { name: "Đồng bộ lại" }).click();
      await bounded(held.promise, "old snapshot was not held");
      await tab1.getByRole("button", { name: "Trạng thái & Lịch" }).click();
      await tab1.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("NEW_FAST_SCHEDULE_V2");
      await tab1.getByTestId("save-room-schedule").click();
      await tab2.getByTestId("viewer-room-activity").filter({ hasText: "NEW_FAST_SCHEDULE_V2" }).waitFor();
      assert.ok(count >= 2, "missing replacement request");
      release.resolve();
      const [error, outcome] = await bounded(Promise.all([completed.promise, settled.promise]), "old request did not settle");
      firstOutcome = outcome;
      if (outcome !== "net::ERR_ABORTED") {
        assert.ifError(error);
        assert.equal(outcome, "delivered");
      }
      await tab2.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      assert.equal(await tab2.getByTestId("viewer-room-activity").innerText(), "NEW_FAST_SCHEDULE_V2");
      assert.equal(await tab2.getByTestId("inspector-logical-id").innerText(), "P507-AC-01");
      assert.deepEqual(await tab2.evaluate(() => window.__P507_M5__.webPose), pose);
    } finally {
      release.resolve();
      tab2.off("requestfinished", finished);
      tab2.off("requestfailed", failed);
      await tab2.unroute("**/api/v1/admin/p507", lateRoute);
    }

    // Now test WS disconnect -> STALE -> write while disconnected -> reconnect -> CONNECTED
    const reconTab = await adminCtx.newPage();
    reconTab.setDefaultTimeout(25000);
    attachListeners(reconTab, "recon-tab");
    let blockSocket = false;
    let activeServerWs = null;
    await reconTab.routeWebSocket("**/ws/v1/admin/p507", (ws) => {
      if (blockSocket) {
        ws.close({ code: 1006, reason: "Drop" });
        return;
      }
      const server = ws.connectToServer();
      activeServerWs = ws;
      server.onMessage((msg) => ws.send(msg));
    });
    await reconTab.goto(`${origin}/admin?tab=viewer&evidence=1&obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
    await reconTab.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });
    await reconTab.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await reconTab.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null && window.__P507_M5__?.webPose, null, { timeout: 30000 });
    const rp0 = await reconTab.evaluate(() => window.__P507_M5__.webPose);
    await reconTab.getByRole("button", { name: "Tiến", exact: true }).click();
    await reconTab.waitForFunction((px) => Math.abs(window.__P507_M5__.webPose.x - px) > 0.01, rp0.x);
    const reconPoseBefore = await reconTab.evaluate(() => window.__P507_M5__.webPose);

    blockSocket = true;
    activeServerWs.close({ code: 1006, reason: "Network lost" });
    await reconTab.getByTestId("ws-stale-banner").filter({ hasText: "Mất kết nối" }).waitFor();
    await capture(reconTab, "04-admin-viewer-desktop-stale.png", "Trạng thái mất kết nối kênh Admin (STALE) tách biệt với chờ xác minh");

    // Write while reconTab is disconnected
    await tab1.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("RECOVERED_AFTER_RECONNECT_V3");
    await tab1.getByTestId("save-room-schedule").click();

    blockSocket = false;
    await reconTab.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 15000 });
    await reconTab.getByTestId("viewer-room-activity").filter({ hasText: "RECOVERED_AFTER_RECONNECT_V3" }).waitFor();
    assert.deepEqual(await reconTab.evaluate(() => window.__P507_M5__.webPose), reconPoseBefore);
    assert.equal(await reconTab.getByTestId("inspector-logical-id").innerText(), "P507-AC-01");
    await reconTab.close();

    return { firstOutcome, requests: count, lateResponseDiscarded: true, reconnectRecovered: true };
  });

  // Check 6: Keyboard, focus restoration on panel close (Desktop & Narrow 390x844), axe-core a11y, screenshots
  await runCheck("Keyboard & focus restoration on panel close (Desktop 1440x900 & Narrow 390x844) + a11y", async () => {
    // Desktop: Escape closes inspector and returns focus to selected row button
    const targetRow = tab2.locator('[data-object-key="P507-AC-01"]');
    await targetRow.focus();
    await tab2.keyboard.press("Enter");
    await tab2.getByTestId("close-inspector-btn").focus();
    await tab2.keyboard.press("Enter");
    await tab2.waitForFunction(() => document.activeElement?.getAttribute("data-object-key") === "P507-AC-01");
    // Re-open inspector via selecting row again, then test Escape inside panel
    await tab2.keyboard.press("Enter");
    await tab2.getByTestId("close-inspector-btn").waitFor();
    await tab2.getByTestId("close-inspector-btn").focus();
    await tab2.keyboard.press("Escape");
    await tab2.waitForFunction(() => document.activeElement?.getAttribute("data-object-key") === "P507-AC-01");
    await tab2.keyboard.press("Enter");

    // Axe accessibility audit on desktop Shared Viewer in Admin
    await tab2.evaluate(axe.source);
    const axeResult = await tab2.evaluate(async () => await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    }));
    const severe = axeResult.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    assert.equal(severe.length, 0, `Serious/critical axe violations: ${JSON.stringify(severe)}`);
    report.a11y.push({ route: "/admin?tab=viewer (1440x900)", violations: axeResult.violations.map(({ id, impact }) => ({ id, impact })), totalViolations: axeResult.violations.length, seriousOrCritical: severe.length });

    // Narrow 390x844 viewport in a mobile context
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    // Copy session cookies from adminCtx
    await mobCtx.addCookies(await adminCtx.cookies());
    const mob = await mobCtx.newPage();
    mob.setDefaultTimeout(25000);
    attachListeners(mob, "admin-mobile-390");
    await mob.goto(`${origin}/admin?tab=viewer&obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
    await mob.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });
    await mob.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await assertNoHorizontalOverflow(mob, "admin-viewer-mobile-inspector-390");

    await mob.getByTestId("back-to-list-btn").waitFor();
    await mob.getByTestId("mobile-inspector-object-name").filter({ hasText: "Điều hòa chính P507" }).waitFor();
    await mob.getByTestId("back-to-list-btn").scrollIntoViewIfNeeded();
    await capture(mob, "05-admin-viewer-mobile-390-inspector.png", "Admin Shared Viewer 390x844 (mở chi tiết với tên & Quay lại danh sách)");

    await mob.getByTestId("back-to-list-btn").tap();
    await mob.waitForFunction(() => document.activeElement?.getAttribute("data-object-key") === "P507-AC-01");
    await assertNoHorizontalOverflow(mob, "admin-viewer-mobile-list-390");
    await capture(mob, "06-admin-viewer-mobile-390-list.png", "Admin Shared Viewer 390x844 (trả tiêu điểm về hàng vừa chọn)");
    await mobCtx.close();

    return { desktopFocusRestored: true, mobileFocusRestored: true, axeViolations: axeResult.violations.length };
  });

  // Check 7: Session expiry/logout clears private data + Guest isolation
  await runCheck("Session expiry & logout wipe private data; Guest /visit/p507 stays completely isolated", async () => {
    // Logout in Tab 1 revokes server session -> Tab 2's WS /ws/v1/admin/p507 & session check detect 401 and wipe private data automatically
    await withExpectedHttpErrors(
      (path, status) => (path === "/api/v1/admin/p507" || path === "/api/v1/admin/session") && status === 401,
      async () => {
        await tab1.getByRole("button", { name: "Đăng xuất" }).first().click();
        await tab1.getByTestId("admin-login-submit").waitFor();
        await tab2.getByTestId("admin-login-submit").waitFor({ timeout: 15000 });
      },
    );
    await tab2.getByTestId("admin-session-ended-notice").waitFor();
    assert.equal(await tab2.getByTestId("digital-twin-panel").count(), 0);
    assert.doesNotMatch(await tab2.locator("body").innerText(), /RECOVERED_AFTER_RECONNECT_V3|Cảm biến CO2 tường Bắc/);

    // Verify Guest /visit/p507 sees zero Admin private data and unauthenticated /api/v1/admin/p507 returns 401
    const guestCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const guestPage = await guestCtx.newPage();
    guestPage.setDefaultTimeout(25000);
    attachListeners(guestPage, "guest-isolation");
    await withExpectedHttpErrors(
      (path, status) => path === "/api/v1/visitor/product/sessions/current" && status === 401,
      async () => {
        await guestPage.goto(`${origin}/visit/p507?obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
        await guestPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });
      },
    );

    const guestBody = await guestPage.locator("body").innerText();
    assert.doesNotMatch(guestBody, /RECOVERED_AFTER_RECONNECT_V3|Hội thảo M3 P507|Điều hòa chính P507|Cảm biến CO2 tường Bắc/);
    const unauthAdminStatus = await guestCtx.request.get(`${origin}/api/v1/admin/p507`);
    assert.equal(unauthAdminStatus.status(), 401);
    const pubStates = await (await guestCtx.request.get(`${origin}/api/v1/rooms/${pkg.room.id}/states`)).json();
    assert.equal(pubStates.data.length, 0);
    await guestCtx.close();

    return { sessionWiped: true, guestIsolated: true, unauthAdminStatus: 401 };
  });

  const interactions = JSON.parse(execFileSync(python, ["-c", `
import json, psycopg
with psycopg.connect(${JSON.stringify(targetDbUrl.replace("postgresql+psycopg://", "postgresql://"))}) as conn:
    rows = conn.execute("""SELECT event_type, catalog_object_id::text FROM visitor_events
        WHERE schema_version=2 AND event_type IN ('object_select','info_open','info_close')
        ORDER BY ordinal""").fetchall()
    print(json.dumps(rows))
`], { cwd: root, env: baseEnv, encoding: "utf8" }));
  assert.deepEqual(interactions, [
    ["object_select", acUuid], ["info_open", acUuid], ["info_close", acUuid],
    ["object_select", tvUuid], ["info_open", tvUuid], ["info_close", tvUuid],
    ["info_open", tvUuid], ["info_close", tvUuid],
  ]);
  report.productEvents = interactions;
  report.adminVisitorWrites = adminWrites.length;
  assert.deepEqual(adminWrites, []);
  assert.deepEqual(report.unexpectedFailedResponses, [], `Unexpected HTTP failures: ${JSON.stringify(report.unexpectedFailedResponses)}`);
  assert.deepEqual(report.pageErrors, [], `Unexpected page errors: ${JSON.stringify(report.pageErrors)}`);
  assert.deepEqual(report.consoleErrors, [], `Unexpected console errors: ${JSON.stringify(report.consoleErrors)}`);
  report.status = "PASS";
} finally {
  await browser?.close();
  if (apiProc && apiProc.exitCode === null) apiProc.kill();
  if (viteProc && viteProc.exitCode === null) viteProc.kill();
  if (pgStarted) {
    try {
      execFileSync(pgCtlBin, ["-D", pgClusterDir, "-m", "fast", "-w", "stop"], { cwd: root, env: baseEnv, stdio: "ignore" });
      await copyFile(pgLogFile, resolve(out, "postgres.log"));
    } catch (error) {
      throw new Error("Could not stop or archive disposable cluster " + clusterId, { cause: error });
    }
  }
  if (existsSync(pgOwnerMarker)) {
    const marker = JSON.parse(await readFile(pgOwnerMarker, "utf8"));
    assert.deepEqual(marker, { owner: "admin-viewer-real-e2e", clusterId, dbName, pid: process.pid });
    await rm(pgClusterDir, { recursive: true, maxRetries: 3 });
  }
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: report.checks.length, screenshots: report.screenshots.length }, null, 2));
}
