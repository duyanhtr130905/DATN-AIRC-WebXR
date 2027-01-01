import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { promisify } from "node:util";
import { execFile, execFileSync, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { closeSync, existsSync, openSync } from "node:fs";
import { once } from "node:events";
import { copyFile, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const web = resolve(root, "apps/web");
const apiDir = resolve(root, "apps/api");
const out = resolve(root, process.env.PRODUCT_UI_REAL_OUT || ".local/ui-real-e2e");
const clusterId = randomUUID().replace(/-/g, "");
const pgRoot = resolve(await realpath(tmpdir()), "airc-ui-pg-clusters");
const pgClusterDir = resolve(pgRoot, `cluster-${clusterId}`);
const pgOwnerMarker = resolve(pgClusterDir, ".ui-e2e-owner.json");
const pgLogFile = resolve(pgRoot, `postgres-${clusterId.slice(0, 8)}.log`);

await mkdir(out, { recursive: true });
await mkdir(pgRoot, { recursive: true });

const pkg = JSON.parse(await readFile(resolve(root, "docs/m6/p507-r5-room-package.json"), "utf8"));
const r5Mapping = JSON.parse(await readFile(resolve(web, "src/app/p507-r5-mapping.json"), "utf8"));
const r5Bundle = resolve(root, ".local/p507-r5/served");
assert.ok(existsSync(resolve(r5Bundle, "P507_R5_PROPOSAL.glb")), `R5 GLB bundle required at ${r5Bundle}`);

const python =
  process.env.API_PYTHON ||
  ["D:/Code/DATN/.local/api-venv/Scripts/python.exe", "C:/Users/PC/AppData/Local/Programs/Python/Python313/python.exe"].find(existsSync) ||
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
const preview = process.argv.includes("--preview");
const productVisitor = process.argv.includes("--product-visitor");
const productSubmissions = process.argv.includes("--product-submissions");
const productReports = process.argv.includes("--product-reports");
const agents = process.argv.includes("--agents");
const reportWebGL = process.argv.includes("--report-webgl");
if (reportWebGL) assert.ok(agents, "--report-webgl requires --agents");
if (agents) assert.ok(productVisitor && productReports && !preview,
  "--agents requires Vite dev, --product-visitor and --product-reports");
const roomViewer = process.argv.includes("--room-viewer");
const fixtureRoot = resolve(out, `room-packages-${clusterId}`);
const fixtureSource = process.env.AIRC_ROOM_TEST_BUNDLE;
if (roomViewer) {
  assert.ok(productVisitor && productReports && fixtureSource,
    "--room-viewer requires --product-visitor --product-reports and AIRC_ROOM_TEST_BUNDLE");
}
const axeSource = await readFile(resolve(web, "node_modules/axe-core/axe.min.js"), "utf8");
const nativeRenderer = process.argv.includes("--native");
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
  testScriptSha256: createHash("sha256").update(await readFile(fileURLToPath(import.meta.url))).digest("hex"),
  executedAt: new Date().toISOString(),
  head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  trackedChanges: Boolean(execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], {
    cwd: root, encoding: "utf8",
  }).trim()),
  scope: "REAL R5 Compact GLB + REAL FastAPI + REAL Unique Disposable PostgreSQL Cluster + REAL Alembic + REAL 150-ID R5 Onboarding + REAL Chrome Browser E2E",
  boundaryNotes: {
    realE2E: "FastAPI, PostgreSQL 18, Alembic, p507_cli 150-ID R5 onboarding, WebSocket v2, R5 Compact GLB, Chrome desktop",
    emulatorsUsed: "None in this script (SwiftShader software GL only when headless without native GPU)",
    notTestedHere: "Physical Android AR (Issue #4) and physical VR HMD (Issue #5) remain NOT TESTED",
  },
  clusterId,
  pgClusterDir,
  dbIdentity: dbName,
  pgPort,
  apiPort,
  webPort,
  frontend: preview ? "vite-preview:p507-local" : "vite-dev",
  rendererMode: nativeRenderer ? "native-requested" : "swiftshader",
  checks: [],
  unexpectedFailedResponses: [],
  expectedNegativeHttpEvents: [],
  expectedConsoleDiagnostics: [],
  consoleErrors: [],
  pageErrors: [],
  apiProcesses: [],
  status: "FAIL",
};

async function auditPanel(page, selector) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async (element) => {
    const scan = await window.axe.run(element, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return {
      violations: scan.violations.map(({ id, impact }) => ({ id, impact })),
      incomplete: scan.incomplete.map(({ id, impact }) => ({ id, impact })),
    };
  }, selector);
  assert.deepEqual(results.violations.filter((item) => ["serious", "critical"].includes(item.impact)), []);
  return results;
}

let expectedResponseRule = null;
async function withExpectedHttpErrors(rule, fn) {
  expectedResponseRule = rule;
  try {
    return await fn();
  } finally {
    expectedResponseRule = null;
  }
}

const finishConsoleChecks = [];
function attachListeners(page, label = "page", expectedFixtureResponse) {
  const expectedResponses = [];
  const httpConsoleErrors = [];
  const pendingPackageContext = `${origin}/api/v1/room-contexts/${pkg.routing.slug}`;
  let contextActivated = false;
  const beforeActivation = new WeakSet();
  if (label === "twin-gates") page.on("request", req => {
    if (!contextActivated && req.method() === "GET" && req.url() === pendingPackageContext)
      beforeActivation.add(req);
  });
  let sawExpectedMissingContext = false;
  finishConsoleChecks.push(() => {
    for (const error of httpConsoleErrors) {
      const index = expectedResponses.findIndex(({ url, status }) =>
        url === error.url && status === error.status);
      if (index !== -1) expectedResponses.splice(index, 1);
      else if (error.expectedMissingContext && sawExpectedMissingContext) {
        // Chromium may log more than once for the same missing response on this tab.
        report.expectedConsoleDiagnostics.push({ page: label, url: error.url, status: 404 });
      } else report.consoleErrors.push(`${label}: ${error.message} (${error.url})`);
    }
  });
  page.on("response", (res) => {
    const status = res.status();
    if (status < 400) return;
    const urlPath = new URL(res.url()).pathname;
    const isInitialAdminProbe = urlPath === "/api/v1/admin/session" && status === 401;
    const isUnregisteredRoom = beforeActivation.has(res.request())
      && res.url() === pendingPackageContext && status === 404;
    if (isUnregisteredRoom) sawExpectedMissingContext = true;
    const isInitialVisitorProbe = urlPath === "/api/v1/visitor/product/sessions/current"
      && (status === 401 || status === 409);
    const isExpected = expectedResponseRule && expectedResponseRule(urlPath, status);
    if (isInitialAdminProbe || isUnregisteredRoom || isInitialVisitorProbe || isExpected
        || expectedFixtureResponse?.(res)) {
      expectedResponses.push({ url: res.url(), status });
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
      if (m) {
        // Chrome can emit the console error before Playwright delivers the response.
        const url = msg.location().url;
        const status = Number(m[1]);
        const expectedMissingContext = label === "twin-gates" && !contextActivated
          && url === pendingPackageContext && status === 404;
        httpConsoleErrors.push({ url, status, message: txt, expectedMissingContext });
        return;
      }
      if (expectedResponseRule && expectedResponseRule("console", txt)) return;
      report.consoleErrors.push(`${label}: ${txt} (${msg.location().url})`);
    }
  });
  return () => { contextActivated = true; };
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
  const evidence = { log: `fastapi-${clusterId}-${report.apiProcesses.length + 1}.log` };
  const log = openSync(resolve(out, evidence.log), "wx");
  try {
    const process = spawn(python, ["-u", "-c", `
import os
import sys
from pathlib import Path
from threading import Thread
import uvicorn

if ${roomViewer ? "True" : "False"}:
    from app.modules import room_packages
    room_packages.PACKAGE_BUNDLES = Path(${JSON.stringify(fixtureRoot)})

server = uvicorn.Server(uvicorn.Config(
    "app.main:create_app", factory=True, host="127.0.0.1", port=${apiPort},
    ws="websockets-sansio", ws_max_size=8192, ws_max_queue=1, access_log=False,
))
print(f"FastAPI worker={os.getpid()} parent={os.getppid()}", flush=True)

def stop_on_eof():
    sys.stdin.buffer.read()
    server.should_exit = True

Thread(target=stop_on_eof, daemon=True).start()
server.run()
print(f"FastAPI worker={os.getpid()} exited", flush=True)
`], {
      cwd: root,
      windowsHide: true,
      stdio: ["pipe", log, log],
      env: {
        ...baseEnv,
        DATABASE_URL: targetDbUrl,
        ADMIN_ENABLED: "1",
        AGENTS_ENABLED: agents ? "1" : "0",
        ADMIN_ORIGIN: origin,
        VISITOR_SYNTHETIC_ENABLED: "1",
        ROOM_PACKAGES_LOCAL_ENABLED: "1",
        PRODUCT_VISITOR_ENABLED: productVisitor ? "1" : "0",
        PRODUCT_QUESTIONS_ENABLED: productSubmissions ? "1" : "0",
        PRODUCT_FEEDBACK_ENABLED: productSubmissions ? "1" : "0",
        PRODUCT_REPORTS_ENABLED: productReports ? "1" : "0",
        PRODUCT_REPORTS_EXPORT_ENABLED: productReports ? "1" : "0",
        CORS_ORIGINS: origin,
      },
    });
    // Redirected Python venv launchers can have a different PID from the Uvicorn worker.
    // Both inherit this pipe, so EOF asks the worker itself to run its shutdown hooks.
    process.stdin.on("error", error => { evidence.controlError = error.code; });
    evidence.launcherPid = process.pid;
    process.once("exit", (code, signal) => { evidence.exit = { code, signal }; });
    process.once("error", error => { evidence.error = error.code; });
    report.apiProcesses.push(evidence);
    return process;
  } finally {
    closeSync(log);
  }
}

