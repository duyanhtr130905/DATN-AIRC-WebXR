import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, ask, guide, lecturer, followUp, referenceLifetime, roleSummary, voiceTranscript, voiceCommand, type VoiceResult, type Agent, type Answer } from "./contract.ts";
import { decisionExamples, journeyActors, nextQuestion, publishedChoices, selectQuestion, executorSummary, stepDuration, confirmProposal, inputPreference, savePreference, type ProviderMode } from "./contract.ts";
import { normalizeObjectSearch } from "../rooms/objectSearch.ts";
import { useSpeechPack, type SpeechPackApi } from "./useSpeechPack.ts";
import "./agents.css";

function preferred(){
  try{return inputPreference(localStorage,Date.now())}catch{return null}
}
const modeLabels={words:"Phân loại từ",rules:"Theo luật",selector:"Chọn đoạn cục bộ",hybrid:"Phân tích cục bộ"};
const analysisLabels = {
  rules:"Hiểu câu hỏi bằng luật", words:"Phân loại từ", llm:"LLM cục bộ đã phân tích",
  fallback:"Phân loại từ dự phòng",
};
function micError(code?:string){
  switch(code){
    case "language-not-supported": return "Thiếu gói nhận dạng tiếng Việt · Dùng bàn phím hoặc chọn lại chế độ.";
    case "not-allowed": case "service-not-allowed": return "Quyền micro bị chặn · Kiểm tra quyền của trang.";
    case "audio-capture": return "Không tìm thấy micro · Kiểm tra thiết bị đầu vào.";
    case "no-speech": return "Chưa nghe rõ · Bấm micro và nói lại.";
    case "network": return "Dịch vụ nhận dạng mất kết nối · Có thể nhập chữ.";
    default: return "Không nhận được tiếng nói. Kiểm tra quyền micro hoặc nhập chữ.";
  }
}
const stepLabels:Record<string,string>={
  equipment_status:"Đọc trạng thái",knowledge:"Đọc hồ sơ",visit:"Giới thiệu",
  handoff:"Đề nghị chuyển vai",resolve:"Tra cứu",
};

