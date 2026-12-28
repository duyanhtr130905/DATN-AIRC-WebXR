import { useEffect, useRef, useState } from "react";
import { api, ask, guide, lecturer, followUp, referenceLifetime, roleSummary, voiceTranscript, voiceCommand, type VoiceResult, type Agent, type Answer } from "./contract.ts";
import "./agents.css";

interface Mic {
  lang:string; start():void; stop():void; abort():void;
  interimResults:boolean; continuous:boolean;
  onresult:(e:{results:ArrayLike<VoiceResult>})=>void;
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
  const [direct,setDirect]=useState(false);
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
  const rows=roleSummary(Object.values(history).flat().filter(t=>t.requestedMetrics));
  return <aside className="agent-dock" aria-label="Hỏi đáp P507">
    {!open ? <div className="agent-entry">
      <button className="btn btn-primary" onClick={()=>{setDirect(true);setOpen(true)}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>
        </svg>Nói trực tiếp
      </button>
      <button className="btn" onClick={()=>{setDirect(false);setOpen(true)}}>Hỏi · {agent?.name??id}</button>
    </div> :
      <div className={"agent-box"+(minimized?" minimized":"")}>
        <button className="agent-toggle" onClick={()=>setMinimized(!minimized)}>{minimized?"Mở · "+id:"Thu gọn"}</button>
        <div className="agent-line"><strong>P507 · Mô phỏng</strong>
          <button onClick={()=>{setHistory({});setId(guide);setMinimized(false);setOpen(false)}}>Kết thúc</button></div>
        {error ? <button onClick={()=>setRetry(v=>v+1)}>Lỗi kết nối · Thử lại</button> :
        <select aria-label="Đối tượng hội thoại" value={id} onChange={e=>setId(e.target.value)}>
          {!agent && <option value={id}>{id} · Chưa khả dụng</option>}
          {agents.map(a=><option key={a.id} value={a.id}>{a.name} · {a.id}</option>)}
        </select>}
        {agent && !minimized && <Conversation key={id} direct={direct} setDirect={setDirect} agent={agent} active={active} turns={turns} look={look}
          canLook={canLook} openAgent={target=>setId(target)}
          available={agents} add={turn=>setHistory(h=>({...h,[id]:[...(h[id]??[]),turn].slice(-20)}))}/>}
        {!!rows.length && <details>
          <summary>Hiệu năng theo vai tiếp nhận</summary>
          <small>Chỉ tính lượt đã ghi trong lịch sử hiện tại. Lượt dự phòng vẫn có thể trả lời được.</small>
          {rows.map(r=><p key={r.id+":"+r.version}>
            <b>{r.id} · v{r.version}</b><br/>
            Trả lời {r.ok}/{r.n} · Dự phòng {r.fallback}<br/>
            Máy chủ trung bình {(r.total/r.n).toFixed(1)} ms · Cao nhất {r.max.toFixed(1)} ms
          </p>)}
        </details>}
      </div>}
  </aside>
}

function Conversation({agent,active,turns,add,look,canLook,openAgent,available,direct,setDirect}:{
  direct:boolean;setDirect:(enabled:boolean)=>void;
  agent:Agent;active:boolean;turns:Turn[];add:(t:Turn)=>void;
  openAgent:(id:string)=>void;available:Agent[];
} & Focus) {
  const {id}=agent;
  const [query,setQuery]=useState("");
  const [actionTurn,setActionTurn]=useState<Turn|null>(null);
  const [status,setStatus]=useState("Sẵn sàng");
  const [remember,setRemember]=useState(false);
  const [reference,setReference]=useState<{id:string;version:number;until:number}|null>(null);
  const expires=useRef(0);
  const [allow,setAllow]=useState(false);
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
  const last=turns.at(-1);
  const target = last === actionTurn && last?.target_id && last.status === "ok"
    ? available.find(item => item.id === last.target_id) : undefined;
  useEffect(()=>{
    const box=answerBox.current;
    const panel=box?.closest(".agent-box");
    if(!direct || !box || !panel || !actionTurn || actionTurn!==last)return;
    // Reveal the first lines of a new subtitle without scrolling the Viewer.
    const room=panel.getBoundingClientRect().bottom-box.getBoundingClientRect().top;
    if(room<80)panel.scrollTop+=80-room;
  },[direct,last,actionTurn]);
  function forget(){
    expires.current=0;
    setReference(null);
    setActionTurn(null);
  }
  function validSubject(){
    if(!remember || !reference || Date.now()>=reference.until)return;
    return available.find(a=>a.id===reference.id && a.version===reference.version)?.id;
  }
  useEffect(()=>{
    if(!actionTurn && !reference)return;
    const timer=window.setTimeout(forget,Math.max(0,expires.current-Date.now()));
    return ()=>window.clearTimeout(timer);
  },[actionTurn,reference]);
  function cancel(){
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
  function finishVoice(text:string) {
    if (!direct) {setQuery(text);return}
    switch(voiceCommand(text)){
      case "look":
        if(target && Date.now()<expires.current && canLook(target.id))look(target.id);
        else setStatus("Chưa có đích để nhìn tới");
        return;
      case "handoff":
        if(target && Date.now()<expires.current && target.id!==id)openAgent(target.id);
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
    if(!Recognition||!allow||document.hidden||mic.current)return;
    cancel();
    try {
      const m=mic.current=new Recognition();
      let finalText="";
      m.lang="vi-VN";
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
      m.onerror=()=>{
        if(mic.current!==m)return;
        cancel();
        setStatus("Không nhận được tiếng nói. Kiểm tra quyền micro hoặc nhập chữ.");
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
  async function send(input=query){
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
      const result=await ask(id,question,active&&log,c.signal);
      if(c.signal.aborted)return;
      setTiming({http:performance.now()-start,recognition});
      const turn={...result,question,requestedMetrics:active&&log};
      request.current=null;
      const next=result.target_id ?? (question!==input.trim()?subject:undefined);
      const profile=available.find(a=>a.id===next);
      if(result.status==="ok" && profile){
        expires.current=Date.now()+referenceLifetime;
        if(remember)setReference({id:profile.id,version:profile.version,until:expires.current});
        if(result.target_id)setActionTurn(turn);
      }
      add(turn);
      if(input===query)setQuery("");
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
    <section className="agent-voice" aria-label="Hội thoại bằng giọng nói">
      {Recognition ? <>
        <div className="agent-modes">
          {[true,false].map(value=><button key={String(value)} aria-pressed={direct===value}
            onClick={()=>{if(value!==direct){cancel();setDirect(value)}}}>
            {value?"Nói trực tiếp":"Sửa trước khi gửi"}
          </button>)}
        </div>
        <label><input type="checkbox" checked={allow} onChange={e=>{cancel();setAllow(e.target.checked)}}/>
          {" "}Đồng ý cho trình duyệt gửi âm thanh tới dịch vụ nhận dạng.{!allow && " Chỉ nói nội dung công khai."}</label>
        <small>{direct?"Hết lời sẽ tự gửi một câu. Bấm nói để ngắt lời.":"Kiểm tra bản chép rồi bấm Gửi."}</small>
      </> : <small>Micro không hỗ trợ · Hãy nhập câu hỏi bên dưới.</small>}
      <div className="agent-line agent-mic-controls">
        {Recognition && (mic.current ?
          <button onClick={()=>{setStatus("Đang nhận dạng");mic.current?.stop()}}>Dừng thu</button> :
          <button className="agent-talk" disabled={!allow} onClick={record}>{direct?"Bấm để hỏi":"Micro"}</button>)}
        <button onClick={()=>{forget();cancel()}}>Dừng / Hủy</button>
      </div>
      <div role="status">{status}</div>
      {preview && <div className="agent-preview">{preview}</div>}
      {Recognition && direct && <small>
        {target && canLook(target.id) && <>“Nhìn tới đó” · </>}
        {target && target.id!==id && <>“Hỏi tiếp đối tượng này” · </>}
        {id!==guide && <>“Quay về hướng dẫn viên” · </>}
        {last && <>“Nghe lại” · </>}“Hủy”
      </small>}
    </section>
    {id===guide && <div>
      <label><input type="checkbox" checked={remember} onChange={e=>{
        cancel();forget();setRemember(e.target.checked);
      }}/> Nhớ đích trong 5 phút để hỏi tiếp</label>
      {reference && <div className="agent-line">
        <small>{reference.id} · Thử hỏi “Nó ở đâu?”</small>
        <button onClick={()=>{cancel();forget();setRemember(false)}}>Quên</button>
      </div>}
    </div>}
    <div className="agent-line">
      <strong>{agent.name}</strong>
      {canLook(id) && <button onClick={()=>look(id)}>Hướng nhìn</button>}
      {target && canLook(target.id) && <button onClick={()=>{if(Date.now()<expires.current && canLook(target.id))look(target.id)}}>Nhìn tới {target.id}</button>}
      {target && target.id !== id && <button onClick={()=>{if(Date.now()<expires.current)openAgent(target.id)}}>Hỏi tiếp · {target.name}</button>}
      {id !== guide && available.some(item => item.id === guide) &&
        <button onClick={()=>openAgent(guide)}>Quay về hướng dẫn viên</button>}
      {turns.length>1 && <details><summary>Lịch sử</summary>{turns.slice(0,-1).map((t,i)=><p key={i}><b>{t.question}</b> {t.answer}</p>)}</details>}
    </div>
    {last && <div ref={answerBox} className="agent-answer" aria-live="polite"><b>{last.question}</b><p>{last.answer}</p>
      <small>Nguồn · {last.source.replace(/\bequipment_status v/g, "Trạng thái thiết bị, phiên bản ")
        .replace(/\broom_schedule v/g, "Lịch phòng, phiên bản ")
        .replace(/\bexhibit_info v/g, "Thông tin trưng bày, phiên bản ")}
        {" · "}Hồ sơ tiếp nhận, phiên bản {last.version} · {last.elapsed_ms.toFixed(1)} ms xử lý máy chủ</small>
      {timing && <p><small>HTTP {timing.http.toFixed(0)} ms
        {timing.recognition!=null && <> · Hết lời đến bản chép {timing.recognition.toFixed(0)} ms</>}
        {timing.first!=null && <> · Hết lời đến bắt đầu đọc {timing.first.toFixed(0)} ms (gồm chờ gửi)</>}
      </small></p>}
      {last.provider_status === "timeout" && <p>Bộ chọn phản hồi chậm hoặc phân tích quá hạn. Đang dùng câu trả lời dự phòng.</p>}
      {last.provider_status === "error" && <p>Bộ chọn hoặc bộ phân tích hiện không khả dụng. Đang dùng câu trả lời dự phòng.</p>}
      {last.metrics_recorded && <p>Đã ghi chỉ số lượt hỏi.</p>}
      {last.status==="clarify" && <p>Hãy nhập mã của đối tượng bạn muốn hỏi.</p>}
      {last.status==="unknown" && <p>Lượt hỏi chưa hoàn thành.</p>}
      {last.requestedMetrics && !last.metrics_recorded && <p>Chưa ghi chỉ số. Hãy kiểm tra phiên tham quan đang hoạt động.</p>}
    </div>}
    <div className="agent-line">{suggestions.map(s=><button key={s} onClick={()=>{cancel();setQuery(s)}}>{s}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();void send()}} className="agent-line">
      <input aria-label="Câu hỏi" placeholder="Nhập câu hỏi…" maxLength={500} value={query} disabled={!!mic.current} onChange={e=>{speechEnd.current=null;transcript.current=null;setQuery(e.target.value)}}/>
      <button disabled={!query.trim()||!!mic.current}>Gửi</button>
    </form>
    <div className="agent-line">
      {last && <button onClick={()=>speak(last.answer)}>Nghe lại</button>}
      <input type="range" aria-label="Âm lượng" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(+e.target.value)}/>
    </div>
    {voices.length>1 && <select aria-label="Giọng đọc" value={voice} onChange={e=>setVoice(e.target.value)}>
      {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select>}
    {!voices.length && <small>Thiếu giọng Việt cục bộ · Dùng phụ đề</small>}
    {active && <label><input type="checkbox" checked={log} onChange={e=>{if(!e.target.checked)cancel();setLog(e.target.checked)}}/> Đồng ý lưu chỉ số lượt hỏi cho {agent.name}</label>}
  </>
}
