import { test } from "node:test";
import assert from "node:assert/strict";
import { decisionExamples, journeyActors, nextQuestion, profileCsv, newerProfile, carryText, type Knowledge, performanceSummary, orderedProfiles, publishedChoices, selectQuestion, executorSummary, stepDuration, inputPreference, confirmProposal, type Answer, agentConversationKey, followUp, roleSummary, api, AgentUnauthorized, ask, normalizeVoice, voiceCommand, voiceTranscript, csvCell, reserved, obstacle } from "../src/features/agents/contract.ts";
import { createPortrait } from "../src/features/agents/portrait.ts";
import { canAnimate, headPose, restPose } from "../src/features/agents/motion.ts";
import { ChairRoom, type Layout } from "../src/runtime/p507/chairs.ts";

test("voice transcript normalizes P507 identifiers without switching AC",()=>{
  assert.equal(normalizeVoice("A I R C P 5 0 7 điều hoà không hai"),"AIRC P507 điều hòa 02");
  assert.equal(normalizeVoice("điều hòa thứ hai"),"điều hòa 02");
  assert.equal(normalizeVoice("điều hòa 12"),"điều hòa 12");
  assert.equal(normalizeVoice("điều hòa một"),"điều hòa 01");
  assert.equal(normalizeVoice("A C không một giờ ổn chứ?"),"AC 01 giờ ổn chứ?");
  assert.equal(normalizeVoice("AC số hai"),"AC 02");
  assert.equal(normalizeVoice("Không phải máy lạnh không hai"),"Không phải AC 02");
  assert.equal(normalizeVoice("AC 12, AC 001, MAC 01"),"AC 12, AC 001, MAC 01");
});
test("CSV quotes spreadsheet formula cells and source quotes",()=>{
  assert.equal(csvCell("=2+2"),'"\'=2+2"');
  assert.equal(csvCell('a"b'),'"a""b"');
});
test("cross-agent responses and failed requests are not accepted",async t=>{
  const c=new AbortController();
  const fetch=t.mock.method(globalThis,"fetch",async()=>Response.json({agent_id:"P507-AC-02"}));
  await assert.rejects(ask("P507-AC-01","?",false,c.signal),/mismatch/);
  const options=fetch.mock.calls[0].arguments[1]!;
  assert.equal(JSON.parse(options.body as string).consent,false);
  assert.equal(options.signal,c.signal);
  assert.equal(fetch.mock.calls[0].arguments[0],"/api/agents/ask");
  await ask("P507-AC-02","?",true,c.signal);
  assert.equal(fetch.mock.calls[1].arguments[0],"/api/v1/visitor/product/agents/ask");
  assert.equal(JSON.parse(fetch.mock.calls[1].arguments[1]!.body as string).consent,true);
  fetch.mock.mockImplementation(async()=>new Response("",{status:401}));
  await assert.rejects(api("admin/agents"),AgentUnauthorized);
  fetch.mock.mockImplementation(async()=>new Response("",{status:503}));
  await assert.rejects(ask("P507-AC-02","?",false,c.signal),/503/);
});
test("lecturer chair remains reserved after reset only with pilot active",()=>{
  const layout:Layout={chairs:[{id:reserved,desk_id:"P507-DESK-A05",orientation_deg:180,
    stored:[3.525,9.037,0],pulled:[3.525,9.282,0],seat_eye:[3.525,9.232,1.2],
    stand:[3.525,9.867,0],components:[],occupied_components:[]}],
    static_walk_colliders:[obstacle],static_interaction_colliders:[],walkable_rect:[0,0,11,11]};
  const pilot=new ChairRoom(layout,[1.25,8.86,0],undefined,reserved);
  pilot.reset();
  assert.deepEqual(pilot.pose(reserved),layout.chairs[0].pulled);
  assert.deepEqual(pilot.actions(reserved,"web"),[]);
  assert.equal(pilot.blocked([1.25,-8.86],[1.05,-9.85]),obstacle.id);
  assert.deepEqual(new ChairRoom(layout,[1.25,8.86,0]).actions(reserved,"web"),["pull"]);
});


test("agent conversation state is scoped to revision, Product session ID and status", () => {
    const active = { id: "visit-a", status: "active" };
    const key = agentConversationKey("r5", active);
    assert.equal(key, agentConversationKey("r5", { ...active }));
    assert.notEqual(key, agentConversationKey("r5", { ...active, id: "visit-b" }));
    assert.notEqual(key, agentConversationKey("r5", { ...active, status: "completed" }));
    assert.notEqual(key, agentConversationKey("r6", active));
    assert.notEqual(key, agentConversationKey("r5"));
});