interface Mic {
  lang:string; start():void; stop():void; abort():void;
  interimResults:boolean; continuous:boolean;
  onresult:(e:{results:ArrayLike<VoiceResult>})=>void;
  onspeechend?:()=>void;
  processLocally?:boolean;
  onerror:(e?:{error?:string})=>void; onend:()=>void;
}
type Engine = (new()=>Mic) & SpeechPackApi;
type Turn = Answer & {question:string;requestedMetrics:boolean};
type Focus = { look: (id: string) => void; canLook: (id: string) => boolean };
export default function AgentPanel({selected,active,look,canLook}:{selected:string|null;active:boolean} & Focus) {
  const dock=useRef<HTMLElement>(null);
  const rolePicker=useRef<HTMLSelectElement>(null);
  const restorePicker=useRef(false);
  const [agents,setAgents] = useState<Agent[]>([]);
  const [id,setId] = useState(guide);
  const [minimized,setMinimized]=useState(false);
  const [direct,setDirect]=useState(()=>preferred()??false);
  const [mode,setMode]=useState<ProviderMode>("rules");
  const [search,setSearch]=useState("");
  const [open,setOpen] = useState(false);
  const [history,setHistory] = useState<Record<string,Turn[]>>({});
  const [error,setError] = useState(false);
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    const c=new AbortController();
    setError(false);
    setAgents([]);
    api<{agents:Agent[];provider_mode?:ProviderMode}>("agents?room=P507",{signal:c.signal})
      .then(r=>{if (!c.signal.aborted){setMode(r.provider_mode??"rules");setAgents(r.agents)}})
      .catch(()=>{if (!c.signal.aborted) setError(true)});
    return ()=>c.abort();
  },[retry]);
  useEffect(()=>{
    const select=(e:Event)=>{
      setId((e as CustomEvent<string>).detail);
      setSearch("");
      setMinimized(false);
      setOpen(true);
      // Return from the inspector to the scene without opening the on-screen keyboard.
      const panel=dock.current;
      if(!panel)return;
      panel.focus({preventScroll:true});
      const bounds=panel.getBoundingClientRect();
      if(bounds.top<72 || bounds.bottom>window.innerHeight)
        panel.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
    };
    window.addEventListener("agent-select",select);
    return ()=>window.removeEventListener("agent-select",select);
  },[]);
  useEffect(()=>{if(selected){setId(selected);setSearch("")}},[selected]);
  useEffect(()=>{
    const refresh=()=>setRetry(value=>value+1);
    window.addEventListener("online", refresh);
    return ()=>window.removeEventListener("online", refresh);
  },[]);
  const agent=agents.find(a=>a.id===id);
  const turns=history[id]??[];
  const needle=normalizeObjectSearch(search);
  const choices=agents.filter(a=>a.id===id || !needle || normalizeObjectSearch(a.name+" "+a.id).includes(needle));
  const samples=Object.values(history).flat().filter(t=>t.requestedMetrics);
  const rows=roleSummary(samples);
  const executors=executorSummary(samples);
  useEffect(()=>{
    if(restorePicker.current){
      rolePicker.current?.focus();
      restorePicker.current=false;
    }
  },[id]);
  const selector = <>
        {agents.length>12 && !minimized && <details className="agent-switch"><summary>Tìm trong {agents.length} hồ sơ</summary><input type="search" aria-label="Lọc đối tượng hỏi" value={search}
          placeholder="Lọc theo tên hoặc mã thiết bị" onChange={e=>setSearch(e.target.value)}/><small>{choices.length} lựa chọn, gồm vai hiện tại</small></details>}
        {needle && choices.length===1 && <small>Đang giữ vai hiện tại. Không có vai khác khớp bộ lọc.</small>}
        {error ? <button onClick={()=>setRetry(v=>v+1)}>Lỗi kết nối · Thử lại</button> :
        <select ref={rolePicker} aria-label="Đối tượng hội thoại" value={id} onChange={e=>{
          restorePicker.current=true;setSearch("");setId(e.target.value);
        }}>
          {!agent && <option value={id}>{id} · Chưa khả dụng</option>}
          {choices.map(a=><option key={a.id} value={a.id}>{a.name} · {a.id}</option>)}
        </select>}
        {!agent && !minimized && !error && agents.length>0 &&
          <div role="status">Hồ sơ này chưa thể trả lời.
            {agents.some(a=>a.id===guide) && <button onClick={()=>{setId(guide);setSearch("")}}>Hỏi hướng dẫn viên</button>}
          </div>}
  </>;
  const metrics = <>
        {!minimized && !!rows.length && <details>
          <summary>Hiệu năng theo vai tiếp nhận</summary>
          <small>Chỉ tính lượt đã ghi trong lịch sử hiện tại. Lượt dự phòng vẫn có thể trả lời được.</small>
          {rows.map(r=><p key={r.id+":"+r.version}>
            <b>{r.id} · v{r.version}</b><br/>
            Trả lời {r.ok}/{r.n} · Dự phòng {r.fallback}<br/>
            Máy chủ trung bình {(r.total/r.n).toFixed(1)} ms · Cao nhất {r.max.toFixed(1)} ms
          </p>)}
        </details>}
        {!minimized && !!executors.length && <details>
          <summary>Hiệu năng theo vai thực thi</summary>
          <small>Chỉ tính thời gian tạo bước trong các lượt đã ghi ở đây.
            Không gồm truy vấn chung, âm thanh hay suy luận mô hình.</small>
          {executors.map(r=><p key={r.id+":"+r.version}>
            <b>{r.id} · v{r.version}</b> · {r.n} bước<br/>
            Trung bình {stepDuration(r.total/r.n)} · Cao nhất {stepDuration(r.max)}
          </p>)}
        </details>}
  </>;
  return <aside ref={dock} tabIndex={-1} className="agent-dock" aria-label="Hỏi đáp P507">
    {!open ? <div className="agent-entry">
      <button className="btn btn-primary" onClick={()=>{setDirect(true);setOpen(true)}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>
        </svg>Nói trực tiếp
      </button>
      <button className="btn" onClick={()=>{setDirect(preferred()??false);setOpen(true)}}>Hỏi · {agent?.name??id}</button>
    </div> :
      <div className={"agent-box"+(minimized?" minimized":"")}>
        <header className="agent-toolbar">
          <div><strong>Trợ lý P507</strong><small>Mô phỏng · {modeLabels[mode]}</small></div>
          <button className="agent-toggle" onClick={()=>setMinimized(!minimized)}>{minimized?"Mở · "+id:"Thu gọn"}</button>
          {!minimized && <button onClick={()=>{setHistory({});setId(guide);setSearch("");setOpen(false)}}>Kết thúc</button>}
        </header>
        {!minimized && (!agent ? <div className="agent-scroll">{selector}</div> :
          <Conversation key={id} selector={selector} metrics={metrics} direct={direct} setDirect={setDirect} agent={agent} active={active} turns={turns} look={look}
          canLook={canLook} openAgent={target=>setId(target)}
          available={agents} add={turn=>setHistory(h=>({...h,[id]:[...(h[id]??[]),turn].slice(-20)}))}/>)}
      </div>}
  </aside>
}

