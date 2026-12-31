import "./agents.css";
import { normalizeObjectSearch } from "../rooms/objectSearch.ts";
import { useEffect, useState, useRef } from "react";
import { performanceSummary, orderedProfiles, AgentUnauthorized, AgentConflict, api, ask, profileCsv, newerProfile, carryText, type Knowledge } from "./contract.ts";

const states:Record<string,string>={available:"Sẵn sàng",maintenance:"Bảo trì",offline:"Ngoại tuyến"};
const kinds:Record<string,string>={guide:"Hướng dẫn viên",human:"Giảng viên",room:"Phòng",equipment:"Thiết bị",exhibit:"Trưng bày",furniture:"Nội thất"};
function download(rows:Knowledge[],csv:boolean){
  const data=csv ? profileCsv(rows) : JSON.stringify(
    rows.map(({id,version,metrics})=>({id,version,...metrics})), null, 2);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([data],{type:csv?"text/csv":"application/json"}));
  a.download="P507-agents."+(csv?"csv":"json");a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function PerformancePanel({rows, locked, select}: {
  rows: Knowledge[]; locked: boolean; select: (id: string) => void;
}) {
  const {turns, errors, measured, ranked} = performanceSummary(rows);
  const totalFor = (key:"unknown"|"clarify"|"timeouts") =>
    measured && rows.some(a=>a.metrics.count && a.metrics[key]==null) ? "—" :
      rows.reduce((n,a)=>n+(a.metrics[key]??0),0);
  const peak = ranked[0]?.metrics.p95_ms || 1;
  return <details className="agent-performance">
    <summary>Hiệu năng theo bộ lọc · {turns} lượt hỏi · {errors} lỗi</summary>
    {measured>0 && <div className="agent-outcomes">
      <span>Hỏi lại <strong>{totalFor("clarify")}</strong></span>
      <span>Thiếu dữ liệu <strong>{totalFor("unknown")}</strong></span>
      <span>Hết hạn trong số lỗi <strong>{totalFor("timeouts")}</strong></span>
    </div>}
    {ranked.length ? <>
      <p>{measured} hồ sơ có lượt đo. Hiện tối đa 5 hồ sơ có P95 cao nhất. P95 là mốc thời gian xử lý mà khoảng 95% lượt không vượt quá. Mẫu nhỏ dễ dao động.</p>
      {ranked.map(({id, name, metrics}) => <button key={id} type="button" disabled={locked}
        aria-label={"Xem hiệu năng " + id} onClick={() => select(id)}>
        <span>{name} <small>{id} · {metrics.count} lượt</small></span>
        <meter min={0} max={peak} value={metrics.p95_ms ?? 0} aria-label={"P95 của " + id}/>
        <b>{metrics.p95_ms?.toFixed(1)} ms</b>
      </button>)}
    </> : <p>Chưa có mẫu đo P95 cho bộ lọc này.</p>}
  </details>;
}