test("voice assembles the complete result list and never promotes interim text",()=>{
  const part=(transcript:string,isFinal:boolean)=>({0:{transcript},isFinal});
  assert.deepEqual(voiceTranscript([]),{text:"",final:false});
  assert.equal(voiceTranscript([part("hỏi",true),part("tiếp",false)]).final,false);
  assert.equal(voiceTranscript([part(" ",true)]).final,false);
  assert.deepEqual(voiceTranscript([part("Tìm",true),part("điều hòa không hai",true)]),
    {text:"Tìm điều hòa 02",final:true});
});

test("only explicit full utterances confirm scene actions",()=>{
  assert.equal(voiceCommand(" NHÌN  tới đó! "),"look");
  assert.equal(voiceCommand("Hỏi tiếp đối tượng này."),"handoff");
  assert.equal(voiceCommand("Quay về hướng dẫn viên"),"guide");
  assert.equal(voiceCommand("Nghe lại"),"repeat");
  assert.equal(voiceCommand("Huỷ"),"cancel");
  for(const text of ["Đừng nhìn tới đó", "Ai nói nghe lại?", "Hỏi tiếp đối tượng này rồi quay về"])
    assert.equal(voiceCommand(text),"question");
});

test("follow-up rewriting requires context and a whole question",()=>{
  const id="P507-AC-02";
  assert.equal(followUp("Nó ở đâu?"),"Nó ở đâu?");
  assert.equal(followUp("Nó ở đâu?",id),id+" ở đâu?");
  assert.equal(followUp("Nó có đang hoạt động không?",id),"Trạng thái của "+id+" là gì?");
  assert.equal(followUp("Nó dùng để làm gì?",id),id+" dùng để làm gì?");
  for (const s of ["Không hỏi nó ở đâu","Nó ở đâu? Và máy 01?","Bật nó","AC 01 ở đâu?"])
    assert.equal(followUp(s,id),s);
});

test("timings separate receivers and revisions without counting unrecorded questions",()=>{
  const turn={agent_id:"guide",version:2,metrics_recorded:true,provider_status:"structured" as const,
    status:"ok",elapsed_ms:3,answer:"",target_id:"ac",source:"test"};
  const rows=roleSummary([turn,{...turn,elapsed_ms:5,provider_status:"timeout"},
    {...turn,metrics_recorded:false},{...turn,version:1},{...turn,agent_id:"ac",status:"unknown"}]);
  assert.equal(rows.length,3);
  assert.deepEqual(rows[0],{id:"guide",version:2,n:2,ok:2,fallback:1,total:8,max:5});
  assert.equal(rows[2].ok,0);
});

test("input mode expires in 24 hours, malformed values cannot opt in",()=>{
  const read=(value:unknown)=>inputPreference({getItem:()=>JSON.stringify(value),removeItem:()=>{}} as unknown as Storage,100);
  assert.equal(read({direct:true,until:86400100}),true);
  assert.equal(read({direct:false,until:101}),false);
  for(const data of [null,{direct:"true",until:200},{direct:true,until:100},{direct:true,until:86400101}])
    assert.equal(read(data),null);
  assert.equal(inputPreference({getItem(){throw new Error("blocked")}} as unknown as Storage,100),null);
});

test("task confirmation is scoped to the visit, action and original target",async t=>{
  const turn={target_id:"P507-AC-02",metrics_recorded:true,task_id:"t".repeat(32)} as Answer;
  let payload={action:"look",target_id:"P507-AC-01"};
  const fetch=t.mock.method(globalThis,"fetch",async()=>Response.json(payload));
  await assert.rejects(confirmProposal(turn,"owner","look"),/mismatch/);
  payload={action:"handoff",target_id:"P507-AC-02"};
  await assert.rejects(confirmProposal(turn,"owner","look"),/mismatch/);
  await confirmProposal(turn,"owner","handoff");
  const [path,options]=fetch.mock.calls[0].arguments;
  assert.equal(path,"/api/v1/visitor/product/agents/task");
  assert.equal(new Headers(options?.headers).get("X-AIRC-Conversation"),"owner");
});

test("step costs follow executor and version, never the entire question",()=>{
  const step={receiver:"guide",subject:"ac",executor:"ac",action:"equipment_status",source:"fixture",
    execution_ms:0.125,executor_version:2};
  const turn:Answer={agent_id:"guide",version:3,metrics_recorded:true,provider_status:"structured",
    status:"ok",elapsed_ms:50,answer:"",target_id:"ac",source:"test",steps:[step]};
  const rows=executorSummary([turn,{...turn,metrics_recorded:false},{...turn,steps:undefined},
    {...turn,steps:[{...step,execution_ms:0},{...step,executor_version:3},
      {...step,executor:"guide",action:"handoff",executor_version:3},
      {...step,executor_version:undefined},{...step,execution_ms:undefined},
      {...step,execution_ms:NaN},{...step,execution_ms:-1}]}]);
  assert.deepEqual(rows,[
    {id:"ac",version:2,n:2,total:0.125,max:0.125},
    {id:"ac",version:3,n:1,total:0.125,max:0.125},
    {id:"guide",version:3,n:1,total:0.125,max:0.125},
  ]);
  assert.equal(stepDuration(0.125),"125.0 µs");
  assert.equal(stepDuration(1.25),"1.25 ms");
});

