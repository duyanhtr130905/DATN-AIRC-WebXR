import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const web = resolve(root, "apps/web");
const out = resolve(root, ".local/ui-integration");
await mkdir(out, { recursive: true });

const mapping = JSON.parse(await readFile(resolve(web, "src/app/p507-mapping.json"), "utf8"));
const axeSource = await readFile(resolve(web, "node_modules/axe-core/axe.min.js"), "utf8");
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

const apiPort = await freePort();
const webPort = await freePort();
const origin = `http://127.0.0.1:${webPort}`;
const apiOrigin = `http://127.0.0.1:${apiPort}`;

const python = process.env.API_PYTHON || "python";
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
  scope: "Product UI integration E2E (real Vite dev + real FastAPI /api/health & /api/ready + real R4/R5 GLBs + Playwright route/WS contract verification for DB-gated Admin/WS tabs)",
  viewports: ["1440x900", "1280x720", "768x1024", "390x844"],
  checks: [],
  a11y: [],
  screenshots: [],
  consoleErrors: [],
  pageErrors: [],
};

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
  const severe = results.violations.filter((v) => ["critical", "serious"].includes(v.impact));
  report.a11y.push({
    route: routeName,
    passes: results.passes.length,
    totalViolations: results.violations.length,
    severeCount: severe.length,
    violations: severe.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
  });
  assert.equal(severe.length, 0, `axe-core severe violations on ${routeName}: ${JSON.stringify(severe)}`);
}

