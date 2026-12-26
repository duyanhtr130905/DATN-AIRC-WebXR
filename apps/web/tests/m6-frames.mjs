import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";

const web = fileURLToPath(new URL("../", import.meta.url));
const root = resolve(web, "../..");
const output = resolve(root, process.env.M6_FRAME_OUT || ".local/m6-frames");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const manifestBytes = await readFile(resolve(root, ".local/p507-r5/served/asset-manifest.json"));
const manifest = JSON.parse(manifestBytes);
const hardwareCandidate = process.argv.includes("--native");
const workload = {
  id: "web-p507-v1", route: "/visit/p507?evidence=1",
  steps: ["Tiến", "Xoay trái", "Xoay phải", "Lùi"],
  warmupMs: 3000, durationMs: 12000, viewport: { width: 1280, height: 720 },
  dpr: 1, quality: "p507-local default", cache: "fresh context, R5 no-store",
  network: "loopback, API offline, no throttling", rooms: 1, synthetic: true,
  revision: manifest.revision, manifestSha256: hash(manifestBytes), glbSha256: manifest.model_sha256,
};
const report = {
  workload, workloadSha256: hash(JSON.stringify(workload)), runnerSha256: hash(await readFile(new URL(import.meta.url))),
  buildIndexSha256: hash(await readFile(resolve(web, "dist-p507-local/index.html"))),
  command: "node apps/web/tests/m6-frames.mjs" + (hardwareCandidate ? " --native" : ""),
  startedUtc: new Date().toISOString(), branch: git("branch", "--show-current"), head: git("rev-parse", "HEAD"),
  webChanges: git("status", "--porcelain", "--", "apps/web"),
  os: [os.type(), os.release(), os.arch()], cpu: os.cpus()[0].model, node: process.version, temperature: null,
  expected: "Complete visible Web3D capture and verify all four pose changes", actual: "FAIL",
  exitCode: 1, kpi: "MT2-03 NOT_RUN representative workload", poses: [], errors: [],
};

function describe(timing) {
  const dt = timing.intervalsMs;
  assert(dt.length && dt.every(ms => Number.isFinite(ms) && ms > 0));
  const elapsedMs = dt.reduce((a, b) => a + b);
  assert(Math.abs(elapsedMs - (timing.lastAt - timing.startedAt)) < 0.001 && elapsedMs >= timing.durationMs);
  const sorted = [...dt].sort((a, b) => a - b);
  const rank = q => sorted[Math.ceil(sorted.length * q) - 1];
  return {
    count: dt.length, elapsedMs, fps: 1000 * dt.length / elapsedMs,
    medianMs: rank(.5), p95Ms: rank(.95), maxMs: sorted.at(-1),
    minIntervalFps: 1000 / sorted.at(-1), p05IntervalFps: 1000 / sorted[dt.length - Math.ceil(.05 * dt.length)],
    over33_333ms: dt.filter(ms => ms > 1000 / 30).length,
  };
}

let server, browser, page;
await mkdir(output, { recursive: true });
try {
  process.env.API_PROXY_TARGET = "http://127.0.0.1:1";
  server = await preview({
    root: web, configLoader: "runner", mode: "p507-local", build: { outDir: "dist-p507-local" },
    preview: { host: "127.0.0.1", port: 49252, strictPort: true },
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (process.platform === "win32"
      ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "/usr/bin/google-chrome"),
    headless: !hardwareCandidate, args: hardwareCandidate ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  report.browser = browser.version();
  page = await browser.newPage({ viewport: workload.viewport, deviceScaleFactor: workload.dpr });
  page.on("pageerror", err => report.errors.push(err.message));
  await page.goto("http://127.0.0.1:49252" + workload.route);
  await page.locator('[data-testid="asset-status"][data-result="E0_SCENE_PASS"][data-sha="' + manifest.model_sha256 + '"]').waitFor({ timeout: 45000 });
  await page.waitForFunction(() => document.querySelector('[data-scene-rendered="true"]') && window.__P507_M5__?.webPose);
  report.listedObjects = await page.locator(".object-picker-btn").count();
  assert.equal(report.listedObjects, 150);
  report.renderer = await page.evaluate(() => window.__P507_M5__.renderer);
  report.rendering = /swiftshader|llvmpipe|software/i.test(report.renderer) ? "software" : "verify driver manually";
  const start = ms => page.evaluate(ms => window.__P507_M5__.startTiming("web", ms), ms);
  const finish = async () => {
    await page.waitForFunction(() => ["complete", "interrupted"].includes(window.__P507_M5__.timing.status));
    assert.equal(await page.evaluate(() => window.__P507_M5__.timing.status), "complete");
  };
  await start(workload.warmupMs);
  await finish();
  await start(workload.durationMs);
  const sample = () => page.evaluate(() => {
    const { timing, webPose } = window.__P507_M5__;
    return { elapsedMs: timing.lastAt - timing.startedAt, pose: webPose, status: timing.status };
  });
  await page.waitForFunction(() => window.__P507_M5__.timing.status === "recording");
  report.poses.push(await sample());
  for (const [i, name] of workload.steps.entries()) {
    await page.waitForFunction(target => {
      const t = window.__P507_M5__.timing;
      return t.lastAt - t.startedAt >= target;
    }, workload.durationMs * (i + 1) / 5);
    const previous = report.poses.at(-1).pose;
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForFunction(({ previous, turn }) => {
      const p = window.__P507_M5__.webPose;
      return turn ? Math.abs(p.yaw - previous.yaw) > .01 : Math.hypot(p.x - previous.x, p.z - previous.z) > .01;
    }, { previous, turn: i === 1 || i === 2 }, { timeout: 5000 });
    const after = await sample();
    report.poses.push({ name, ...after });
    assert.equal(after.status, "recording");
  }
  await finish();
  report.raw = await page.evaluate(() => window.__P507_M5__.timing);
  report.summary = describe(report.raw);
  assert.deepEqual(report.errors, []);
  report.actual = "PASS collector only";
  report.exitCode = 0;
  console.log(report.renderer, report.summary);
} catch (error) {
  report.errors.push(String(error));
  report.raw ??= await page?.evaluate(() => window.__P507_M5__?.timing).catch(() => null);
  throw error;
} finally {
  report.finishedUtc = new Date().toISOString();
  await writeFile(resolve(output, "web-p507.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close();
  await server?.close();
}