test("clarification uses visible candidates only and never creates a command",()=>{
  const agents=["AC-01","AC-02"].map(id=>({id,name:id,object_id:null,kind:"equipment",version:1}));
  const answer={status:"clarify",choices:["AC-02","AC-02","old"]} as Answer;
  assert.deepEqual(publishedChoices(answer,agents),[agents[1]]);
  assert.deepEqual(publishedChoices({...answer,task_id:"unexpected"},agents),[]);
  assert.deepEqual(publishedChoices({...answer,status:"unknown"},agents),[]);
  assert.equal(selectQuestion("Điều hòa ở đâu?","AC-02"),"AC-02 ở đâu?");
  assert.equal(selectQuestion("Tình trạng điều hòa?","AC-01"),"Trạng thái của AC-01 là gì?");
  assert.equal(selectQuestion("Xóa hồ sơ","AC-01"),"Giới thiệu AC-01");
});

test("agent dashboard puts unmeasured profiles last and leaves input unchanged",()=>{
  const rows=[{id:"a",metrics:{count:0,p95_ms:null}},{id:"b",metrics:{count:2,p95_ms:0}},
    {id:"c",metrics:{count:1,p95_ms:9}}];
  assert.deepEqual(orderedProfiles(rows,"p95_ms").map(x=>x.id),["c","b","a"]);
  assert.deepEqual(orderedProfiles(rows,"count").map(x=>x.id),["b","c","a"]);
  assert.deepEqual(rows.map(x=>x.id),["a","b","c"]);
});

test("performance ranks current samples, preserves zero and does not double-count timeouts", () => {
  const rows: {id: string; metrics: Record<string,number|null>}[] = [
    {id:"old", metrics:{count:0,p95_ms:99,errors:4}},
    {id:"b", metrics:{count:10,p95_ms:0,errors:1,timeouts:1}},
    {id:"a", metrics:{count:2,p95_ms:3,errors:0}},
    {id:"c", metrics:{count:1,p95_ms:null,errors:0}},
  ];
  const result = performanceSummary(rows);
  assert.deepEqual(result.ranked.map(item => item.id), ["a","b"]);
  assert.equal(result.turns,13);
  assert.equal(result.errors,1);
  assert.equal(result.measured,3);
  assert.equal(performanceSummary([]).ranked.length,0);
  assert.equal(rows[0].id,"old");
});

test("P507 characters have three finite, vertex-coloured batches per role", () => {
  for (const seated of [true, false]) {
    const rig = createPortrait(seated);
    for (const geometry of [rig.body, rig.head, rig.mouth]) {
      try {
        assert.equal(geometry.groups.length, 0);
        const count = geometry.getAttribute("position").count;
        assert.ok(count > 0);
        for (const key of ["position", "normal", "color"]) {
          const attribute = geometry.getAttribute(key);
          assert.equal(attribute.count, count);
          assert.ok(attribute.array.every(Number.isFinite));
        }
        assert.ok(geometry.index && geometry.index.count > 0);
        geometry.computeBoundingSphere();
        assert.ok(geometry.boundingSphere!.radius > 0);
      } finally {
        geometry.dispose();
      }
    }
    assert.ok(rig.headHeight > (seated ? 1.1 : 1.5));
  }
});

test("P507 stops poses at rest, out of range, hidden or with reduced motion", () => {
  for (const phase of ["Đang lắng nghe", "Đang tra cứu", "Đang phát"]) {
    assert.equal(canAnimate(phase,49,false,false),true);
    assert.equal(canAnimate(phase,49.1,false,false),false);
    assert.equal(canAnimate(phase,1,true,false),false);
    assert.equal(canAnimate(phase,1,false,true),false);
  }
  assert.equal(canAnimate("Sẵn sàng",1,false,false),false);
  for (const x of [-5,0,5]) {
    const talking = headPose(true,"Đang phát",x,-1,1000,998);
    assert.ok(Math.abs(talking.yaw) <= 1.02);
    assert.ok(talking.mouth > 1);
    assert.equal(headPose(false,"Đang lắng nghe",x,1,1000,998).mouth,1);
    assert.equal(headPose(false,"",x,1,1000,null).mouth,1);
  }
});

