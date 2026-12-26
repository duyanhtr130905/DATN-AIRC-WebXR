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
export interface Answer {
  provider_status: "structured" | "selected" | "timeout" | "error";
  agent_id:string; answer:string; status:string; target_id:string|null; source:string; version:number; elapsed_ms:number; metrics_recorded:boolean;
}
export class AgentUnauthorized extends Error {}
export async function api<T>(path:string, options:RequestInit = {}):Promise<T> {
  const response = await fetch("/api/"+path,{ cache:"no-store", ...options });
  if (response.status===401) throw new AgentUnauthorized("HTTP 401");
  if (!response.ok) throw new Error("HTTP "+response.status);
  return response.json();
}
export async function ask(id:string, question:string, consent:boolean, signal:AbortSignal) {
  const data = await api<Answer>(consent ? "v1/visitor/product/agents/ask" : "agents/ask", {
    method:"POST", signal, headers:{"Content-Type":"application/json"},
    body:JSON.stringify({agent_id:id,question,consent,room:"P507"}),
  });
  if (data.agent_id !== id) throw new Error("Agent mismatch");
  return data;
}
export function normalizeVoice(input:string) {
  return input.replace(/p\s*5\s*0\s*7/gi,"P507").replace(/a\s*i\s*r\s*c/gi,"AIRC")
    .replace(/điều h[oò][aà]\s*(?:(?:số|thứ)\s+)?(?:không|0)?\s*(một|hai|[12])(?![\p{L}\d])/giu, (_,n)=>"điều hòa 0"+(/^(một|1)$/i.test(n)?"1":"2"));
}
export function csvCell(value:unknown) {
  const s = String(value ?? "");
  return '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"','""') + '"';
}
