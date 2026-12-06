import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const web = fileURLToPath(new URL("../", import.meta.url));
const root = resolve(web, "../..");
const output = resolve(root, ".local/xr-lifecycle");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const report = { head: git("rev-parse", "HEAD"), trackedChanges: Boolean(git("status", "--porcelain")),
  startedAt: new Date().toISOString(), command: "node apps/web/tests/xr-lifecycle-browser.mjs",
  scope: "Controlled native-session grants, renderer/store handoff and browser events", result: "FAIL", cases: [] };
const executablePath = process.env.CHROME_BIN || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome",
].find(existsSync);
assert.ok(executablePath, "Chrome required");
const listener = createServer();
await new Promise(done => listener.listen(0, "127.0.0.1", done));
const port = listener.address().port;
await new Promise(done => listener.close(done));
const url = "http://127.0.0.1:" + port + "/tests/xr-lifecycle.html";
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--port", String(port), "--strictPort"],
  { cwd: web, windowsHide: true, stdio: "ignore" });

let browser;
try {
  for (let i = 0; !await fetch(url).then(r => r.ok).catch(() => false); i++) {
    assert.ok(i < 100 && vite.exitCode === null, "Vite failed to serve the fixture");
    await new Promise(resolveReady => setTimeout(resolveReady, 100));
  }
  browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
  report.browser = browser.version();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  const status = phase => page.locator("#phase").getByText(phase, { exact: true }).waitFor();
  const ready = () => page.locator('#phase[data-ready="true"]').waitFor();
  const requests = () => page.evaluate(() => window.lifecycle.calls);
  const ar = () => page.getByRole("button", { name: "AR", exact: true }).click();
  const ask = async () => { const index = (await requests()).length; await ar(); await status("requesting"); return index; };
  const grant = index => page.evaluate(index => window.lifecycle.grant(index), index);
  const check = async (name, work) => { await work(); report.cases.push({ name, result: "PASS" }); };
  await page.goto(url);
  await ready();

  await check("One trusted request, duplicate and denied permission", async () => {
    const index = await ask();
    await ar();
    assert.deepEqual(await requests(), [{ mode: "immersive-ar", activated: true }]);
    await page.evaluate(index => window.lifecycle.grants[index].reject(new DOMException("Denied", "NotAllowedError")), index);
    await status("denied");
  });

  for (const [name, interrupt] of [
    ["DOM hidden and visible again", () => {
      window.lifecycle.hidden = true;
      document.dispatchEvent(new Event("visibilitychange"));
      window.lifecycle.hidden = false;
      document.dispatchEvent(new Event("visibilitychange"));
    }],
    ["pagehide then pageshow", () => {
      window.dispatchEvent(new PageTransitionEvent("pagehide"));
      window.dispatchEvent(new PageTransitionEvent("pageshow"));
    }],
    ["renderer replaced", () => window.lifecycle.replaceRenderer()],
    ["context lost and restored before grant", () => { window.lifecycle.lose(); window.lifecycle.restore(); }],
    ["native session granted without store ownership", () => { window.lifecycle.storeOwns = false; }],
  ]) {
    await check(name, async () => {
      const index = await ask();
      await page.evaluate(interrupt);
      await grant(index);
      await status("aborted");
      assert.equal((await page.evaluate(() => window.lifecycle.closes)).at(-1), index);
      await page.evaluate(() => { window.lifecycle.storeOwns = true; });
    });
  }

  await check("Route teardown holds claim until obsolete session closes", async () => {
    const index = await ask();
    await page.evaluate(() => window.lifecycle.unmount());
    await page.locator("#ar").waitFor({ state: "detached" });
    await page.evaluate(() => window.lifecycle.mount());
    await ready();
    await ar();
    assert.equal((await requests()).length, index + 1);
    await grant(index);
    await page.waitForFunction(index => window.lifecycle.closes.includes(index), index);
    await status("idle");
  });

  await check("Active visibility, ending guard and VR re-entry", async () => {
    const index = await ask();
    await grant(index);
    await status("active");
    await page.evaluate(() => {
      window.lifecycle.hidden = true;
      document.dispatchEvent(new Event("visibilitychange"));
      window.lifecycle.hidden = false;
      document.dispatchEvent(new Event("visibilitychange"));
      window.lifecycle.holdClose = true;
    });
    await status("active");
    await page.getByRole("button", { name: "Exit" }).click();
    await status("ending");
    await ar();
    assert.equal((await requests()).length, index + 1);
    await page.evaluate(() => { window.lifecycle.completeClose(); window.lifecycle.holdClose = false; });
    await status("ended");
    await page.getByRole("button", { name: "VR" }).click();
    await grant(index + 1);
    await page.locator('#phase[data-active="immersive-vr"]').waitFor();
    await page.evaluate(() => window.lifecycle.runtimeEnd());
    await status("ended");
  });

  await check("Context loss closes active XR, then AR re-entry works", async () => {
    let index = await ask();
    await grant(index);
    await status("active");
    await page.evaluate(() => window.lifecycle.lose());
    await status("context-lost");
    await page.evaluate(() => window.lifecycle.restore());
    await status("idle");
    index = await ask();
    await grant(index);
    await status("active");
    await page.evaluate(() => window.lifecycle.runtimeEnd());
    await status("ended");
  });

  assert.deepEqual(errors, []);
  report.result = "PASS";
} catch (error) {
  report.error = String(error);
  throw error;
} finally {
  await browser?.close();
  vite.kill();
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2));
}
