export const guide = "P507-GUIDE", lecturer = "P507-LECTURER";
export function agentConversationKey(revision: string, session?: {id: string; status: string} | null) {
  return JSON.stringify([revision, session?.id, session?.status]);
}
export const reserved = "P507-CHAIR-A-09";
export const obstacle = {
  id: guide, bottom_z: 0, top_z: 1.75,
  polygon: [[.79,9.66],[1.31,9.66],[1.31,10.04],[.79,10.04]] as [number, number][],
};
export interface Agent {
  id: string; name: string; kind: string; version: number; object_id: string | null;
}
export interface Knowledge extends Agent {
  knowledge: string; source: string; visibility: "public"|"internal"; enabled: boolean;
  simulation?: {status:string; version:number}|null;
  history: {version:number; knowledge:string; source:string}[];
  metrics: Record<string,number|null>;
}
export type ProviderMode = "rules"|"selector"|"hybrid"|"words";
export type Step = {receiver:string; subject:string; executor:string; action:string; source:string;
  executor_version?:number; execution_ms?:number};
export interface Answer {
  task_id?: string|null;
  steps?: Step[];
  choices?: string[];
  analysis_path?: "rules" | "words" | "llm" | "fallback";
  provider_status: "structured" | "selected" | "timeout" | "error";
  agent_id:string; answer:string; status:string; target_id:string|null; source:string; version:number; elapsed_ms:number; metrics_recorded:boolean;
}
export class AgentUnauthorized extends Error {}
export class AgentConflict extends Error {}
export async function api<T>(path:string, options:RequestInit = {}):Promise<T> {
  const response = await fetch("/api/"+path,{ cache:"no-store", ...options });
  if (response.status===401) throw new AgentUnauthorized("HTTP 401");
  if (response.status===409) throw new AgentConflict("HTTP 409");
  if (!response.ok) throw new Error("HTTP "+response.status);
  return response.json();
}
export async function ask(id:string, question:string, consent:boolean, signal:AbortSignal, conversation?:string) {
  const data = await api<Answer>(consent ? "v1/visitor/product/agents/ask" : "agents/ask", {
    method:"POST", signal, headers:{"Content-Type":"application/json",
      ...(conversation?{"X-AIRC-Conversation":conversation}:{})},
    body:JSON.stringify({agent_id:id,question,consent,room:"P507"}),
  });
  if (data.agent_id !== id) throw new Error("Agent mismatch");
  return data;
}
export function normalizeVoice(input:string) {
  return input.normalize("NFC")
    .replace(/(?<![\p{L}\d])(?:a\s*c|máy lạnh)\s*(?:(?:số|thứ)\s+)?(?:không|0)?\s*(một|hai|[12])(?![\p{L}\d])/giu,
      (_,n)=>"AC 0"+(/^(một|1)$/i.test(n)?"1":"2"))
    .replace(/p\s*5\s*0\s*7/gi,"P507").replace(/a\s*i\s*r\s*c/gi,"AIRC")
    .replace(/điều h[oò][aà]\s*(?:(?:số|thứ)\s+)?(?:không|0)?\s*(một|hai|[12])(?![\p{L}\d])/giu, (_,n)=>"điều hòa 0"+(/^(một|1)$/i.test(n)?"1":"2"));
}
export function csvCell(value:unknown) {
  const s = String(value ?? "");
  return '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"','""') + '"';
}

export type VoiceResult = { readonly isFinal:boolean; readonly 0?:{transcript:string} };

export function voiceTranscript(results:ArrayLike<VoiceResult>) {
  const entries=Array.from(results);
  const text=normalizeVoice(entries.map(r=>r[0]?.transcript.trim()??"").join(" ").trim());
  return {text, final:!!text && entries.every(r=>r.isFinal===true && !!r[0]?.transcript.trim())};
}

// Only exact, stand-alone confirmations can affect the scene.
export function voiceCommand(text:string) {
  const words=text.normalize("NFC").toLowerCase().trim().replace(/[.!?…]+$/u,"").replace(/\s+/g," ");
  switch(words) {
    case "nhìn tới đó": return "look";
    case "hỏi tiếp đối tượng này": return "handoff";
    case "quay về hướng dẫn viên": return "guide";
    case "nghe lại": return "repeat";
    case "hủy": case "huỷ": return "cancel";
    default: return "question";
  }
}

