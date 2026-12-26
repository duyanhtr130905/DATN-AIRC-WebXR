import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const assetFree = process.argv.includes("--asset-free");
const web = fileURLToPath(new URL("../", import.meta.url));
const root = resolve(web, "../..");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const output = resolve(process.env.GUEST_BROWSER_OUT || (assetFree ? ".local/guest-browser-asset-free" : ".local/guest-browser"));
const executablePath = process.env.CHROME_BIN || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome",
].find(existsSync);
assert.ok(executablePath, "Chrome is required");
let origin = "http://127.0.0.1:4185";
let preview;
if (assetFree) {
  const listener = createServer();
  await new Promise(done => listener.listen(0, "127.0.0.1", done));
  const port = listener.address().port;
  await new Promise(done => listener.close(done));
  origin = "http://127.0.0.1:" + port;
  preview = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--mode", "guest-preview",
    "--outDir", "dist-guest", "--port", String(port), "--strictPort"], { cwd: web, windowsHide: true, stdio: "ignore" });
} else assert.ok((await fetch(origin + "/api/ready")).ok, "Start the isolated Guest Preview first");

const browser = await chromium.launch({
  executablePath,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
const report = { head: git("rev-parse", "HEAD"), trackedChanges: Boolean(git("status", "--porcelain")),
  startedAt: new Date().toISOString(), assetFree, browser: browser.version(), viewport: "390×844, touch", renderer: "SwiftShader", result: "FAIL" };
try {
  if (preview) {
    for (let i = 0; !await fetch(origin).then(r => r.ok).catch(() => false); i++) {
      assert.ok(i < 100 && preview.exitCode === null, "Guest fixture preview did not start");
      await new Promise(done => setTimeout(done, 100));
    }
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const assets = [];
  const errors = [];
  const sockets = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.pathname.includes("/bundle/")) assets.push(url.pathname.split("/").at(-1));
  });
  page.on("websocket", socket => sockets.push(socket.url()));
  await page.addInitScript(() => {
    const originalFetch = window.fetch;
    window.guestReadRequests = [];
    window.fetch = (input, init) => {
      const request = new Request(input, init);
      const { origin, pathname } = new URL(request.url);
      if (origin === location.origin && pathname.startsWith("/api/")) {
        window.guestReadRequests.push({ pathname, credentials: request.credentials });
      }
      return originalFetch(input, init);
    };
    const xr = new EventTarget();
    window.guestXR = { checks: [], calls: [], approveProbe: null, reject: null };
    xr.isSessionSupported = mode => {
      window.guestXR.checks.push(mode);
      if (mode !== "immersive-ar") return Promise.resolve(false);
      return new Promise(resolveProbe => { window.guestXR.approveProbe = resolveProbe; });
    };
    xr.requestSession = (mode, options) => {
      window.guestXR.calls.push({ mode, options, active: navigator.userActivation.isActive });
      return new Promise((_, reject) => { window.guestXR.reject = reject; });
    };
    Object.defineProperty(navigator, "xr", { value: xr });
  });

  const fixtureReadCookies = [];
  if (assetFree) {
    await page.context().addCookies([{ name: "guest_fixture_access", value: "authorized", url: origin }]);
    await page.route("**/api/**", async route => {
      const url = new URL(route.request().url());
      const cookie = await route.request().headerValue("cookie");
      const authorized = cookie?.split("; ").includes("guest_fixture_access=authorized") === true;
      fixtureReadCookies.push({ pathname: url.pathname, authorized });
      await route.fulfill({
        status: authorized ? 200 : 401,
        contentType: "application/json",
        json: url.pathname.includes("/bundle/") ? {} : { data: [], meta: { next_cursor: null } },
      });
    });
  }
  await page.goto(origin + "/spaces");
  assert.equal(await page.getByRole("link", { name: "Quản trị" }).count(), 0);
  await page.getByRole("link", { name: /Mở không gian 3D P507/ }).tap();
  await page.waitForURL(origin + "/visit/p507");
  const ar = page.getByRole("button", { name: "Trải nghiệm AR" });
  await ar.and(page.locator('[data-support="checking"]:disabled')).waitFor();
  assert.equal(await page.evaluate(() => window.guestXR.calls.length), 0);
  await page.evaluate(() => window.guestXR.approveProbe(true));
  assert.equal(await page.locator("#tab-btn-session, #tab-btn-qa").count(), 0);
  await page.locator("#mob-tab-inspector").tap();
  await page.getByRole("region", { name: "Thông tin phòng và đối tượng" }).waitFor();
  assert.equal(await page.getByRole("tablist", { name: "Chế độ bảng thông tin" }).count(), 0);
  await page.locator("#mob-tab-inspector").focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.locator("#mob-tab-list").getAttribute("aria-selected"), "true");
  await page.keyboard.press("ArrowRight");
  await page.getByRole("region", { name: "Thông tin phòng và đối tượng" }).waitFor();
  if (assetFree) {
    await page.waitForFunction(() => document.querySelector('[data-testid="asset-status"]')?.getAttribute("data-result") === "HASH_MISMATCH");
    assert.ok(fixtureReadCookies.some(({ pathname }) => pathname.endsWith("/asset-manifest.json")));
    for (const { pathname, authorized } of fixtureReadCookies) {
      assert.ok(authorized, pathname + " must carry the same-origin cookie");
    }
    assert.equal(await ar.isDisabled(), true);
    assert.equal(await page.evaluate(() => window.guestXR.calls.length), 0);
    assert.equal(await page.evaluate(() => window.__P507_M5__), undefined);
    await mkdir(output, { recursive: true });
    await page.screenshot({ path: resolve(output, "guest-hash-mismatch.png"), animations: "disabled" });
    report.interaction = "Built Guest mobile UI stays read-only; AR stays disabled when the R5 asset cannot be verified";
    report.result = "PASS";
  } else {
    await page.locator('[data-scene-rendered="true"]').waitFor({ timeout: 45000 });
    await ar.and(page.locator(":enabled")).waitFor();
    await page.waitForFunction(() => {
      const paths = window.guestReadRequests.map(request => request.pathname);
      return paths.some(path => path.endsWith("/objects")) && paths.some(path => path.endsWith("/states"));
    });
    const reads = await page.evaluate(() => window.guestReadRequests);
    for (const suffix of ["asset-manifest.json", "P507_R5_PROPOSAL.glb", "/objects", "/states"]) {
      assert.ok(reads.some(({ pathname }) => pathname.endsWith(suffix)), suffix);
    }
    for (const { pathname, credentials } of reads) {
      assert.equal(credentials, "same-origin", pathname);
    }
    const initial = await page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0];
      return {
        domContentLoadedMs: navigation.domContentLoadedEventEnd,
        secureContext: window.isSecureContext,
        canvasCount: document.querySelectorAll("canvas").length,
      };
    });
    assert.ok(initial.secureContext);
    assert.equal(initial.canvasCount, 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    assert.ok((await ar.boundingBox()).height >= 44);
    await ar.tap();
    await page.locator("#viewer-ar-status").getByText("Đang yêu cầu phiên XR…").waitFor();
    assert.equal(await ar.isDisabled(), true);
    await ar.dispatchEvent("click");
    const calls = await page.evaluate(() => window.guestXR.calls);
    assert.deepEqual(calls, [{
      mode: "immersive-ar", options: { requiredFeatures: ["local"], optionalFeatures: ["hit-test"] }, active: true,
    }]);
    await page.evaluate(() => window.guestXR.reject(new DOMException("Test fixture", "NotAllowedError")));
    await page.locator("#viewer-ar-status").getByText(/Quyền XR bị từ chối/).waitFor();
    await ar.and(page.locator(":enabled")).waitFor();
    assert.equal(await page.locator('[data-scene-rendered="true"]').count(), 1);
    await ar.tap();
    await page.evaluate(() => window.guestXR.reject(new DOMException("Test fixture", "NotSupportedError")));
    await page.locator("#viewer-ar-status").getByText(/Runtime không hỗ trợ/).waitFor();
    assert.equal(await page.evaluate(() => window.guestXR.calls.length), 2);
    assert.deepEqual(assets, ["asset-manifest.json", "P507_R5_PROPOSAL.glb"]);
    assert.equal(sockets.length, 1);
    assert.equal(await page.evaluate(() => window.__P507_M5__), undefined);
    assert.deepEqual(errors, []);

    // Show the neutral supported state in the captured browser, without camera or user information.
    await page.reload();
    await ar.and(page.locator('[data-support="checking"]')).waitFor();
    await page.evaluate(() => window.guestXR.approveProbe(true));
    await ar.and(page.locator(":enabled")).waitFor({ timeout: 45000 });
    await mkdir(output, { recursive: true });
    await page.screenshot({ path: resolve(output, "guest-viewer-mobile.png"), animations: "disabled" });
    assert.deepEqual(errors, []);
    Object.assign(report, { result: "PASS", initial, assetsBeforeReload: 2,
      interaction: "one trusted AR request per tap, duplicate blocked, permission failure and retry",
      browserErrors: errors });
  }
} catch (error) {
  report.error = String(error);
  throw error;
} finally {
  await browser.close();
  preview?.kill();
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2));
}