async function stopApi(process) {
  if (process.exitCode !== null || process.signalCode !== null) {
    throw new Error("FastAPI exited before shutdown was requested");
  }
  const abort = AbortSignal.timeout(30000);
  const exited = once(process, "exit", { signal: abort });
  process.stdin.end();
  assert.deepEqual(await exited, [0, null], "FastAPI launcher must exit cleanly after worker shutdown");
}

async function waitReady(url, proc) {
  const deadline = performance.now() + 30000;
  while (performance.now() < deadline) {
    if (proc && (proc.exitCode !== null || proc.signalCode !== null)) {
      throw new Error(`Process ${proc.pid} exited early for ${url}`);
    }
    try {
      const remaining = Math.max(1, Math.floor(deadline - performance.now()));
      const response = await fetch(url, {
        signal: AbortSignal.timeout(Math.min(1000, remaining)), cache: "no-store",
      });
      if (response.ok) return response;
    } catch {
      // Poll within the existing startup budget.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timeout waiting for ${url}`);
}

try {
  // 0. Verify R5 package registry before booting cluster
  execFileSync(
    python,
    ["tools/room_packages/registry.py", "--room", "docs/m6/p507-r5-room-package.json", r5Bundle],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  // 1. Initialize unique disposable PostgreSQL cluster with explicit ownership marker
  console.log("[REAL-E2E] Initializing unique PostgreSQL cluster", pgClusterDir, "on port", pgPort);
  execFileSync(
    initdbBin,
    ["-D", pgClusterDir, "-U", pgUser, "-A", "trust", "--encoding=UTF8", "--locale=C"],
    { cwd: root, env: baseEnv, stdio: "ignore" },
  );
  await writeFile(
    pgOwnerMarker,
    JSON.stringify({
      owner: "product-ui-real-e2e",
      clusterId,
      dbName,
      pid: process.pid,
      createdAt: new Date().toISOString(),
    }),
  );
  if (process.platform === "win32" && process.env.AIRC_TEST_PG_FOREGROUND === "1") {
    const fd = openSync(pgLogFile, "wx");
    let server;
    try {
      server = spawn(resolve(pgBinDir, "postgres.exe"),
        ["-D", pgClusterDir, "-h", "127.0.0.1", "-p", String(pgPort)],
        { cwd: root, env: baseEnv, windowsHide: true, stdio: ["ignore", fd, fd] });
      await once(server, "spawn");
    } finally {
      closeSync(fd);
    }
    const deadline = Date.now() + 15000;
    try {
      for (;;) {
        assert.equal(server.exitCode, null, "Temporary PostgreSQL exited during startup");
        assert.ok(Date.now() < deadline, "Temporary PostgreSQL startup timed out");
        const pid = await readFile(resolve(pgClusterDir, "postmaster.pid"), "utf8")
          .catch(error => { if (error.code === "ENOENT") return ""; throw error; });
        if (pid.trimEnd().endsWith("ready")) {
          assert.equal(Number(pid.split("\n")[0]), server.pid);
          break;
        }
        await new Promise(done => setTimeout(done, 100));
      }
    } catch (error) {
      if (server.exitCode === null) server.kill();
      throw error;
    }
  } else {
    execFileSync(pgCtlBin,
      ["-D", pgClusterDir, "-l", pgLogFile, "-o", `-p ${pgPort} -h 127.0.0.1`, "-w", "start"],
      { cwd: root, env: baseEnv, stdio: "ignore" });
  }
  pgStarted = true;

  execFileSync(
    python,
    [
      "-c",
      `
from pathlib import Path
import psycopg

with psycopg.connect(${JSON.stringify(adminDbUrl.replace("postgresql+psycopg://", "postgresql://"))}, autocommit=True) as conn:
    directory, user, database, host, port = conn.execute(
        "SELECT current_setting('data_directory'), current_user, current_database(), "
        "host(inet_server_addr()), inet_server_port()"
    ).fetchone()
    if (Path(directory).resolve() != Path(${JSON.stringify(pgClusterDir)}).resolve()
            or (user, database, host, port) != ('${pgUser}', 'postgres', '127.0.0.1', ${pgPort})):
        raise RuntimeError("Unexpected PostgreSQL cluster for Product E2E")
    conn.execute('CREATE DATABASE "${dbName}"')
      `,
    ],
    { cwd: root, env: baseEnv, stdio: "pipe" },
  );

  // Migrate to Alembic head + create AdminAccount (do NOT onboard R5 yet so we can test unseeded -> invalid_mapping -> ready!)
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

db = Database(Settings(_env_file=None, database_url=${JSON.stringify(targetDbUrl)}))
with db.engine.begin() as conn:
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

  if (preview) {
    const schema = execFileSync(python, ["-c", `
import json
from sqlalchemy import create_engine, inspect, text

with create_engine(${JSON.stringify(targetDbUrl)}).connect() as connection:
    inspector = inspect(connection)
    tables = {}
    for name in inspector.get_table_names():
        columns = inspector.get_columns(name)
        for column in columns:
            column["type"] = str(column["type"])
        tables[name] = {
            "columns": columns,
            "primary_key": inspector.get_pk_constraint(name),
            "foreign_keys": inspector.get_foreign_keys(name),
            "unique": inspector.get_unique_constraints(name),
            "checks": inspector.get_check_constraints(name),
            "indexes": inspector.get_indexes(name),
        }
    revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
    print(json.dumps({"alembic_revision": revision, "tables": tables}, indent=2))
`], { cwd: root, env: baseEnv, encoding: "utf8" });
    await writeFile(resolve(out, "postgres-schema.json"), schema);
    assert.ok(existsSync(resolve(web, "dist-p507-local/index.html")), "Run build:p507-local before preview E2E");
  }
  apiProc = startApi();
  viteProc = spawn(
    process.execPath,
    [
      resolve(web, "node_modules/vite/bin/vite.js"),
      ...(preview ? ["preview", "--mode", "p507-local", "--outDir", "dist-p507-local"] : []),
      "--host", "127.0.0.1", "--port", String(webPort), "--strictPort",
    ],
    { cwd: web, windowsHide: true, stdio: "ignore", env: { ...baseEnv, VITE_AIRC_AGENTS: agents ? "1" : "0", API_PROXY_TARGET: apiOrigin } },
  );
  await Promise.all([waitReady(`${apiOrigin}/api/ready`, apiProc), waitReady(origin, viteProc)]);

  browser = await chromium.launch({
    executablePath: chromeBin,
    headless: true,
    args: nativeRenderer
      ? ["--enable-webgl"]
      : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl"],
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });

  if (preview) {
    await runCheck("Built Home → Spaces → P507 and loopback host guard", async () => {
      const page = await ctx.newPage();
      attachListeners(page, "home-spaces");
      await page.goto(origin);
      await page.getByRole("main").waitFor();
      await page.screenshot({ path: resolve(out, "product-home.png") });
      await page.getByRole("link", { name: "Không gian", exact: true }).first().click();
      await page.waitForURL(origin + "/spaces");
      assert.ok(await page.locator('a[href="/visit/p507"]').count() > 0);
      await page.screenshot({ path: resolve(out, "product-spaces.png") });
      const deniedStatus = await new Promise((resolveStatus, reject) => {
        const probe = request(origin + "/p507-r5-assets/asset-manifest.json", {
          headers: { Host: "outside.invalid" },
        }, (res) => {
          res.resume();
          resolveStatus(res.statusCode);
        });
        probe.on("error", reject);
        probe.end();
      });
      assert.equal(deniedStatus, 403);
      await page.close();
      return { origin, deniedStatus };
    });
  }

  // Check 1: Unseeded -> Invalid R4-only 121-ID Mapping -> Authoritative R5 150-ID Onboarding -> Connected & Verified!
  await runCheck("Real PG Catalog gates: unseeded -> invalid 121-ID mapping -> verified 150-ID R5 onboarding", async () => {
    const twinPage = await ctx.newPage();
    const agentCatalogUrl = `${origin}/api/agents?room=P507`;
    let beforeOnboarding = true;
    const expectActiveContext = attachListeners(twinPage, "twin-gates", response =>
      agents && beforeOnboarding && response.request().method() === "GET"
        && response.url() === agentCatalogUrl && response.status() === 404);
    await twinPage.goto(`${origin}/visit/p507?obj=P507-COMPUTER-03`, { waitUntil: "domcontentloaded" });
    await twinPage.locator('[data-testid="sync-badge"][data-status="unseeded"]').waitFor({ timeout: 25000 });
    await twinPage.getByTestId("unseeded-mapping-badge").waitFor();
    assert.equal(await twinPage.getByTestId("inspector-mapping-badge").count(), 0);

    // Seed R4-only 121 IDs -> Viewer MUST reject as invalid_mapping (incomplete 121/150) and NEVER mark verified!
    execFileSync(
      python,
      [
        "-c",
        `
import sys
sys.path.insert(0, ${JSON.stringify(apiDir)})
from sqlalchemy.orm import Session
from app.core.config import Settings
from app.database.connection import Database
from app.modules.p507 import REVISION, validate_mapping

db = Database(Settings(_env_file=None, database_url=${JSON.stringify(targetDbUrl)}))
with Session(db.engine) as s, s.begin():
    validate_mapping(s, seed=True, revision=REVISION)
db.close()
        `,
      ],
      { cwd: root, env: baseEnv, stdio: "pipe" },
    );
    let delayedCatalogPage = false;
    await twinPage.route("**/api/v1/rooms?limit=25", async (route) => {
      delayedCatalogPage = true;
      // Cross the production page deadline. The automatic retry goes to real PostgreSQL.
      await new Promise((resolve) => setTimeout(resolve, 4500));
      await route.continue().catch(() => {});
    }, { times: 1 });
    await twinPage.getByTestId("twin-status-banner").getByRole("button", { name: "Thử đồng bộ lại" }).click();
    try {
      await twinPage.locator('[data-testid="sync-badge"][data-status="invalid-mapping"]').waitFor({ timeout: 25000 });
    } catch (error) {
      const observed = await twinPage.locator(".viewer-shell").getAttribute("data-twin-status");
      const banner = await twinPage.getByTestId("twin-status-banner").allTextContents();
      throw new Error(`121-ID gate: observed ${observed}; delay injected=${delayedCatalogPage}; ${banner.join(" ")}`, { cause: error });
    }
    await twinPage.getByTestId("invalid-mapping-badge").waitFor();
    assert.ok(delayedCatalogPage);
    assert.match(await twinPage.getByTestId("twin-status-banner").innerText(), /121\/150/);
    assert.equal(await twinPage.getByTestId("inspector-mapping-badge").count(), 0);

    const roomContextUrl = `${origin}/api/v1/room-contexts/${pkg.routing.slug}`;
    const beforeActivation = await fetch(roomContextUrl);
    assert.equal(beforeActivation.status, 404);
    assert.equal((await beforeActivation.json()).error.code, "ROOM_PACKAGE_UNAVAILABLE");
    // Agent scope also requires an active package with a ready mapping.
    if (agents) assert.equal((await fetch(agentCatalogUrl)).status, 404);
    beforeOnboarding = false;
    // Allow Playwright to dispatch requests and responses while activation is running.
    await promisify(execFile)(
      python,
      [
        "-m",
        "app.modules.p507_cli",
        "--confirm-database",
        dbName,
        "--authorize-synthetic",
        pkg.revision,
        "--onboard-bundle",
        r5Bundle,
        "--package-action",
        "activate",
      ],
      { cwd: apiDir, env: { ...baseEnv, DATABASE_URL: targetDbUrl }, stdio: "pipe" },
    );

    const afterActivation = await fetch(roomContextUrl);
    assert.equal(afterActivation.status, 200);
    const roomContext = await afterActivation.json();
    assert.equal(roomContext.room_id, pkg.room.id);
    assert.equal(roomContext.package_revision, pkg.revision);
    assert.equal(roomContext.manifest_digest, pkg.manifest.sha256);
    assert.equal(roomContext.mapping, "ready");
    assert.equal(roomContext.visitor_enabled, productVisitor);
    assert.equal(roomContext.questions_enabled, productSubmissions);
    assert.equal(roomContext.feedback_enabled, productSubmissions);
    expectActiveContext();
    if (agents) {
      const catalog = await fetch(agentCatalogUrl);
      assert.equal(catalog.status, 200);
      assert.deepEqual((await catalog.json()).agents, []);
    }

    await twinPage.getByTestId("twin-status-banner").getByRole("button", { name: "Thử đồng bộ lại" }).click();
    await twinPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 25000 });
    await twinPage.getByTestId("inspector-mapping-badge").waitFor();
    assert.match(await twinPage.getByRole("complementary", { name: "Danh mục đối tượng P507" }).innerText(), /150 ID/);
    const search = twinPage.getByRole("searchbox", { name: "Tìm kiếm đối tượng theo tên hoặc Logical ID" });
    const airConditioner = twinPage.locator('[data-object-logical-id="P507-AC-01"]');
    await search.fill("DIEU HOA");
    assert.match(await airConditioner.innerText(), /Điều hòa/);
    await search.fill("p507-ac-01");
    assert.equal(await twinPage.locator(".object-picker-btn").count(), 1);
    assert.match(await airConditioner.innerText(), /Điều hòa/);
    await search.clear();
    if (preview) await twinPage.screenshot({ path: resolve(out, "product-viewer.png") });
    await twinPage.locator("summary", { hasText: "Định danh kỹ thuật" }).click();
    assert.match(await twinPage.locator("main").innerText(), new RegExp(pkg.catalog["P507-COMPUTER-03"]));
    await twinPage.close();
    return { unseededVerified: true, invalidR4Rejected: true, onboardedIds: 150, roomContext };
  });

  const adminPage = await ctx.newPage();
  adminPage.setDefaultTimeout(30000);
  attachListeners(adminPage, "admin");

  // Check 2: Login fail (401), login success, CSRF/Origin negative (403)
  await runCheck("Real PG Auth: login 401 failure, 200 login, and 403 CSRF rejection", async () => {
    await withExpectedHttpErrors(
      (urlPath, status) => urlPath === "/api/v1/admin/login" && status === 401,
      async () => {
        await adminPage.goto(`${origin}/admin`, { waitUntil: "networkidle" });
        await adminPage.getByLabel("Tên đăng nhập").fill(adminUser);
        await adminPage.getByLabel("Mật khẩu", { exact: true }).fill("wrong-password-123");
        await adminPage.getByTestId("admin-login-submit").click();
        await adminPage.getByRole("alert").filter({ hasText: /401/ }).waitFor();
      },
    );

    await adminPage.getByLabel("Mật khẩu", { exact: true }).fill(adminPassword);
    await adminPage.getByTestId("admin-login-submit").click();
    await adminPage.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();

    const csrfStatus = await withExpectedHttpErrors(
      (urlPath, status) => urlPath === "/api/v1/admin/p507/objects" && status === 403,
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

  // Check 3: Admin Catalog CRUD + Archive + 404 public hiding
  let createdObjId = null;
  await runCheck("Real PG Admin Catalog CRUD, edit, archive & 404 public hiding", async () => {
    await adminPage.getByRole("button", { name: "Quản lý đối tượng" }).click();
    await adminPage.getByRole("button", { name: "Thêm đối tượng" }).click();
    await adminPage.getByLabel("Tên đối tượng *").fill("Cảm biến CO2 tường Bắc");
    await adminPage.getByLabel("Loại *").fill("sensor");
    await adminPage.getByLabel("Nhóm *").fill("Environment");
    await adminPage.getByLabel("Vị trí mô tả").fill("Tường Bắc P507");
    await adminPage.getByTestId("save-object-btn").click();
    await adminPage.locator("td", { hasText: "Cảm biến CO2 tường Bắc" }).waitFor();

    await adminPage.getByLabel("Tên đối tượng *").fill("Cảm biến CO2 P507 (v2)");
    await adminPage.getByTestId("save-object-btn").click();
    await adminPage.locator("td", { hasText: "Cảm biến CO2 P507 (v2)" }).waitFor();

    await adminPage.getByLabel(/Lưu trữ đối tượng/).check();
    await adminPage.getByTestId("save-object-btn").click();
    await adminPage.getByRole("alertdialog").waitFor();
    await adminPage.getByRole("button", { name: "Xác nhận lưu trữ" }).click();
    await adminPage.getByLabel("Lọc trạng thái danh mục").selectOption("archived");
    await adminPage.locator("td", { hasText: "Cảm biến CO2 P507 (v2)" }).waitFor();

    const snap = await adminPage.evaluate(async () => (await fetch("/api/v1/admin/p507")).json());
    const archivedRow = snap.objects.find((o) => o.name === "Cảm biến CO2 P507 (v2)");
    assert.ok(archivedRow && archivedRow.archived === true);
    createdObjId = archivedRow.id;
    const pubRes = await fetch(`${apiOrigin}/api/v1/objects/${createdObjId}`);
    assert.equal(pubRes.status, 404);
    return { createdObjId, archived: true, publicHiddenStatus: pubRes.status };
  });

  // Check 4: 3 state types + 409 Conflict + Dirty Drafts + History + Private/Public Isolation + R5 additions CLI->WS->Viewer + Camera preservation
  const acUuid = pkg.catalog["P507-AC-01"];
  await runCheck("Real PG 3 state types, 409 conflict/dirty draft, History, Private/Public isolation & R5 additions CLI->WS->Viewer", async () => {
    const viewerPage = await ctx.newPage();
    attachListeners(viewerPage, "viewer");
    await viewerPage.goto(`${origin}/visit/p507?evidence=1&obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
    await viewerPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });
    await viewerPage.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await viewerPage.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null && window.__P507_M5__?.webPose, null, { timeout: 30000 });

    // Walk slightly, select R5 addition P507-COMPUTER-03 and confirm camera doesn't reset
    const p0 = await viewerPage.evaluate(() => window.__P507_M5__.webPose);
    await viewerPage.getByRole("button", { name: "Tiến", exact: true }).click();
    await viewerPage.waitForFunction((px) => Math.abs(window.__P507_M5__.webPose.x - px) > 0.01, p0.x);
    const pWalked = await viewerPage.evaluate(() => window.__P507_M5__.webPose);

    await adminPage.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    await adminPage.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("REAL_PG_ADMIN_PRIVATE_SCHED");
    await adminPage.getByTestId("save-room-schedule").click();

    await adminPage.getByLabel("2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày").selectOption(acUuid);
    await adminPage.getByLabel("Trạng thái", { exact: true }).selectOption("maintenance");
    await adminPage.getByTestId("save-equipment-status").click();

    await adminPage.getByLabel("Tiêu đề trưng bày *").fill("REAL_PG_ADMIN_PRIVATE_EXHIBIT");
    await adminPage.getByLabel("Nội dung mô tả").fill("Chỉ lưu trong kênh Admin PostgreSQL");
    await adminPage.getByTestId("save-exhibit-info").click();

    const pubStates = await (await fetch(`${apiOrigin}/api/v1/rooms/${pkg.room.id}/states`)).json();
    assert.equal(pubStates.data.length, 0);
    assert.doesNotMatch(await viewerPage.getByTestId("viewer-room-activity").innerText(), /REAL_PG_ADMIN_PRIVATE_SCHED/);
    assert.doesNotMatch(await viewerPage.getByTestId("inspector-exhibit-info").innerText(), /REAL_PG_ADMIN_PRIVATE_EXHIBIT/);

    await adminPage.getByRole("button", { name: "Lịch sử thay đổi" }).click();
    await adminPage.locator("td", { hasText: /REAL_PG_ADMIN_PRIVATE_SCHED|REAL_PG_ADMIN_PRIVATE_EXHIBIT|maintenance/ }).first().waitFor();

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
      { roomId: pkg.room.id, csrf: csrfInfo.csrf },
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

    // Publish synthetic observations via p507_cli for room_schedule, P507-AC-01, and R5 additions P507-COMPUTER-03 & P507-POSTER-01
    const obsFile = resolve(out, "pub_obs.json");
    const observationPage = await ctx.newCDPSession(viewerPage);
    const baseT = Date.now();
    for (const [idx, obs] of [
      { state_type: "room_schedule", logical_id: null, expected_version: 0, observed_at: new Date(baseT + 1000).toISOString(), value: { status: "free", activity: "REAL_PG_PUBLIC_SCHEDULE" } },
      { state_type: "equipment_status", logical_id: "P507-AC-01", expected_version: 0, observed_at: new Date(baseT + 2000).toISOString(), value: { status: "offline" } },
      { state_type: "exhibit_info", logical_id: "P507-AC-01", expected_version: 0, observed_at: new Date(baseT + 3000).toISOString(), value: { title: "REAL_PG_PUBLIC_EXHIBIT", text: "Public CLI verified" } },
      { state_type: "equipment_status", logical_id: "P507-COMPUTER-03", expected_version: 0, observed_at: new Date(baseT + 4000).toISOString(), value: { status: "maintenance" } },
      { state_type: "exhibit_info", logical_id: "P507-POSTER-01", expected_version: 0, observed_at: new Date(baseT + 5000).toISOString(), value: { title: "REAL_R5_POSTER_EXHIBIT", text: "Poster R5 verified via WS" } },
    ].entries()) {
      await writeFile(obsFile, JSON.stringify(obs));
      // Let the Windows process and PostgreSQL finish connecting without competing
      // with SwiftShader. Resume this very same Viewer before checking its WS updates or pose.
      await observationPage.send("Page.setWebLifecycleState", { state: "frozen" });
      try {
        execFileSync(
          python,
          ["-m", "app.modules.p507_cli", "--confirm-database", dbName, "--authorize-synthetic", pkg.revision, "--observation", obsFile],
          { cwd: apiDir, env: { ...baseEnv, DATABASE_URL: targetDbUrl }, stdio: "pipe" },
        );
      } finally {
        await observationPage.send("Page.setWebLifecycleState", { state: "active" });
      }
      if (idx === 0) {
        await viewerPage.getByTestId("viewer-room-activity").filter({ hasText: "REAL_PG_PUBLIC_SCHEDULE" }).waitFor();
        await adminPage.getByTestId("sched-visibility-status").filter({ hasText: "Public: đã có bản synthetic" }).waitFor();
      }
    }
    await observationPage.detach();
    await viewerPage.getByTestId("inspector-equipment-status").filter({ hasText: "offline" }).waitFor();
    await viewerPage.getByTestId("inspector-exhibit-info").filter({ hasText: "REAL_PG_PUBLIC_EXHIBIT" }).waitFor();

    // Verify new R5 additions (P507-COMPUTER-03 and P507-POSTER-01) live states + camera non-reset
    await viewerPage.locator('[data-object-logical-id="P507-COMPUTER-03"]').click();
    await viewerPage.getByTestId("inspector-mapping-badge").waitFor();
    await viewerPage.getByTestId("inspector-equipment-status").filter({ hasText: "maintenance" }).waitFor();
    const viewerEvidence = await viewerPage.evaluate(() => ({
      pose: window.__P507_M5__.webPose, events: window.__P507_M5__.events, renderer: window.__P507_M5__.renderer,
    }));
    report.viewerNavigation = { initial: p0, walked: pWalked, selected: viewerEvidence };
    assert.deepEqual(viewerEvidence.pose, pWalked);
    await viewerPage.getByRole("button", { name: "Hướng về đối tượng", exact: true }).click();
    await viewerPage.waitForFunction(yaw => Math.abs(window.__P507_M5__.webPose.yaw - yaw) > 0.01, pWalked.yaw);
    const oriented = await viewerPage.evaluate(() => window.__P507_M5__.webPose);
    assert.deepEqual([oriented.x, oriented.z, oriented.eye], [pWalked.x, pWalked.z, pWalked.eye]);

    await viewerPage.locator('[data-object-logical-id="P507-POSTER-01"]').click();
    await viewerPage.getByTestId("inspector-exhibit-info").filter({ hasText: "REAL_R5_POSTER_EXHIBIT" }).waitFor();

    // Product tracking has a separate gate from the legacy M4 fixture.
    await viewerPage.locator("#tab-btn-session").click();
    if (productVisitor) {
      await viewerPage.getByTestId("product-visitor").waitFor();
      assert.equal(await viewerPage.getByRole("button", { name: "Bắt đầu ghi phiên" }).isDisabled(), true);
    } else {
      await viewerPage.getByTestId("p507-session-blocker").waitFor();
      assert.equal(await viewerPage.getByTestId("p507-session-start-btn").isDisabled(), true);
    }
    await viewerPage.locator("#tab-btn-qa").click();
    if (productSubmissions) {
      await viewerPage.getByTestId("product-submissions").waitFor();
      assert.equal(await viewerPage.getByRole("button", { name: "Gửi câu hỏi" }).isDisabled(), true);
    } else {
      await viewerPage.getByTestId("qa-backend-blocker").waitFor();
      assert.equal(await viewerPage.getByRole("button", { name: /Gửi câu hỏi/ }).isDisabled(), true);
    }

    await viewerPage.close();
    return "Private/public isolation, history, 409 recovery, R5 additions CLI->WS->Viewer, and feature gates verified";
  });

  if (productVisitor) await runCheck("Product Visitor consent, interaction, reload, end and delete", async () => {
    const page = await ctx.newPage();
    attachListeners(page, "product-visitor");
    const sessionURL = `${origin}/api/v1/visitor/product/sessions/current`;
    const readSession = () => ctx.request.get(sessionURL, { headers: { "X-AIRC-Visitor": "1" } });
    await page.goto(`${origin}/visit/p507?webgl=off`, { waitUntil: "domcontentloaded" });
    await page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    await panel.getByRole("status").filter({ hasText: "tham quan tự do" }).waitFor();
    assert.equal((await readSession()).status(), 401);
    const lostStarts = [];
    const startUrl = `${origin}/api/v1/visitor/product/sessions`;
    const dropStart = async (route) => {
      const upstream = await route.fetch();
      assert.equal(upstream.status(), 201);
      lostStarts.push((await upstream.json()).id);
      await route.abort("failed");
    };
    await page.route(startUrl, dropStart);
    await withExpectedHttpErrors((path, status) => path === "console" && status.includes("ERR_FAILED"), async () => {
      await panel.getByRole("checkbox").check();
      await panel.getByRole("button", { name: "Bắt đầu ghi phiên" }).click();
      await panel.getByRole("alert").filter({ hasText: "Chưa đồng bộ" }).waitFor();
    });
    await page.unroute(startUrl, dropStart);
    assert.equal(lostStarts.length, 3);
    assert.equal(new Set(lostStarts).size, 1);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#tab-btn-session").click();
    await panel.getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    const session = await (await readSession()).json();
    assert.equal(session.id, lostStarts[0]);
    assert.equal(session.remaining_events, 498);
    const cookies = await ctx.cookies();
    const proof = cookies.find((cookie) => cookie.name === "airc_product_visit");
    assert.equal(proof.httpOnly, true);
    assert.equal(await page.evaluate((secret) => JSON.stringify(localStorage).includes(secret), proof.value), false);
    const accessibility = await auditPanel(page, '[data-testid="product-visitor"]');
    await page.screenshot({ path: resolve(out, "viewer-product-visitor.png") });

    const eventUrl = `${origin}/api/v1/visitor/product/sessions/${session.id}/events`;
    const eventReceipts = [];
    const dropEvent = async (route) => {
      const upstream = await route.fetch();
      assert.equal(upstream.status(), 200);
      eventReceipts.push((await upstream.json()).receipts);
      if (eventReceipts.length === 1) await route.abort("failed");
      else await route.fulfill({ response: upstream });
    };
    await page.route(eventUrl, dropEvent);
    await withExpectedHttpErrors((path, status) => path === "console" && status.includes("ERR_FAILED"), async () => {
      const acknowledged = page.waitForResponse((response) => response.url() === eventUrl && response.ok());
      await page.locator("#tab-btn-info").click();
      await page.locator('[data-object-logical-id="P507-COMPUTER-03"]').click();
      await acknowledged;
      await page.waitForFunction(() => JSON.parse(localStorage.getItem("airc-product-visitor-v2")).pending.length === 0);
      assert.equal(eventReceipts.length, 2);
    });
    await page.unroute(eventUrl, dropEvent);
    assert.deepEqual(eventReceipts[1], eventReceipts[0].map((event) => ({ ...event, status: "duplicate" })));
    await page.waitForFunction(async (objectId) => {
      const r = await fetch("/api/v1/visitor/product/sessions/current", { headers: { "X-AIRC-Visitor": "1" } });
      if (!r.ok) return false;
      const current = await r.json();
      return current.latest_interaction?.object_id === objectId
        && current.latest_interaction?.event_type === "info_open";
    }, pkg.catalog["P507-COMPUTER-03"]);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByTestId("inspector-mapping-badge").waitFor();
    const resumed = await (await readSession()).json();
    assert.equal(resumed.id, session.id);
    assert.equal(resumed.room_visit.id, session.room_visit.id);
    assert.equal(resumed.remaining_events, 496);
    // Remove only the metadata of this isolated browser context; HttpOnly proof remains.
    await page.evaluate(() => localStorage.removeItem("airc-product-visitor-v2"));
    const otherTab = await ctx.newPage();
    await otherTab.goto(`${origin}/visit/p507?webgl=off`);
    await otherTab.locator("#tab-btn-session").click();
    await otherTab.getByTestId("product-visitor").getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    assert.equal(await otherTab.evaluate(() => JSON.parse(localStorage.getItem("airc-product-visitor-v2")).session.id), session.id);
    await page.locator("#tab-btn-session").click();
    await panel.getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    await page.waitForFunction(async () => {
      const response = await fetch("/api/v1/visitor/product/sessions/current", {
        headers: { "X-AIRC-Visitor": "1" },
      });
      return response.ok && (await response.json()).latest_interaction?.event_type === "info_close";
    }, null, { polling: 250 });
    const beforeQueue = (await (await readSession()).json()).remaining_events;
    // Fill the ordinary outbox slots in this isolated browser. Ending may use the reserved slot.
    await page.evaluate((objectId) => {
      const key = "airc-product-visitor-v2";
      const stored = JSON.parse(localStorage.getItem(key));
      stored.pending = Array.from({ length: 127 }, () => ({
        id: crypto.randomUUID(), schema_version: 2, event_type: "object_select",
        room_visit_id: stored.session.room_visit.id, object_id: objectId,
        occurred_at: new Date().toISOString(),
      }));
      localStorage.setItem(key, JSON.stringify(stored));
    }, pkg.catalog["P507-COMPUTER-03"]);
    await panel.getByRole("button", { name: "Kết thúc phiên" }).click();
    await panel.getByRole("status").filter({ hasText: "Đã kết thúc phiên" }).waitFor();
    assert.equal((await (await readSession()).json()).remaining_events, beforeQueue - 128);
    await otherTab.getByTestId("product-visitor").getByRole("status").filter({ hasText: "Đã kết thúc phiên" }).waitFor();
    await otherTab.close();
    const deleteUrl = `${origin}/api/v1/visitor/product/sessions/${session.id}`;
    const deleteReceipts = [];
    let offlineDelete = true;
    const dropDelete = async (route) => {
      if (offlineDelete) return route.abort("failed");
      const upstream = await route.fetch();
      assert.equal(upstream.status(), 200);
      deleteReceipts.push(await upstream.json());
      if (deleteReceipts.length === 1) await route.abort("failed");
      else await route.fulfill({ response: upstream });
    };
    await page.route(deleteUrl, dropDelete);
    await withExpectedHttpErrors((path, status) => path === "console" && status.includes("ERR_FAILED"), async () => {
      await panel.getByRole("button", { name: "Xóa dữ liệu phiên" }).click();
      await panel.getByRole("button", { name: "Xác nhận xóa phiên" }).click();
      await panel.getByRole("alert").filter({ hasText: "Máy chủ chưa xác nhận xóa phiên" }).waitFor();
      assert.equal((await (await readSession()).json()).status, "ended");
      assert.deepEqual(deleteReceipts, []);
      offlineDelete = false;
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator("#tab-btn-session").click();
      await panel.getByRole("status").filter({ hasText: "tham quan tự do" }).waitFor();
    });
    assert.deepEqual(deleteReceipts, [
      { id: session.id, cleared: true }, { id: session.id, cleared: true },
    ]);
    await page.unroute(deleteUrl, dropDelete);
    assert.equal((await readSession()).status(), 401);
    await page.close();
    return { noConsent: true, pinnedRoom: pkg.room.id, reload: true, startAckLoss: true,
      eventAckLoss: true, metadataRecoveryAndOtherTab: true, fullQueueTerminal: true,
      deleteOfflineBeforeSend: true, deleteAckLoss: true,
      recordedInteractions: 2, removed: true, accessibility };
  });

  if (productVisitor && productSubmissions) {
    await runCheck("Visitor browser recovery under storage and proof interruption", async () => {
      const stdout = execFileSync(process.execPath, ["apps/web/tests/p507-final-recovery.mjs"], {
        cwd: root, encoding: "utf8", windowsHide: true,
        env: { ...process.env, PRODUCT_RECOVERY_ORIGIN: origin },
      });
      return { scenarios: stdout.trim().split(/\r?\n/) };
    });
  }

  if (!preview && productVisitor && productReports && process.argv.includes("--visitor-xr")) {
    await runCheck("Visitor start during IWER VR and matched XR exit", async () => {
      const page = await ctx.newPage();
      attachListeners(page, "product-visitor-xr");
      try {
        await page.goto(origin + "/tests/m5-iwer.html?route=/visit/p507&evidence=1");
        await page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor();
        const enter = page.getByTestId("xr-enter-immersive-vr");
        await page.waitForFunction(() =>
          document.querySelector('[data-testid="xr-enter-immersive-vr"]')?.getAttribute("data-support") === "supported");
        await enter.click();
        await page.waitForFunction(() => window.__P507_M5__?.events.includes("session:active:immersive-vr"));
        await page.locator("#tab-btn-session").dispatchEvent("click");
        const panel = page.getByTestId("product-visitor");
        // IWER's full-screen overlay intercepts physical pointer events.
        await panel.getByRole("checkbox").evaluate((checkbox) => checkbox.click());
        await panel.getByRole("button", { name: "Bắt đầu ghi phiên" }).dispatchEvent("click");
        await page.waitForFunction(async () => {
          const response = await fetch("/api/v1/visitor/product/sessions/current", {
            headers: { "X-AIRC-Visitor": "1" },
          });
          return response.ok && (await response.json()).remaining_events === 497;
        }, null, { polling: 300 });
        await page.getByRole("button", { name: "Thoát XR" }).dispatchEvent("click");
        await page.waitForFunction(async () => {
          const response = await fetch("/api/v1/visitor/product/sessions/current", {
            headers: { "X-AIRC-Visitor": "1" },
          });
          return response.ok && (await response.json()).remaining_events === 496;
        }, null, { polling: 300 });
        await panel.getByRole("button", { name: "Kết thúc phiên" }).click();
        await panel.getByRole("status").filter({ hasText: "Đã kết thúc phiên" }).waitFor();
        await panel.getByRole("button", { name: "Xóa dữ liệu phiên" }).click();
        await panel.getByRole("button", { name: "Xác nhận xóa phiên" }).click();
        await panel.getByRole("status").filter({ hasText: "tham quan tự do" }).waitFor();
        return { emulateOnly: "IWER", startedDuringXR: true, matchedExit: true, ended: true };
      } finally {
        await page.close();
      }
    });
  }

  if (productSubmissions) await runCheck("Independent Questions and Feedback with operator review", async () => {
    const page = await ctx.newPage();
    attachListeners(page, "product-submissions");
    await page.goto(`${origin}/visit/p507?webgl=off&obj=P507-COMPUTER-03`, { waitUntil: "domcontentloaded" });
    await page.getByTestId("inspector-mapping-badge").waitFor();
    await page.locator("#tab-btn-qa").click();
    const panel = page.getByTestId("product-submissions");
    assert.equal(await panel.getByLabel("Về không gian").inputValue(), "object");
    const question = "Bản mô phỏng hiển thị trạng thái máy tính theo nguồn nào?";
    await panel.getByLabel("Câu hỏi", { exact: true }).fill(question);
    const questionUrl = /\/api\/v1\/submissions\/questions\/[\da-f-]+$/;
    const lostQuestions = [];
    const dropQuestion = async (route) => {
      if (route.request().method() === "GET") return route.fulfill({ status: 503, json: {} });
      const upstream = await route.fetch();
      assert.equal(upstream.status(), 201);
      lostQuestions.push((await upstream.json()).id);
      await route.abort("failed");
    };
    await page.route(questionUrl, dropQuestion);
    await withExpectedHttpErrors((path, status) =>
      (path === "console" && status.includes("ERR_FAILED")) || (questionUrl.test(path) && status === 503),
    async () => {
      await panel.getByRole("checkbox").check();
      await panel.getByRole("button", { name: "Gửi câu hỏi", exact: true }).click();
      await panel.getByRole("alert").filter({ hasText: "Chưa đọc được trạng thái" }).waitFor();
    });
    await page.locator("#tab-btn-info").click();
    await page.locator("#tab-btn-qa").click();
    await panel.getByRole("button", { name: "Thử gửi lại" }).waitFor();
    assert.equal(lostQuestions.length, 1);
    await page.unroute(questionUrl, dropQuestion);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#tab-btn-qa").click();
    await panel.getByRole("status").filter({ hasText: "đã ghi nhận câu hỏi" }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("airc-submission-pending-v1")), null);
    assert.equal(await page.evaluate((message) => JSON.stringify(localStorage).includes(message), question), false);
    await page.screenshot({ path: resolve(out, "viewer-product-question.png") });

    await panel.getByRole("button", { name: "Đánh giá", exact: true }).click();
    await panel.getByLabel("Hài lòng chung").selectOption("4");
    await panel.getByLabel("Trải nghiệm XR").selectOption("not_applicable");
    await panel.getByRole("checkbox").check();
    await panel.getByRole("button", { name: "Gửi đánh giá", exact: true }).click();
    await panel.getByRole("status").filter({ hasText: "đã ghi nhận đánh giá" }).waitFor();
    const accessibility = await auditPanel(page, '[data-testid="product-submissions"]');
    await page.screenshot({ path: resolve(out, "viewer-product-feedback.png") });
    assert.equal((await ctx.request.get(`${origin}/api/v1/visitor/product/sessions/current`, {
      headers: { "X-AIRC-Visitor": "1" },
    })).status(), productVisitor ? 401 : 404);

    await adminPage.goto(`${origin}/admin?tab=feedback`, { waitUntil: "domcontentloaded" });
    await adminPage.getByRole("button", { name: "Xem", exact: true }).first().click();
    const detail = adminPage.getByTestId("admin-submission-detail");
    await detail.getByText(question, { exact: true }).waitFor();
    await detail.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
    await detail.getByRole("status").filter({ hasText: "Đã xử lý" }).waitFor();
    await detail.getByRole("button", { name: "Mở lại" }).click();
    await detail.getByRole("status").filter({ hasText: "Chờ xử lý" }).waitFor();
    await adminPage.screenshot({ path: resolve(out, "admin-product-question.png") });

    await adminPage.getByRole("button", { name: "Đánh giá", exact: true }).click();
    await adminPage.getByRole("button", { name: "Xem", exact: true }).first().click();
    await detail.getByText("Không áp dụng", { exact: true }).waitFor();
    await adminPage.screenshot({ path: resolve(out, "admin-product-feedback.png") });
    page.once("dialog", (dialog) => dialog.accept());
    await panel.getByRole("button", { name: /^Xóa câu hỏi / }).click();
    await panel.getByRole("status").filter({ hasText: "đã xác nhận xóa" }).waitFor();
    await page.close();
    return { objectScope: true, submissionAckLoss: true, questionTextStoredInBrowser: false,
      trackingRequired: false, questionReopened: true, feedbackNA: true, deleted: true, accessibility };
  });

  if (productReports && productVisitor) await runCheck("Product analytics, session detail and audited exports", async () => {
    if (agents) {
      const result = execFileSync(python, ["-m", "app.modules.agents", "p507"], {
        cwd: apiDir, encoding: "utf8", env: { ...baseEnv, DATABASE_URL: targetDbUrl,
          AGENTS_ENABLED: "1", ROOM_PACKAGES_LOCAL_ENABLED: "1" },
      });
      assert.match(result, /153 synthetic agents/);
    }
    const visitor = await ctx.newPage();
    attachListeners(visitor, "report-visitor");
    let verifiedModel = false;
    if (reportWebGL) {
      // Hash the exact upstream bytes delivered to Chrome. DevTools may evict a large GLB.
      await visitor.route("**/" + pkg.model.file, async route => {
        const model = await route.fetch({ maxRetries: 0, maxRedirects: 0 });
        assert.equal(model.status(), 200);
        const bytes = await model.body();
        assert.equal(bytes.length, pkg.model.bytes);
        assert.equal(createHash("sha256").update(bytes).digest("hex"), pkg.model.sha256);
        verifiedModel = true;
        await route.fulfill({ response: model, body: bytes });
      });
    }
    await visitor.goto(origin + "/visit/p507" + (reportWebGL ? "" : "?webgl=off"), { waitUntil: "domcontentloaded" });
    if (reportWebGL) {
      const canvas = visitor.locator('.viewer-stage[data-scene-rendered="true"] canvas');
      await canvas.waitFor();
      assert.ok(verifiedModel);
      assert.ok(await canvas.evaluate(element => {
        const gl = element.getContext("webgl2");
        return gl && !gl.isContextLost() && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0;
      }));
      await visitor.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor();
      await visitor.screenshot({ path: resolve(out, "report-r5.png") });
    }
    await visitor.locator("#tab-btn-session").click();
    const sessionPanel = visitor.getByTestId("product-visitor");
    await sessionPanel.getByRole("checkbox").check();
    await sessionPanel.getByRole("button", { name: "Bắt đầu ghi phiên" }).click();
    await sessionPanel.getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    const savedId = await visitor.evaluate(() => JSON.parse(localStorage.getItem("airc-product-visitor-v2")).session.id);
    await sessionPanel.getByText(savedId.slice(0, 8), { exact: true }).waitFor();
    if (agents) {
      if (reportWebGL) {
        await visitor.locator("#tab-btn-info").click();
        await visitor.locator('[data-object-logical-id="P507-AC-01"]').click();
        await visitor.getByTestId("inspector-mapping-badge").waitFor();
        await visitor.getByTestId("inspector-logical-id").filter({ hasText: "P507-AC-01" }).waitFor();
        await visitor.screenshot({ path: resolve(out, "report-ac.png") });
      }
      const dock = visitor.locator(".agent-dock");
      await dock.getByRole("button", { name: /Hỏi ·/ }).click();
      await dock.getByLabel("Đối tượng hội thoại").selectOption("P507-GUIDE");
      await dock.getByRole("checkbox", { name: /Đồng ý lưu chỉ số/ }).check();
      async function query(number, expectedAgent = "P507-GUIDE") {
        await dock.getByPlaceholder("Nhập câu hỏi…").fill("Điều hòa " + number + " còn dùng được không?");
        const pending = visitor.waitForResponse(r=>r.url().endsWith("/visitor/product/agents/ask"));
        await dock.getByRole("button", { name: "Gửi", exact: true }).click();
        const reply = await (await pending).json();
        assert.equal(reply.metrics_recorded,true);
        assert.equal(reply.agent_id,expectedAgent);
        assert.equal(reply.status,"ok");
        await dock.locator(".agent-answer").getByText(reply.answer,{exact:true}).waitFor();
        return reply.answer;
      }
      const before = await query("01");
      const control = await query("02");
      if (reportWebGL) {
        const target = dock.getByLabel("Đối tượng hội thoại");
        async function switchRole(id) {
          await target.selectOption(id);
          const consent = dock.getByRole("checkbox", { name: /Đồng ý lưu chỉ số/ });
          assert.equal(await consent.isChecked(), false);
          await consent.check();
        }
        await switchRole("P507-AC-01");
        await query("01", "P507-AC-01");
        await switchRole("P507-GUIDE");
      }
      await adminPage.goto(origin + "/admin?tab=agents");
      const manager = adminPage.locator(".agent-box");
      await manager.getByRole("button",{name:"P507-AC-01",exact:true}).click();
      const next = before.includes("bảo trì") ? "Sẵn sàng" : "Bảo trì";
      await manager.getByRole("button",{name:next,exact:true}).click();
      await manager.getByText("✓ "+next,{exact:true}).waitFor();
      const after = await query("01");
      assert.ok(after.includes(next.toLowerCase()) && before !== after);
      await dock.getByRole("checkbox",{name:/Đồng ý lưu chỉ số/}).uncheck();
      await dock.getByPlaceholder("Nhập câu hỏi…").fill("Điều hòa 02 còn dùng được không?");
      const plain = visitor.waitForResponse(r=>r.url().endsWith("/api/agents/ask"));
      await dock.getByRole("button",{name:"Gửi",exact:true}).click();
      const unchecked = await (await plain).json();
      assert.equal(unchecked.metrics_recorded,false);
      assert.equal(unchecked.answer,control);
      await dock.getByRole("button",{name:"Kết thúc",exact:true}).click();
      await adminPage.reload();
      const exported = adminPage.waitForEvent("download");
      await manager.getByRole("button",{name:"JSON",exact:true}).click();
      const rows = JSON.parse(await readFile(await (await exported).path(),"utf8"));
      assert.equal(rows.find(row=>row.id==="P507-GUIDE").count,3);
      if (reportWebGL) {
        assert.equal(rows.find(row=>row.id==="P507-AC-01").count,1);
        await visitor.locator("#tab-btn-session").click();
      }
    }
    await sessionPanel.getByRole("button", { name: "Kết thúc phiên" }).click();
    await sessionPanel.getByRole("status").filter({ hasText: "Đã kết thúc phiên" }).waitFor();
    await visitor.close();

    await adminPage.getByRole("button", { name: "Phiên M4", exact: true }).click();
    await adminPage.getByTestId("visitor-totals").filter({ hasText: /0 phiên · 0 sự kiện/ }).waitFor();
    await adminPage.getByRole("button", { name: "Phiên & Báo cáo", exact: true }).click();
    await adminPage.getByRole("row").filter({ hasText: savedId.slice(0, 8) }).getByRole("button", { name: "Xem phiên" }).click();
    await adminPage.getByText(savedId, { exact: true }).waitFor();
    await adminPage.goto(`${origin}/admin?tab=reports`, { waitUntil: "domcontentloaded" });
    const reports = adminPage.getByTestId("admin-product-reports");
    await reports.getByText("Phiên phân biệt", { exact: true }).waitFor();
    const invalidCalls = [];
    const onFilterRequest = (request) => {
      if (request.url().includes("/api/v1/admin/product-reports/analytics")) invalidCalls.push(request.url());
    };
    adminPage.on("request", onFilterRequest);
    const dates = reports.locator('input[type="date"]');
    await dates.nth(0).fill("2026-11-12");
    await dates.nth(1).fill("2026-11-11");
    await reports.getByRole("button", { name: "Áp dụng" }).click();
    await reports.getByRole("alert").filter({ hasText: "31 ngày" }).waitFor();
    adminPage.off("request", onFilterRequest);
    assert.deepEqual(invalidCalls, []);
    const exportButtons = ["Xuất JSON", "Xuất CSV"].map(name =>
      reports.getByRole("button", { name, exact: true }));
    for (const button of exportButtons) assert.ok(await button.isDisabled());
    await reports.getByRole("button", { name: "Hoàn tác bộ lọc", exact: true }).click();
    for (const button of exportButtons) assert.ok(await button.isEnabled());
    const accessibility = await auditPanel(adminPage, '[data-testid="admin-product-reports"]');
    await adminPage.screenshot({ path: resolve(out, "admin-product-analytics.png") });
    await reports.getByRole("button", { name: "Phiên tham quan", exact: true }).click();
    await reports.getByRole("button", { name: "Xem phiên", exact: true }).first().click();
    await reports.getByText("session_start", { exact: true }).waitFor();
    await adminPage.screenshot({ path: resolve(out, "admin-product-session.png") });
    await reports.getByRole("checkbox", { name: "Xuất cả phiên và từng sự kiện" }).check();
    const jsonDownload = adminPage.waitForEvent("download");
    await reports.getByRole("button", { name: "Xuất JSON", exact: true }).click();
    const json = JSON.parse(await readFile(await (await jsonDownload).path(), "utf8"));
    assert.equal(json.scope, "product_synthetic");
    assert.equal(json.sessions.length, 1);
    assert.equal(json.sessions[0].session_id, savedId);
    assert.equal(json.room_visits.length, 1);
    const types = ["session_start", "room_enter", "session_end"];
    if (reportWebGL) types.splice(2, 0, "object_select", "info_open", "info_close");
    assert.equal(json.events.length, types.length);
    assert.deepEqual(json.events.map(row => row.event_type), types);
    assert.equal(new Set(json.events.map(row => row.event_id)).size, types.length);
    if (reportWebGL) {
      for (const row of json.events.slice(2, 5)) assert.equal(row.object_id, acUuid);
    }
    assert.equal(json.visitors.completed_sessions, 1);
    if (productSubmissions) assert.equal(json.feedback.submission_count, 1);
    const csvDownload = adminPage.waitForEvent("download");
    await reports.getByRole("button", { name: "Xuất CSV", exact: true }).click();
    const csv = await readFile(await (await csvDownload).path(), "utf8");
    assert.ok(csv.includes(savedId));
    assert.ok(csv.includes(json.events[0].event_id));
    assert.ok(csv.includes(json.events.at(-1).event_id));
    const csvEvents = JSON.parse(execFileSync(python, ["-c", `
import csv, io, json, sys
rows = csv.DictReader(io.StringIO(sys.stdin.buffer.read().decode("utf-8-sig")))
print(json.dumps([row for row in rows if row["record_type"] == "event"]))
`], { input: csv, encoding: "utf8" }));
    const fields = row => [row.session_id, row.event_id, Number(row.ordinal), row.event_type, row.object_id || null];
    assert.deepEqual(csvEvents.map(fields), json.events.map(fields));
    assert.ok(json.events.every((row, i) => row.session_id === savedId && row.ordinal === i + 1));
    return { sessions: 1, visits: 1, events: types.length, types, reportWebGL, exportFormats: ["json", "csv"], accessibility };
  });

  if (roomViewer) await runCheck("Shared Viewer: P507 → TESTROOM → P507 in one PostgreSQL session", async () => {
    const fixture = JSON.parse(await readFile(resolve(fixtureSource, "room-package.json"), "utf8"));
    const survey = JSON.parse(await readFile(resolve(root, "tools/room_packages/test-survey.json"), "utf8"));
    fixture.routing = { ...survey.package.routing, profile: "local-synthetic" };
    const fixtureDirectory = resolve(fixtureRoot, fixture.routing.slug, fixture.revision);
    await mkdir(fixtureDirectory, { recursive: true });
    for (const entry of [fixture.model, fixture.manifest]) {
      assert.match(entry.file, /^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/);
      await copyFile(resolve(fixtureSource, entry.file), resolve(fixtureDirectory, entry.file));
    }
    await writeFile(resolve(fixtureDirectory, "room-package.json"), JSON.stringify(fixture));
    const fixturePath = `${origin}/api/v1/room-contexts/testroom/bundle/${fixture.revision}`;
    assert.equal((await fetch(`${fixturePath}/room-package.json`)).status, 404);
    execFileSync(python, ["-c", `
from pathlib import Path
from app.modules import room_package_cli
room_package_cli.PACKAGE_BUNDLES = Path(${JSON.stringify(fixtureRoot)})
room_package_cli.main()
`, "--confirm-database", dbName, "--slug", "testroom", "--authorize-synthetic",
    fixture.revision, "--seed-catalog"], {
      cwd: root, env: { ...baseEnv, DATABASE_URL: targetDbUrl }, stdio: "pipe",
    });

    let response = await fetch(`${fixturePath}/room-package.json`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), fixture);
    assert.equal((await fetch(`${fixturePath}/room-package.json`, { headers: { Origin: "https://example.org" } })).status, 403);
    assert.equal((await fetch(`${fixturePath}/unapproved.json`)).status, 404);
    assert.equal((await fetch(`${origin}/api/v1/room-contexts/testroom/bundle/unknown/room-package.json`)).status, 404);
    await writeFile(resolve(fixtureDirectory, "room-package.json"), JSON.stringify({
      ...fixture, conditions: [...fixture.conditions, "unapproved edit"],
    }));
    assert.equal((await fetch(`${fixturePath}/room-package.json`)).status, 404);
    await writeFile(resolve(fixtureDirectory, "room-package.json"), JSON.stringify(fixture));

    const [fixtureObject, fixtureUuid] = Object.entries(fixture.catalog)[0];
    const isolate = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await isolate.newPage();
    let eventUrl;
    attachListeners(page, "two-room", response =>
      response.url() === eventUrl && response.request().method() === "POST" &&
      response.status() === 503 && response.headers()["x-airc-test-fault"] === "c02-ack-unavailable");
    const socketRoom = (socket) => new URL(socket.url()).searchParams.get("room_id");
    const openSocket = (roomId) => page.waitForEvent("websocket", { predicate: socket => socketRoom(socket) === roomId });
    const stageReady = async (sha) => {
      await page.locator(`[data-testid="asset-status"][data-sha="${sha}"]`).waitFor({ timeout: 45000 });
      await page.locator('[data-render-calls]:not([data-render-calls="0"])').waitFor({ timeout: 45000 });
      await page.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor();
      assert.equal(await page.locator("canvas").count(), 1);
    };
    const go = (path) => page.evaluate((path) => {
      history.pushState(null, "", path);
      dispatchEvent(new PopStateEvent("popstate"));
    }, path);
    const sessionIn = async ({ slug, sessionId, objectId }) => {
      const deadline = Date.now() + 30000;
      do {
        const response = await isolate.request.get(`${origin}/api/v1/visitor/product/sessions/current`, {
          headers: { "X-AIRC-Visitor": "1" }, timeout: 3500,
        });
        if (response.ok()) {
          const session = await response.json();
          if (session.room_visit?.room_slug === slug && (!sessionId || session.id === sessionId)
              && (!objectId || session.latest_interaction?.object_id === objectId)) return session;
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
      } while (Date.now() < deadline);
      throw new Error(`No committed Visitor context for ${slug}${objectId ? ` and object ${objectId}` : ""}`);
    };

    try {
      const firstSocket = openSocket(pkg.room.id);
      await page.goto(`${origin}/visit/p507`, { waitUntil: "domcontentloaded" });
      await stageReady(pkg.model.sha256);
      const p507Socket = await firstSocket;
      assert.ok(!p507Socket.isClosed());
      await page.locator("#tab-btn-session").click();
      const panel = page.getByTestId("product-visitor");
      await panel.getByRole("checkbox").check();
      await panel.getByRole("button", { name: "Bắt đầu ghi phiên" }).click();
      const first = await sessionIn({ slug: "p507" });
      await page.locator("#tab-btn-info").click();
      const firstObject = "P507-COMPUTER-03";
      eventUrl = origin + "/api/v1/visitor/product/sessions/" + first.id + "/events";
      const attempts = [];
      let dropAck = true;
      const interrupt = async (route) => {
        const { events } = route.request().postDataJSON();
        attempts.push(events);
        if (!dropAck) return route.continue();
        if (attempts.length === 1) assert.equal((await route.fetch()).status(), 200);
        // The true receipt is lost after commit. Give the disconnection a response
        // identity so the listener can pair even a late console message to this fault.
        return route.fulfill({
          status: 503, json: {}, headers: { "X-AIRC-Test-Fault": "c02-ack-unavailable" },
        });
      };
      await page.route(eventUrl, interrupt);
      await page.getByRole("button", { name: new RegExp(firstObject) }).click();
      await page.locator("#tab-btn-session").click();
      const recovery = page.getByTestId("product-visitor");
      await recovery.getByRole("alert").filter({ hasText: "Chưa đồng bộ được phiên" }).waitFor();
      const pendingSelection = attempts.flat().find(event => event.event_type === "object_select");
      assert.ok(pendingSelection);
      assert.equal(pendingSelection.room_visit_id, first.room_visit.id);
      await sessionIn({ slug: "p507", sessionId: first.id, objectId: pkg.catalog[firstObject] });
      const oldCanvas = await page.locator("canvas").elementHandle();
      assert.ok(oldCanvas);

      const p507Closed = p507Socket.waitForEvent("close");
      const enteringFixture = openSocket(fixture.room.id);
      await go("/visit/testroom");
      await stageReady(fixture.model.sha256);
      await page.locator("#tab-btn-session").click();
      await recovery.getByRole("alert").filter({ hasText: "Chưa đồng bộ được phiên" }).waitFor();
      const committed = await sessionIn({ slug: "p507", sessionId: first.id });
      assert.equal(committed.room_visit.id, first.room_visit.id);
      dropAck = false;
      await recovery.getByRole("button", { name: "Thử đồng bộ" }).click();
      const second = await sessionIn({ slug: "testroom", sessionId: first.id });
      await page.waitForFunction(id => {
        const saved = JSON.parse(localStorage.getItem("airc-product-visitor-v2"));
        return saved?.session?.room_visit?.id === id && saved.pending.length === 0;
      }, second.room_visit.id);
      const retried = attempts.flat().filter(event => event.id === pendingSelection.id);
      assert.ok(retried.length >= 2);
      assert.ok(retried.every(event => event.room_visit_id === first.room_visit.id));
      await page.unroute(eventUrl, interrupt);
      await page.locator("#tab-btn-info").click();
      assert.match(await page.getByTestId("sync-badge").innerText(), new RegExp(fixture.asset_revision));
      await p507Closed;
      assert.equal(await oldCanvas.evaluate((canvas) => canvas.isConnected), false);
      assert.equal(await page.getByTestId("hud-selected-object").count(), 0);
      assert.equal(await page.getByTestId("chair-actions").count(), 0);
      assert.equal(await page.getByTestId("xr-enter-immersive-vr").count(), 0);
      assert.notEqual(second.room_visit.id, first.room_visit.id);
      const fixtureSocket = await enteringFixture;
      const canvas = page.locator("canvas");
      const bounds = await canvas.boundingBox();
      assert.ok(bounds);
      // Pick the surveyed fixture mesh from the spawn camera, not the object list.
      await canvas.click({ position: { x: bounds.width * 0.49, y: bounds.height * 0.74 } });
      await page.getByTestId("inspector-logical-id").filter({ hasText: fixtureObject }).waitFor();
      await page.getByTestId("inspector-mapping-badge").waitFor();
      await sessionIn({ slug: "testroom", sessionId: first.id, objectId: fixtureUuid });
      if (productSubmissions) {
        await page.locator("#tab-btn-qa").click();
        const target = page.getByTestId("product-submissions").getByLabel("Về không gian");
        assert.equal(await target.inputValue(), "object");
        assert.equal(await target.locator("option[value=object]").textContent(), `Đối tượng: ${fixtureObject}`);
        await page.locator("#tab-btn-info").click();
      }
      await page.screenshot({ path: resolve(out, "viewer-testroom.png") });
      await canvas.focus();
      await page.keyboard.down("KeyW");
      try {
        await page.getByTestId("collision").filter({ hasText: fixtureObject }).waitFor({ timeout: 20000 });
      } finally {
        await page.keyboard.up("KeyW");
      }
      const fixtureCanvas = await canvas.elementHandle();
      const fixtureClosed = fixtureSocket.waitForEvent("close");
      const returningP507 = openSocket(pkg.room.id);
      await go("/visit/p507");
      await stageReady(pkg.model.sha256);
      await fixtureClosed;
      assert.ok(!(await returningP507).isClosed());
      assert.equal(await fixtureCanvas.evaluate((node) => node.isConnected), false);
      assert.equal(await page.getByTestId("hud-selected-object").count(), 0);
      assert.equal(await page.getByTestId("collision").count(), 0);
      const third = await sessionIn({ slug: "p507", sessionId: first.id });
      assert.notEqual(third.room_visit.id, first.room_visit.id);
      assert.notEqual(third.room_visit.id, second.room_visit.id);
      const lastObject = "P507-COMPUTER-05";
      await page.getByRole("button", { name: new RegExp(lastObject) }).click();
      await sessionIn({ slug: "p507", sessionId: first.id, objectId: pkg.catalog[lastObject] });
      await page.locator("#tab-btn-session").click();
      await page.getByTestId("product-visitor").getByRole("button", { name: "Kết thúc phiên" }).click();
      await page.getByTestId("product-visitor").getByRole("status").filter({ hasText: "Đã kết thúc phiên" }).waitFor();

      const today = new Date().toISOString().slice(0, 10);
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      response = await ctx.request.get(`${origin}/api/v1/admin/product-reports/sessions/${first.id}?start=${today}&until=${tomorrow}`);
      assert.equal(response.status(), 200);
      const result = await response.json();
      assert.deepEqual(result.room_visits.map(visit => visit.room_id), [pkg.room.id, fixture.room.id, pkg.room.id]);
      const recovered = result.events.filter(event => event.event_id === pendingSelection.id);
      assert.equal(recovered.length, 1);
      assert.equal(recovered[0].room_visit_id, first.room_visit.id);
      assert.deepEqual(result.events.filter(event => event.event_type === "object_select")
        .map(event => [event.room_visit_id, event.object_id]), [
        [first.room_visit.id, pkg.catalog[firstObject]],
        [second.room_visit.id, fixtureUuid],
        [third.room_visit.id, pkg.catalog[lastObject]],
      ]);
      return {
        visits: ["p507", "testroom", "p507"], fixtureSelection: fixtureObject,
        verifiedSocketAndCanvasCleanup: true,
        recovery: {
          eventId: pendingSelection.id,
          originalVisitId: first.room_visit.id,
          recoveredVisitId: second.room_visit.id,
          finalVisitId: third.room_visit.id,
          attemptsWithOriginalId: retried.length,
          persistedCopies: recovered.length,
        },
      };
    } finally {
      await isolate.close();
    }
  });

  // Check 5: Real Visitor M4 session + Reports & strict CSV/JSON export assertions
  if (preview) report.checks.push({ name: "M4 synthetic fixture and export", status: "SKIP", reason: "Dev-only fixture. Covered by the separate Vite dev E2E run." });
  else await runCheck("Real PG Visitor M4 session + Admin Reports + strict CSV/JSON export oracle", async () => {
    const m4Page = await ctx.newPage();
    attachListeners(m4Page, "m4");
    await m4Page.goto(`${origin}/?mode=offline`, { waitUntil: "networkidle" });
    await m4Page.getByRole("button", { name: "Đồng ý ghi phiên mô phỏng" }).click();
    await m4Page.getByTestId("visitor-session").filter({ hasText: /0 sự kiện chờ/ }).waitFor();
    await m4Page.locator(".object-list button").first().click();
    await m4Page.getByRole("button", { name: "Kết thúc phiên" }).click();
    await m4Page.getByTestId("visitor-session").filter({ hasText: /Đã kết thúc · 0 sự kiện chờ/ }).waitFor();
    await m4Page.close();

    await adminPage.getByRole("button", { name: "Phiên M4" }).click();
    await adminPage.getByTestId("visitor-totals").filter({ hasText: /1 phiên/ }).waitFor();
    await adminPage.getByRole("button", { name: "Xem" }).first().click();
    const detailText = await adminPage.getByTestId("admin-session-detail").innerText();

    const dlJson = adminPage.waitForEvent("download");
    await adminPage.getByRole("button", { name: "Xuất JSON" }).click();
    const jsonFile = await dlJson;
    const jsonData = JSON.parse(await readFile(await jsonFile.path(), "utf8"));
    assert.equal(jsonData.scope, "synthetic_local");
    assert.equal(jsonData.session_count, 1);
    assert.equal(jsonData.events.length, jsonData.event_count);
    assert.ok(detailText.includes(jsonData.sessions[0].session_id));
    assert.ok(jsonData.events.some((e) => e.event_type === "object_select" && e.object_id === "demo-object-cube"));
    assert.ok(jsonData.events.some((e) => e.event_type === "session_end"));

    const dlCsv = adminPage.waitForEvent("download");
    await adminPage.getByRole("button", { name: "Xuất CSV" }).click();
    const csvFile = await dlCsv;
    const csvText = await readFile(await csvFile.path(), "utf8");
    const lines = csvText.trim().split(/\r?\n/);
    assert.equal(lines.length, jsonData.event_count + 1);
    assert.equal(
      lines[0],
      "session_id,scope,schema_version,started_at,last_seen_at,ended_at,event_count,event_id,event_type,room_id,object_id,ordinal,occurred_at,received_at",
    );
    assert.ok(csvText.includes(jsonData.sessions[0].session_id));
    assert.ok(csvText.includes("demo-object-cube"));
    return { sessionId: jsonData.sessions[0].session_id, exportedEvents: jsonData.event_count, csvRows: lines.length - 1 };
  });

  // Check 6: DB Session expiry (401) + Logout + Backend outage -> STALE -> Recovery
  await runCheck("Real PG Session expiry (401), Logout, and Backend outage -> STALE -> Recovery", async () => {
    // Earlier scenarios may leave additional SwiftShader canvases open.
    await Promise.all(ctx.pages().filter(tab => tab !== adminPage).map(tab => tab.close()));
    const recoveryPage = await ctx.newPage();
    attachListeners(recoveryPage, "recovery");
    // This case tests recovery of Catalog and WebSocket, independently of the renderer.
    await recoveryPage.goto(`${origin}/visit/p507?obj=P507-AC-01&webgl=off`, { waitUntil: "domcontentloaded" });
    await recoveryPage.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor({ timeout: 30000 });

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
        await adminPage.getByRole("heading", { name: "Đăng nhập quản trị P507" }).waitFor({ timeout: 15000 });
      },
    );

    await adminPage.getByLabel("Tên đăng nhập").fill(adminUser);
    await adminPage.getByLabel("Mật khẩu", { exact: true }).fill(adminPassword);
    await adminPage.getByTestId("admin-login-submit").click();
    await adminPage.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();
    await adminPage.getByRole("button", { name: "Đăng xuất" }).first().click();
    await adminPage.getByRole("heading", { name: "Đăng nhập quản trị P507" }).waitFor();

    await withExpectedHttpErrors(
      (urlPath, status) =>
        (urlPath === "console" && /WebSocket|ERR_CONNECTION_REFUSED/.test(String(status))) ||
        Number(status) >= 500 ||
        (urlPath.startsWith("/api/") && Number(status) >= 400),
      async () => {
        await stopApi(apiProc);
        apiProc = null;
        await assert.rejects(
          fetch(`${apiOrigin}/api/ready`, { signal: AbortSignal.timeout(1000) }),
          "The stopped API must stop serving readiness",
        );
        await recoveryPage.getByTestId("ws-stale-banner").waitFor({ timeout: 15000 });
        // Automatic reconnect can remove the recovery control as soon as the API returns.
        await recoveryPage.getByRole("button", { name: "Thử đồng bộ lại" }).waitFor();
        apiProc = startApi();
        const checked = await waitReady(`${apiOrigin}/api/ready`, apiProc);
        const ready = await checked.json();
        assert.equal(ready.status, "ready");
        assert.equal(ready.database, "ready");
        assert.equal(ready.schema, "ready");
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
  for (const finish of finishConsoleChecks) finish();
  assert.deepEqual(report.consoleErrors, [], `Unexpected console errors: ${JSON.stringify(report.consoleErrors)}`);
  report.status = "PASS";
} finally {
  await browser?.close();
  if (viteProc && viteProc.exitCode === null) viteProc.kill();
  if (apiProc && apiProc.exitCode === null && apiProc.signalCode === null) {
    try {
      await stopApi(apiProc);
    } catch (error) {
      report.status = "FAIL";
      report.apiCleanupError = error.message;
      apiProc.kill();
      process.exitCode = 1;
    }
  }
  if (existsSync(pgOwnerMarker)) {
    try {
      assert.equal(await realpath(pgClusterDir), pgClusterDir);
      assert.equal(await realpath(pgOwnerMarker), pgOwnerMarker);
      const marker = JSON.parse(await readFile(pgOwnerMarker, "utf8"));
      assert.equal(marker.owner, "product-ui-real-e2e");
      assert.equal(marker.clusterId, clusterId);
      assert.equal(marker.dbName, dbName);
      assert.equal(marker.pid, process.pid);
      assert.ok(pgStarted, "PostgreSQL startup was not confirmed");
      const options = { cwd: root, env: baseEnv, stdio: "pipe" };
      execFileSync(pgCtlBin, ["-D", pgClusterDir, "-m", "fast", "-w", "stop"], options);
      assert.throws(() => execFileSync(pgCtlBin, ["-D", pgClusterDir, "status"], options), { status: 3 });
      assert.equal(existsSync(resolve(pgClusterDir, "postmaster.pid")), false);
      await rm(pgClusterDir, { recursive: true });
      report.clusterCleanup = "removed";
    } catch (error) {
      report.status = "FAIL";
      report.clusterCleanup = { preserved: pgClusterDir, error: error.message };
      process.exitCode = 1;
    }
  }
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: report.checks }, null, 2));
}
