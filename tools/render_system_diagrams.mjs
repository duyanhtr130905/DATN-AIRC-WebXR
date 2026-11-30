import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "../apps/web/node_modules/playwright/index.mjs";

const [bundle, outArg] = process.argv.slice(2);
assert.ok(bundle && outArg, "Usage: node tools/render_system_diagrams.mjs <mermaid.min.js> <output-dir>");
const source = (await readFile(new URL("../docs/design/DIAGRAMS.md", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
const captures = [...source.matchAll(/^## (DIA-\d+) .+\n[\s\S]*?^\x60\x60\x60mermaid\n([\s\S]*?)^\x60\x60\x60$/gm)];
assert.ok(captures.length, "No diagrams found");
assert.equal(captures.length, [...source.matchAll(/^\x60\x60\x60mermaid$/gm)].length);
const out = resolve(outArg);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}),
});
const results = [];
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html lang='vi'><meta charset='UTF-8'><body></body></html>");
  await page.addScriptTag({ path: resolve(bundle) });
  await page.evaluate(() => window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict" }));
  for (const [, id, diagram] of captures) {
    try {
      const rendered = await page.evaluate(async ({ id, diagram }) => {
        await window.mermaid.parse(diagram);
        const { svg } = await window.mermaid.render(id, diagram);
        const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
        const viewBox = doc.documentElement.getAttribute("viewBox");
        if (doc.documentElement.localName !== "svg" || !viewBox) throw new Error("Rendered SVG has no viewBox");
        return { svg, viewBox };
      }, { id, diagram });
      await writeFile(resolve(out, id + ".svg"), rendered.svg);
      results.push({ id, status: "PASS", viewBox: rendered.viewBox });
    } catch (error) {
      results.push({ id, status: "FAIL", error: error.message });
    }
  }
} finally {
  await browser.close();
}
await writeFile(resolve(out, "report.json"), JSON.stringify(results, null, 2) + "\n");
for (const result of results) console.log(result.id, result.status, result.error ?? result.viewBox);
assert.ok(results.every((result) => result.status === "PASS"), "A diagram failed to parse or render");
