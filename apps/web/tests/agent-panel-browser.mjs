import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
let browser;
const guide = "P507-GUIDE";
const ac = "P507-AC-02";
const lecturer = "P507-LECTURER";
try {
    browser = await chromium.launch({
        executablePath: process.env.CHROME_BIN,
        headless: true,
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    await page.route(`${origin}/__agent-panel-fixture`, route => route.fulfill({
        contentType: "text/html",
        body: awaitFixtureHtml(),
    }));
    await page.route("**/api/agents?room=P507", route => route.fulfill({ json: {
        agents: [
            {id:guide, name:"Hướng dẫn viên", kind:"guide", version:1, object_id:null},
            {id:ac, name:"Điều hòa 02", kind:"equipment", version:1, object_id:null},
            {id:lecturer, name:"Giảng viên", kind:"human", version:1, object_id:null},
        ],
    }}));
    await page.goto(`${origin}/__agent-panel-fixture`);
    const dock = page.getByRole("complementary", { name:"Hỏi đáp P507" });
    const open = () => dock.getByRole("button", {name:/^Hỏi ·/}).click();
    const consent = dock.getByRole("checkbox", { name:/Đồng ý lưu chỉ số/ });
    const submit = async (question = "Giới thiệu phòng") => {
        await dock.getByLabel("Câu hỏi").fill(question);
        await dock.getByRole("button", {name:"Gửi",exact:true}).click();
    };

    async function pending(path, action) {
        const pattern = `**${path}`;
        let arrived;
        let release;
        let drained;
        const requestSeen = new Promise(resolve => { arrived = resolve; });
        const blocked = new Promise(resolve => { release = resolve; });
        const handled = new Promise(resolve => { drained = resolve; });
        await page.route(pattern, async route => {
            arrived();
            await blocked;
            try {
                await route.fulfill({json:answer("phản hồi cũ")});
            } catch (error) {
                if (!/aborted|closed|Invalid InterceptionId|Invalid requestId/i.test(String(error))) {
                    throw error;
                }
            } finally {
                drained();
            }
        }, {times:1});
        await submit();
        await requestSeen;
        const aborted = page.waitForEvent("requestfailed", {
            predicate: request => request.url().endsWith(path),
        });
        try {
            await action();
            assert.match((await aborted).failure().errorText, /ABORTED/);
        } finally {
            release();
            await handled;
        }
        assert.doesNotMatch(await dock.innerText(), /phản hồi cũ/);
    }

    await open();
    await pending("/api/agents/ask", () =>
        page.getByRole("button", {name:"Đổi revision"}).click());
    await open();
    await pending("/api/agents/ask", () =>
        dock.getByRole("button", {name:"Dừng / Hủy"}).click());
    await page.clock.install();
    await pending("/api/agents/ask", () => page.clock.fastForward(15001));
    await dock.getByText("Hết thời gian chờ", {exact:true}).waitFor();
    await consent.check();
    await pending("/api/v1/visitor/product/agents/ask", () =>
        page.getByRole("button", {name:"Đổi phiên thử"}).click());
    await open();
    assert.equal(await consent.isChecked(), false);
    await pending("/api/agents/ask", () =>
        dock.getByLabel("Đối tượng hội thoại").selectOption(lecturer));
    await dock.getByLabel("Đối tượng hội thoại").selectOption(guide);
    await pending("/api/agents/ask", () =>
        dock.getByRole("button", {name:"Thu gọn"}).click());
    await dock.getByRole("button", {name:/^Mở ·/}).click();
    await pending("/api/agents/ask", () =>
        page.getByRole("button", {name:"Đóng phiên thử"}).click());
    await open();
    assert.equal(await consent.count(), 0);
    await pending("/api/agents/ask", () =>
        page.evaluate(() => window.dispatchEvent(new Event("offline"))));

    await pending("/api/agents/ask", async () => {
        await page.route("**/api/agents/ask", route => route.fulfill({json:answer("Đoạn có nguồn")}),
            {times:1});
        await submit("Mục tiêu mới");
    });
    await dock.getByText("Đoạn có nguồn", {exact:true}).waitFor();
    await dock.getByText(/Bộ chọn phản hồi chậm/).waitFor();
    const handoff = dock.getByRole("button", {name:/Hỏi tiếp · Giảng viên/});
    assert.equal(await dock.getByRole("button", {name:/Nhìn tới.*LECTURER/}).count(), 0);
    await handoff.click();
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), lecturer);
    await dock.getByLabel("Đối tượng hội thoại").selectOption(guide);
    assert.equal(await handoff.count(), 0);
    await dock.getByLabel("Đối tượng hội thoại").selectOption(lecturer);
    await dock.getByRole("button", {name:"Kết thúc"}).click();
    await open();
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), guide);
    assert.equal(await dock.getByText("Đoạn có nguồn", {exact:true}).count(), 0);
    const device = dock.getByRole("button", {name:"Hỏi tiếp · Điều hòa 02"});
    for (const accept of [false, true]) {
        await page.route("**/api/agents/ask", route => route.fulfill({json:{
            ...answer("Chọn hỏi tiếp với Điều hòa 02"), target_id:ac, provider_status:"structured",
        }}), {times:1});
        await submit("Nối tôi sang đại diện của máy lạnh số 02 để hỏi chi tiết tình trạng");
        await device.waitFor();
        assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), guide);
        if (accept) await device.click();
        else await dock.getByRole("button", {name:"Dừng / Hủy"}).click();
        assert.equal(await device.count(), 0);
        assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), accept ? ac : guide);
        assert.equal(await page.getByTestId("looks").innerText(), "0");
    }
    console.log("PASS: session ID/status, agent switch, minimize, offline, goal replacement, timeout fallback, follow-up without camera, reset on finish");
} finally {
    await browser?.close();
    await server.close();
}

function answer(reply) {
    return {agent_id:guide, answer:reply, status:"ok", target_id:lecturer, source:"fixture",
        version:1, elapsed_ms:1, metrics_recorded:false, provider_status:"timeout"};
}

function awaitFixtureHtml() {
    return '<!doctype html><html lang="vi"><meta charset="utf-8"><div id="root"></div>' +
        '<script type="module">import RefreshRuntime from "/@react-refresh";' +
        'RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};' +
        'window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;' +
        'await import("/tests/agent-panel-fixture.tsx");</script></html>';
}
