import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

// Run from the repository root while the Windows launcher is ready.
// Per-scenario browser storage and intercepted writes leave demo records alone.
const assetFree = process.argv.includes("--asset-free");
let origin = process.env.PRODUCT_RECOVERY_ORIGIN ?? "http://127.0.0.1:4173";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const visitorKey = "airc-product-visitor-v2";
const submissionKey = "airc-submission-pending-v1";
const receiptsKey = "airc-submission-receipts-v1";
const pkg = JSON.parse(await readFile("docs/m6/p507-r5-room-package.json", "utf8"));
const target = { room_slug: "p507", package_revision: pkg.revision, manifest_digest: pkg.manifest.sha256 };
const base = "/api/v1/visitor/product/sessions";
let browser;
let server;
function fixtureSession() {
  const future = new Date(Date.now() + 60_000).toISOString();
  return {
    id: randomUUID(), status: "active", expires_at: future, delete_expires_at: future,
    room_visit: { ...target, id: randomUUID(), room_id: pkg.room.id, entered_at: new Date().toISOString() },
    remaining_events: 498, latest_interaction: null,
  };
}
async function scenario(storage, routes, verify) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.addInitScript(({ storage, origin }) => {
      if (window.location.origin !== origin || sessionStorage.getItem("recovery-test-initialized")) return;
      for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem("recovery-test-initialized", "1");
    }, { storage, origin });
    // Block all product mutations unless this scenario responds explicitly.
    await page.route("**/api/**", async (route) => {
      if (route.request().method() !== "GET") return route.fulfill({ status: 405, json: {} });
      if (assetFree) return route.fulfill({ status: 404, json: {} });
      return route.fallback();
    });
    if (assetFree) {
      await page.route("**/p507-r5-assets/**", route => route.fulfill({ status: 404 }));
      await page.route("**/api/v1/room-contexts/p507", route => route.fulfill({
        json: { route_slug: "p507", room_id: pkg.room.id, mapping: "ready",
          package_revision: pkg.revision, manifest_digest: pkg.manifest.sha256,
          visitor_enabled: true, questions_enabled: true, feedback_enabled: true },
      }));
    }
    await routes(page);
    await page.goto(origin + "/visit/p507?webgl=off");
    await verify(page);
  } finally {
    await context.close();
  }
}
const respond = (route, status, json, headers) => route.fulfill({ status, json, headers });
const saved = (page, key) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
try {
  if (assetFree) {
    const { preview } = await import("vite");
    server = await preview({ configLoader: "runner", root: "apps/web", mode: "p507-local",
      build: { outDir: "dist-p507-local" }, preview: { host: "127.0.0.1", port: 0 } });
    const { port } = server.httpServer.address();
    origin = "http://127.0.0.1:" + port;
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  if (assetFree) {
    const session = fixtureSession();
    const received = [];
    const [r4, r5] = await Promise.all(["p507-mapping", "p507-r5-mapping"].map(async name =>
      JSON.parse(await readFile("apps/web/src/app/" + name + ".json", "utf8"))));
    const stamp = new Date().toISOString();
    const common = { created_at: stamp, updated_at: stamp, source_kind: "synthetic" };
    const rows = Object.entries(pkg.catalog).map(([name, id]) => {
      const extra = r5.additions[name];
      return { ...common, id, room_id: pkg.room.id, name, type: extra?.type ?? "p507_fixture",
        metadata: { label: name, description: (extra ? r5 : r4).evidence_ref } };
    });
    const pageOf = (data, next_cursor = null) => ({ data, meta: { schema_version: 1, next_cursor } });
    await scenario({ [visitorKey]: { session, pending: [] } }, async page => {
      await page.routeWebSocket("**/ws/**", () => {});
      await page.route("**/api/v1/rooms?*", route => respond(route, 200, pageOf([
        { ...common, id: pkg.room.id, code: pkg.routing.catalog_code, name: "P507", metadata: {} },
      ])));
      await page.route("**/rooms/*/objects?*", route => {
        const start = Number(new URL(route.request().url()).searchParams.get("cursor"));
        return respond(route, 200, pageOf(rows.slice(start, start + 25),
          start + 25 < rows.length ? String(start + 25) : null));
      });
      await page.route("**" + base + "/current", route => respond(route, 200, session));
      await page.route("**" + base + "/" + session.id + "/events", route => {
        const { events } = route.request().postDataJSON();
        const receipts = events.map(e => {
          received.push([e.event_type, e.object_id]);
          return { id: e.id, ordinal: received.length + 1, status: "accepted", received_at: e.occurred_at };
        });
        return respond(route, 200, { remaining_events: 498 - received.length, receipts });
      });
    }, async page => {
      const pick = name => page.locator('[data-object-key="' + name + '"]').click();
      const hide = () => page.getByRole("button", { name: "Ẩn thông tin" }).click();
      const a = "P507-AC-01", b = "P507-TV-LARGE";
      const A = pkg.catalog[a], B = pkg.catalog[b];
      await page.getByTestId("viewer-room-activity").filter({ hasText: "Chưa có bản ghi" }).waitFor({ timeout: 7000 });
      await page.locator("#tab-btn-session").click();
      await page.getByText("Đang ghi phiên tham quan.", { exact: false }).first().waitFor();
      await page.locator("#tab-btn-info").click();
      await pick(a);
      await pick(a);
      await hide();
      await pick(b);
      await hide();
      await pick(b);
      await pick(b);
      const closing = page.waitForResponse(r => r.url().endsWith("/events") &&
        r.request().postDataJSON().events.some(e => e.event_type === "info_close" && e.object_id === B)
        && received.filter(([kind, id]) => kind === "info_close" && id === B).length === 2);
      await hide();
      await closing;
      assert.deepEqual(received, [
        ["object_select", A], ["info_open", A], ["info_close", A],
        ["object_select", B], ["info_open", B], ["info_close", B],
        ["info_open", B], ["info_close", B],
      ]);
    });
    console.log("PASS Public Visitor selection, reopen and repeated selection");
  }
  for (const failure of ["locks unavailable", "read denied", "write denied"]) {
    const writes = [];
    await scenario({}, async (page) => {
      await page.addInitScript(({ failure, visitorKey }) => {
        if (failure === "locks unavailable") {
          Object.defineProperty(navigator, "locks", { value: undefined });
          return;
        }
        const method = failure === "read denied" ? "getItem" : "setItem";
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (key, ...args) {
          if (key === visitorKey) throw new DOMException("Fixture storage denied", "SecurityError");
          return original.call(this, key, ...args);
        };
      }, { failure, visitorKey });
      await page.route("**" + base + "**", (route) => {
        if (route.request().method() !== "GET") writes.push(route.request().method());
        return respond(route, 401, {});
      });
    }, async (page) => {
      await page.locator("#tab-btn-session").click();
      const panel = page.getByTestId("product-visitor");
      const start = panel.getByRole("button", { name: "Bắt đầu ghi phiên" });
      if (failure === "locks unavailable") {
        await panel.getByRole("status").filter({ hasText: "chưa hỗ trợ đồng bộ phiên an toàn" }).waitFor();
        assert.equal(await start.count(), 0);
      } else {
        await panel.getByRole("checkbox").check();
        await start.click();
        await panel.getByRole("alert").filter({ hasText: "Chưa đồng bộ được phiên" }).waitFor();
      }
      assert.deepEqual(writes, []);
    });
    console.log("PASS G10", failure, "keeps browsing and does not issue a Visitor write");
  }
  const withPending = fixtureSession();
  const pendingEvent = {
    id: randomUUID(), schema_version: 2, event_type: "info_close",
    room_visit_id: withPending.room_visit.id, object_id: pkg.catalog["P507-COMPUTER-03"], occurred_at: new Date().toISOString(),
  };
  const delivered = [];
  await scenario({ [visitorKey]: { session: withPending, pending: [pendingEvent] } }, async (page) => {
    const sessionPath = base + "/" + withPending.id;
    await page.route("**" + base + "/current", (route) => respond(route, 200, withPending));
    await page.route("**" + sessionPath + "/events", async (route) => {
      const { events } = route.request().postDataJSON();
      assert.deepEqual(events, [pendingEvent]);
      delivered.push(events[0].id);
      if (delivered.length === 1) {
        await page.evaluate((key) => {
          const setItem = Storage.prototype.setItem;
          Storage.prototype.setItem = function (name, value) {
            if (name === key) throw new DOMException("Fixture write denied", "QuotaExceededError");
            return setItem.call(this, name, value);
          };
        }, visitorKey);
        return route.abort("failed");
      }
      return respond(route, 200, {
        remaining_events: 497,
        receipts: [{
          id: pendingEvent.id, status: "duplicate", ordinal: 3, received_at: pendingEvent.occurred_at,
        }],
      });
    });
  }, async (page) => {
    await page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    await panel.getByRole("alert").filter({ hasText: "Chưa đồng bộ được phiên" }).waitFor();
    assert.deepEqual((await saved(page, visitorKey)).pending, [pendingEvent]);
    assert.deepEqual(delivered, [pendingEvent.id, pendingEvent.id]);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key))?.pending.length === 0,
      visitorKey);
    assert.equal((await saved(page, visitorKey)).session.id, withPending.id);
    assert.deepEqual(delivered, [pendingEvent.id, pendingEvent.id, pendingEvent.id]);
  });
  console.log("PASS G10 lost ACK plus storage failure and reload retains the original event ID");

  const expiring = fixtureSession();
  const queued = { ...pendingEvent, id: randomUUID(), room_visit_id: expiring.room_visit.id };
  const expiredPath = base + "/" + expiring.id;
  let expired = false;
  let confirmDelete = false;
  const retries = [];
  await scenario({ [visitorKey]: { session: expiring, pending: [queued] } }, async (page) => {
    await page.route("**" + expiredPath + "/events", async (route) => {
      assert.deepEqual(route.request().postDataJSON(), { events: [queued] });
      retries.push(queued.id);
      return expired ? respond(route, 401, {}) : route.abort("failed");
    });
    await page.route("**" + expiredPath, (route) => {
      assert.equal(route.request().method(), "DELETE");
      return confirmDelete ? respond(route, 200, { id: expiring.id, cleared: true }) : route.abort("failed");
    });
  }, async (page) => {
    const openPanel = () => page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    await openPanel();
    await panel.getByRole("alert").filter({ hasText: "Chưa đồng bộ được phiên" }).waitFor();
    assert.equal(retries.length, 3);
    expired = true;
    await page.reload({ waitUntil: "domcontentloaded" });
    await openPanel();
    await panel.getByRole("alert").filter({ hasText: "không còn xác nhận quyền ghi phiên" }).waitFor();
    await panel.getByRole("status").filter({ hasText: "1 thao tác đang chờ đồng bộ" }).waitFor();
    assert.ok(await panel.getByRole("button", { name: "Kết thúc phiên" }).isDisabled());
    assert.equal(await panel.getByRole("button", { name: "Bắt đầu ghi phiên" }).count(), 0);
    const retried = page.waitForResponse(response =>
      new URL(response.url()).pathname === expiredPath + "/events" && response.status() === 401);
    await panel.getByRole("button", { name: "Thử đồng bộ" }).click();
    await retried;
    assert.deepEqual(retries, Array(5).fill(queued.id));
    assert.deepEqual((await saved(page, visitorKey)).pending, [queued]);
    assert.equal((await saved(page, visitorKey)).session.id, expiring.id);
    await panel.getByRole("button", { name: "Xóa dữ liệu phiên" }).click();
    await panel.getByRole("button", { name: "Xác nhận xóa phiên" }).click();
    await panel.getByRole("alert").filter({ hasText: "Máy chủ chưa xác nhận xóa phiên" }).waitFor();
    assert.deepEqual((await saved(page, visitorKey)).pending, [queued]);
    confirmDelete = true;
    await panel.getByRole("button", { name: "Thử đồng bộ" }).click();
    await panel.getByRole("alert").filter({ hasText: "Máy chủ đã xác nhận xóa phiên" }).waitFor();
    assert.deepEqual((await saved(page, visitorKey)).pending, []);
  });
  console.log("PASS C01 expired write proof preserves pending identity and independent deletion until ACK");

  const attempt = { ...target, attempt_id: randomUUID(), consent: "product_tracking_v1" };
  const session = fixtureSession();
  const calls = [];
  let prepared = false;
  await scenario({ [visitorKey]: { session: null, pending: [], intent: attempt } }, async (page) => {
    await page.route("**" + base + "**", async (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (path.endsWith("/current")) return respond(route, prepared ? 200 : 401, prepared ? session : {});
      const body = req.postDataJSON();
      calls.push({ path, id: body.attempt_id });
      if (path.endsWith("/intent")) {
        assert.notEqual(body.proof, body.delete_proof);
        prepared = true;
        return respond(route, 200, { prepared: true });
      }
      return respond(route, prepared ? 201 : 401, prepared ? session : {});
    });
  }, async (page) => {
    await page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    await panel.getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    assert.deepEqual(calls.map(({ path }) => path), [base, base + "/intent", base]);
    assert.ok(calls.every(({ id }) => id === attempt.attempt_id));
    assert.equal((await saved(page, visitorKey)).session.id, session.id);
  });
  const deniedCalls = [];
  await scenario({ [visitorKey]: { session: null, pending: [], intent: attempt } }, async (page) => {
    await page.route("**" + base + "**", (route) => {
      const req = route.request();
      if (req.method() === "POST") deniedCalls.push(req.postDataJSON().attempt_id);
      return respond(route, 401, {});
    });
  }, async (page) => {
    await page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    const stopWaiting = panel.getByRole("button", { name: "Bỏ theo dõi lần bắt đầu" });
    await stopWaiting.waitFor();
    assert.equal((await saved(page, visitorKey)).intent.attempt_id, attempt.attempt_id);
    page.once("dialog", (dialog) => dialog.accept());
    await stopWaiting.click();
    await panel.getByRole("alert").filter({ hasText: "Kết quả trên máy chủ chưa xác nhận" }).waitFor();
    assert.equal((await saved(page, visitorKey)).intent, undefined);
    assert.equal(await panel.getByRole("button", { name: "Bắt đầu ghi phiên" }).isDisabled(), true);
    assert.ok(deniedCalls.length >= 2 && deniedCalls.every((id) => id === attempt.attempt_id));
  });
  console.log("PASS F13 same attempt after reload, explicit local dismissal if proof cannot recover");

  for (const [kind, status, headers] of [
    ["questions", 200, {}],
    ["questions", 200, { "X-AIRC-Submission-Send-Until": new Date(Date.now() - 1000).toISOString() }],
    ["feedback", 401, {}],
    ["feedback", 409, {}],
  ]) {
    const pending = { kind, id: randomUUID(), target: { scope: "room", room: "p507", revision: pkg.revision, object: null } };
    const receipt = { kind, id: randomUUID() };
    const mutations = [];
    await scenario({ [submissionKey]: pending, [receiptsKey]: [receipt] }, async (page) => {
      await page.route("**/api/v1/submissions/**", (route) => {
        if (route.request().method() !== "GET") mutations.push(route.request().method());
        return respond(route, status, status === 200 ? { id: pending.id, kind, status: "prepared" } : {}, headers);
      });
    }, async (page) => {
      await page.locator("#tab-btn-qa").click();
      const panel = page.getByTestId("product-submissions");
      const dismiss = panel.getByRole("button", { name: "Bỏ theo dõi lượt gửi" });
      await dismiss.waitFor();
      assert.equal(await panel.getByRole("button", { name: "Thử gửi lại" }).count(), 0);
      assert.equal((await saved(page, submissionKey)).id, pending.id);
      page.once("dialog", (dialog) => dialog.accept());
      await dismiss.click();
      await panel.getByRole("status").filter({ hasText: "Máy chủ chưa xác nhận xóa" }).waitFor();
      assert.equal(await saved(page, submissionKey), null);
      assert.deepEqual(await saved(page, receiptsKey), [receipt]);
      assert.deepEqual(mutations, []);
    });
  }
  const recoverable = {
    kind: "questions", id: randomUUID(),
    target: { scope: "room", room: "p507", revision: pkg.revision, object: null },
  };
  await scenario({ [submissionKey]: recoverable }, async (page) => {
    await page.route("**/api/v1/submissions/**", (route) => respond(route, 200,
      { id: recoverable.id, kind: recoverable.kind, status: "prepared" },
      { "X-AIRC-Submission-Send-Until": new Date(Date.now() + 60_000).toISOString() }));
  }, async (page) => {
    await page.locator("#tab-btn-qa").click();
    const panel = page.getByTestId("product-submissions");
    await panel.getByRole("button", { name: "Thử gửi lại" }).waitFor();
    assert.equal(await panel.getByRole("button", { name: "Bỏ theo dõi lượt gửi" }).count(), 0);
  });
  console.log("PASS F14 only valid send rights offer retry; local dismissal keeps confirmed receipts");

  const live = fixtureSession();
  const older = { id: randomUUID(), expiresAt: live.delete_expires_at };
  const unrecorded = [{
    id: randomUUID(), schema_version: 2, event_type: "xr_enter", room_visit_id: live.room_visit.id,
    occurred_at: new Date().toISOString(), xr_mode: "immersive-vr", xr_lifecycle_id: randomUUID(),
  }];
  await scenario({ [visitorKey]: { session: live, pending: [], removable: [older], unrecorded } }, async (page) => {
    await page.route("**" + base + "/current", (route) => respond(route, 200, live));
    await page.route("**" + base + "/" + older.id, (route) => respond(route, 401, {}));
  }, async (page) => {
    await page.locator("#tab-btn-session").click();
    const panel = page.getByTestId("product-visitor");
    await panel.getByRole("status").filter({ hasText: "Đang ghi phiên" }).waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await panel.getByRole("button", { name: /^Xóa phiên trước/ }).click();
    await panel.getByRole("alert").filter({ hasText: "chưa xác nhận xóa phiên trước" }).waitFor();
    assert.equal((await saved(page, visitorKey)).proofLost, undefined);
    assert.equal(await panel.getByRole("button", { name: "Kết thúc phiên" }).isEnabled(), true);
    const queued = { ...unrecorded[0], id: randomUUID(), xr_lifecycle_id: randomUUID() };
    await page.evaluate(({ key, item }) => {
      const state = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({ ...state, pending: [item] }));
    }, { key: visitorKey, item: queued });
    page.once("dialog", (dialog) => dialog.accept());
    await panel.getByRole("button", { name: "Xóa thao tác chưa ghi trên máy" }).click();
    await panel.getByRole("alert").filter({ hasText: "Đã xóa thao tác chưa ghi trên trình duyệt" }).waitFor();
    assert.deepEqual(await saved(page, visitorKey), {
      session: live, pending: [queued], removable: [older], unrecorded: [],
    });
  });
  console.log("PASS F15 older deletion failure leaves the active session writable; unrecorded clears locally");
} finally {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
}
