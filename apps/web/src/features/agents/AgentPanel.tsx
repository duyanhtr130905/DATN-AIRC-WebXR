import { useEffect, useRef, useState } from "react";
import { api, ask, guide, lecturer, normalizeVoice, type Agent, type Answer } from "./contract.ts";
import "./agents.css";

interface Mic {
  lang:string; start():void; stop():void; abort():void;
  onresult:(e:{results:{transcript:string}[][]})=>void;
  onspeechend?:()=>void;
  onerror:()=>void; onend:()=>void;
}
type Engine = new()=>Mic;
type Turn = Answer & {question:string;requestedMetrics:boolean};
type Focus = { look: (id: string) => void; canLook: (id: string) => boolean };
export default function AgentPanel({selected,active,look,canLook}:{selected:string|null;active:boolean} & Focus) {
  const [agents,setAgents] = useState<Agent[]>([]);
  const [id,setId] = useState(guide);
  const [minimized,setMinimized]=useState(false);
  const [open,setOpen] = useState(false);
  const [history,setHistory] = useState<Record<string,Turn[]>>({});
  const [error,setError] = useState(false);
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    const c=new AbortController();
    setError(false);
    setAgents([]);
    api<{agents:Agent[]}>("agents?room=P507",{signal:c.signal})
      .then(r=>{if (!c.signal.aborted) setAgents(r.agents)})
      .catch(()=>{if (!c.signal.aborted) setError(true)});
    return ()=>c.abort();
  },[retry]);
  useEffect(()=>{
    const select=(e:Event)=>{setId((e as CustomEvent<string>).detail);setMinimized(false);setOpen(true)};
    window.addEventListener("agent-select",select);
    return ()=>window.removeEventListener("agent-select",select);
  },[]);
  useEffect(()=>{if(selected) setId(selected)},[selected]);
  useEffect(()=>{
    const refresh=()=>setRetry(value=>value+1);
    window.addEventListener("online", refresh);
    return ()=>window.removeEventListener("online", refresh);
  },[]);
  const agent=agents.find(a=>a.id===id);
  const turns=history[id]??[];
  return <aside className="agent-dock" aria-label="Hỏi đáp P507">
    {!open ? <button className="btn btn-primary" onClick={()=>setOpen(true)}>Hỏi · {agent?.name??id}</button> :
      <div className={"agent-box"+(minimized?" minimized":"")}>
        <button className="agent-toggle" onClick={()=>setMinimized(!minimized)}>{minimized?"Mở · "+id:"Thu gọn"}</button>
        <div className="agent-line"><strong>P507 · Mô phỏng</strong>
          <button onClick={()=>{setHistory({});setId(guide);setMinimized(false);setOpen(false)}}>Kết thúc</button></div>
        {error ? <button onClick={()=>setRetry(v=>v+1)}>Lỗi kết nối · Thử lại</button> :
        <select aria-label="Đối tượng hội thoại" value={id} onChange={e=>setId(e.target.value)}>
          {!agent && <option value={id}>{id} · Chưa khả dụng</option>}
          {agents.map(a=><option key={a.id} value={a.id}>{a.name} · {a.id}</option>)}
        </select>}
        {agent && !minimized && <Conversation key={id} agent={agent} active={active} turns={turns} look={look}
          canLook={canLook} openAgent={target=>setId(target)}
          available={agents} add={turn=>setHistory(h=>({...h,[id]:[...(h[id]??[]),turn].slice(-20)}))}/>}
      </div>}
  </aside>
}

