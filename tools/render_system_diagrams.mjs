import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "../apps/web/node_modules/playwright/index.mjs";

const [bundle, outArg, plantuml] = process.argv.slice(2);
assert.ok(bundle && outArg, "Usage: node tools/render_system_diagrams.mjs <mermaid.min.js> <output-dir> [plantuml.jar]");
const source = (await readFile(new URL("../docs/design/DIAGRAMS.md", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
const captures = [...source.matchAll(/^## (DIA-\d+) .+\n[\s\S]*?^```(mermaid|plantuml)\n([\s\S]*?)^```$/gm)];
assert.ok(captures.length, "No diagrams found");
assert.equal(captures.length, [...source.matchAll(/^```(?:mermaid|plantuml)$/gm)].length);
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
  await page.evaluate(() => window.mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    htmlLabels: false,
    theme: "neutral",
    fontFamily: "Arial",
    er: { fontSize: 18, minEntityWidth: 125, entityPadding: 10, nodeSpacing: 28, rankSpacing: 42 },
    sequence: { diagramMarginX: 12, actorMargin: 20, width: 105, wrap: true },
  }));
  for (const [, id, language, diagram] of captures) {
    try {
      let svg;
      if (language === "plantuml") {
        assert.ok(plantuml, "Provide a project-local PlantUML JAR");
        svg = execFileSync("java", ["-jar", resolve(plantuml), "-charset", "UTF-8", "-failfast2", "-tsvg", "-pipe"], {
          input: diagram, encoding: "utf8",
        });
      } else {
        svg = await page.evaluate(async ({ id, diagram }) => {
          await window.mermaid.parse(diagram);
          return (await window.mermaid.render(id, diagram)).svg;
        }, { id, diagram });
      }
      const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1];
      assert.ok(viewBox && !svg.includes("Syntax Error?"), "Valid SVG required");
      await writeFile(resolve(out, id + ".svg"), svg);
      results.push({ id, language, status: "PASS", viewBox });
    } catch (error) {
      results.push({ id, language, status: "FAIL", error: error.message });
    }
  }
} finally {
  await browser.close();
}
await writeFile(resolve(out, "report.json"), JSON.stringify(results, null, 2) + "\n");
for (const result of results) console.log(result.id, result.status, result.error ?? result.viewBox);
assert.ok(results.every((result) => result.status === "PASS"), "A diagram failed to parse or render");