async function assertNoOverflow(page, label) {
  const check = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    check.scrollWidth <= check.innerWidth,
    `Horizontal overflow on ${label}: scrollWidth=${check.scrollWidth} > innerWidth=${check.innerWidth}`,
  );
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
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-webgl"],
  });

  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await desktopCtx.newPage();
  page.setDefaultTimeout(35000);
  page.on("pageerror", (err) => report.pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Ignore expected HTTP 503/401/404 status console noise when testing unconfigured DB or negative states
      if (!/status of (503|401|404|409)|Failed to load resource/.test(text)) {
        report.consoleErrors.push(text);
      }
    }
  });

  // 1. Home desktop + a11y + schematic + navigation
  await runCheck("HomePage desktop (1440x900), schematic zone & a11y", async () => {
    await page.goto(`${origin}/`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { level: 1, name: /AIRC/ }).waitFor();
    await page.getByRole("button", { name: "Cụm bàn nghiên cứu" }).click();
    assert.equal(await page.getByRole("button", { name: "Cụm bàn nghiên cứu" }).getAttribute("aria-pressed"), "true");
    await assertNoOverflow(page, "home-1440");
    await auditA11y(page, "Home /");
    await capture(page, "01-home-desktop.png", "Trang chủ Desktop (1440×900)");
    return "Home hero + interactive P507 schematic rendered with 0 severe a11y violations";
  });

  // 2. Spaces desktop + locked AIRC-R02/R03 + invalid route
  await runCheck("SpacesPage (1440x900), locked rooms, search & invalid route fallback", async () => {
    await page.getByRole("link", { name: "Danh sách không gian" }).click();
    await page.getByRole("heading", { level: 1, name: "Lựa chọn không gian AIRC" }).waitFor();
    const disabledBtns = page.locator("button:disabled", { hasText: "Chưa khả dụng" });
    assert.equal(await disabledBtns.count(), 2);
    await assertNoOverflow(page, "spaces-1440");
    await auditA11y(page, "Spaces /spaces");
    await capture(page, "02-spaces-desktop.png", "Trang chọn không gian (1440×900)");

    await page.goto(`${origin}/visit/airc-r02`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Không gian chưa khảo sát" }).waitFor();
    return "P507 available, AIRC-R02/R03 disabled, /visit/airc-r02 safe fallback";
  });

  // 3. Viewer P507 R4 real GLB + raycast + R5 real GLB + unmapped 29 IDs + panel collapse + a11y
  await runCheck("ViewerPage real R4 GLB load & raycast", async () => {
    await page.goto(`${origin}/visit/p507`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    const canvasBox = await page.locator("canvas").boundingBox();
    assert.ok(canvasBox.width > 500);
    for (const [fx, fy] of [[0.5, 0.55], [0.5, 0.65], [0.45, 0.68], [0.5, 0.7]]) {
      await page.mouse.click(canvasBox.x + canvasBox.width * fx, canvasBox.y + canvasBox.height * fy);
      if (await page.locator('[data-testid="hud-selected-object"]').count()) break;
    }
    const picked = await page.getByTestId("hud-selected-object").innerText();
    assert.ok(picked.startsWith("P507-"), `Expected P507 logical ID raycast pick, got ${picked}`);
    await assertNoOverflow(page, "viewer-r4-1440");
    await capture(page, "03-viewer-r4-desktop.png", "Viewer P507 R4 (1440×900)");
    return `R4 E0 PASS, raycast picked ${picked}`;
  });

  await runCheck("ViewerPage real R5 Compact GLB (150 IDs), unmapped 29 IDs, chairs, help focus-trap & a11y", async () => {
    await page.goto(`${origin}/visit/p507?revision=r5`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await page.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    assert.equal(await page.locator(".object-picker-btn").count(), 150);
    await capture(page, "04-viewer-r5-overview.png", "Viewer P507 R5 toàn cảnh (1440×900)");

    // Select mapped equipment
    await page.getByPlaceholder("Tìm tên, Logical ID…").fill("P507-AC-01");
    await page.locator('[data-object-logical-id="P507-AC-01"]').click();
    await page.getByTestId("inspector-object-name").waitFor();
    await capture(page, "05-viewer-r5-equipment.png", "Viewer khi chọn thiết bị P507-AC-01");

    // Select new R5 unmapped prop
    await page.getByPlaceholder("Tìm tên, Logical ID…").fill("P507-COMPUTER-01");
    await page.locator('[data-object-logical-id="P507-COMPUTER-01"]').click();
    await page.getByTestId("unmapped-r5-badge").waitFor();
    await page.getByTestId("unmapped-r5-notice").waitFor();
    await page.getByPlaceholder("Tìm tên, Logical ID…").fill("");
    await capture(page, "06-viewer-r5-inspector.png", "Viewer + Inspector (R5 đối tượng chưa ánh xạ)");

    // Keyboard tablist + Session/Q&A honest blockers
    await page.locator("#tab-btn-info").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#tab-btn-session").getAttribute("aria-selected"), "true");
    await page.getByTestId("visitor-session-tab").waitFor();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#tab-btn-qa").getAttribute("aria-selected"), "true");
    await page.getByTestId("qa-backend-blocker").waitFor();
    await page.keyboard.press("Home");
    assert.equal(await page.locator("#tab-btn-info").getAttribute("aria-selected"), "true");

    // Help modal focus trap & Escape restore
    const helpBtn = page.getByRole("button", { name: "Hướng dẫn" });
    await helpBtn.click();
    await page.getByRole("dialog", { name: /Hướng dẫn thao tác/ }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await helpBtn.evaluate((el) => el === document.activeElement), true);

    // XR popover
    await page.getByRole("button", { name: "Xem trạng thái WebXR AR và VR" }).click();
    await page.getByTestId("xr-status-popover").waitFor();
    await page.getByRole("button", { name: "Đóng thông tin WebXR" }).click();

    // Collapse panels
    await page.getByRole("button", { name: "Ẩn danh mục" }).click();
    await page.getByRole("button", { name: "Ẩn thông tin" }).click();
    assert.equal(await page.locator(".viewer-grid").getAttribute("data-left-open"), "false");
    assert.equal(await page.locator(".viewer-grid").getAttribute("data-right-open"), "false");
    await page.getByRole("button", { name: "Hiện danh mục" }).click();
    await page.getByRole("button", { name: "Hiện thông tin" }).click();

    await auditA11y(page, "Viewer /visit/p507?revision=r5");
    return "150 R5 objects, unmapped 29 ID notice, tablist keyboard, focus trap, panel collapse, 0 severe a11y issues";
  });

  // 4. Viewer error / WebGL fallback states
  await runCheck("ViewerPage asset missing & WebGL off fallback states", async () => {
    const errPage = await desktopCtx.newPage();
    await errPage.route("**/p507-r5-assets/**", (route) => route.fulfill({ status: 404 }));
    await errPage.goto(`${origin}/visit/p507?revision=r5`, { waitUntil: "domcontentloaded" });
    await errPage.locator('[data-testid="asset-status"][data-result="MISSING"]').waitFor();
    await capture(errPage, "07-viewer-asset-error.png", "Trạng thái lỗi tải asset R5");
    await errPage.close();

    const glPage = await desktopCtx.newPage();
    await glPage.goto(`${origin}/visit/p507?webgl=off`, { waitUntil: "domcontentloaded" });
    await glPage.getByTestId("webgl-fallback").waitFor();
    assert.equal(await glPage.locator(".object-picker-btn").count(), 121);
    await glPage.close();
    return "Asset 404 retry fallback & ?webgl=off DOM fallback verified";
  });

  // 5. Real DB-less Admin login + Contract-routed Authenticated Admin & Admin->Viewer WS sync
  await runCheck("AdminPage real API 503 login & contract-routed full Admin + WS sync + Export + a11y", async () => {
    const loginPage = await desktopCtx.newPage();
    await loginPage.goto(`${origin}/admin`, { waitUntil: "networkidle" });
    await loginPage.getByRole("heading", { name: "Đăng nhập quản trị P507" }).waitFor();
    await loginPage.getByLabel("Tên đăng nhập").fill("operator_check");
    await loginPage.getByLabel("Mật khẩu").fill("secret-check");
    await loginPage.getByTestId("admin-login-submit").click();
    await loginPage.getByRole("alert").filter({ hasText: /503|403/ }).waitFor();
    await auditA11y(loginPage, "Admin Login /admin");
    await capture(loginPage, "08-admin-login.png", "Đăng nhập Quản trị (1440×900)");
    await loginPage.close();

    // Contract-routed Admin + Viewer WS verification (transparently marked mocked DB/WS)
    const simCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    let loggedIn = false;
    let schedVersion = 1;
    let schedValue = { status: "free", activity: "Phiên nghiên cứu sáng" };
    let eqVersion = 1;
    let eqStatus = "available";
    const objId = mapping.objects["P507-AC-01"];
    const roomId = mapping.room_id;
    const schedStateId = "11111111-1111-4111-8111-111111111111";
    const eqStateId = "22222222-2222-4222-8222-222222222222";
    const adminWsClients = [];
    const publicWsClients = [];
    let sequence = 1;

    const nowIso = () => new Date().toISOString();
    const buildPublicStates = () => [
      {
        id: schedStateId,
        room_id: roomId,
        target_kind: "room",
        target_id: roomId,
        state_type: "room_schedule",
        value: schedValue,
        version: schedVersion,
        source_kind: "synthetic",
        source_observed_at: nowIso(),
        committed_at: nowIso(),
      },
      {
        id: eqStateId,
        room_id: roomId,
        target_kind: "object",
        target_id: objId,
        state_type: "equipment_status",
        value: { status: eqStatus },
        version: eqVersion,
        source_kind: "synthetic",
        source_observed_at: nowIso(),
        committed_at: nowIso(),
      },
    ];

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
            objects: Object.entries(mapping.objects).map(([logical_id, id]) => ({
              id,
              logical_id,
              version: 1,
              name: logical_id,
              kind: logical_id.startsWith("P507-AC") ? "equipment" : "fixture",
              group_name: "R4",
              description: mapping.evidence_ref,
              location: "P507",
              modeling: "MODELED",
              archived: false,
              provenance: "SYNTHETIC_TEST / NOT_AIRC",
              operator: "qa_operator",
              source_observed_at: nowIso(),
              committed_at: nowIso(),
              source_note: "Contract test fixture",
            })),
            states: buildPublicStates().map((s) => ({
              ...s,
              provenance: "OWNER_ENTERED / PENDING_VERIFICATION",
              operator: "qa_operator",
              source_note: "Kiểm tra thực tế tại P507",
            })),
          }),
        });
      }
      if (path === "/api/v1/admin/p507/state" && method === "PUT") {
        const body = route.request().postDataJSON();
        if (body.state_type === "room_schedule") {
          if (body.expected_version !== schedVersion) return route.fulfill({ status: 409 });
          schedVersion += 1;
          schedValue = body.value;
          sequence += 1;
          const updated = buildPublicStates()[0];
          for (const ws of publicWsClients) {
            ws.send(JSON.stringify({
              type: "state.updated",
              schema_version: 2,
              message_id: "33333333-3333-4333-8333-333333333333",
              room_id: roomId,
              sequence,
              published_at: nowIso(),
              state: updated,
              timestamp: nowIso(),
            }));
          }
          for (const ws of adminWsClients) {
            ws.send(JSON.stringify({ type: "admin.invalidate", sequence }));
          }
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ state: { ...updated, provenance: "OWNER_ENTERED / PENDING_VERIFICATION", operator: "qa_operator", source_note: body.source_note }, sequence }),
          });
        }
        if (body.state_type === "equipment_status") {
          if (body.expected_version !== eqVersion) return route.fulfill({ status: 409 });
          eqVersion += 1;
          eqStatus = body.value.status;
          sequence += 1;
          const updated = buildPublicStates()[1];
          for (const ws of publicWsClients) {
            ws.send(JSON.stringify({
              type: "state.updated",
              schema_version: 2,
              message_id: "44444444-4444-4444-8444-444444444444",
              room_id: roomId,
              sequence,
              published_at: nowIso(),
              state: updated,
              timestamp: nowIso(),
            }));
          }
          for (const ws of adminWsClients) {
            ws.send(JSON.stringify({ type: "admin.invalidate", sequence }));
          }
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ state: { ...updated, provenance: "OWNER_ENTERED / PENDING_VERIFICATION", operator: "qa_operator", source_note: body.source_note }, sequence }),
          });
        }
      }
      if (path.startsWith("/api/v1/admin/p507/state/") && path.endsWith("/history")) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: [
              {
                ...buildPublicStates()[0],
                provenance: "OWNER_ENTERED / PENDING_VERIFICATION",
                operator: "qa_operator",
                source_note: "Lịch sử phiên bản",
              },
            ],
            next_after_version: null,
          }),
        });
      }
      if (path === "/api/v1/visitor/status") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ scope: "synthetic_local", objects: ["demo-object-cube", "demo-object-column"] }) });
      }
      if (path === "/api/v1/admin/visitor-reports") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            scope: "synthetic_local",
            sessions: 2,
            events: 9,
            rows: [
              {
                session_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
                scope: "synthetic_local",
                schema_version: 1,
                started_at: "2026-11-29T02:00:00Z",
                last_seen_at: "2026-11-29T02:04:00Z",
                ended_at: "2026-11-29T02:05:00Z",
                event_count: 5,
              },
              {
                session_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
                scope: "synthetic_local",
                schema_version: 1,
                started_at: "2026-11-29T02:10:00Z",
                last_seen_at: "2026-11-29T02:13:00Z",
                ended_at: null,
                event_count: 4,
              },
            ],
            next_page: null,
          }),
        });
      }
      if (path === "/api/v1/admin/visitor-reports/export" && method === "POST") {
        const format = url.searchParams.get("format") || "json";
        return route.fulfill({
          status: 200,
          contentType: format === "csv" ? "text/csv" : "application/json",
          body: format === "csv" ? "session_id,scope\r\naaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa,synthetic_local\r\n" : JSON.stringify({ scope: "synthetic_local", session_count: 2 }),
        });
      }
      if (path === "/api/v1/rooms") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: [
              {
                id: roomId,
                code: "DEMO-P507",
                name: "P507 synthetic",
                source_kind: "synthetic",
                metadata: { label: "PROVISIONAL / SYNTHETIC" },
                created_at: nowIso(),
                updated_at: nowIso(),
              },
            ],
            meta: { schema_version: 1, next_cursor: null },
          }),
        });
      }
      if (path === `/api/v1/rooms/${roomId}/objects`) {
        const entries = Object.entries(mapping.objects);
        const cursor = url.searchParams.get("cursor");
        const startIdx = cursor ? Number(cursor) : 0;
        const slice = entries.slice(startIdx, startIdx + 25);
        const nextIdx = startIdx + 25 < entries.length ? String(startIdx + 25) : null;
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: slice.map(([logical, id]) => ({
              id,
              room_id: roomId,
              name: logical,
              type: "p507_fixture",
              source_kind: "synthetic",
              metadata: { label: logical, description: mapping.evidence_ref },
              created_at: nowIso(),
              updated_at: nowIso(),
            })),
            meta: { schema_version: 1, next_cursor: nextIdx },
          }),
        });
      }
      if (path === `/api/v1/rooms/${roomId}/states`) {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: buildPublicStates(), meta: { schema_version: 1, next_cursor: null } }),
        });
      }
      return route.continue();
    });

    await simCtx.routeWebSocket("**/ws/v1/admin/p507", (ws) => {
      adminWsClients.push(ws);
      ws.send(JSON.stringify({ type: "admin.invalidate", sequence }));
    });
    await simCtx.routeWebSocket("**/ws/v1/state**", (ws) => {
      publicWsClients.push(ws);
      const snapId = "55555555-5555-4555-8555-555555555555";
      ws.send(JSON.stringify({ type: "snapshot.start", schema_version: 2, message_id: "66666666-6666-4666-8666-666666666666", snapshot_id: snapId, room_id: roomId, watermark: sequence, sequence, total_chunks: 1, total_states: 2, timestamp: nowIso() }));
      ws.send(JSON.stringify({ type: "snapshot.chunk", schema_version: 2, message_id: "77777777-7777-4777-8777-777777777777", snapshot_id: snapId, room_id: roomId, watermark: sequence, sequence, chunk_index: 0, states: buildPublicStates(), timestamp: nowIso() }));
      ws.send(JSON.stringify({ type: "snapshot.end", schema_version: 2, message_id: "88888888-8888-4888-8888-888888888888", snapshot_id: snapId, room_id: roomId, watermark: sequence, sequence, total_chunks: 1, total_states: 2, timestamp: nowIso() }));
    });

    const viewerTab = await simCtx.newPage();
    await viewerTab.goto(`${origin}/visit/p507?revision=r5&obj=P507-AC-01`, { waitUntil: "domcontentloaded" });
    await viewerTab.locator('[data-testid="sync-badge"][data-status="connected"]').waitFor();
    await viewerTab.getByTestId("viewer-room-activity").filter({ hasText: "Phiên nghiên cứu sáng" }).waitFor();

    const adminTab = await simCtx.newPage();
    await adminTab.goto(`${origin}/admin`, { waitUntil: "networkidle" });
    await adminTab.getByLabel("Tên đăng nhập").fill("qa_operator");
    await adminTab.getByLabel("Mật khẩu").fill("contract-pass");
    await adminTab.getByTestId("admin-login-submit").click();
    await adminTab.getByTestId("admin-sync").filter({ hasText: "CONNECTED" }).waitFor();
    await assertNoOverflow(adminTab, "admin-overview-1440");
    await auditA11y(adminTab, "Admin Overview /admin");
    await capture(adminTab, "09-admin-overview.png", "Admin Tổng quan (1440×900)");

    // Update state in Admin -> verify Viewer receives update over WS
    await adminTab.getByRole("button", { name: "Trạng thái & Lịch" }).click();
    await adminTab.getByLabel("Hoạt động / Ghi chú lịch phòng *").fill("Thử nghiệm WebXR nhóm A");
    await adminTab.getByTestId("save-room-schedule").click();
    await viewerTab.getByTestId("viewer-room-activity").filter({ hasText: "Thử nghiệm WebXR nhóm A" }).waitFor();
    await adminTab.getByLabel("2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày").selectOption(objId);
    await adminTab.getByLabel("Trạng thái", { exact: true }).selectOption("maintenance");
    await adminTab.getByTestId("save-equipment-status").click();
    await viewerTab.getByTestId("inspector-equipment-status").filter({ hasText: "maintenance" }).waitFor();
    await capture(adminTab, "10-admin-states.png", "Admin Quản lý trạng thái & lịch phòng");

    // Sessions & session detail + export
    await adminTab.getByRole("button", { name: "Phiên & Báo cáo" }).click();
    await adminTab.getByTestId("visitor-totals").waitFor();
    await capture(adminTab, "11-admin-sessions.png", "Admin Lịch sử phiên tham quan");
    await adminTab.getByRole("button", { name: "Xem" }).first().click();
    await adminTab.getByTestId("admin-session-detail").waitFor();
    await capture(adminTab, "12-admin-session-detail.png", "Admin Chi tiết phiên tham quan");

    const dl = adminTab.waitForEvent("download");
    await adminTab.getByRole("button", { name: "Xuất JSON" }).click();
    assert.equal((await dl).suggestedFilename(), "synthetic-local-sessions.json");

    // Admin mobile 390x844
    await adminTab.setViewportSize({ width: 390, height: 844 });
    await assertNoOverflow(adminTab, "admin-390");
    await capture(adminTab, "13-admin-mobile-390.png", "Admin Mobile (390×844)");

    // Admin tablet 768x1024
    await adminTab.setViewportSize({ width: 768, height: 1024 });
    await assertNoOverflow(adminTab, "admin-768");

    await simCtx.close();
    return "Real 503 login verified + contract-routed Admin CRUD/WS/Export & Admin->Viewer live state update verified";
  });

  // 6. Multi-viewport checks (1280x720, 768x1024, 390x844) + Mobile screenshots
  await runCheck("Multi-viewport responsive checks (1280x720, 768x1024, 390x844)", async () => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${origin}/`, { waitUntil: "networkidle" });
    await assertNoOverflow(page, "home-1280");

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${origin}/spaces`, { waitUntil: "networkidle" });
    await assertNoOverflow(page, "spaces-768");

    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mob = await mobCtx.newPage();
    mob.setDefaultTimeout(35000);
    await mob.goto(`${origin}/`, { waitUntil: "networkidle" });
    await assertNoOverflow(mob, "home-390");
    await capture(mob, "14-home-mobile-390.png", "Trang chủ Mobile (390×844)");

    await mob.goto(`${origin}/visit/p507?revision=r5`, { waitUntil: "domcontentloaded" });
    await mob.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"]').waitFor({ timeout: 45000 });
    await mob.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') !== null, null, { timeout: 30000 });
    await assertNoOverflow(mob, "viewer-390");
    await capture(mob, "15-viewer-mobile-390.png", "Viewer P507 Mobile (390×844)");

    await mobCtx.close();
    return "0 horizontal overflow across 1440x900, 1280x720, 768x1024, and 390x844";
  });

  // 7. Build crisp contact sheet PNG from all captured screenshots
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
        `<h1 style="margin:0 0 6px;font-size:20px;color:#121c1a">DATN AIRC WebXR — Product UI Integration Contact Sheet</h1>` +
        `<p style="margin:0 0 18px;font-size:13px;color:#43524e">Branch: feat/p507-product-ui-integration · Baseline R5 ae126f2 · Chrome ${browser.version()} · ${new Date().toISOString()}</p>` +
        `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${cards.join("")}</div>` +
        `</body></html>`,
    );
    await sheetPage.screenshot({ path: resolve(out, "contact-sheet.png"), fullPage: true });
    await sheetPage.close();
    return "Generated contact-sheet.png";
  });

  assert.deepEqual(report.pageErrors, [], `Unexpected page errors: ${JSON.stringify(report.pageErrors)}`);
  assert.deepEqual(report.consoleErrors, [], `Unexpected console errors: ${JSON.stringify(report.consoleErrors)}`);
  report.status = "PASS";
} finally {
  await browser?.close();
  for (const child of children.reverse()) {
    if (child.exitCode === null) child.kill();
  }
  await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, checks: report.checks.length, a11y: report.a11y }, null, 2));
}