function Conversation({agent,active,turns,add,look,canLook,openAgent,available}:{
  agent:Agent;active:boolean;turns:Turn[];add:(t:Turn)=>void;
  openAgent:(id:string)=>void;available:Agent[];
} & Focus) {
  const {id}=agent;
  const [query,setQuery]=useState("");
  const [actionTurn,setActionTurn]=useState<Turn|null>(null);
  const [status,setStatus]=useState("Sẵn sàng");
  const [allow,setAllow]=useState(false);
  const speechEnd=useRef<number|null>(null);
  const transcript=useRef<number|null>(null);
  const [timing,setTiming]=useState<{http:number;recognition?:number;first?:number}|null>(null);
  const [log,setLog]=useState(false);
  const [volume,setVolume]=useState(.8);
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [voice,setVoice]=useState("");
  const mic=useRef<Mic|null>(null);
  const request=useRef<AbortController|null>(null);
  const audio=useRef<SpeechSynthesisUtterance|null>(null);
  const synth=window.speechSynthesis;
  const browser=window as Window & {SpeechRecognition?:Engine;webkitSpeechRecognition?:Engine};
  const Recognition=browser.SpeechRecognition??browser.webkitSpeechRecognition;
  const last=turns.at(-1);
  const target = last === actionTurn && last?.target_id && last.status === "ok"
    ? available.find(item => item.id === last.target_id) : undefined;
  function cancel(){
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
    const offline=()=>{setActionTurn(null);cancel();setStatus("Mất kết nối")};
    window.addEventListener("offline",offline);
    const hidden=()=>{if(document.hidden)cancel()};
    document.addEventListener("visibilitychange",hidden);
    window.addEventListener("pagehide",cancel);
    return ()=>{
      document.removeEventListener("visibilitychange",hidden);
      window.removeEventListener("pagehide",cancel);
      window.removeEventListener("offline",offline);synth?.removeEventListener("voiceschanged",update);cancel()};
  },[]);
  useEffect(()=>{
    const change=(phase:string)=>window.dispatchEvent(new CustomEvent("agent-motion",{detail:{id,phase}}));
    change(status);
    return ()=>{change("")};
  },[id,status]);
  function record(){
    if(!Recognition||!allow||document.hidden)return;
    cancel();
    try {
      const m=mic.current=new Recognition();
      m.lang="vi-VN";
      m.onspeechend=()=>{if(mic.current===m)speechEnd.current=performance.now()};
      m.onresult=e=>{
        if(mic.current!==m)return;
        transcript.current=performance.now();
        setQuery(normalizeVoice(e.results[0][0].transcript));
      };
      m.onerror=()=>{if(mic.current===m){mic.current=null;setStatus("Không nhận được tiếng nói. Kiểm tra quyền micro hoặc nhập chữ.")}};
      m.onend=()=>{if(mic.current===m){mic.current=null;setStatus("Sẵn sàng")}};
      m.start();setStatus("Đang lắng nghe");
    }catch{mic.current=null;setStatus("Không mở được micro")}
  }
  function speak(text:string, end:number|null=null){
    cancel();
    if(!voices.length){setStatus("Thiếu giọng Việt cục bộ · Xem phụ đề");return}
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
    synth.speak(u);
  }
  async function send(){
    const question=query.trim();
    if(!question)return;
    const end=speechEnd.current, received=transcript.current;
    const recognition=end!=null && received!=null && received>=end ? received-end : undefined;
    cancel();setActionTurn(null);setStatus("Đang tra cứu");setTiming(null);
    const start=performance.now();
    const c=request.current=new AbortController();
    const timer=setTimeout(()=>{if(request.current===c){cancel();setStatus("Hết thời gian chờ")}},15000);
    try{
      const result=await ask(id,question,active&&log,c.signal);
      if(c.signal.aborted)return;
      setTiming({http:performance.now()-start,recognition});
      const turn={...result,question,requestedMetrics:active&&log};
      request.current=null;
      setActionTurn(turn);
      add(turn);
      setQuery("");
      speak(result.answer,recognition==null?null:end);
    }catch{if(!c.signal.aborted)setStatus("Lỗi kết nối · Hãy thử lại")}
    finally{clearTimeout(timer)}
  }
  const suggestions=id===guide?[
    "Tìm hiểu thiết bị phục vụ học tập đang sẵn sàng sử dụng",
    "Giới thiệu phòng, sau đó đưa tôi đến gặp giảng viên nghiên cứu WebXR",
    "Tìm điều hòa đang sẵn sàng, cho tôi xem vị trí và giải thích chức năng",
  ]:
    id===lecturer?["Lĩnh vực nghiên cứu của thầy là gì?"]:["Thiết bị này đang hoạt động thế nào?","Bạn ở đâu?"];
  return <>
    <div className="agent-line">
      <strong>{agent.name}</strong>
      {canLook(id) && <button onClick={()=>look(id)}>Hướng nhìn</button>}
      {target && canLook(target.id) && <button onClick={()=>look(target.id)}>Nhìn tới {target.id}</button>}
      {target && target.id !== id && <button onClick={()=>openAgent(target.id)}>Hỏi tiếp · {target.name}</button>}
      {id !== guide && available.some(item => item.id === guide) &&
        <button onClick={()=>openAgent(guide)}>Quay về hướng dẫn viên</button>}
      {turns.length>1 && <details><summary>Lịch sử</summary>{turns.slice(0,-1).map((t,i)=><p key={i}><b>{t.question}</b> {t.answer}</p>)}</details>}
    </div>
    {last && <div className="agent-answer" aria-live="polite"><b>{last.question}</b><p>{last.answer}</p>
      <small>Nguồn · {last.source.replace(/\bequipment_status v/g, "Trạng thái thiết bị, phiên bản ")
        .replace(/\broom_schedule v/g, "Lịch phòng, phiên bản ")
        .replace(/\bexhibit_info v/g, "Thông tin trưng bày, phiên bản ")}
        {" · "}Hồ sơ tiếp nhận, phiên bản {last.version} · {last.elapsed_ms.toFixed(1)} ms xử lý máy chủ</small>
      {timing && <p><small>HTTP {timing.http.toFixed(0)} ms
        {timing.recognition!=null && <> · Hết lời đến bản chép {timing.recognition.toFixed(0)} ms</>}
        {timing.first!=null && <> · Hết lời đến bắt đầu đọc {timing.first.toFixed(0)} ms (gồm chờ gửi)</>}
      </small></p>}
      {last.provider_status === "timeout" && <p>Bộ chọn phản hồi chậm. Đang dùng câu trả lời dự phòng.</p>}
      {last.provider_status === "error" && <p>Bộ chọn hiện không khả dụng. Đang dùng câu trả lời dự phòng.</p>}
      {last.metrics_recorded && <p>Đã ghi chỉ số lượt hỏi.</p>}
      {last.status==="clarify" && <p>Hãy nhập mã của đối tượng bạn muốn hỏi.</p>}
      {last.status==="unknown" && <p>Lượt hỏi chưa hoàn thành.</p>}
      {last.requestedMetrics && !last.metrics_recorded && <p>Chưa ghi chỉ số. Hãy kiểm tra phiên tham quan đang hoạt động.</p>}
    </div>}
    <div className="agent-line">{suggestions.map(s=><button key={s} onClick={()=>{cancel();setQuery(s)}}>{s}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();void send()}} className="agent-line">
      <input aria-label="Câu hỏi" placeholder="Nhập câu hỏi…" maxLength={500} value={query} onChange={e=>setQuery(e.target.value)}/>
      <button disabled={!query.trim()||!!mic.current}>Gửi</button>
    </form>
    <div role="status">{status}</div>
    <div className="agent-line">
      {Recognition ? mic.current ? <button onClick={()=>{mic.current?.stop();setStatus("Đang nhận dạng")}}>Dừng thu</button> :
        <button disabled={!allow} onClick={record}>Micro</button> : "Micro không hỗ trợ"}
      {last && <button onClick={()=>speak(last.answer)}>Nghe lại</button>}
      <button onClick={()=>{setActionTurn(null);cancel()}}>Dừng / Hủy</button>
      <input type="range" aria-label="Âm lượng" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(+e.target.value)}/>
    </div>
    {voices.length>1 && <select aria-label="Giọng đọc" value={voice} onChange={e=>setVoice(e.target.value)}>
      {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select>}
    {!voices.length && <small>Thiếu giọng Việt cục bộ · Dùng phụ đề</small>}
    {Recognition && <label><input type="checkbox" checked={allow} onChange={e=>{setAllow(e.target.checked);if(!e.target.checked)cancel()}}/> Đồng ý cho trình duyệt gửi âm thanh tới dịch vụ nhận dạng. Chỉ nói nội dung công khai.</label>}
    {active && <label><input type="checkbox" checked={log} onChange={e=>{if(!e.target.checked)cancel();setLog(e.target.checked)}}/> Đồng ý lưu chỉ số lượt hỏi cho {agent.name}</label>}
  </>
}
