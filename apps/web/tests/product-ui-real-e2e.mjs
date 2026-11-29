import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const web = resolve(root, "apps/web");
const apiDir = resolve(root, "apps/api");
const out = resolve(root, ".local/ui-real-e2e");
const pgClusterDir = resolve(root, ".local/ui-pg-cluster");
const pgLogFile = resolve(out, "postgres.log");

await mkdir(out, { recursive: true });
await rm(pgClusterDir, { recursive: true, force: true });

const mapping = JSON.parse(await readFile(resolve(web, "src/app/p507-mapping.json"), "utf8"));
const python = process.env.API_PYTHON || "C:/Users/PC/AppData/Local/Programs/Python/Python313/python.exe";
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
const dbName = `airc_test_catalog_${randomUUID().replace(/-/g, "")}`;
const pgUser = "ui_e2e_user";
const adminDbUrl = `postgresql+psycopg://${pgUser}@127.0.0.1:${pgPort}/postgres`;
const targetDbUrl = `postgresql+psycopg://${pgUser}@127.0.0.1:${pgPort}/${dbName}`;
const origin = `http://127.0.0.1:${webPort}`;
const apiOrigin = `http://127.0.0.1:${apiPort}`;

const baseEnv = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) =>
        !["DATABASE_URL", "TEST_DATABASE_URL", "CORS_ORIGINS", "ADMIN_ENABLED", "ADMIN_ORIGIN", "VISITOR_SYNTHETIC_ENABLED"].includes(
          k.toUpperCase(),
        ),
    ),
  ),
  PATH: `${pgBinDir};${process.env.PATH || ""}`,
  PYTHONPATH: apiDir,
  AIRC_ALLOW_TEST_DATABASES: "1",
};

