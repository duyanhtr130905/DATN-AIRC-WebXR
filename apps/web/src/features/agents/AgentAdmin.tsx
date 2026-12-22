import "./agents.css";
import { useEffect, useState, useMemo } from "react";
import { api, ask, csvCell, type Knowledge } from "./contract.ts";

function download(rows:Knowledge[],csv:boolean){
  const stats=rows.map(({id,version,metrics})=>({id,version,...metrics}));
  const data=csv ? [Object.keys(stats[0]),...stats.map(r=>Object.values(r))]
    .map(r=>r.map(csvCell).join(",")).join("\r\n") : JSON.stringify(stats,null,2);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([data],{type:csv?"text/csv":"application/json"}));
  a.download="P507-agents."+(csv?"csv":"json");a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export default function AgentAdmin({csrf}:{csrf:string}){
  const [rows,setRows]=useState<Knowledge[]>([]);
  const [query,setQuery]=useState("");
  const [type,setType]=useState("");
  const [id,setId]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    setError(false);
    api<{agents:Knowledge[]}>("admin/agents?room=P507",{signal:c.signal})
      .then(r=>{if(!c.signal.aborted)setRows(r.agents)})
      .catch(()=>{if(!c.signal.aborted)setError(true)});
    return ()=>c.abort();
  },[refresh]);
  const filtered=rows.filter(a=>(!type||a.kind===type)&&(a.id+" "+a.name).toLowerCase().includes(query.toLowerCase()));
  const agent=filtered.find(a=>a.id===id)??filtered[0];
  const max=Math.max(1,...filtered.map(a=>a.metrics.count??0));
  return <section className="agent-box">
    <h2>Agent · P507 · Mô phỏng</h2>
    <p>{rows.length} agent · {rows.filter(a=>a.knowledge).length} có nội dung · {rows.filter(a=>a.metrics.count).length} có lượt đo</p>
    <div className="agent-line">
      <input aria-label="Tìm agent" placeholder="Mã hoặc tên" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select aria-label="Loại" onChange={e=>setType(e.target.value)}><option value="">Mọi loại</option>
        {[...new Set(rows.map(a=>a.kind))].map(k=><option key={k}>{k}</option>)}</select>
      <button onClick={()=>setRefresh(r=>r+1)}>Làm mới</button>
      <button disabled={!agent} onClick={()=>download(filtered,true)}>CSV</button>
      <button disabled={!agent} onClick={()=>download(filtered,false)}>JSON</button>
    </div>
    {error ? <p role="alert">Không tải được dữ liệu.</p> : agent && <>
      <div className="table-wrap" style={{maxHeight:230,overflow:"auto"}}>
        <table className="data-table"><thead><tr><th>Agent</th><th>Lượt</th><th>Lỗi</th><th>TB (ms)</th><th>P50</th><th>P95</th><th>Tra cứu (ms)</th></tr></thead>
        <tbody>{filtered.map(a=><tr key={a.id}><td><button onClick={()=>setId(a.id)}>{a.id}</button></td>
          <td><meter value={a.metrics.count??0} max={max}/> {a.metrics.count}</td>
          {["errors","avg_ms","p50_ms","p95_ms","retrieval_ms"].map(k=><td key={k}>{a.metrics[k]?.toFixed(k==="errors"?0:1)??"—"}</td>)}</tr>)}</tbody></table>
      </div>
      <Editor key={agent.id+":"+agent.version} item={agent} csrf={csrf} reload={()=>setRefresh(r=>r+1)}/>
    </>}
  </section>
}
function Editor({item,csrf,reload}:{item:Knowledge;csrf:string;reload:()=>void}){
  const [draft,setDraft]=useState(item);
  const [note,setNote]=useState("");
  const [question,setQuestion]=useState("");
  const controller=useMemo(()=>new AbortController(),[item.id]);
  async function save(){
    const {knowledge,source,visibility,enabled,version}=draft;
    try{
      await api("admin/agents/"+encodeURIComponent(item.id),{method:"PUT",signal:controller.signal,
        headers:{"Content-Type":"application/json","X-Admin-CSRF":csrf},
        body:JSON.stringify({knowledge,source,visibility,enabled,version,room:"P507"})});
      reload();
    }catch{setNote("Không lưu được. Kiểm tra quyền và tải lại phiên bản mới.")}
  }
  const m = item.metrics;
  const count = m.count ?? 0;
  const percent = (n:number|null) => count && n != null ? (100*n/count).toFixed(1)+"%" : "—";
  const score = ["P507-GUIDE","P507-LECTURER"].includes(item.id) ? [15,20,25] :
    ["P507-AC-01","P507-AC-02"].includes(item.id) ? [10,15,25] : null;
  return <>
    <h3>{item.name} · {item.id} · v{item.version}</h3>
    <p>Lượt đã ghi · Trả lời {percent(m.successes)} · Lỗi {percent(m.errors)} · Hết hạn {percent(m.timeouts)}</p>
    <p>Thiếu dữ liệu {m.unknown??"—"} · Hỏi rõ {m.clarify??"—"} · Định tuyến TB {m.routing_ms?.toFixed(2)??"—"} ms · Min–max {m.min_ms?.toFixed(2)??"—"}–{m.max_ms?.toFixed(2)??"—"} ms</p>
    {score && <details><summary>Kiểm thử tự động · fixture v1 · 92afb92</summary>
      <p>Đạt trên 25 câu · A kho chung {score[0]} · B hồ sơ riêng {score[1]} · C thêm trạng thái và vị trí {score[2]}.</p>
      <small>Nguồn D08, test_agent_benchmark.py. Kết quả lịch sử, không đo hồ sơ hiện tại.</small>
    </details>}
    {item.object_id && <a href={"/admin?tab=viewer&obj="+encodeURIComponent(item.id)}>Xem trong cảnh</a>}
    {item.simulation && <fieldset>
      <legend>Trạng thái công khai mô phỏng · v{item.simulation.version}</legend>
      <div className="agent-line">
        {Object.entries({available:"Sẵn sàng",maintenance:"Bảo trì",offline:"Ngoại tuyến"}).map(([status,label])=>
          <button key={status} aria-pressed={item.simulation?.status===status}
            disabled={item.simulation?.status===status}
            onClick={async()=>{
              try {
                await api("admin/agents/"+encodeURIComponent(item.id)+"/simulation",{
                  method:"PUT",headers:{"Content-Type":"application/json","X-Admin-CSRF":csrf},
                  body:JSON.stringify({room:"P507",status,version:item.simulation?.version})});
                setNote("Đã cập nhật mô phỏng · "+label);reload();
              }catch{setNote("Không cập nhật được. Tải lại để kiểm tra phiên bản.")}
            }}>{item.simulation?.status===status?"✓ ":""}{label}</button>)}
      </div>
    </fieldset>}
    <label>Nội dung<textarea rows={4} value={draft.knowledge} onChange={e=>setDraft({...draft,knowledge:e.target.value})}/></label>
    <label>Nguồn <input value={draft.source} onChange={e=>setDraft({...draft,source:e.target.value})}/></label>
    <div className="agent-line">
      <label><input type="checkbox" checked={draft.enabled} onChange={e=>setDraft({...draft,enabled:e.target.checked})}/> Cho hội thoại</label>
      <label><input type="checkbox" checked={draft.visibility==="public"} onChange={e=>setDraft({...draft,visibility:e.target.checked?"public":"internal"})}/> Công khai</label>
      <button onClick={save}>Lưu phiên bản</button>
    </div>
    <details><summary>Lịch sử</summary>{item.history.map(v=><p key={v.version}>v{v.version} · {v.knowledge} · {v.source}</p>)}</details>
    <div className="agent-line">
      <input aria-label="Hỏi thử" value={question} onChange={e=>setQuestion(e.target.value)}/>
      <button disabled={!question.trim()||!item.enabled||item.visibility!=="public"} onClick={()=>ask(item.id,question,false,controller.signal)
        .then(r=>setNote(r.answer)).catch(()=>setNote("Không hỏi được"))}>Hỏi thử bản công khai</button>
    </div>
    <p role="status">{note}</p>
  </>
}
