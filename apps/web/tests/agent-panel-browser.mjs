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
    let conflict=false;
    await page.route("**/api/agents/task", route=>{
        const {action,task_id}=route.request().postDataJSON();
        if(!route.request().headers()["x-airc-conversation"])return route.fulfill({status:422});
        if(action!=="cancel" && conflict)return route.fulfill({status:409});
        return route.fulfill({json:{action,target_id:action==="cancel"?null:task_id==="l".repeat(32)?lecturer:ac}});
    });
    await page.goto(`${origin}/__agent-panel-fixture`);
    const dock = page.getByRole("complementary", { name:"Hỏi đáp P507" });
    const open = () => dock.getByRole("button", {name:/^Hỏi ·/}).click();
    await dock.getByRole("button",{name:/^Hỏi ·/}).waitFor();
    await dock.evaluate((panel,id)=>{
        panel.style.cssText="position:absolute;top:1150px;bottom:auto;height:440px";
        window.dispatchEvent(new CustomEvent("agent-select",{detail:id}));
    },ac);
    await dock.getByLabel("Đối tượng hội thoại").waitFor();
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(),ac);
    await page.waitForFunction(()=>{
        const panel=document.querySelector(".agent-dock");
        const bounds=panel.getBoundingClientRect();
        return document.activeElement===panel && bounds.top>=72 && bounds.bottom<=innerHeight;
    });
    await dock.getByRole("button",{name:"Kết thúc"}).click();
    await dock.evaluate(panel=>{panel.removeAttribute("style");window.scrollTo(0,0)});
    // UI-P507-01: neither the composer nor the header may cover the scrollport.
    await open();
    for (const width of [320, 390, 1366]) {
        await page.setViewportSize({width, height: 844});
        await dock.getByLabel("Câu hỏi").waitFor();
        const bounds = await dock.evaluate(panel => {
            const scroll = panel.querySelector(".agent-scroll");
            const form = panel.querySelector(".agent-footer");
            const header = panel.querySelector(".agent-toolbar");
            scroll.scrollTop = scroll.scrollHeight;
            const box = scroll.getBoundingClientRect();
            const bottom = form.getBoundingClientRect();
            const inside = box.top >= header.getBoundingClientRect().bottom - 1 &&
                box.height > 80 && box.bottom <= bottom.top + 1 && bottom.bottom <= innerHeight;
            const fits = form.scrollWidth <= form.clientWidth + 1 &&
                scroll.scrollWidth <= scroll.clientWidth + 1;
            scroll.scrollTop = 0;
            return {inside, fits};
        });
        assert.deepEqual(bounds, {inside:true, fits:true}, "panel at " + width);
    }
    // DEC-P507-07: emulate the real short scene, not just a full-height fixture.
    await dock.evaluate(panel=>{
        const stage=panel.parentElement;
        stage.classList.add("viewer-stage");
        stage.style.cssText="position:relative;height:320px;overflow:hidden";
    });
    for (const [width,height] of [[320,720],[390,844]]) {
        await page.setViewportSize({width,height});
        const readable=await dock.evaluate(panel=>{
            const area=panel.querySelector(".agent-scroll");
            const bounds=area.getBoundingClientRect();
            return bounds.height>=270 && area.scrollWidth<=area.clientWidth+1 &&
                panel.getBoundingClientRect().bottom<=innerHeight;
        });
        assert.ok(readable,"reading area at "+width);
    }
    await dock.getByRole("button",{name:"Thu gọn"}).click();
    assert.equal(await dock.evaluate(el=>getComputedStyle(el).position),"absolute");
    await dock.evaluate(panel=>{
        panel.parentElement.classList.remove("viewer-stage");
        panel.parentElement.removeAttribute("style");
    });
    await dock.getByRole("button",{name:/^Mở ·/}).click();
    await page.setViewportSize({width:390,height:844});
    const picker = dock.getByLabel("Đối tượng hội thoại");
    await picker.selectOption(ac);
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Đối tượng hội thoại");
    await dock.getByRole("button",{name:"Kết thúc"}).click();
    console.log("PASS: panel at 320, 390 and 1366 px, no overlap, keyboard focus after role switch");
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
    await dock.getByRole("group",{name:"Soạn nhanh"}).getByRole("button",{name:"Gặp giảng viên"}).click();
    assert.match(await dock.getByLabel("Câu hỏi",{exact:true}).inputValue(), /giảng viên/);
    const quick=dock.getByRole("group",{name:"Soạn nhanh"});
    assert.equal(await quick.getByRole("button",{name:"Tìm thiết bị"}).isDisabled(),true);
    assert.equal(await quick.getByRole("button",{name:"So sánh"}).count(),0);
    assert.equal(await dock.locator(".agent-answer").count(),0);
    await dock.getByLabel("Câu hỏi",{exact:true}).fill("");
    let releaseDraft;
    const heldDraft = new Promise(resolve => {releaseDraft=resolve});
    await page.route("**/api/agents/ask", async route=>{
        await heldDraft;
        await route.fulfill({json:{...answer("Đã trả lời câu đầu"),target_id:null,task_id:null}});
    },{times:1});
    const submitted=page.waitForRequest(r=>r.url().endsWith("/api/agents/ask"));
    await submit("Câu đầu");
    await submitted;
    await dock.getByLabel("Câu hỏi",{exact:true}).fill("Câu tiếp theo");
    releaseDraft();
    await dock.getByText("Đã trả lời câu đầu",{exact:true}).waitFor();
    assert.equal(await dock.getByLabel("Câu hỏi",{exact:true}).inputValue(),"Câu tiếp theo");
    await pending("/api/agents/ask", () =>
        page.getByRole("button", {name:"Đổi revision"}).click());
    await open();
    await pending("/api/agents/ask", () =>
        dock.getByRole("button", {name:"Dừng / Hủy"}).click());
    await page.clock.install();
    await pending("/api/agents/ask", () => page.clock.fastForward(15001));
    await dock.getByText("Hết thời gian chờ", {exact:true}).waitFor();
    const summary=dock.getByText("Hiệu năng theo vai thực thi",{exact:true});
    await page.route("**/api/v1/visitor/product/agents/ask",route=>route.fulfill({json:{
        ...answer("Đề xuất điều hòa"),metrics_recorded:true,target_id:ac,task_id:"a".repeat(32),
        steps:[{receiver:guide,subject:ac,executor:ac,executor_version:2,execution_ms:0.125,
            action:"equipment_status",source:"fixture"}],
    }}),{times:1});
    await page.route("**/api/v1/visitor/product/agents/task",route=>
        route.fulfill({json:{action:"cancel",target_id:null}}),{times:1});
    await consent.check();
    await submit("Tìm điều hòa");
    await summary.click();
    await dock.getByText(/Trung bình 125\.0 µs/).waitFor();
    assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true);
    const cancelled=page.waitForRequest(req=>req.url().endsWith("/product/agents/task"));
    await consent.uncheck();
    assert.equal((await cancelled).postDataJSON().action,"cancel");
    assert.equal(await dock.getByText("Nhìn tới "+ac).count(),0);
    await dock.getByRole("button",{name:"Thu gọn"}).click();
    assert.equal(await summary.count(),0);
    await dock.getByRole("button",{name:/^Mở ·/}).click();
    await consent.check();
    await pending("/api/v1/visitor/product/agents/ask", () =>
        page.getByRole("button", {name:"Đổi phiên thử"}).click());
    await open();
    assert.equal(await consent.isChecked(), false);
    assert.equal(await summary.count(),0);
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
    assert.equal(await dock.getByRole("button", {name:/Nhìn tới.*(?:LECTURER|Giảng viên)/}).count(), 0);
    await handoff.click();
    await handoff.waitFor({state:"detached"});
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), lecturer);
    await dock.getByLabel("Đối tượng hội thoại").selectOption(guide);
    assert.equal(await handoff.count(), 0);
    await dock.getByLabel("Đối tượng hội thoại").selectOption(lecturer);
    await dock.getByRole("button", {name:"Kết thúc"}).click();
    await open();
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), guide);
    assert.equal(await dock.getByText("Đoạn có nguồn", {exact:true}).count(), 0);
    let guidedRequests=0;
    const guidedRoute=route=>{
        guidedRequests++;
        return route.fulfill({json:{...answer("Hỏi giảng viên"),provider_status:"structured"}});
    };
    await page.route("**/api/agents/ask",guidedRoute);
    await submit("Đưa tôi tới giảng viên");
    const suggest=dock.getByRole("button",{name:"Hỏi về nghiên cứu",exact:true});
    await suggest.waitFor();
    const draft=dock.getByLabel("Câu hỏi",{exact:true});
    await draft.fill("Đang soạn");
    assert.ok(await suggest.isDisabled());
    await draft.fill("");
    await suggest.click();
    assert.equal(await draft.inputValue(),"Giảng viên nghiên cứu lĩnh vực gì?");
    assert.equal(guidedRequests,1);
    assert.equal(await page.getByTestId("looks").innerText(),"0");
    await page.unroute("**/api/agents/ask",guidedRoute);
    console.log("PASS: public follow-up only composes a question and never replaces typed content");
    const device = dock.getByRole("button", {name:"Hỏi tiếp · Điều hòa 02"});
    for (const accept of [false, true]) {
        await page.route("**/api/agents/ask", route => route.fulfill({json:{
            ...answer("Chọn hỏi tiếp với Điều hòa 02"), target_id:ac,task_id:"a".repeat(32), provider_status:"structured",
        }}), {times:1});
        await submit("Nối tôi sang đại diện của máy lạnh số 02 để hỏi chi tiết tình trạng");
        await device.waitFor();
        assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), guide);
        if (accept) { await device.click(); await device.waitFor({state:"detached"}); }
        else await dock.getByRole("button", {name:"Dừng / Hủy"}).click();
        assert.equal(await device.count(), 0);
        assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(), accept ? ac : guide);
        assert.equal(await page.getByTestId("looks").innerText(), "0");
    }
    // No permissions or live audio in automation. Use the real React event handlers.
    await page.addInitScript(()=>{
        window.SpeechRecognition=class {
            static async available(options){
                if(!options.processLocally || options.langs[0]!=="vi-VN")throw Error("wrong language");
                if(!window.installs)return "downloadable";
                if(!window.checks++)return "downloading";
                return "available";
            }
            static async install(options){
                if(!options.processLocally || options.langs[0]!=="vi-VN")throw Error("wrong installation");
                window.checks=0;
                window.installs=(window.installs??0)+1;
                return true;
            }
            get processLocally(){ return this.local??false; }
            set processLocally(value){ this.local=value; }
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
    const localMode=dock.getByLabel("Chỉ nhận dạng trên máy này");
    await button("Thử giọng đọc").click();
    assert.match(await page.evaluate(()=>window.playback.text),/Xin chào/);
    await talk.click();
    await localMode.check();
    assert.equal(await page.evaluate(()=>window.capture.aborted),true);
    assert.equal(await talk.isDisabled(),true);
    const consentLocal=dock.getByLabel(/Đồng ý dùng micro trên máy/);
    await button("Cài tiếng Việt").waitFor();
    assert.equal(await page.evaluate(()=>window.installs??0),0);
    assert.equal(await consentLocal.isDisabled(),true);
    await button("Cài tiếng Việt").click();
    await dock.getByText(/Trình duyệt đang tải/).waitFor();
    assert.equal(await consentLocal.isDisabled(),true);
    await page.clock.fastForward(3100);
    await dock.getByText(/Tiếng Việt đã sẵn sàng/).waitFor();
    assert.equal(await page.evaluate(()=>window.installs),1);
    assert.equal(await talk.isDisabled(),true);
    await consentLocal.check();
    await talk.click();
    assert.equal(await page.evaluate(()=>window.capture.processLocally),true);
    await page.evaluate(()=>window.capture.onerror({error:"language-not-supported"}));
    await dock.getByText(/Thiếu gói nhận dạng/).waitFor();
    assert.equal(await consentLocal.isChecked(),false);
    assert.equal(await talk.isDisabled(),true);
    assert.equal(await localMode.isChecked(),true);
    assert.equal(await page.evaluate(()=>window.installs),1);
    await localMode.uncheck();
    assert.equal(await talk.isDisabled(),true);
    await permission.check();
    const posts=[];
    await page.route("**/api/**/ask",route=>{
        posts.push(route.request().postDataJSON());
        return route.fulfill({json:{...answer("Thiết bị đang sẵn sàng"),target_id:ac,task_id:"a".repeat(32),provider_status:"structured"}});
    });
    const heard=(text,final=true,finish=true)=>page.evaluate(({text,final,finish})=>{
        const m=window.capture;
        m.onspeechend();
        m.onresult({results:[Object.assign([{transcript:text}],{isFinal:final})]});
        if(finish){m.onend();m.onend()}
    },{text,final,finish});
    await dock.getByLabel("Câu hỏi",{exact:true}).fill("Tìm điều hòa 02");
    await talk.click();
    assert.equal(await page.evaluate(()=>window.capture.lang),"vi-VN");
    await heard("đang nghe",false,false);
    await dock.getByText("đang nghe",{exact:true}).waitFor();
    assert.equal(posts.length,0);
    await heard("Tìm điều hòa không hai");
    await dock.getByText("Đang phát",{exact:true}).waitFor();
    assert.deepEqual(posts,[{agent_id:guide,room:"P507",consent:false,question:"Tìm điều hòa 02"}]);
    assert.equal(await page.evaluate(()=>window.playback.text),"Thiết bị đang sẵn sàng");
    assert.equal(await dock.getByLabel("Câu hỏi",{exact:true}).inputValue(),"Tìm điều hòa 02");
    await dock.getByLabel("Câu hỏi",{exact:true}).fill("");
    console.log("PASS: unsent drafts survive late responses and direct speech");
    assert.equal(await page.getByTestId("looks").innerText(),"0");
    await talk.click();
    assert.equal(await page.evaluate(()=>window.playback.stopped),true);
    await heard("Nhìn tới đó.");
    await page.waitForFunction(()=>document.querySelector('[data-testid="looks"]').textContent==="1");
    const peek=dock.getByRole("button",{name:"Mở lại",exact:true});
    await peek.waitFor();
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").count(),0);
    assert.ok(await dock.locator(".agent-box").evaluate(el=>el.getBoundingClientRect().bottom<innerHeight/2));
    await talk.click();
    await heard("Hỏi tiếp đối tượng này");
    await page.waitForFunction(id=>document.querySelector('[aria-label="Đối tượng hội thoại"]')?.value===id,ac);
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
    const draftInput=dock.getByLabel("Câu hỏi",{exact:true});
    await draftInput.fill("Câu chưa gửi");
    await button("Micro").click();
    await dock.getByText(/Hãy gửi hoặc xóa bản nháp/).waitFor();
    assert.equal(await draftInput.inputValue(),"Câu chưa gửi");
    await draftInput.fill("");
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
    await submit("Tìm điều hòa sẵn sàng");
    await device.waitFor();
    conflict=true;
    await device.click();
    await dock.getByText(/Không thể xác nhận đích/).waitFor();
    assert.equal(await device.count(),0);
    assert.equal(await page.getByTestId("looks").innerText(),"1");
    assert.equal(await dock.getByLabel("Đối tượng hội thoại").inputValue(),guide);
    await dock.getByText("Giọng đọc và tùy chọn nhập").click();
    const preference=dock.getByRole("checkbox",{name:/Nhớ cách nhập/});
    await preference.check();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("airc.p507.input.v1")).direct),true);
    await preference.uncheck();
    assert.equal(await page.evaluate(()=>localStorage.getItem("airc.p507.input.v1")),null);
    const row={kind:"equipment",id:ac,name:"Điều hòa 02",version:2,object_id:null,source:"fixture",
        enabled:true,visibility:"public",knowledge:"Bản đầu",history:[],metrics:{count:0}};
    await page.route("**/api/admin/agents?room=P507",r=>r.fulfill({json:{agents:[
        row,{...row,id:lecturer,name:"Giảng viên",kind:"human",visibility:"internal"}
    ]}}));
    const writes=[];
    await page.route("**/api/admin/agents/"+ac,r=>{
        writes.push(r.request().postDataJSON());
        if(r.request().headers()["x-admin-csrf"]!=="fixture")return r.fulfill({status:403});
        if(conflict)return r.fulfill({status:409});
        row.knowledge=r.request().postDataJSON().knowledge;
        row.version++;
        return r.fulfill({json:row});
    });
    await page.getByText("Mở quản trị thử").click();
    const search=page.getByLabel("Tìm agent");
    await page.getByRole("button",{name:ac}).waitFor();
    await search.fill("dieu hoa");
    assert.equal(await page.getByRole("button",{name:lecturer}).count(),0);
    await page.getByLabel("Lọc trạng thái").selectOption("hidden");
    await page.getByText(/Không có hồ sơ phù hợp/).waitFor();
    await page.getByText("Xóa lọc").click();
    await page.getByRole("button",{name:ac}).click();
    const content=page.getByLabel("Nội dung");
    await content.fill("Thay đổi");
    assert.ok(await search.isDisabled());
    await page.getByRole("button",{name:"Bỏ thay đổi"}).click();
    assert.equal(await content.inputValue(),"Bản đầu");
    await content.fill("Hiệu chỉnh");
    await page.getByText("Lưu phiên bản").click();
    await page.getByText(/Không lưu được/).waitFor();
    assert.equal(await content.inputValue(),"Hiệu chỉnh");
    await page.getByRole("button",{name:"So sánh với máy chủ"}).click();
    await page.getByText(/Chưa tìm thấy phiên bản mới/).waitFor();
    assert.equal(await content.inputValue(),"Hiệu chỉnh");
    Object.assign(row,{version:3,knowledge:"Bản khác",source:"Nguồn mới",visibility:"internal",enabled:false});
    await page.getByRole("button",{name:"So sánh với máy chủ"}).click();
    await page.getByText("Bản khác",{exact:true}).waitFor();
    await page.getByRole("button",{name:"Giữ văn bản đã sửa trên v3"}).click();
    assert.equal(writes.length,1);
    assert.equal(await content.inputValue(),"Hiệu chỉnh");
    assert.equal(await page.getByLabel("Nguồn",{exact:true}).inputValue(),"Nguồn mới");
    assert.ok(await search.isDisabled());
    conflict=false;
    await page.getByRole("button",{name:"Lưu phiên bản",exact:true}).click();
    await page.getByText(/PHIÊN BẢN 4/).waitFor();
    assert.equal(writes.length,2);
    assert.deepEqual(writes[1],{knowledge:"Hiệu chỉnh",source:"Nguồn mới",version:3,
        visibility:"internal",enabled:false,room:"P507"});
    assert.equal(await content.inputValue(),"Hiệu chỉnh");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log("PASS: 409 recovery with no implicit PUT, fresh source and internal visibility");
    console.log("PASS: confirmation conflict, preference removal, narrow admin, filters, dirty draft and version update");
    console.log("PASS: optional spoken follow-up, forget and expiry");
    console.log("PASS: direct voice, captions, local playback, interruption, look, handoff, late events and manual editing");
    console.log("PASS: session ID/status, agent switch, minimize, offline, goal replacement, timeout fallback, follow-up without camera, reset on finish");
    const reports=await browser.newPage({viewport:{width:390,height:844}});
    await reports.route("**/__agent-panel-fixture?reports",r=>r.fulfill({contentType:"text/html",body:awaitFixtureHtml()}));
    await reports.route("**/api/v1/rooms*",r=>r.fulfill({json:{data:[],meta:{schema_version:1,next_cursor:null}}}));
    const ranges=[];
    await reports.route("**/api/v1/admin/product-reports/sessions?*",r=>{
        ranges.push(new URL(r.request().url()).searchParams);
        return r.fulfill({json:{items:[],session_count:0,next_page:null}});
    });
    await reports.goto(origin+"/__agent-panel-fixture?reports");
    const csv=reports.getByRole("button",{name:"Xuất CSV"});
    const json=reports.getByRole("button",{name:"Xuất JSON"});
    await csv.waitFor();
    await reports.getByLabel("Trạng thái phiên").selectOption("active");
    assert.ok(await csv.isDisabled() && await json.isDisabled());
    await reports.getByText("Hoàn tác bộ lọc").click();
    assert.ok(await csv.isEnabled());
    await reports.getByLabel("Trạng thái phiên").selectOption("active");
    await reports.getByText("Áp dụng",{exact:true}).click();
    await reports.getByText("Bỏ lọc trạng thái",{exact:true}).waitFor();
    await csv.waitFor();
    assert.ok(await csv.isDisabled() && await json.isDisabled());
    await reports.getByText("Bỏ lọc trạng thái",{exact:true}).click();
    await reports.waitForSelector('button:enabled:has-text("Xuất CSV")');
    for(const [label,days] of [["Hôm nay",1],["7 ngày gần nhất",7]]){
        const response=reports.waitForResponse(r=>r.url().includes("/product-reports/sessions?"));
        await reports.getByText(label,{exact:true}).click();
        await response;
        const range=ranges.at(-1);
        assert.equal(range.has("status"),false);
        assert.equal(range.get("page"),"1");
        assert.equal(Date.parse(range.get("until"))-Date.parse(range.get("start")),days*86400000);
    }
    await reports.close();
    console.log("PASS: report export scope, undo and UTC periods");
} finally {
    await browser?.close();
    await server.close();
}

function answer(reply) {
    return {task_id:"l".repeat(32),agent_id:guide, answer:reply, status:"ok", target_id:lecturer, source:"fixture",
        version:1, elapsed_ms:1, metrics_recorded:false, provider_status:"timeout"};
}

function awaitFixtureHtml() {
    return '<!doctype html><html lang="vi"><meta charset="utf-8"><div id="root"></div>' +
        '<script type="module">import RefreshRuntime from "/@react-refresh";' +
        'RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};' +
        'window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;' +
        'await import("/tests/agent-panel-fixture.tsx");</script></html>';
}