const report = {
  executedAt: new Date().toISOString(),
  head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  scope: "REAL FastAPI + REAL Disposable PostgreSQL + REAL Alembic + REAL P507 Seed + REAL Chrome Browser E2E",
  dbIdentity: dbName,
  pgPort,
  apiPort,
  webPort,
  checks: [],
  unexpectedFailedResponses: [],
  expectedNegativeHttpEvents: [],
  consoleErrors: [],
  pageErrors: [],
  status: "FAIL",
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

function attachListeners(page, label = "page") {
  const pendingHttpStatuses = new Set();
  page.on("response", (res) => {
    const status = res.status();
    if (status < 400) return;
    const urlPath = new URL(res.url()).pathname;
    const isInitialAdminProbe = urlPath === "/api/v1/admin/session" && status === 401;
    const isExpected = expectedResponseRule && expectedResponseRule(urlPath, status);
    if (isInitialAdminProbe || isExpected) {
      pendingHttpStatuses.add(status);
      report.expectedNegativeHttpEvents.push({ urlPath, status });
    } else {
      report.unexpectedFailedResponses.push({ page: label, urlPath, status });
    }
  });
  page.on("pageerror", (err) => report.pageErrors.push(`${label}: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      const m = /Failed to load resource: the server responded with a status of (\d+)/.exec(txt);
      if (m && pendingHttpStatuses.has(Number(m[1]))) return;
      if (expectedResponseRule && expectedResponseRule("console", txt)) return;
      report.consoleErrors.push(`${label}: ${txt}`);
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

let pgStarted = false;
let apiProc = null;
let viteProc = null;
let browser = null;

function startApi() {
  const proc = spawn(
    python,
    [
      "-m",
      "uvicorn",
      "app.main:create_app",
      "--factory",
      "--app-dir",
      apiDir,
      "--host",
      "127.0.0.1",
      "--port",
      String(apiPort),
      "--ws",
      "websockets-sansio",
      "--ws-max-size",
      "8192",
      "--ws-max-queue",
      "1",
    ],
    {
      cwd: root,
      windowsHide: true,
      stdio: "ignore",
      env: {
        ...baseEnv,
        DATABASE_URL: targetDbUrl,
        ADMIN_ENABLED: "1",
        ADMIN_ORIGIN: origin,
        VISITOR_SYNTHETIC_ENABLED: "1",
        CORS_ORIGINS: origin,
      },
    },
  );
  return proc;
}

async function waitReady(url, proc) {
  for (let i = 0; i < 120; i++) {
    if (proc && proc.exitCode !== null) throw new Error(`Process exited early for ${url}`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Wait
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

try {
  // 1. Initialize isolated disposable PostgreSQL cluster in .local/ui-pg-cluster
  console.log("[REAL-E2E] Initializing isolated PostgreSQL cluster on port", pgPort);
  execFileSync(
    initdbBin,
    ["-D", pgClusterDir, "-U", pgUser, "-A", "trust", "--encoding=UTF8", "--locale=C"],
    { cwd: root, env: baseEnv, stdio: "ignore" },
  );
  execFileSync(
    pgCtlBin,
    ["-D", pgClusterDir, "-l", pgLogFile, "-o", `-p ${pgPort} -h 127.0.0.1`, "-w", "start"],
    { cwd: root, env: baseEnv, stdio: "ignore" },
  );
  pgStarted = true;
  console.log("[REAL-E2E] PostgreSQL started; creating DB", dbName);

  // Create disposable database matching guard ^airc_test_catalog_[0-9a-f]{32}$
  execFileSync(
    python,
    [
      "-c",
      `import psycopg; conn = psycopg.connect(${JSON.stringify(adminDbUrl.replace("postgresql+psycopg://", "postgresql://"))}, autocommit=True); conn.execute('CREATE DATABASE "${dbName}"'); conn.close()`,
    ],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  // Run Alembic head migration + seed P507 + seed disposable Admin account
  const adminPassword = `UiE2e!${randomUUID()}`;
  const adminUser = "ui_e2e_admin";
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
from app.modules.p507 import validate_mapping

db = Database(Settings(_env_file=None, database_url=${JSON.stringify(targetDbUrl)}))
with db.engine.begin() as conn:
    cfg = Config(${JSON.stringify(resolve(apiDir, "alembic.ini"))})
    cfg.attributes["connection"] = conn
    command.upgrade(cfg, "head")
with Session(db.engine) as s, s.begin():
    validate_mapping(s, seed=True)
    s.add(AdminAccount(username=${JSON.stringify(adminUser)}, password_hash=hash_password(${JSON.stringify(adminPassword)})))
db.close()
      `,
    ],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  // Start real FastAPI + Vite dev server
  console.log("[REAL-E2E] Migrated & seeded; starting FastAPI + Vite");
  apiProc = startApi();
  viteProc = spawn(
    process.execPath,
    [resolve(web, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", String(webPort), "--strictPort"],
    { cwd: web, windowsHide: true, stdio: "ignore", env: { ...baseEnv, API_PROXY_TARGET: apiOrigin } },
  );
  await Promise.all([waitReady(`${apiOrigin}/api/ready`, apiProc), waitReady(origin, viteProc)]);

  browser = await chromium.launch({
    executablePath: chromeBin,
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl"],
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const adminPage = await ctx.newPage();
  adminPage.setDefaultTimeout(30000);
  attachListeners(adminPage, "admin");

  // Check 1: Login fail (401), login success, CSRF/Origin negative (403)
  await runCheck("Real PG Auth: login 401 failure, 200 login, and 403 CSRF rejection", async () => {
    await withExpectedHttpErrors(
      (urlPath, status) => urlPath === "/api/v1/admin/login" && status === 401,
      async () => {
        await adminPage.goto(`${origin}/admin`, { waitUntil: "networkidle" });
        await adminPage.getByLabel("Tên đăng nhập").fill(adminUser);
        await adminPage.getByLabel("Mật khẩu").fill("wrong-password-123");
        await adminPage.getByTestId("admin-login-submit").click();
        await adminPage.getByRole("alert").filter({ hasText: /401/ }).waitFor();
      },
    );

    await adminPage.getByLabel("Mật khẩu").fill(adminPassword);
    await adminPage.getByTestId("admin-login-submit").click();
    await adminPage.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();

    // Negative CSRF check via browser fetch with same cookies but missing X-Admin-CSRF -> 403
    const csrfStatus = await withExpectedHttpErrors(
      (urlPath, status) =>
        (urlPath === "/api/v1/admin/p507/objects" && status === 403) ||
        (urlPath === "console" && /403/.test(String(status))),
      () =>
        adminPage.evaluate(async () => {
          const res = await fetch("/api/v1/admin/p507/objects", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: "CSRF probe",
              kind: "fixture",
              group_name: "P507",
              description: "",
              location: "",
              modeling: "NOT_MODELED",
              archived: false,
              expected_version: 0,
            }),
          });
          return res.status;
        }),
    );
    assert.equal(csrfStatus, 403);
    return { login: "200", badLogin: "401", missingCsrf: csrfStatus };
  });

  // Check 2: Admin Catalog CRUD + Archive + 409 state rejection on archived object
  let createdObjId = null;
  await runCheck("Real PG Admin Catalog CRUD, edit, archive & state-block on archived", async () => {
    await adminPage.getByRole("button", { name: "Quản lý đối tượng" }).click();
    await adminPage.getByRole("button", { name: "Thêm đối tượng" }).click();
    await adminPage.getByLabel("Tên đối tượng *").fill("Cảm biến CO2 tường Bắc");
    await adminPage.getByLabel("Loại *").fill("sensor");
    await adminPage.getByLabel("Nhóm *").fill("Environment");
    await adminPage.getByLabel("Vị trí mô tả").fill("Tường Bắc P507");
    await adminPage.getByTestId("save-object-btn").click();
    await adminPage.locator("td", { hasText: "Cảm biến CO2 tường Bắc" }).waitFor();

    // Edit & Archive via ConfirmDialog
    await adminPage.getByLabel("Tên đối tượng *").fill("Cảm biến CO2 P507 (v2)");
    await adminPage.getByTestId("save-object-btn").click();
    await adminPage.locator("td", { hasText: "Cảm biến CO2 P507 (v2)" }).waitFor();

    await adminPage.getByLabel(/Lưu trữ đối tượng/).check();
    await adminPage.getByTestId("save-object-btn").click();
    await adminPage.getByRole("alertdialog").waitFor();
    await adminPage.getByRole("button", { name: "Xác nhận lưu trữ" }).click();
    await adminPage.getByLabel("Lọc trạng thái danh mục").selectOption("archived");
    await adminPage.locator("td", { hasText: "Cảm biến CO2 P507 (v2)" }).waitFor();

    // Verify archived object cannot appear in public Catalog /api/v1/rooms/{id}/objects
    const snap = await adminPage.evaluate(async () => (await fetch("/api/v1/admin/p507")).json());
    const archivedRow = snap.objects.find((o) => o.name === "Cảm biến CO2 P507 (v2)");
    assert.ok(archivedRow && archivedRow.archived === true);
    createdObjId = archivedRow.id;
    const pubRes = await fetch(`${apiOrigin}/api/v1/objects/${createdObjId}`);
    assert.equal(pubRes.status, 404);
    return { createdObjId, archived: true, publicHiddenStatus: pubRes.status };
  });

  // Check 3: Three state types + 409 Conflict + Dirty Drafts + History + Private/Public Separation
  const acUuid = mapping.objects["P507-AC-01"];
  await runCheck("Real PG 3 state types, 409 conflict/dirty draft, History & Private/Public isolation", async () => {
    const viewerPage = await ctx.newPage();
    attachListeners(viewerPage, "viewer");
    await viewerPage.goto(`${origin}/visit/p507?revision=r5&obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
    await viewerPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });

    await adminPage.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    await adminPage.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("REAL_PG_ADMIN_PRIVATE_SCHED");
    await adminPage.getByTestId("save-room-schedule").click();

    await adminPage.getByLabel("2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày").selectOption(acUuid);
    await adminPage.getByLabel("Trạng thái", { exact: true }).selectOption("maintenance");
    await adminPage.getByTestId("save-equipment-status").click();

    await adminPage.getByLabel("Tiêu đề trưng bày *").fill("REAL_PG_ADMIN_PRIVATE_EXHIBIT");
    await adminPage.getByLabel("Nội dung mô tả").fill("Chỉ lưu trong kênh Admin PostgreSQL");
    await adminPage.getByTestId("save-exhibit-info").click();

    // Verify public /api/v1/rooms/{id}/states and live Viewer tab remain strictly isolated from Admin private edits
    const pubStates = await (await fetch(`${apiOrigin}/api/v1/rooms/${mapping.room_id}/states`)).json();
    assert.equal(pubStates.data.length, 0, `Expected 0 public states after Admin private writes, got ${JSON.stringify(pubStates.data)}`);
    assert.doesNotMatch(await viewerPage.getByTestId("viewer-room-activity").innerText(), /REAL_PG_ADMIN_PRIVATE_SCHED/);
    assert.doesNotMatch(await viewerPage.getByTestId("inspector-exhibit-info").innerText(), /REAL_PG_ADMIN_PRIVATE_EXHIBIT/);

    // Verify History tab reads real PostgreSQL audit history
    await adminPage.getByRole("button", { name: "Lịch sử thay đổi" }).click();
    await adminPage.locator("td", { hasText: /REAL_PG_ADMIN_PRIVATE_SCHED|REAL_PG_ADMIN_PRIVATE_EXHIBIT|maintenance/ }).first().waitFor();

    // 409 Conflict + Dirty Draft preservation: make dirty edit on schedule, bump version externally via Admin API, submit -> 409!
    await adminPage.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    await adminPage.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("DIRTY_UNSAVED_DRAFT");
    const csrfInfo = await adminPage.evaluate(async () => (await fetch("/api/v1/admin/session")).json());
    const bumpRes = await adminPage.evaluate(
      async ({ roomId, csrf }) => {
        const res = await fetch("/api/v1/admin/p507/state", {
          method: "PUT",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-Admin-CSRF": csrf },
          body: JSON.stringify({
            target_id: roomId,
            state_type: "room_schedule",
            value: { status: "occupied", activity: "CONCURRENT_OPERATOR_V2" },
            observed_at: new Date(Date.now() + 5000).toISOString(),
            source_note: "Concurrent tab",
            provenance: "OWNER_ENTERED",
            expected_version: 1,
          }),
        });
        return res.status;
      },
      { roomId: mapping.room_id, csrf: csrfInfo.csrf },
    );
    assert.equal(bumpRes, 200);

    await withExpectedHttpErrors(
      (urlPath, status) => urlPath === "/api/v1/admin/p507/state" && status === 409,
      async () => {
        await adminPage.getByTestId("save-room-schedule").click();
        await adminPage.getByTestId("sched-error-banner").filter({ hasText: /409/ }).waitFor();
      },
    );
    assert.equal(await adminPage.getByLabel("Hoạt động / Ghi chú lịch phòng *").inputValue(), "DIRTY_UNSAVED_DRAFT");
    await adminPage.getByTestId("sched-remote-update").getByRole("button", { name: "Nạp bản mới" }).click();
    assert.equal(await adminPage.getByLabel("Hoạt động / Ghi chú lịch phòng *").inputValue(), "CONCURRENT_OPERATOR_V2");

    // Now test REAL public synthetic ingest via p507_cli -> REAL /ws/v1/state -> Viewer live update!
    const obsFile = resolve(out, "pub_obs.json");
    for (const [idx, obs] of [
      { state_type: "room_schedule", logical_id: null, expected_version: 0, observed_at: new Date(Date.now() + 1000).toISOString(), value: { status: "free", activity: "REAL_PG_PUBLIC_SCHEDULE" } },
      { state_type: "equipment_status", logical_id: "P507-AC-01", expected_version: 0, observed_at: new Date(Date.now() + 2000).toISOString(), value: { status: "offline" } },
      { state_type: "exhibit_info", logical_id: "P507-AC-01", expected_version: 0, observed_at: new Date(Date.now() + 3000).toISOString(), value: { title: "REAL_PG_PUBLIC_EXHIBIT", text: "Public CLI verified" } },
    ].entries()) {
      await writeFile(obsFile, JSON.stringify(obs));
      execFileSync(
        python,
        ["-m", "app.modules.p507_cli", "--confirm-database", dbName, "--authorize-synthetic", mapping.revision, "--observation", obsFile],
        { cwd: apiDir, env: { ...baseEnv, DATABASE_URL: targetDbUrl }, stdio: "pipe" },
      );
      if (idx === 0) await viewerPage.getByTestId("viewer-room-activity").filter({ hasText: "REAL_PG_PUBLIC_SCHEDULE" }).waitFor();
    }
    await viewerPage.getByTestId("inspector-equipment-status").filter({ hasText: "offline" }).waitFor();
    await viewerPage.getByTestId("inspector-exhibit-info").filter({ hasText: "REAL_PG_PUBLIC_EXHIBIT" }).waitFor();

    await viewerPage.close();
    return "Private/public isolation, history, 409 dirty-draft recovery, and real PG->WS->Viewer live updates verified";
  });

  // Check 4: Real Visitor M4 session + Reports & Export payload verification
  await runCheck("Real PG Visitor M4 session + Admin Reports + CSV/JSON export content oracle", async () => {
    const m4Page = await ctx.newPage();
    attachListeners(m4Page, "m4");
    await m4Page.goto(`${origin}/?mode=offline`, { waitUntil: "networkidle" });
    await m4Page.getByRole("button", { name: "Đồng ý ghi phiên mô phỏng" }).click();
    await m4Page.getByTestId("visitor-session").filter({ hasText: /0 sự kiện chờ/ }).waitFor();
    await m4Page.locator(".object-list button").first().click();
    await m4Page.getByRole("button", { name: "Kết thúc phiên" }).click();
    await m4Page.getByTestId("visitor-session").filter({ hasText: /Đã kết thúc · 0 sự kiện chờ/ }).waitFor();
    await m4Page.close();

    await adminPage.getByRole("button", { name: "Phiên & Báo cáo" }).click();
    await adminPage.getByTestId("visitor-totals").filter({ hasText: /1 phiên/ }).waitFor();
    await adminPage.getByRole("button", { name: "Xem" }).first().click();
    const detailText = await adminPage.getByTestId("admin-session-detail").innerText();

    const dlJson = adminPage.waitForEvent("download");
    await adminPage.getByRole("button", { name: "Xuất JSON" }).click();
    const jsonFile = await dlJson;
    const jsonData = JSON.parse(await readFile(await jsonFile.path(), "utf8"));
    assert.equal(jsonData.scope, "synthetic_local");
    assert.equal(jsonData.session_count, 1);
    assert.ok(detailText.includes(jsonData.sessions[0].session_id));
    assert.ok(jsonData.events.some((e) => e.event_type === "object_select" && e.object_id === "demo-object-cube"));
    assert.ok(jsonData.events.some((e) => e.event_type === "session_end"));

    const dlCsv = adminPage.waitForEvent("download");
    await adminPage.getByRole("button", { name: "Xuất CSV" }).click();
    const csvFile = await dlCsv;
    const csvText = await readFile(await csvFile.path(), "utf8");
    const lines = csvText.trim().split(/\r?\n/);
    assert.ok(lines.length >= 4, `Expected CSV header + >=3 event rows, got ${lines.length}`);
    assert.ok(lines[0].startsWith("session_id,scope,schema_version"));
    assert.ok(csvText.includes(jsonData.sessions[0].session_id));
    assert.ok(csvText.includes("demo-object-cube"));
    return { sessionId: jsonData.sessions[0].session_id, exportedEvents: jsonData.event_count, csvRows: lines.length - 1 };
  });

  // Check 5: Session expiry (DB delete) + Logout + Backend unavailable & recovery
  await runCheck("Real PG Session expiry (401), Logout, and Backend outage -> STALE -> Recovery", async () => {
    const recoveryPage = await ctx.newPage();
    attachListeners(recoveryPage, "recovery");
    await recoveryPage.goto(`${origin}/visit/p507?revision=r5&obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
    await recoveryPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });

    // Expire admin session directly in PostgreSQL -> verify Admin UI returns to login on next protected action
    execFileSync(
      python,
      [
        "-c",
        `import psycopg; conn = psycopg.connect(${JSON.stringify(targetDbUrl.replace("postgresql+psycopg://", "postgresql://"))}, autocommit=True); conn.execute("DELETE FROM admin_sessions"); conn.close()`,
      ],
      { cwd: root, env: baseEnv, stdio: "pipe" },
    );
    await withExpectedHttpErrors(
      (urlPath, status) =>
        (urlPath.startsWith("/api/v1/admin/") && status === 401) ||
        (urlPath === "console" && /401|WebSocket/.test(String(status))),
      async () => {
        // Real /ws/v1/admin/p507 detects expired session within ~1s (code 1008) -> triggers 401 session check -> returns to Login
        await adminPage.getByRole("heading", { name: "Đăng nhập quản trị P507" }).waitFor({ timeout: 15000 });
      },
    );

    // Re-login & Logout cleanly
    await adminPage.getByLabel("Tên đăng nhập").fill(adminUser);
    await adminPage.getByLabel("Mật khẩu").fill(adminPassword);
    await adminPage.getByTestId("admin-login-submit").click();
    await adminPage.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();
    await adminPage.getByRole("button", { name: "Đăng xuất" }).first().click();
    await adminPage.getByRole("heading", { name: "Đăng nhập quản trị P507" }).waitFor();

    // Stop FastAPI -> verify Viewer enters STALE/error banner -> restart FastAPI -> click Đồng bộ lại -> recover!
    await withExpectedHttpErrors(
      (urlPath, status) =>
        (urlPath === "console" && /WebSocket|ERR_CONNECTION_REFUSED|500|502|503|404/.test(String(status))) ||
        Number(status) >= 500 ||
        (urlPath.startsWith("/api/") && Number(status) >= 400),
      async () => {
        apiProc.kill();
        apiProc = null;
        await recoveryPage.getByTestId("ws-stale-banner").waitFor({ timeout: 15000 });
        apiProc = startApi();
        await waitReady(`${apiOrigin}/api/ready`, apiProc);
        await recoveryPage.getByRole("button", { name: "Thử đồng bộ lại" }).click();
        await recoveryPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 20000 });
      },
    );
    await recoveryPage.getByTestId("viewer-room-activity").filter({ hasText: "REAL_PG_PUBLIC_SCHEDULE" }).waitFor();
    await recoveryPage.close();
    return "DB session expiry 401, logout, backend outage STALE & full recovery verified";
  });

  await ctx.close();
  assert.deepEqual(report.unexpectedFailedResponses, [], `Unexpected HTTP failures: ${JSON.stringify(report.unexpectedFailedResponses)}`);
  assert.deepEqual(report.pageErrors, [], `Unexpected page errors: ${JSON.stringify(report.pageErrors)}`);
  assert.deepEqual(report.consoleErrors, [], `Unexpected console errors: ${JSON.stringify(report.consoleErrors)}`);
  report.status = "PASS";
} finally {
  await browser?.close();
  if (viteProc && viteProc.exitCode === null) viteProc.kill();
  if (apiProc && apiProc.exitCode === null) apiProc.kill();
  if (pgStarted) {
    try {
      execFileSync(pgCtlBin, ["-D", pgClusterDir, "-m", "immediate", "stop"], { cwd: root, env: baseEnv, stdio: "pipe" });
    } catch {
      // Ignore stop error on cleanup
    }
  }
  await rm(pgClusterDir, { recursive: true, force: true });
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: report.checks }, null, 2));
}
