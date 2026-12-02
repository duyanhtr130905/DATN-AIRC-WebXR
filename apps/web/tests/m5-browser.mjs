import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const web = resolve(root, "apps/web");
const out = resolve(root, process.env.M5_BROWSER_OUT || ".local/p507-m5");
const origin = "http://127.0.0.1:5195";
const url = origin + "/?mode=p507-visit&evidence=1";
if (process.argv.includes("--require-r4")) {
    throw new Error("Run the historical R4 visitor suite from commit 541fe0e.");
}
const report = {
    scope: "R5 Chrome missing-asset and capability checks",
    runtime: "IWER 2.8.0 (explicit test fixture, where indicated)",
    head: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
    trackedChanges: Boolean(execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: root, encoding: "utf8" }).trim()),
    os: os.type() + " " + os.release(),
    gpuKpi: "NOT TESTED",
    scenarios: [], console: [],
};
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, [resolve(web, "node_modules/vite/bin/vite.js"), "--port", "5195", "--strictPort"], {
    cwd: web, windowsHide: true, stdio: "ignore",
});
let browser;
let page; let activeRequests = [];
const errors = [];
const data = (locator, attribute, value) => locator.and(page.locator("[data-" + attribute + '="' + value + '"]')).waitFor();
const status = state => data(page.getByTestId("xr-status"), "status", state);
const result = state => data(page.getByTestId("asset-status"), "result", state);

async function scenario(name, expected, run) {
    try {
        const actual = await run();
        assert.deepEqual(activeRequests, [], "The visitor must not call data APIs or send telemetry");
        assert.equal(await page.evaluate(() => window.mediaCalls), 0);
        report.scenarios.push({ name, expected, actual, result: "PASS" });
        console.log("PASS", name);
    } catch (error) {
        report.scenarios.push({ name, expected, actual: String(error), result: "FAIL" });
        throw error;
    }
}

async function open(context, { mock } = {}) {
    if (page) await page.close();
    page = await context.newPage();
    page.setDefaultTimeout(45000);
    page.on("pageerror", error => errors.push(String(error)));
    page.on("console", message => {
        if (["warning", "error"].includes(message.type()) && report.console.length < 100) {
            report.console.push({ type: message.type(), text: message.text() });
        }
    });
    const requests = []; activeRequests = requests;
    page.on("request", request => {
        if (request.method() !== "GET" || /\/api\/|\/ws\//.test(request.url())) requests.push(request.url());
    });
    await page.addInitScript(({ mock }) => {
        window.mediaCalls = 0;
        if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => {
            ++window.mediaCalls;
            throw new Error("Unexpected media access");
        };
        if (!mock) return;
        if (mock === "insecure") Object.defineProperty(window, "isSecureContext", { value: false });
        window.capability = { checks: [], requests: [], available: false };
        const runtime = new EventTarget();
        runtime.isSessionSupported = async mode => {
            window.capability.checks.push(mode);
            return window.capability.available;
        };
        runtime.requestSession = async mode => {
            window.capability.requests.push({ mode, userActive: navigator.userActivation.isActive });
            throw new DOMException("Denied fixture", "NotAllowedError");
        };
        Object.defineProperty(navigator, "xr", { configurable: true, value: runtime });
    }, { mock });
    await page.route("**/p507-r5-assets/asset-manifest.json", route => route.fulfill({ status: 404 }));
    await page.goto(url);
    await page.getByRole("heading", { name: "Tham quan P507" }).waitFor();
    return requests;
}


try {
    for (let i = 0; ; i++) {
        if (await fetch(origin).then(value => value.ok).catch(() => false)) break;
        assert(i < 80 && server.exitCode === null, "Vite failed to start");
        await new Promise(done => setTimeout(done, 200));
    }
    const executablePath = process.env.CHROME_BIN || [
        "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome",
    ].find(existsSync);
    assert(executablePath, "Chrome required");
    browser = await chromium.launch({
        executablePath, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
    });
    report.chrome = browser.version();
    const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
    let requests;
    await scenario("Unsupported and missing R5", "Disabled XR, bounded 404, stable list, no requestSession or sensor call", async () => {
        requests = await open(context, { mock: "unsupported" });
        await data(page.getByTestId("support-immersive-vr"), "support", "unsupported");
        await result("MISSING");
        assert(await page.getByRole("button", { name: "Vào VR" }).isDisabled());
        assert.equal(await page.getByLabel("Đối tượng P507").locator("option").count(), 151);
        assert.deepEqual(await page.evaluate(() => window.capability.requests), []);
        assert.deepEqual(requests, []);
        return "150 placed IDs selectable as a list, missing asset, zero immersive requests";
    });
    await scenario("Insecure context (injected browser state)", "Capability rejected before navigator and without session request", async () => {
        await open(context, { mock: "insecure" });
        await data(page.getByTestId("support-immersive-ar"), "support", "insecure");
        assert.deepEqual(await page.evaluate(() => window.capability.checks), []);
        assert(await page.getByRole("button", { name: "Vào AR" }).isDisabled());
        return "Insecure status, XR capability and session calls = 0";
    });
    assert.deepEqual(errors, []);
    report.result = "PASS";
} catch (error) {
    report.result = "FAIL";
    report.error = String(error);
    report.pageErrors = errors;
    if (page && !page.isClosed()) {
        report.failure = await page.evaluate(() => ({
            events: window.__P507_M5__?.events, frames: window.__P507_M5__?.frames,
            calls: window.iwer?.logs, listeners: window.iwer?.listeners(),
        })).catch(() => null);
        await page.screenshot({ path: resolve(out, "failure.png"), timeout: 10000 }).catch(() => {});
    }
    throw error;
} finally {
    await writeFile(resolve(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
    await browser?.close();
    server.kill();
}