test("P507 CSV maps each filtered row by column name, retaining zero and empty values",()=>{
  const data=profileCsv([
    {id:"a,b",version:2,metrics:{count:0,p95_ms:null}},
    {id:"b",version:1,metrics:{errors:2,count:4}},
  ]);
  assert.equal(data,[
    '"id","version","count","p95_ms","errors"',
    '"a,b","2","0","",""',
    '"b","1","4","","2"',
  ].join("\r\n"));
});

test("P507 carries only changed text to a newer matching profile and keeps server permissions",()=>{
  const item:Knowledge={
    id:"P507-AC-02",name:"Test",kind:"equipment",object_id:"object-2",version:1,
    knowledge:"initial",source:"A",enabled:true,visibility:"public",history:[],metrics:{},
  };
  const current:Knowledge={...item,version:2,source:"B",visibility:"internal",enabled:false};
  assert.equal(newerProfile(item,[item,{...current,id:"other"},{...current,object_id:"other"},
    {...current,kind:"room"},{...current,version:2.5}]),undefined);
  assert.equal(newerProfile(item,[item,current]),current);
  const next=carryText(item,{...item,knowledge:"my edit"},current);
  assert.deepEqual(next,{...current,knowledge:"my edit"});
  const newer={...current,version:3,source:"C"};
  assert.deepEqual(carryText(current,next,newer),{...newer,knowledge:"my edit"});
  assert.equal(item.knowledge,"initial");
});

test("P507 public steps collapse adjacent duplicates and skip hidden roles",()=>{
  const ac={id:"P507-AC-01",kind:"equipment",name:"Điều hòa",object_id:"ac",version:1};
  const room={...ac,id:"P507-ROOM",kind:"room",name:"Phòng"};
  const step=(executor:string)=>({executor,subject:executor,receiver:"P507-GUIDE",source:"fixture",action:"visit"});
  const answer:Answer={
    status:"ok",answer:"ok",agent_id:"P507-GUIDE",version:1,metrics_recorded:false,elapsed_ms:1,
    target_id:ac.id,source:"fixture",provider_status:"structured",
    steps:[room.id,room.id,"hidden",ac.id,ac.id,room.id,ac.id].map(step),
  };
  assert.deepEqual(journeyActors(answer,[room,ac]),[room,ac,room]);
  assert.deepEqual(journeyActors({...answer,status:"unknown"},[ac]),[]);
  assert.deepEqual(journeyActors(answer,[]),[]);
  assert.equal(nextQuestion(ac)?.text,"Trạng thái của P507-AC-01 là gì?");
  assert.equal(nextQuestion(undefined),undefined);
  assert.equal(nextQuestion({...room,kind:"furniture"}),undefined);
});

test("seated hands clear the top of desk A05 in R5",()=>{
  const rig=createPortrait(true);
  try{
    const positions=rig.body.getAttribute("position");
    const sides=new Set<number>();
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
      if(z<.295 || y<.7)continue;
      assert.ok(y>=.9,"arm below the desk surface at "+y);
      sides.add(Math.sign(x));
    }
    assert.ok(sides.has(-1) && sides.has(1));
  }finally{
    rig.body.dispose();rig.head.dispose();rig.mouth.dispose();
  }
});

test("guide examples require two published devices with distinct object identities",()=>{
  const first={id:"P507-AC-01",kind:"equipment",object_id:"a",name:"Máy",version:1};
  const second={...first,id:"P507-AC-02",object_id:"b"};
  assert.deepEqual(decisionExamples([second,first]),["So sánh AC-01 và AC-02","Tìm thiết bị thay thế AC-02"]);
  for(const invalid of [{kind:"room"},{object_id:null},{object_id:"a"},{id:"P508-AC-02"},
    {id:"P507-TV-02"},{id:"P507-AC-02-MOUNT"}]){
    assert.deepEqual(decisionExamples([first,{...second,...invalid}]),[]);
  }
  assert.equal(normalizeVoice("So sánh A C không một và máy lạnh không hai"),"So sánh AC 01 và AC 02");
});

test("resting gaze converges without overshoot after speech",()=>{
  let pose=restPose(-.9,.5,.16,0,1/60);
  assert.ok(pose.yaw>-.9 && pose.yaw<.16 && !pose.done);
  for(let frame=0;frame<60;frame++)pose=restPose(pose.yaw,pose.pitch,.16,0,1/60);
  assert.deepEqual(pose,{yaw:.16,pitch:0,done:true});
  assert.deepEqual(restPose(1,0,0,0,20),restPose(1,0,0,0,.08));
});