function Conversation({selector,metrics,agent,active,turns,add,look,canLook,openAgent,available,direct,setDirect}:{
  selector:ReactNode;metrics:ReactNode;
  direct:boolean;setDirect:(enabled:boolean)=>void;
  agent:Agent;active:boolean;turns:Turn[];add:(t:Turn)=>void;
  openAgent:(id:string)=>void;available:Agent[];
} & Focus) {
  const {id}=agent;
  const [conversation]=useState(()=>crypto.randomUUID());
  const [savedMode,setSavedMode]=useState(preferred);
  useEffect(()=>{
    if(savedMode===null)return;
    const timer=window.setInterval(()=>{if(preferred()===null)setSavedMode(null)},60000);
    return ()=>window.clearInterval(timer);
  },[savedMode]);
  const pending=useRef<Turn|null>(null);
  const [query,setQuery]=useState("");
  const [actionTurn,setActionTurn]=useState<Turn|null>(null);
  const [status,setStatus]=useState("Sẵn sàng");
  const [peek,setPeek]=useState(false);
  const [retryQuestion,setRetryQuestion]=useState("");
  const [remember,setRemember]=useState(false);
  const [reference,setReference]=useState<{id:string;version:number;until:number}|null>(null);
  const expires=useRef(0);
  const [allow,setAllow]=useState(false);
  const [localOnly,setLocalOnly]=useState(false);
  const speechEnd=useRef<number|null>(null);
  const transcript=useRef<number|null>(null);
  const [timing,setTiming]=useState<{http:number;recognition?:number;first?:number}|null>(null);
  const [log,setLog]=useState(false);
  const [volume,setVolume]=useState(.8);
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [voice,setVoice]=useState("");
  const answerBox=useRef<HTMLDivElement>(null);
  const [preview,setPreview]=useState("");
  const deadline=useRef<number|undefined>(undefined);
  const mic=useRef<Mic|null>(null);
  const request=useRef<AbortController|null>(null);
  const audio=useRef<SpeechSynthesisUtterance|null>(null);
  const synth=window.speechSynthesis;
  const browser=window as Window & {SpeechRecognition?:Engine;webkitSpeechRecognition?:Engine};
  const Recognition=browser.SpeechRecognition??browser.webkitSpeechRecognition;
  const supportsLocal=!!Recognition?.prototype && "processLocally" in Recognition.prototype;
  const pack=useSpeechPack(Recognition,localOnly);
  const last=turns.at(-1);
  const options=publishedChoices(last,available);
  const inputRef=useRef<HTMLInputElement>(null);
  const examples=useMemo(()=>id===guide ? decisionExamples(available) : [],[id,available]);
  const draftBusy=!!mic.current || !!query.trim();
  function compose(text:string){
    if(mic.current || query.trim())return;
    cancel();forget();setQuery(text);
    inputRef.current?.focus();
  }
  const target = last === actionTurn && last?.target_id && last.status === "ok"
    ? available.find(item => item.id === last.target_id) : undefined;
  useEffect(()=>{
    const box=answerBox.current;
    const scroller=box?.closest(".agent-scroll");
    const panel=scroller && scroller.scrollHeight>scroller.clientHeight ? scroller : box?.closest(".agent-box");
    if(!box || !panel || !last)return;
    // Reveal the first lines of a new subtitle without scrolling the Viewer.
    const offset=box.getBoundingClientRect().top-panel.getBoundingClientRect().top;
    if(offset<0 || offset+Math.min(box.offsetHeight,140)>panel.clientHeight) {
      panel.scrollTop+=offset-6;
    }
  },[last,peek]);
  function release(){
    const prior=pending.current;
    pending.current=null;
    if(prior?.task_id)void confirmProposal(prior,conversation,"cancel").catch(()=>{});
  }
  function forget(){
    setRetryQuestion("");
    setPeek(false);
    release();
    expires.current=0;
    setReference(null);
    setActionTurn(null);
  }
  async function act(action:"look"|"handoff"){
    const turn=pending.current;
    if(!target || !turn || turn!==last)return;
    if(Date.now()>=expires.current){expireProposal();return}
    cancel();
    const controller=request.current=new AbortController();
    const timer=window.setTimeout(()=>{
      if(request.current===controller){cancel();forget();setStatus("Quá hạn xác nhận · Hãy hỏi lại")}
    },6000);
    try{
      if(!turn.task_id)throw new Error("Missing ticket");
      setStatus("Đang kiểm tra lại đích");
      await confirmProposal(turn,conversation,action,controller.signal);
      if(controller.signal.aborted || pending.current!==turn || document.hidden)return;
      if(Date.now()>=expires.current)throw new Error("Expired");
      setStatus("Sẵn sàng");
      if(action==="look"){
        if(canLook(target.id)){look(target.id);setPeek(true)}
        else setStatus("Chưa có đích để nhìn tới");
      }else{
        pending.current=null;
        openAgent(target.id);
      }
    }catch{
      if(!controller.signal.aborted){
        forget();
        setRetryQuestion(turn.question);
        setStatus("Không thể xác nhận đích · Hãy hỏi lại");
      }
    }finally{
      clearTimeout(timer);
      if(request.current===controller)request.current=null;
    }
  }
  function expireProposal(){
    const question=pending.current?.question;
    forget();
    if(question){
      setRetryQuestion(question);
      if(!mic.current && !audio.current)setStatus("Đề xuất hết hạn · Hãy hỏi lại");
    }
  }
  function validSubject(){
    if(!remember || !reference || Date.now()>=reference.until)return;
    return available.find(a=>a.id===reference.id && a.version===reference.version)?.id;
  }
  useEffect(()=>{
    if(!actionTurn && !reference)return;
    const timer=window.setTimeout(expireProposal,Math.max(0,expires.current-Date.now()));
    return ()=>window.clearTimeout(timer);
  },[actionTurn,reference]);
  function cancel(){
    setRetryQuestion("");
    setPeek(false);
    window.clearTimeout(deadline.current);
    setPreview("");
    speechEnd.current=null;
    transcript.current=null;
    const m=mic.current; mic.current=null; m?.abort();
    request.current?.abort(); request.current=null;
    if(audio.current){audio.current=null;synth?.cancel()}
    setStatus("Sẵn sàng");
  }
  useEffect(()=>{
    const update=()=>setVoices(synth?.getVoices().filter(v=>v.localService && /^vi\b/i.test(v.lang))??[]);
    update();
    synth?.addEventListener("voiceschanged",update);
    const offline=()=>{forget();cancel();setStatus("Mất kết nối")};
    window.addEventListener("offline",offline);
    const hidden=()=>{if(document.hidden){forget();cancel()}};
    document.addEventListener("visibilitychange",hidden);
    window.addEventListener("pagehide",cancel);
    return ()=>{
      document.removeEventListener("visibilitychange",hidden);
      window.removeEventListener("pagehide",cancel);
      window.removeEventListener("offline",offline);synth?.removeEventListener("voiceschanged",update);release();cancel()};
  },[]);
  useEffect(()=>{
    const change=(phase:string)=>window.dispatchEvent(new CustomEvent("agent-motion",{detail:{id,phase}}));
    change(status);
    return ()=>{change("")};
  },[id,status]);
  function finishVoice(text:string) {
    if (!direct) {setQuery(text);return}
    switch(voiceCommand(text)){
      case "look":
        if(target && canLook(target.id))void act("look");
        else setStatus("Chưa có đích để nhìn tới");
        return;
      case "handoff":
        if(target && target.id!==id)void act("handoff");
        else setStatus("Chưa có đối tượng để hỏi tiếp");
        return;
      case "guide":
        if(available.some(item=>item.id===guide))openAgent(guide);
        else setStatus("Hướng dẫn viên chưa khả dụng");
        return;
      case "repeat":
        if(last)speak(last.answer);
        else setStatus("Chưa có câu trả lời");
        return;
      case "cancel": forget();cancel();return;
      case "question": void send(text);
    }
  }
  function record(){
    if(!Recognition||!allow||!pack.ready||document.hidden||mic.current)return;
    if(!direct && query.trim()){
      setStatus("Hãy gửi hoặc xóa bản nháp trước khi thu");
      inputRef.current?.focus();
      return;
    }
    cancel();
    try {
      const m=mic.current=new Recognition();
      let finalText="";
      m.lang="vi-VN";
      if(localOnly){
        if(!supportsLocal)throw new Error("Missing local recognition");
        m.processLocally=true;
        if(!m.processLocally)throw new Error("Local recognition required");
      }
      m.continuous=false;
      m.interimResults=true;
      m.onspeechend=()=>{if(mic.current===m)speechEnd.current=performance.now()};
      m.onresult=e=>{
        if(mic.current!==m)return;
        const {text,final}=voiceTranscript(e.results);
        setPreview(text);
        finalText=final?text:"";
        transcript.current=final?performance.now():null;
      };
      m.onerror=event=>{
        if(mic.current!==m)return;
        cancel();
        if(localOnly && event?.error==="language-not-supported"){
          setAllow(false);
          void pack.refresh();
        }
        setStatus(micError(event?.error));
      };
      m.onend=()=>{
        if(mic.current!==m)return;
        mic.current=null;
        window.clearTimeout(deadline.current);
        setPreview("");
        if(document.hidden || !finalText || finalText.length>500){
          cancel();
          setStatus(finalText.length>500?"Câu quá dài · Hãy nói ngắn hơn":"Chưa nhận đủ câu · Hãy thử lại");
          return;
        }
        setStatus("Sẵn sàng");
        finishVoice(finalText);
      };
      deadline.current=window.setTimeout(()=>{
        if(mic.current===m){cancel();setStatus("Hết thời gian thu · Hãy thử lại")}
      },20000);
      setStatus("Đang lắng nghe");
      m.start();
    }catch{cancel();setStatus("Không mở được micro")}
  }
  function speak(text:string, end:number|null=null){
    cancel();
    if(!synth||!voices.length||!window.SpeechSynthesisUtterance){setStatus("Thiếu giọng Việt cục bộ · Xem phụ đề");return}
    const u=audio.current=new SpeechSynthesisUtterance(text);
    u.voice=voices.find(v=>v.voiceURI===voice)??voices[0];
    u.lang="vi-VN";u.volume=volume;
    u.onstart=()=>{
      if(audio.current!==u)return;
      if(end!=null){
        const first=performance.now()-end;
        setTiming(t=>t && {...t,first});
      }
      setStatus("Đang phát");
    };
    u.onboundary=e=>{
      if(audio.current===u && e.name==="word")
        window.dispatchEvent(new CustomEvent("agent-word",{detail:id}));
    };
    u.onend=()=>{if(audio.current===u){audio.current=null;setStatus("Sẵn sàng")}};
    u.onerror=()=>{if(audio.current===u){audio.current=null;setStatus("Không phát được · Xem phụ đề")}};
    try{synth.speak(u)}catch{audio.current=null;setStatus("Không phát được · Xem phụ đề")}
  }
  async function send(spoken?:string){
    const input=spoken??query;
    const subject=validSubject();
    const question=followUp(input.trim(),subject);
    if(!question || mic.current || question.length>500)return;
    const end=speechEnd.current, received=transcript.current;
    const recognition=end!=null && received!=null && received>=end ? received-end : undefined;
    cancel();forget();setStatus("Đang tra cứu");setTiming(null);
    const start=performance.now();
    const c=request.current=new AbortController();
    const timer=setTimeout(()=>{if(request.current===c){cancel();setStatus("Hết thời gian chờ")}},15000);
    try{
      const result=await ask(id,question,active&&log,c.signal,conversation);
      if(c.signal.aborted)return;
      setTiming({http:performance.now()-start,recognition});
      const turn={...result,question,requestedMetrics:active&&log};
      request.current=null;
      const next=result.target_id ?? (question!==input.trim()?subject:undefined);
      const profile=available.find(a=>a.id===next);
      if(result.status==="ok" && profile && (!(active&&log)||result.metrics_recorded)){
        expires.current=Date.now()+referenceLifetime;
        if(remember)setReference({id:profile.id,version:profile.version,until:expires.current});
        if(result.target_id && result.task_id){pending.current=turn;setActionTurn(turn)}
      }
      add(turn);
      if(spoken===undefined)setQuery(current=>current===input?"":current);
      speak(result.answer,recognition==null?null:end);
    }catch{
      if(!c.signal.aborted){
        setStatus("Lỗi kết nối · Hãy thử lại");
        if(spoken!==undefined)setQuery(current=>current.trim()?current:input);
      }
    }
    finally{clearTimeout(timer)}
  }
  if(peek && target)return <div className="agent-peek">
    <button autoFocus onClick={()=>setPeek(false)}>Mở lại</button>
    {direct && allow && Recognition && <button className="agent-talk" onClick={record}>Bấm để hỏi</button>}
    {target.id!==id && <button onClick={()=>void act("handoff")}>Hỏi tiếp · {target.name}</button>}
  </div>;
  const actors=journeyActors(last,available);
  const follow=nextQuestion(id===guide ? target : undefined);
  const suggestions=id===guide?[
    "Tìm hiểu thiết bị phục vụ học tập đang sẵn sàng sử dụng",
    "Giới thiệu phòng, sau đó đưa tôi đến gặp giảng viên nghiên cứu WebXR",
    ...examples,
    "Tìm thiết bị làm việc nhóm",
    "Tìm điều hòa đang sẵn sàng, cho tôi xem vị trí và giải thích chức năng",
  ]:
    id===lecturer?["Lĩnh vực nghiên cứu của thầy là gì?","Thầy ở đâu?"]:
    agent.kind==="room"?["Giới thiệu phòng","Lịch phòng hôm nay?"]:
    agent.kind==="equipment"?["Thiết bị này đang hoạt động thế nào?","Bạn ở đâu?","Giới thiệu"]:
    ["Giới thiệu","Bạn ở đâu?"];
  return <>
    <div className="agent-scroll">
      {selector}
      {!last && <p className="agent-orientation">
        {id===guide?"Tìm thiết bị, so sánh trạng thái hoặc gặp giảng viên.":
          id===lecturer?"Hỏi về hướng nghiên cứu WebXR của giảng viên mô phỏng.":
          agent.kind==="equipment"?"Hỏi vị trí, chức năng hoặc tình trạng được ghi nhận.":"Hỏi thông tin về đối tượng đang chọn."}
      </p>}
      {last && <div ref={answerBox} className="agent-answer" aria-live="polite">
        <span className="answer-kind" data-result={last.status}>
          {last.status==="ok"?"Đã trả lời":last.status==="clarify"?"Cần làm rõ":"Chưa đủ căn cứ"}
          {" · "}{agent.name}
        </span>
        <b>{last.question}</b>
        {actors.length>1 && <ol className="agent-journey" aria-label="Vai tham gia trả lời">
          {actors.map((actor,index)=><li key={index}>{actor.name}</li>)}
        </ol>}
        <p>{last.answer}</p>
        {last.steps?.some(step=>step.action==="equipment_status") &&
          <small className="observation-note">Theo bản ghi mô phỏng. {target?"Hệ thống sẽ kiểm tra lại khi bạn xác nhận.":"Không có thao tác điều khiển thiết bị."}</small>}
        {last.analysis_path && <small className="agent-analysis">{analysisLabels[last.analysis_path]}</small>}
        <details><summary>Nguồn và các bước xử lý</summary>
        {last.steps?.length ? <ol>{last.steps.map((s,i)=>
          <li key={i}>{stepLabels[s.action]??s.action} · {s.subject}
            <small>Nhận {s.receiver} · Thực hiện {s.executor} · {s.source}</small></li>)}</ol>:null}
        <small>Nguồn · {last.source.replace(/\bequipment_status v/g, "Trạng thái thiết bị, phiên bản ")
          .replace(/\broom_schedule v/g, "Lịch phòng, phiên bản ")
          .replace(/\bexhibit_info v/g, "Thông tin trưng bày, phiên bản ")}
          {" · "}Hồ sơ tiếp nhận, phiên bản {last.version} · {last.elapsed_ms.toFixed(1)} ms xử lý máy chủ</small>
        {timing && <p><small>HTTP {timing.http.toFixed(0)} ms
          {timing.recognition!=null && <> · Hết lời đến bản chép {timing.recognition.toFixed(0)} ms</>}
          {timing.first!=null && <> · Hết lời đến bắt đầu đọc {timing.first.toFixed(0)} ms (gồm chờ gửi)</>}
        </small></p>}
        </details>
        {last.provider_status === "timeout" && <p>Bộ chọn phản hồi chậm hoặc phân tích quá hạn. Đang dùng câu trả lời dự phòng.</p>}
        {last.provider_status === "error" && <p>Bộ chọn hoặc bộ phân tích hiện không khả dụng. Đang dùng câu trả lời dự phòng.</p>}
        {last.metrics_recorded && <p>Đã ghi chỉ số lượt hỏi.</p>}
        {last.status==="clarify" && (options.length ?
          <div className="agent-alternatives" role="group" aria-label="Chọn để soạn lại câu hỏi">
            <small>Chọn một đối tượng, kiểm tra câu hỏi rồi bấm Gửi.</small>
            {options.map(a=><button key={a.id} disabled={draftBusy} aria-label={"Chọn "+a.id}
              onClick={()=>compose(selectQuestion(last.question,a.id))}>
              {a.name}<small>{a.id}</small>
            </button>)}
          </div> : <p>Hãy nhập mã của đối tượng bạn muốn hỏi.</p>)}
        {last.status==="unknown" && <p>Lượt hỏi chưa hoàn thành.</p>}
        {last.requestedMetrics && !last.metrics_recorded && <p>Chưa ghi chỉ số. Kiểm tra phiên tham quan hoặc bỏ chọn ghi chỉ số rồi hỏi lại.</p>}
      </div>}
      <div className="agent-line agent-actions">
        {canLook(id) && <button onClick={()=>look(id)}>Hướng nhìn</button>}
        {target && canLook(target.id) && <button onClick={()=>void act("look")}>Nhìn tới {target.id===lecturer||target.id===guide ? target.name : target.id}</button>}
        {target && target.id !== id && <button onClick={()=>void act("handoff")}>Hỏi tiếp · {target.name}</button>}
        {follow && <button disabled={draftBusy}
          onClick={()=>compose(follow.text)}>{follow.label}</button>}
        {retryQuestion && <button disabled={draftBusy}
          onClick={()=>compose(retryQuestion)}>Soạn lại câu vừa hỏi</button>}
        {id !== guide && available.some(item => item.id === guide) &&
          <button onClick={()=>openAgent(guide)}>Quay về hướng dẫn viên</button>}
        {turns.length>1 && <details><summary>Lịch sử</summary>{turns.slice(0,-1).map((t,i)=><p key={i}><b>{t.question}</b> {t.answer}</p>)}</details>}
      </div>
      {!last && <div className="agent-quick" role="group" aria-label="Soạn nhanh">
        {suggestions.slice(0,examples.length?3:2).map((question, index) =>
          <button type="button" key={question} disabled={draftBusy} onClick={()=>compose(question)}>
            {id===guide ? ["Tìm thiết bị","Gặp giảng viên","So sánh"][index] :
              id===lecturer ? ["Nghiên cứu","Vị trí"][index] :
              agent.kind==="room" ? ["Giới thiệu","Lịch phòng"][index] :
              [agent.kind==="equipment"?"Trạng thái":"Giới thiệu","Vị trí"][index]}
          </button>)}
      </div>}
      <details className="agent-prompts"><summary>Gợi ý câu hỏi</summary><div className="agent-line">{suggestions.map(s=><button key={s} disabled={draftBusy} onClick={()=>compose(s)}>{s}</button>)}</div></details>
      <section className="agent-voice" aria-label="Hội thoại bằng giọng nói">
        {Recognition ? <>
          <div className="agent-modes">
            {[true,false].map(value=><button key={String(value)} aria-pressed={direct===value}
              onClick={()=>{if(value!==direct){cancel();setDirect(value);if(savedMode!==null && savePreference(value))setSavedMode(value)}}}>
              {value?"Nói trực tiếp":"Sửa trước khi gửi"}
            </button>)}
          </div>
          {supportsLocal && <label><input type="checkbox" checked={localOnly} onChange={e=>{
            cancel();setAllow(false);setLocalOnly(e.target.checked);
          }}/> Chỉ nhận dạng trên máy này</label>}
          {pack.message && <div className="agent-line">
            <small role="status">{pack.message}</small>
            {pack.action && <button type="button" onClick={()=>void pack.run()}>{pack.action}</button>}
          </div>}
          <label><input type="checkbox" disabled={!pack.ready} checked={allow} onChange={e=>{cancel();setAllow(e.target.checked)}}/>
            {localOnly ? " Đồng ý dùng micro trên máy, không gửi âm thanh đi." :
              " Đồng ý cho trình duyệt gửi âm thanh tới dịch vụ nhận dạng."}
            {!allow && !localOnly && " Chỉ nói nội dung công khai."}</label>
          <small>{direct?"Hết lời sẽ tự gửi một câu. Bấm nói để ngắt lời.":"Kiểm tra bản chép rồi bấm Gửi."}</small>
        </> : <small>Micro không hỗ trợ · Hãy nhập câu hỏi bên dưới.</small>}
        {Recognition && direct && <small>
          {target && canLook(target.id) && <>“Nhìn tới đó” · </>}
          {target && target.id!==id && <>“Hỏi tiếp đối tượng này” · </>}
          {id!==guide && <>“Quay về hướng dẫn viên” · </>}
          {last && <>“Nghe lại” · </>}“Hủy”
        </small>}
      </section>
      {id===guide && <div className="agent-memory">
        <label><input type="checkbox" checked={remember} onChange={e=>{
          cancel();forget();setRemember(e.target.checked);
        }}/> Nhớ đích trong 5 phút để hỏi tiếp</label>
        {reference && <div className="agent-line">
          <small>{reference.id} · Thử hỏi “Nó ở đâu?”</small>
          <button onClick={()=>{cancel();forget();setRemember(false)}}>Quên</button>
        </div>}
      </div>}
      <div className="agent-line agent-audio">
        {last && <button onClick={()=>speak(last.answer)}>Nghe lại</button>}
        {!last && voices.length>0 && <button onClick={()=>speak("Xin chào, tôi là trợ lý phòng P năm không bảy.")}>Thử giọng đọc</button>}
        <input type="range" aria-label="Âm lượng" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(+e.target.value)}/>
      </div>
      <details className="agent-settings"><summary>Giọng đọc và tùy chọn nhập</summary>
      <label><input type="checkbox" checked={savedMode!==null} onChange={e=>{
        const next=e.target.checked?direct:null;
        if(savePreference(next))setSavedMode(next);
        else setStatus("Trình duyệt không cho phép lưu tùy chọn");
      }}/> Nhớ cách nhập trên máy này trong 24 giờ</label>
      <small>Chỉ lưu cách nhập. Mic luôn cần đồng ý riêng.</small>
      {voices.length>1 && <select aria-label="Giọng đọc" value={voice} onChange={e=>setVoice(e.target.value)}>
        {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select>}
      {!voices.length && <small>Thiếu giọng Việt cục bộ · Dùng phụ đề</small>}
      </details>
      {active && <label><input type="checkbox" checked={log} onChange={e=>{if(!e.target.checked){cancel();forget()}setLog(e.target.checked)}}/> Đồng ý lưu chỉ số lượt hỏi cho {agent.name}</label>}
      {metrics}
    </div>
    <div className="agent-footer">
      <div className="agent-line agent-mic-controls">
        <div role="status">{status}</div>
        {Recognition && (mic.current ?
          <button onClick={()=>{setStatus("Đang nhận dạng");mic.current?.stop()}}>Dừng thu</button> :
          <button className="agent-talk" disabled={!allow || !pack.ready} onClick={record}>{direct?"Bấm để hỏi":"Micro"}</button>)}
        <button onClick={()=>{forget();cancel()}}>Dừng / Hủy</button>
      </div>
      {preview && <div className="agent-preview">{preview}</div>}
      <form onSubmit={e=>{e.preventDefault();void send()}} className="agent-line agent-compose">
        <input ref={inputRef} aria-label="Câu hỏi" placeholder="Nhập câu hỏi…" maxLength={500} value={query} disabled={!!mic.current} onChange={e=>{speechEnd.current=null;transcript.current=null;setQuery(e.target.value)}}/>
        <button disabled={!query.trim()||!!mic.current}>Gửi</button>
      </form>
    </div>
  </>
}
