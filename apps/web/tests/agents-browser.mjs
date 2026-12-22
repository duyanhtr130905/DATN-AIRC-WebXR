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
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
