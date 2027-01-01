import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

const origin="http://127.0.0.1:5173";
const port=Number(process.env.API_PORT);
assert.ok(Number.isInteger(port) && port>0 && port<65536);
assert.ok(process.env.P507_OPERATOR_TEST);
process.env.API_PROXY_TARGET="http://127.0.0.1:"+port;
const server=await createServer({server:{host:"127.0.0.1",port:5173,strictPort:true}});
let browser;
try {
  await server.listen();
  const executablePath=process.env.CHROME_BIN ||
    ["/usr/bin/google-chrome","C:/Program Files/Google/Chrome/Application/chrome.exe"].find(existsSync);
  browser=await chromium.launch({executablePath,headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(10000);
  // Only the test page shell is supplied here. Every API call uses the real Vite proxy.
  const html=await server.transformIndexHtml("/__p507_check",
    '<!doctype html><html lang="vi"><meta charset="utf-8"><div id="root"></div>'+
    '<script type="module" src="/tests/agent-panel-fixture.tsx"></script></html>');
  await page.route(origin+"/__p507_check",route=>route.fulfill({contentType:"text/html",body:html}));
  // Acoustic devices are simulated. Recognition, routing and playback use the actual panel.
  await page.addInitScript(()=>{
    window.SpeechRecognition=class {
      start(){ window.voiceInput=this; }
      stop(){ this.onend(); }
      abort(){ window.voiceInput=null; }
    };
    window.SpeechSynthesisUtterance=class { constructor(text){this.text=text} };
    Object.defineProperty(window,"speechSynthesis",{value:Object.assign(new EventTarget(),{
      getVoices:()=>[{localService:true,lang:"vi-VN",voiceURI:"fixture"}],
      speak(u){window.spoken=u.text;u.onstart();u.onend();},cancel(){},
    })});
  });
  await page.goto(origin+"/__p507_check");
  const call=async (path,body,headers={},method="POST")=>page.evaluate(async args=>{
    const res=await fetch(args.path,{method:args.method,
      headers:{"Content-Type":"application/json",...args.headers},
      body:args.method==="GET"?undefined:JSON.stringify(args.body)});
    if(!res.ok)throw Error(args.path+" HTTP "+res.status);
    return res.json();
  },{path,body,headers,method});
  const product="/api/v1/visitor/product";
  const start={attempt_id:crypto.randomUUID(),room_slug:"p507",
    package_revision:process.env.P507_TEST_REVISION,manifest_digest:process.env.P507_TEST_MANIFEST,
    consent:"product_tracking_v1"};
  const token=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  const headers={"X-AIRC-Visitor":"1"};
  await call(product+"/sessions/intent",{...start,proof:token(),delete_proof:token()},headers);
  await call(product+"/sessions",start,headers);
  const dock=page.locator(".agent-dock");
  await dock.getByRole("button",{name:/^Hỏi ·/}).click();
  const select=dock.getByLabel("Đối tượng hội thoại");
  await select.locator("option").nth(152).waitFor({state:"attached"});
  assert.equal(await select.locator("option").count(),153);
  const ask=async (q,measured=false)=>{
    await dock.getByLabel("Câu hỏi",{exact:true}).fill(q);
    const resp=page.waitForResponse(r=>r.url().endsWith(measured?product+"/agents/ask":"/api/agents/ask"));
    await dock.getByRole("button",{name:"Gửi",exact:true}).click();
    const result=await (await resp).json();
    assert.equal(result.metrics_recorded,measured);
    return result;
  };
  const field=dock.getByLabel("Câu hỏi",{exact:true});
  await dock.getByRole("button",{name:"So sánh",exact:true}).click();
  assert.equal(await field.inputValue(),"So sánh AC-01 và AC-02");
  assert.equal(await dock.locator(".agent-answer").count(),0);
  await field.fill("");
  const llm=process.env.P507_TEST_OLLAMA==="1";
  await dock.getByText(llm?/Phân tích cục bộ/:/Phân loại từ/).waitFor();
  await dock.getByRole("button",{name:"Nói trực tiếp"}).click();
  await dock.getByLabel(/Đồng ý cho trình duyệt/).check();
  await dock.locator(".agent-mic-controls").getByRole("button",{name:"Bấm để hỏi"}).click();
  const response=page.waitForResponse(r=>r.url().endsWith("/api/agents/ask"));
  await page.evaluate(()=>{
    const m=window.voiceInput;
    m.onspeechend();
    m.onresult({results:[Object.assign([{transcript:"A C không một giờ ổn chứ?"}],{isFinal:true})]});
    m.onend();
  });
  const implicit=await (await response).json();
  assert.equal(implicit.analysis_path,llm?"llm":"words");
  assert.equal(implicit.metrics_recorded,false);
  await page.waitForFunction(answer=>window.spoken===answer,implicit.answer);
  await dock.locator(".agent-analysis").getByText(llm?/LLM cục bộ/:/Phân loại từ/).waitFor();
  await dock.getByRole("button",{name:"Bấm để hỏi",exact:true}).click();
  const voiceCompare=page.waitForResponse(r=>r.url().endsWith("/api/agents/ask"));
  await page.evaluate(()=>{
    const m=window.voiceInput;
    m.onspeechend();
    m.onresult({results:[Object.assign([{transcript:"So sánh A C không một và A C không hai"}],{isFinal:true})]});
    m.onend();
  });
  const comparison=await (await voiceCompare).json();
  assert.equal(comparison.metrics_recorded,false);
  assert.equal(comparison.analysis_path,"rules");
  assert.deepEqual(comparison.steps.map(s=>s.executor),["P507-AC-01","P507-AC-02"]);
  assert.equal(comparison.target_id,"P507-AC-01");
  assert.match(comparison.answer,/ngoại tuyến/);
  await page.waitForFunction(answer=>window.spoken===answer,comparison.answer);
  await dock.getByRole("button",{name:"Sửa trước khi gửi"}).click();
  assert.equal(implicit.status,"ok");
  assert.match(implicit.answer,/sẵn sàng/);
  const ambiguous=await ask("Điều hòa nằm ở đâu?");
  assert.equal(ambiguous.status,"clarify");
  assert.equal(ambiguous.task_id,null);
  assert.ok(ambiguous.choices.includes("P507-AC-01") && ambiguous.choices.includes("P507-AC-02"));
  await dock.getByRole("button",{name:"Chọn P507-AC-02",exact:true}).click();
  assert.match(await field.inputValue(),/P507-AC-02/);
  const q="Tìm điều hòa đang sẵn sàng và giải thích chức năng";
  await dock.getByLabel(/Đồng ý lưu chỉ số/).check();
  const first=await ask(q,true);
  assert.equal(first.target_id,"P507-AC-01");
  assert.equal(first.steps[0].executor,"P507-AC-01");
  assert.ok(first.steps[0].execution_ms>=0);
  await dock.getByRole("button",{name:"Nhìn tới P507-AC-01"}).click();
  await dock.getByRole("button",{name:"Mở lại"}).click();
  assert.equal(await page.getByTestId("looks").textContent(),"1");
  const login=await call("/api/v1/admin/login",{username:"qa_operator",password:process.env.P507_OPERATOR_TEST});
  const admin="/api/admin/agents";
  const profiles=async ()=>(await call(admin,null,{},"GET")).agents;
  const data=await profiles();
  assert.equal(data.find(a=>a.id==="P507-GUIDE").metrics.count,1);
  const ac=data.find(a=>a.id==="P507-AC-01");
  await call(admin+"/P507-AC-01/simulation",
    {room:"P507",status:"maintenance",version:ac.simulation.version},{"X-Admin-CSRF":login.csrf},"PUT");
  const stale=page.waitForResponse(r=>r.url().endsWith(product+"/agents/task") && r.status()===409);
  await dock.getByRole("button",{name:/Hỏi tiếp ·/}).click();
  await stale;
  await dock.getByText(/Không thể xác nhận đích/).waitFor();
  assert.equal(await select.inputValue(),"P507-GUIDE");
  const restore=dock.getByRole("button",{name:"Soạn lại câu vừa hỏi"});
  await restore.click();
  assert.equal(await field.inputValue(),q);
  assert.equal(await dock.getByRole("button",{name:/Hỏi tiếp ·/}).count(),0);
  assert.equal(await page.getByTestId("looks").textContent(),"1");
  await dock.getByLabel(/Đồng ý lưu chỉ số/).uncheck();
  assert.match((await ask("Điều hòa 01 có đang hoạt động không?")).answer,/bảo trì/);
  const updateDevice=async (id,status)=>{
    const item=(await profiles()).find(a=>a.id===id);
    await call(admin+"/"+id+"/simulation",
      {room:"P507",status,version:item.simulation.version},{"X-Admin-CSRF":login.csrf},"PUT");
  };
  await updateDevice("P507-AC-01","available");
  const alternative=await ask("Tìm thiết bị thay thế AC-02");
  assert.equal(alternative.target_id,"P507-AC-01");
  assert.deepEqual(alternative.steps.map(s=>s.executor),["P507-AC-02","P507-AC-01"]);
  await dock.getByRole("button",{name:"Nhìn tới P507-AC-01"}).waitFor();
  // Change only the origin, leaving the suggested replacement untouched.
  await updateDevice("P507-AC-02","available");
  const outdated=page.waitForResponse(r=>r.url().endsWith("/api/agents/task") && r.status()===409);
  await dock.getByRole("button",{name:"Nhìn tới P507-AC-01"}).click();
  await outdated;
  await dock.getByText(/Không thể xác nhận đích/).waitFor();
  assert.equal(await page.getByTestId("looks").textContent(),"1");
  const tie=await ask("So sánh AC-01 và AC-02");
  assert.equal(tie.target_id,null);
  assert.equal(tie.task_id,null);
  assert.match(tie.answer,/Cả hai đều sẵn sàng/);
  const tour=await ask("Giới thiệu phòng, sau đó đưa tôi đến gặp giảng viên nghiên cứu WebXR");
  assert.deepEqual(tour.steps.map(s=>s.executor),["P507-ROOM","P507-LECTURER"]);
  const route=dock.getByRole("list",{name:"Vai tham gia trả lời"});
  await route.waitFor();
  assert.equal(await route.getByRole("listitem").count(),2);
  await dock.getByRole("button",{name:/Hỏi tiếp · Giảng viên/}).click();
  await page.waitForFunction(()=>document.querySelector('[aria-label="Đối tượng hội thoại"]')?.value==="P507-LECTURER");
  assert.equal((await profiles()).find(a=>a.id==="P507-GUIDE").metrics.count,1);
} finally {
  await browser?.close();
  await server.close();
}
