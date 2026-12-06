import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:4185";
const output = resolve(process.env.GUEST_BROWSER_OUT || ".local/guest-browser");
const executablePath = process.env.CHROME_BIN || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome",
].find(existsSync);
assert.ok(executablePath, "Chrome is required");
assert.ok((await fetch(origin + "/api/ready")).ok, "Start the isolated Guest Preview first");

const browser = await chromium.launch({
  executablePath,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
const report = { browser: browser.version(), viewport: "390×844, touch", renderer: "SwiftShader", result: "FAIL" };
try {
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

  await page.goto(origin + "/spaces");
  assert.equal(await page.getByRole("link", { name: "Quản trị" }).count(), 0);
  await page.getByRole("link", { name: /Mở không gian 3D P507/ }).tap();
  await page.waitForURL(origin + "/visit/p507");
  const ar = page.getByRole("button", { name: "Trải nghiệm AR" });
  await ar.and(page.locator('[data-support="checking"]:disabled')).waitFor();
  assert.equal(await page.evaluate(() => window.guestXR.calls.length), 0);
  await page.evaluate(() => window.guestXR.approveProbe(true));
  await page.locator('[data-scene-rendered="true"]').waitFor({ timeout: 45000 });
  await ar.and(page.locator(":enabled")).waitFor();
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
} catch (error) {
  report.error = String(error);
  throw error;
} finally {
  await browser.close();
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2));
}
