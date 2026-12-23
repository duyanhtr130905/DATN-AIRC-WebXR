import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const output = "../../.local/output/playwright";
await mkdir(output,{recursive:true});
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args:["--enable-webgl"],headless:true,
});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.setDefaultTimeout(45000);
  await page.goto("http://127.0.0.1:4174/visit/p507");
  await page.locator('[data-scene-rendered="true"]').waitFor();
  const dock=page.locator(".agent-dock");
  const choose=dock.getByLabel("Đối tượng hội thoại");
  const shot=async name=>page.screenshot({path:output+"/"+name+".jpg",quality:84});
  await dock.getByRole("button",{name:/Hỏi ·/}).click();
  for(const [id,q] of [
    ["P507-GUIDE","Giảng viên đang làm việc ở đâu?"],
    ["P507-LECTURER","Thầy có thể giới thiệu lĩnh vực nghiên cứu của mình không ạ?"],
    ["P507-AC-01","Thiết bị này đang hoạt động thế nào?"],
    ["P507-AC-02","Còn bạn thì sao?"],
  ]){
    await choose.selectOption(id);
    await dock.getByRole("button",{name:"Hướng nhìn"}).click();
    await dock.getByPlaceholder("Nhập câu hỏi…").fill(q);
    const response=page.waitForResponse(r=>r.url().endsWith("/api/agents/ask"));
    await dock.getByRole("button",{name:"Gửi",exact:true}).click();
    const result=await (await response).json();
    assert.equal(result.agent_id,id);
    assert.equal(result.status,"ok");
    await dock.locator(".agent-answer").getByText(result.answer,{exact:true}).waitFor();
    console.log(id,result.answer);
    await shot(id);
  }
  await choose.selectOption("P507-GUIDE");
  for (const [question, target, pattern] of [
    ["Camera 01 ở đâu?", "P507-CAMERA-01", /CAMERA-01/i],
    ["Chỉ cho tôi điều hòa thứ hai", "P507-AC-02", /Điều hòa 02/],
    ["Máy lạnh thứ hai còn dùng được không?", null, /Điều hòa 02: /],
  ]) {
    await dock.getByPlaceholder("Nhập câu hỏi…").fill(question);
    const pending = page.waitForResponse(r=>r.url().endsWith("/api/agents/ask"));
    await dock.getByRole("button",{name:"Gửi",exact:true}).click();
    const reply = await (await pending).json();
    assert.equal(reply.agent_id,"P507-GUIDE");
    assert.equal(reply.target_id,target);
    assert.match(reply.answer,pattern);
    await dock.locator(".agent-answer").getByText(reply.answer,{exact:true}).waitFor();
  }
  await choose.selectOption("P507-AC-02");
  // Intercept only the next request to exercise delayed responses without
  // writing any benchmark traffic to the demo.
  let release;
  const blocked=new Promise(resolve=>{release=resolve});
  let started;
  const seen=new Promise(resolve=>{started=resolve});
  await page.route("**/api/agents/ask",async route=>{
    started();
    await blocked;
    await route.fulfill({json:{agent_id:"P507-AC-02",answer:"stale",status:"ok",
      source:"mock",version:1,elapsed_ms:1,target_id:null}});
  },{times:1});
  await dock.getByPlaceholder("Nhập câu hỏi…").fill("Trạng thái?");
  await dock.getByRole("button",{name:"Gửi",exact:true}).click();
  await seen;
  await choose.selectOption("P507-AC-01");
  release();
  await dock.locator(".agent-answer").getByText(/Điều hòa 01/).waitFor();
  assert.doesNotMatch(await dock.innerText(),/stale|Điều hòa 02: ngoại tuyến/);
  assert.equal(await dock.getByRole("button",{name:"Micro",exact:true}).isDisabled(),true);
  await page.setViewportSize({width:390,height:844});
  await shot("mobile");
  await dock.getByRole("button",{name:"Kết thúc"}).click();
  assert.equal(await dock.locator(".agent-answer").count(),0);
  // Mock the recognition engine only. Never request microphone access in CI.
  await page.addInitScript(()=>{
    window.SpeechRecognition=class {
      start(){document.body.dataset.recording="yes"}
      abort(){document.body.dataset.recording="no"}
    };
  });
  await page.goto("http://127.0.0.1:4174/visit/p507?webgl=off");
  await dock.getByRole("button",{name:/Hỏi ·/}).click();
  const permission=dock.getByRole("checkbox",{name:/Đồng ý cho trình duyệt/});
  async function listen(){
    await permission.check();
    await dock.getByRole("button",{name:"Micro",exact:true}).click();
    await page.locator('body[data-recording="yes"]').waitFor();
  }
  await listen();
  await dock.getByRole("button",{name:"Thu gọn"}).click();
  await page.locator('body[data-recording="no"]').waitFor();
  await dock.getByRole("button",{name:/Mở ·/}).click();
  assert.equal(await permission.isChecked(),false);
  await listen();
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.locator('body[data-recording="no"]').waitFor();
  // Synthetic Admin endpoints, no access to an operator session.
  const admin=await browser.newPage();
  admin.setDefaultTimeout(12000);
  await admin.routeWebSocket("**/ws/v1/admin/p507",()=>{});
  let status=200;
  await admin.route("**/api/**",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/api/v1/admin/session")return route.fulfill({json:{username:"mock",csrf:"mock"}});
    if(path==="/api/v1/admin/p507")return route.fulfill({json:{objects:[],states:[]}});
    if(path==="/api/admin/agents")return route.fulfill({status,json:{agents:[{
      id:"P507-GUIDE",name:"Guide",kind:"guide",version:3,visibility:"internal",enabled:true,
      knowledge:"private-fixture",source:"mock",history:[],metrics:{count:0},
    }]}});
    return route.fulfill({status:503,json:{}});
  });
  await admin.goto("http://127.0.0.1:4174/admin?tab=agents");
  const box=admin.locator(".agent-box");
  await box.locator("textarea").waitFor();
  status=503;
  await box.getByText("Làm mới",{exact:true}).click();
  await box.getByRole("alert").waitFor();
  assert.equal(await box.locator("textarea").count(),0);
  for(const format of ["CSV","JSON"])assert(await box.getByText(format,{exact:true}).isDisabled());
  status=401;
  await box.getByText("Làm mới",{exact:true}).click();
  await admin.getByRole("heading",{name:"Đăng nhập quản trị P507"}).waitFor();
  assert.equal(await box.count(),0);
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
