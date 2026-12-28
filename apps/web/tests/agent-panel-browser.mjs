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
    // No permissions or live audio in automation. Use the real React event handlers.
    await page.addInitScript(()=>{
        window.SpeechRecognition=class {
            start(){ window.capture=this; }
            abort(){ this.aborted=true; }
            stop(){ this.onend(); }
        };
        window.SpeechSynthesisUtterance=class { constructor(text){this.text=text} };
        const synth=Object.assign(new EventTarget(),{
            getVoices:()=>[{localService:true,lang:"vi-VN",voiceURI:"fixture"}],
            speak(u){ window.playback=u; u.onstart(); },
            cancel(){ window.playback.stopped=true; },
        });
        Object.defineProperty(window,"speechSynthesis",{value:synth});
        window.phases=[];
        window.addEventListener("agent-motion",e=>window.phases.push(e.detail.phase));
    });
    await page.reload();
    const button=name=>dock.getByRole("button",{name,exact:true});
    await button("Nói trực tiếp").click();
    const permission=dock.getByRole("checkbox",{name:/Đồng ý cho trình duyệt/});
    const talk=button("Bấm để hỏi");
    assert.equal(await talk.isDisabled(),true);
    await permission.check();
    const posts=[];
    await page.route("**/api/**/ask",route=>{
        posts.push(route.request().postDataJSON());
        return route.fulfill({json:{...answer("Thiết bị đang sẵn sàng"),target_id:ac,provider_status:"structured"}});
    });
    const heard=(text,final=true,finish=true)=>page.evaluate(({text,final,finish})=>{
        const m=window.capture;
        m.onspeechend();
        m.onresult({results:[Object.assign([{transcript:text}],{isFinal:final})]});
        if(finish){m.onend();m.onend()}
    },{text,final,finish});
    await talk.click();
    assert.equal(await page.evaluate(()=>window.capture.lang),"vi-VN");
    await heard("đang nghe",false,false);
    await dock.getByText("đang nghe",{exact:true}).waitFor();
    assert.equal(posts.length,0);
    await heard("Tìm điều hòa không hai");
    await dock.getByText("Đang phát",{exact:true}).waitFor();
    assert.deepEqual(posts,[{agent_id:guide,room:"P507",consent:false,question:"Tìm điều hòa 02"}]);
    assert.equal(await page.evaluate(()=>window.playback.text),"Thiết bị đang sẵn sàng");
    assert.equal(await page.getByTestId("looks").innerText(),"0");
    await talk.click();
    assert.equal(await page.evaluate(()=>window.playback.stopped),true);
    await heard("Nhìn tới đó.");
    await page.waitForFunction(()=>document.querySelector('[data-testid="looks"]').textContent==="1");
    await talk.click();
    await heard("Hỏi tiếp đối tượng này");
    await page.waitForFunction(id=>document.querySelector('[aria-label="Đối tượng hội thoại"]').value===id,ac);
    assert.equal(await permission.isChecked(),false);
    await permission.check();
    await talk.click();
    await heard("Nhìn tới đó");
    await dock.getByText("Chưa có đích để nhìn tới").waitFor();
    await talk.click();
    await heard("Câu chưa chốt",false);
    await dock.getByText(/Chưa nhận đủ câu/).waitFor();
    await talk.click();
    await permission.uncheck();
    assert.equal(await page.evaluate(()=>window.capture.aborted),true);
    await heard("Phản hồi muộn");
    await permission.check();
    await talk.click();
    await page.clock.fastForward(20001);
    await dock.getByText(/Hết thời gian thu/).waitFor();
    await heard("Đã quá giờ");
    await talk.click();
    await page.evaluate(()=>window.capture.onerror());
    await dock.getByText(/Kiểm tra quyền micro/).waitFor();
    await heard("Lỗi quyền");
    await button("Sửa trước khi gửi").click();
    await button("Micro").click();
    await heard("Sửa câu này",true,false);
    await button("Dừng thu").click();
    assert.equal(await dock.getByLabel("Câu hỏi").inputValue(),"Sửa câu này");
    await button("Nói trực tiếp").click();
    await talk.click();
    await button("Dừng / Hủy").click();
    await heard("Sau khi hủy");
    await talk.click();
    await dock.getByLabel("Đối tượng hội thoại").selectOption(guide);
    await heard("Sai vai");
    assert.equal(await permission.isChecked(),false);
    await permission.check();
    await talk.click();
    await page.getByRole("button",{name:"Đổi phiên thử"}).click();
    await heard("Sai phiên");
    await open();
    assert.equal(await permission.isChecked(),false);
    assert.equal(posts.length,1);
    assert.equal(await page.getByTestId("looks").innerText(),"1");
    assert.ok(await page.evaluate(()=>["Đang lắng nghe","Đang phát"].every(s=>window.phases.includes(s))));
    const memory=dock.getByRole("checkbox",{name:/Nhớ đích/});
    assert.equal(await memory.isChecked(),false);
    await memory.check();
    await button("Nói trực tiếp").click();
    await permission.check();
    await talk.click();
    await heard("Tìm điều hòa sẵn sàng");
    await button("Quên").waitFor();
    await talk.click();
    await heard("Nó ở đâu?");
    await dock.getByText("Đang phát",{exact:true}).waitFor();
    assert.equal(posts.at(-1).question,ac+" ở đâu?");
    await button("Quên").click();
    assert.equal(await memory.isChecked(),false);
    await submit("Nó ở đâu?");
    await device.waitFor();
    assert.equal(posts.at(-1).question,"Nó ở đâu?");
    await memory.check();
    await submit("Tìm điều hòa sẵn sàng");
    await button("Quên").waitFor();
    await page.clock.fastForward(300001);
    await device.waitFor({state:"detached"});
    assert.equal(await button("Quên").count(),0);
    console.log("PASS: optional spoken follow-up, forget and expiry");
    console.log("PASS: direct voice, captions, local playback, interruption, look, handoff, late events and manual editing");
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