export const referenceLifetime = 5 * 60 * 1000;

export function followUp(question:string, subject?:string) {
  if(!subject)return question;
  const words=question.normalize("NFC").trim().toLowerCase().replace(/[?!.]+$/u,"").replace(/\s+/g," ");
  switch(words) {
    case "nó ở đâu": case "vật đó ở đâu": case "thiết bị đó ở đâu":
      return subject+" ở đâu?";
    case "nó dùng để làm gì": case "chức năng của nó là gì":
      return subject+" dùng để làm gì?";
    case "nó có đang hoạt động không": case "nó có hoạt động không":
    case "tình trạng của nó thế nào": case "nó còn hoạt động không":
      return "Trạng thái của "+subject+" là gì?";
    default: return question;
  }
}

export function roleSummary(turns:readonly Answer[]) {
  const rows=new Map<string,{id:string;version:number;n:number;ok:number;fallback:number;total:number;max:number}>();
  for(const t of turns){
    if(!t.metrics_recorded)continue;
    const key=JSON.stringify([t.agent_id,t.version]);
    const row=rows.get(key)??{id:t.agent_id,version:t.version,n:0,ok:0,fallback:0,total:0,max:0};
    row.n++;
    if(t.status==="ok")row.ok++;
    if(t.provider_status==="error"||t.provider_status==="timeout")row.fallback++;
    row.total+=t.elapsed_ms;
    row.max=Math.max(row.max,t.elapsed_ms);
    rows.set(key,row);
  }
  return Array.from(rows.values());
}

export function executorSummary(turns:readonly Answer[]) {
  const rows=new Map<string,{id:string;version:number;n:number;total:number;max:number}>();
  for(const turn of turns){
    if(!turn.metrics_recorded)continue;
    for(const step of turn.steps??[]){
      const {executor:id,executor_version:version,execution_ms:ms}=step;
      if(!id || version==null || !Number.isSafeInteger(version) || version<1 ||
         ms==null || !Number.isFinite(ms) || ms<0)continue;
      const key=JSON.stringify([id,version]);
      const row=rows.get(key)??{id,version,n:0,total:0,max:0};
      row.n++;
      row.total+=ms;
      row.max=Math.max(row.max,ms);
      rows.set(key,row);
    }
  }
  return Array.from(rows.values());
}

export function stepDuration(ms:number){
  return ms<1 ? (ms*1000).toFixed(1)+" µs" : ms.toFixed(2)+" ms";
}

export async function confirmProposal(
  answer:Answer, conversation:string, action:"look"|"handoff"|"cancel", signal?:AbortSignal,
){
  const path=answer.metrics_recorded?"v1/visitor/product/agents/task":"agents/task";
  const result=await api<{action:string;target_id:string|null}>(path,{
    method:"POST",signal,headers:{"Content-Type":"application/json","X-AIRC-Conversation":conversation},
    body:JSON.stringify({room:"P507",task_id:answer.task_id,action}),
  });
  if(result.action!==action || (action!=="cancel" && result.target_id!==answer.target_id))
    throw new Error("Proposal mismatch");
}

const preferenceKey="airc.p507.input.v1";
export function inputPreference(storage:Storage, now:number){
  try{
    const data=JSON.parse(storage.getItem(preferenceKey)??"null");
    if(data && typeof data.direct==="boolean" && Number.isSafeInteger(data.until) &&
       data.until>now && data.until<=now+86400000)return data.direct as boolean;
    storage.removeItem(preferenceKey);
  }catch{ /* Private browsing may deny storage access. */ }
  return null;
}
export function savePreference(direct:boolean|null){
  try{
    if(direct===null)localStorage.removeItem(preferenceKey);
    else localStorage.setItem(preferenceKey,JSON.stringify({direct,until:Date.now()+86400000}));
    return true;
  }catch{return false}
}

export function publishedChoices(answer:Answer|undefined, available:readonly Agent[]){
  if(answer?.status!=="clarify" || answer.target_id || answer.task_id || !Array.isArray(answer.choices))return [];
  const ids=new Set(answer.choices.slice(0,6));
  return available.filter(item=>ids.has(item.id));
}