export default function AgentAdmin({csrf,onSignedOut,onLock}:{csrf:string;onSignedOut:()=>void;onLock?:(locked:boolean)=>void}){
  const expired=useRef(onSignedOut);
  expired.current=onSignedOut;
  const [rows,setRows]=useState<Knowledge[]>([]);
  const [query,setQuery]=useState("");
  const [order,setOrder]=useState("id");
  const [filter,setFilter]=useState("");
  const [busy,setBusy]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [loading,setLoading]=useState(true);
  const [type,setType]=useState("");
  const [id,setId]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    setRows([]);
    setLoading(true);
    setError(false);
    api<{agents:Knowledge[]}>("admin/agents?room=P507",{signal:c.signal})
      .then(r=>{if(!c.signal.aborted)setRows(r.agents)})
      .catch(error=>{
        if(c.signal.aborted)return;
        setRows([]);
        setError(true);
        if(error instanceof AgentUnauthorized)expired.current();
      }).finally(()=>{if(!c.signal.aborted)setLoading(false)});
    return ()=>c.abort();
  },[refresh]);
  const needle=normalizeObjectSearch(query);
  const filtered=orderedProfiles(rows.filter(a=>{
    if(type && a.kind!==type)return false;
    if(filter==="public" && (!a.enabled||a.visibility!=="public"))return false;
    if(filter==="hidden" && a.enabled && a.visibility==="public")return false;
    if(filter==="errors" && !a.metrics.errors)return false;
    if(filter==="unmeasured" && a.metrics.count)return false;
    if(filter in states && a.simulation?.status!==filter)return false;
    return normalizeObjectSearch(a.id+" "+a.name).includes(needle);
  }),order);
  const locked=busy||dirty;
  useEffect(()=>{onLock?.(locked);return ()=>onLock?.(false)},[locked,onLock]);
  const reload=()=>{setBusy(false);setDirty(false);setRefresh(r=>r+1)};
  const visible=rows.filter(a=>a.visibility==="public"&&a.enabled).length;
  const agent=filtered.find(a=>a.id===id)??filtered[0];
  const max=Math.max(1,...filtered.map(a=>a.metrics.count??0));
  return <section className="agent-box agent-admin" aria-label="Quản lý hội thoại">
    <header className="agent-heading">
      <div><small>P507 · DỮ LIỆU MÔ PHỎNG</small><h2>Hồ sơ hội thoại</h2></div>
      <div className="agent-line">
        <button disabled={locked||loading} onClick={reload}>Làm mới</button>
        <small>{filtered.length} hồ sơ trong bản xuất</small>
        <button disabled={!agent} onClick={()=>download(filtered,true)}>CSV</button>
        <button disabled={!agent} onClick={()=>download(filtered,false)}>JSON</button>
      </div>
    </header>
    <div className="agent-kpis">
      <div><b>{rows.length}</b> Tổng hồ sơ</div><div><b>{visible}</b> Có thể hỏi</div>
      <div><b>{rows.length-visible}</b> Nội bộ hoặc tắt</div>
      <div><b>{rows.filter(a=>a.metrics.count).length}</b> Đã có lượt đo</div>
    </div>
    <div className="agent-filters">
      <input type="search" disabled={locked} aria-label="Tìm agent" placeholder="Tìm tên hoặc mã đối tượng…" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select disabled={locked} aria-label="Loại" value={type} onChange={e=>setType(e.target.value)}><option value="">Mọi loại</option>
        {[...new Set(rows.map(a=>a.kind))].map(k=><option value={k} key={k}>{kinds[k]??k}</option>)}</select>
      <select disabled={locked} aria-label="Lọc trạng thái" value={filter} onChange={e=>setFilter(e.target.value)}>
        <option value="">Mọi trạng thái</option>
        <option value="public">Có thể hỏi</option><option value="hidden">Nội bộ hoặc tắt</option>
        <option value="errors">Có lỗi hoặc hết hạn</option>
        <option value="unmeasured">Chưa có lượt đo</option>
        {Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      <select aria-label="Sắp xếp hồ sơ" disabled={locked} value={order} onChange={e=>setOrder(e.target.value)}>
        <option value="id">Theo mã</option>
        <option value="count">Nhiều lượt nhất</option>
        <option value="errors">Nhiều lỗi nhất</option>
        <option value="p95_ms">P95 cao nhất</option>
      </select>
      <button disabled={locked||!(query||type||filter||order!=="id")} onClick={()=>{setQuery("");setType("");setFilter("");setOrder("id")}}>Xóa lọc</button>
    </div>
    {loading ? <p role="status">Đang tải hồ sơ…</p> : error ? <p role="alert">Không tải được dữ liệu.</p> : !agent ?
      <p role="status">Không có hồ sơ phù hợp. Hãy thử lại với bộ lọc khác.</p> : <>
      <PerformancePanel rows={filtered} locked={locked} select={key => {
        setId(key);
        document.getElementById("agent-editor")?.focus();
      }}/>
      <div className="agent-workspace">
        <div className="agent-list" role="group" aria-label="Danh sách hồ sơ">
          <strong>{filtered.length} hồ sơ khớp</strong>
          {filtered.map(a=><button key={a.id} aria-label={a.id} disabled={locked} aria-pressed={a.id===agent.id}
              onClick={()=>setId(a.id)}>
            <span>{a.name}</span>
            <small>{a.id} · {a.enabled&&a.visibility==="public"?"Công khai":"Đang ẩn"}</small>
            {!!a.metrics.count && <small className="agent-sample">{a.metrics.count} lượt
              {a.metrics.p95_ms!=null && " · P95 "+a.metrics.p95_ms.toFixed(1)+" ms"}
              {!!a.metrics.errors && <b> · {a.metrics.errors} lỗi</b>}</small>}
            {a.simulation && <small className={"agent-state "+a.simulation.status}>{states[a.simulation.status]}</small>}
          </button>)}
        </div>
        <div className="agent-editor" id="agent-editor" tabIndex={-1}>
          <Editor key={agent.id+":"+agent.version} item={agent} csrf={csrf} onSignedOut={onSignedOut}
            reload={reload} setDirty={setDirty} dirty={dirty} busy={busy} setBusy={setBusy}/>
        </div>
      </div>
      <details className="agent-stats"><summary>So sánh hiệu năng · {filtered.length} hồ sơ</summary>
      <p>Chỉ tính vai nhận câu hỏi ở phiên bản hiện tại. Lỗi gồm cả lượt hết hạn. P95 là thời gian xử lý mà 95% số lượt không vượt quá. CSV và JSON giữ bộ lọc và thứ tự này.</p>
      <div className="table-wrap" style={{maxHeight:230,overflow:"auto"}}>
        <table className="data-table"><thead><tr><th>Agent</th><th>Lượt</th><th>Đã trả lời</th><th>Thiếu dữ liệu</th><th>Hỏi rõ</th><th>Lỗi</th><th>Hết hạn</th><th>TB (ms)</th><th>P50</th><th>P95</th><th>Max</th><th>Tra cứu (ms)</th></tr></thead>
        <tbody>{filtered.map(a=><tr key={a.id}><td>{a.id}</td>
          <td><meter value={a.metrics.count??0} max={max}/> {a.metrics.count}</td>
          {["successes","unknown","clarify"].map(k=><td key={k}>{a.metrics[k]??"—"}</td>)}
          {["errors","timeouts","avg_ms","p50_ms","p95_ms","max_ms","retrieval_ms"].map(k=><td key={k}>{a.metrics[k]?.toFixed(k==="errors"||k==="timeouts"?0:1)??"—"}</td>)}</tr>)}</tbody></table>
      </div>
      </details>
    </>}
  </section>
}
function Editor({item:initial,csrf,reload,onSignedOut,dirty,setDirty,busy,setBusy}:{
  onSignedOut:()=>void;item:Knowledge;csrf:string;reload:()=>void;
  dirty:boolean;busy:boolean;setDirty:(v:boolean)=>void;setBusy:(v:boolean)=>void;
}){
  const [item,setItem]=useState(initial);
  const [draft,setDraft]=useState(initial);
  const [conflict,setConflict]=useState(false);
  const [latest,setLatest]=useState<Knowledge|null>(null);
  const rebased=item.version!==initial.version;
  function changed(next:Knowledge, base:Knowledge) {
    return next.knowledge!==base.knowledge || next.source!==base.source ||
      next.enabled!==base.enabled || next.visibility!==base.visibility;
  }
  function discard(){
    if(rebased){reload();return}
    setDraft(item);setDirty(false);setConflict(false);setLatest(null);setNote("");
  }
  const [note,setNote]=useState("");
  const [question,setQuestion]=useState("");
  const request=useRef<AbortController|null>(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  function change(patch:Partial<Knowledge>){
    const next={...draft,...patch};
    setDraft(next);
    const edited=changed(next,item);
    setDirty(rebased||edited);
    if(!edited){setConflict(false);setLatest(null)}
    setNote("");
  }
  useEffect(()=>{
    if(!dirty)return;
    const warn=(e:BeforeUnloadEvent)=>e.preventDefault();
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  function begin(){
    setBusy(true);
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setNote("");
    return controller.signal;
  }
  function failed(signal:AbortSignal,error:unknown,text:string){
    if(signal.aborted)return;
    setBusy(false);
    if(error instanceof AgentUnauthorized)onSignedOut();
    else setNote(text);
  }
  async function preview(){
    const signal=begin();
    try{
      const result=await ask(item.id,question,false,signal);
      if(!signal.aborted){setBusy(false);setNote(result.answer)}
    }catch(error){failed(signal,error,"Không hỏi được")}
  }
  async function compare(){
    const signal=begin();
    setLatest(null);
    try{
      const result=await api<{agents:Knowledge[]}>("admin/agents?room=P507",{
        signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),
      });
      if(signal.aborted)return;
      const candidate=newerProfile(item,result.agents);
      setBusy(false);
      if(candidate)setLatest(candidate);
      else setNote("Chưa tìm thấy phiên bản mới của đúng hồ sơ. Bản nháp vẫn được giữ.");
    }catch(error){failed(signal,error,"Không thể đối chiếu. Bản nháp vẫn được giữ.")}
  }
  function adopt(){
    if(!latest)return;
    const next=carryText(item,draft,latest);
    if(!changed(next,latest)){reload();return}
    setItem(latest);setDraft(next);setDirty(true);
    setLatest(null);setConflict(false);
    setNote("Đã chuyển bản nháp sang phiên bản "+latest.version+". Kiểm tra nguồn và quyền trước khi lưu.");
  }
  async function save(){
    const signal=begin();
    const {knowledge,source,visibility,enabled,version}=draft;
    try{
      await api("admin/agents/"+encodeURIComponent(item.id),{method:"PUT",signal,
        headers:{"Content-Type":"application/json","X-Admin-CSRF":csrf},
        body:JSON.stringify({knowledge,source,visibility,enabled,version,room:"P507"})});
      if(!signal.aborted)reload();
    }catch(error){
      if(!signal.aborted && error instanceof AgentConflict){
        setConflict(true);setLatest(null);
        failed(signal,error,"Không lưu được do xung đột phiên bản. Bản nháp vẫn được giữ.");
      }else failed(signal,error,"Không lưu được. Kiểm tra quyền và kết nối.");
    }
  }
  const m = item.metrics;
  const count = m.count ?? 0;
  const percent = (n:number|null) => count && n != null ? (100*n/count).toFixed(1)+"%" : "—";
  const score = ["P507-GUIDE","P507-LECTURER"].includes(item.id) ? [15,20,25] :
    ["P507-AC-01","P507-AC-02"].includes(item.id) ? [10,15,25] : null;
  return <>
    <div className="agent-heading">
      <div><small>{item.id} · PHIÊN BẢN {item.version}</small><h3>{item.name}</h3></div>
      {dirty && <strong className="draft-note">Chưa lưu</strong>}
    </div>
    <div className="agent-metrics" aria-label="Số liệu của hồ sơ">
      <span>Lượt hỏi<b>{count}</b></span>
      <span>Đã trả lời<b>{percent(m.successes)}</b></span>
      <span>P95<b>{m.p95_ms==null?"—":m.p95_ms.toFixed(1)+" ms"}</b></span>
      <span>Lỗi<b>{m.errors??0}</b></span>
    </div>
    <details><summary>Hiệu năng · {count} lượt đã ghi</summary>
    <p>Lượt đã ghi · Trả lời {percent(m.successes)} · Lỗi {percent(m.errors)} · Hết hạn {percent(m.timeouts)}</p>
    <p>Thiếu dữ liệu {m.unknown??"—"} · Hỏi rõ {m.clarify??"—"} · Định tuyến TB {m.routing_ms?.toFixed(2)??"—"} ms · Min–max {m.min_ms?.toFixed(2)??"—"}–{m.max_ms?.toFixed(2)??"—"} ms</p>
    {score && <details><summary>Kiểm thử tự động · fixture v1 · 92afb92</summary>
      <p>Đạt trên 25 câu · A kho chung {score[0]} · B hồ sơ riêng {score[1]} · C thêm trạng thái và vị trí {score[2]}.</p>
      <small>Nguồn D08, test_agent_benchmark.py. Kết quả lịch sử, không đo hồ sơ hiện tại.</small>
    </details>}
    </details>
    {item.object_id && <a href={"/admin?tab=viewer&obj="+encodeURIComponent(item.id)}>Xem trong cảnh</a>}
    {item.simulation && <fieldset>
      <legend>Trạng thái công khai mô phỏng · v{item.simulation.version}</legend>
      <div className="agent-line">
        {Object.entries({available:"Sẵn sàng",maintenance:"Bảo trì",offline:"Ngoại tuyến"}).map(([status,label])=>
          <button key={status} aria-pressed={item.simulation?.status===status}
            disabled={busy||dirty||item.simulation?.status===status}
            onClick={async()=>{
              const signal=begin();
              try {
                await api("admin/agents/"+encodeURIComponent(item.id)+"/simulation",{
                  method:"PUT",signal,headers:{"Content-Type":"application/json","X-Admin-CSRF":csrf},
                  body:JSON.stringify({room:"P507",status,version:item.simulation?.version})});
                if(!signal.aborted)reload();
              }catch(error){failed(signal,error,"Không cập nhật được. Tải lại để kiểm tra phiên bản.")}
            }}>{item.simulation?.status===status?"✓ ":""}{label}</button>)}
      </div>
    </fieldset>}
    <label>Nội dung<textarea disabled={busy} maxLength={4000} rows={6} value={draft.knowledge} onChange={e=>change({knowledge:e.target.value})}/></label>
    <label>Nguồn <input disabled={busy} maxLength={256} value={draft.source} onChange={e=>change({source:e.target.value})}/></label>
    <div className="agent-line">
      <label><input disabled={busy} type="checkbox" checked={draft.enabled} onChange={e=>change({enabled:e.target.checked})}/> Cho hội thoại</label>
      <label><input disabled={busy} type="checkbox" checked={draft.visibility==="public"} onChange={e=>change({visibility:e.target.checked?"public":"internal"})}/> Công khai</label>
      {dirty && <button disabled={busy} onClick={discard}>Bỏ thay đổi</button>}
      <button className="agent-save" disabled={busy||!!latest||!dirty||!changed(draft,item)||!draft.source.trim()} onClick={save}>Lưu phiên bản</button>
    </div>
    {dirty && <div role="status">{busy?"Đang xử lý…":note}</div>}
    {conflict && <section className="agent-compare" aria-label="Đối chiếu phiên bản">
      <button disabled={busy} onClick={compare}>So sánh với máy chủ</button>
      {latest && <>
        <h4>Bản trên máy chủ · v{latest.version}</h4>
        <p>{latest.knowledge}</p>
        <p>Nguồn · {latest.source}</p>
        <p>{latest.enabled?"Cho hội thoại":"Đã tắt"} · {latest.visibility==="public"?"Công khai":"Nội bộ"}</p>
        <small>Chỉ mang sang nội dung và nguồn bạn đã sửa. Các trường còn lại và quyền sẽ theo máy chủ.
          Kiểm tra lại rồi bấm Lưu phiên bản. Nếu không còn khác biệt, danh sách sẽ được làm mới.</small>
        <button disabled={busy} onClick={adopt}>Giữ văn bản đã sửa trên v{latest.version}</button>
      </>}
    </section>}
    {dirty && <small>Lưu hoặc bỏ thay đổi trước khi chuyển hồ sơ hay cập nhật trạng thái.</small>}
    <details><summary>Lịch sử</summary>{item.history.map(v=><p key={v.version}>v{v.version} · {v.knowledge} · {v.source}</p>)}</details>
    <div className="agent-line">
      <input aria-label="Hỏi thử" placeholder="Thử câu hỏi công khai…" maxLength={500} value={question} onChange={e=>setQuestion(e.target.value)}/>
      <button disabled={busy||dirty||!question.trim()||!item.enabled||item.visibility!=="public"} onClick={preview}>Hỏi thử bản công khai</button>
    </div>
    {!dirty && <div role="status">{busy?"Đang xử lý…":note}</div>}
  </>
}
