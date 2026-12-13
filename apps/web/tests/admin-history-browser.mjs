import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build } from "vite";

const bundle = await build({
  configFile: false, logLevel: "error", esbuild: { jsx: "automatic" },
  build: { write: false, lib: { entry: fileURLToPath(new URL("./history-fixture.jsx", import.meta.url)),
    name: "HistoryFixture", formats: ["iife"] } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ||
  (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "/usr/bin/google-chrome") });
try {
  for (const mode of ["switch", "version", "late-error", "new-error", "unmount"]) {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    page.on("pageerror", e => console.error(e.message));
    await page.setContent('<div id="root"></div>');
    await page.addScriptTag({ content: bundle[0].output[0].code });
    const show = (id, version) => page.evaluate(args => window.show(...args), [id, version]);
    const request = async (n, id, after) => {
      await page.waitForFunction(i => !!window.pending[i], n);
      assert.deepEqual(await page.evaluate(i => {
        const p = window.pending[i];
        return [p.id, p.after];
      }, n), [id, after]);
    };
    const finish = (n, end, next = null) => page.evaluate(async ([i, end, next]) => {
      const p = window.pending[i];
      if (!end) p.reject(new Error("fixture"));
      else p.resolve({ data: Array.from({ length: end - p.after }, (_, index) => ({
        id: p.id, version: p.after + index + 1, value: { activity: p.id },
      })), next_after_version: next });
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, [n, end, next]);
    await show("A", 101);
    await page.getByTestId("history-toggle-A").click();
    await request(0, "A", 0);
    await finish(0, 100, 100);
    const more = page.locator('[data-testid^="history-list-"] button');
    await more.click();
    await request(1, "A", 100);
    if (mode === "unmount") {
      await page.evaluate(() => window.dispose());
      await finish(1, 101);
      assert.equal(await page.locator("#root").innerText(), "");
    } else {
      const id = mode === "version" ? "A" : "B";
      await show(id, 102);
      await request(2, id, 0);
      const list = page.getByTestId("history-list-" + id);
      if (mode === "late-error") {
        await finish(1, 0);
        assert.equal(await list.getByRole("alert").count(), 0);
        assert.match(await list.innerText(), /Đang tải/);
      }
      await finish(2, 100, 100);
      if (mode === "new-error") {
        await more.click();
        await request(3, id, 100);
        await finish(3, 0);
        await list.getByRole("alert").waitFor();
      }
      if (mode !== "late-error") await finish(1, 101);
      assert.equal(await list.locator("strong").count(), 100, mode);
      assert.equal(await more.count(), 1, mode);
      assert.equal(await list.getByRole("alert").count(), mode === "new-error" ? 1 : 0);
      await more.click();
      const last = mode === "new-error" ? 4 : 3;
      await request(last, id, 100);
      await finish(last, 102);
      assert.deepEqual(await list.locator("strong").allTextContents(),
        Array.from({ length: 102 }, (_, i) => "v" + (i + 1) + " · " + id));
      assert.equal(await list.getByRole("alert").count(), 0);
      assert.equal(await more.count(), 0);
    }
    assert.equal(await page.evaluate(() => window.pending[1].signal?.aborted), true);
    console.log("PASS history", mode);
    await page.close();
  }
} finally {
  await browser.close();
}