export function selectQuestion(question:string,id:string){
  const q=question.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d");
  if(/\b(o dau|vi tri|cho nao|xem|chi duong)\b/.test(q))return id+" ở đâu?";
  if(/\b(trang thai|tinh trang|hoat dong|san sang|bao tri)\b/.test(q))return "Trạng thái của "+id+" là gì?";
  return "Giới thiệu "+id;
}

export function orderedProfiles<T extends Pick<Knowledge,"id"|"metrics">>(rows:readonly T[],order:string){
  if(!["count","p95_ms","errors"].includes(order))return rows.slice();
  return rows.slice().sort((a,b)=>
    (b.metrics[order]??-1)-(a.metrics[order]??-1)||a.id.localeCompare(b.id));
}

export function performanceSummary<T extends Pick<Knowledge, "id" | "metrics">>(rows: readonly T[]) {
  const measured = rows.filter(({ metrics }) => (metrics.count ?? 0) > 0);
  const totals = measured.reduce((sum, { metrics }) => ({
    turns: sum.turns + (metrics.count ?? 0),
    errors: sum.errors + (metrics.errors ?? 0),
  }), { turns: 0, errors: 0 });
  const ranked = orderedProfiles(measured.filter(({ metrics }) =>
    Number.isFinite(metrics.p95_ms) && (metrics.p95_ms ?? -1) >= 0), "p95_ms").slice(0, 5);
  return { ...totals, measured: measured.length, ranked };
}

export function profileCsv(rows: readonly Pick<Knowledge,"id"|"version"|"metrics">[]) {
  const keys = [...new Set(rows.flatMap(row => Object.keys(row.metrics)))].filter(k => k !== "id" && k !== "version");
  const records = rows.map(({id, version, metrics}) => [
    id, version, ...keys.map(key => Object.hasOwn(metrics,key) ? metrics[key] : null),
  ]);
  return [["id","version",...keys],...records].map(row => row.map(csvCell).join(",")).join("\r\n");
}

export function newerProfile(base: Knowledge, rows: readonly Knowledge[]) {
  return rows.find(row => row.id === base.id && row.object_id === base.object_id &&
    row.kind === base.kind && Number.isSafeInteger(row.version) && row.version > base.version);
}

export function carryText(base: Knowledge, draft: Knowledge, latest: Knowledge): Knowledge {
  return {
    ...latest,
    knowledge: draft.knowledge === base.knowledge ? latest.knowledge : draft.knowledge,
    source: draft.source === base.source ? latest.source : draft.source,
  };
}

export function journeyActors(answer:Answer|undefined, available:readonly Agent[]):Agent[] {
  if(answer?.status!=="ok" || !answer.steps?.length)return [];
  const actors:Agent[]=[];
  for(const step of answer.steps.slice(0,6)){
    const actor=available.find(a=>a.id===step.executor);
    if(actor && actor.id!==actors.at(-1)?.id)actors.push(actor);
  }
  return actors;
}

export function decisionExamples(agents:readonly Agent[]) {
  const eligible=agents.filter(a=>a.kind==="equipment" && a.object_id &&
    /^P507-[A-Z]+-\d+$/.test(a.id)).sort((a,b)=>a.id.localeCompare(b.id));
  for(let i=1;i<eligible.length;i++){
    const first=eligible[i-1], second=eligible[i];
    if(first.object_id===second.object_id || first.id.split("-")[1]!==second.id.split("-")[1])continue;
    const a=first.id.slice(5), b=second.id.slice(5);
    return ["So sánh "+a+" và "+b, "Tìm thiết bị thay thế "+b];
  }
  return [];
}

export function nextQuestion(target:Agent|undefined) {
  if(!target)return;
  if(target.kind==="equipment")return {
    label:"Hỏi trạng thái", text:"Trạng thái của "+target.id+" là gì?",
  };
  if(target.id===lecturer)return {
    label:"Hỏi về nghiên cứu", text:"Giảng viên nghiên cứu lĩnh vực gì?",
  };
  if(target.kind==="room")return {label:"Hỏi lịch phòng", text:"Lịch phòng P507 hôm nay?"};
}
