import { useEffect, useRef, useState } from "react";

const options = { langs: ["vi-VN"], processLocally: true } as const;
export interface SpeechPackApi {
  available?(request: typeof options): Promise<string>;
  install?(request: typeof options): Promise<boolean>;
}
type Phase = "checking" | "available" | "downloadable" | "downloading" | "installing" | "blocked";

const labels: Record<Phase,string> = {
  checking: "Đang kiểm tra gói tiếng Việt…",
  available: "Tiếng Việt đã sẵn sàng trên máy.",
  downloadable: "Cần kết nối mạng để tải gói nhận dạng tiếng Việt.",
  downloading: "Trình duyệt đang tải gói tiếng Việt.",
  installing: "Đang cài tiếng Việt…",
  blocked: "Chưa dùng được gói tiếng Việt. Bạn vẫn có thể nhập chữ.",
};

export function useSpeechPack(engine: SpeechPackApi | undefined, localOnly: boolean) {
  const managed = localOnly && !!engine?.available;
  const generation = useRef(0);
  const [phase,setPhase] = useState<Phase>("checking");

  const timer = useRef<number|undefined>(undefined);
  async function check(install = false, remaining = 10) {
    if (!managed || !engine?.available) return;
    window.clearTimeout(timer.current);
    const token = ++generation.current;
    if(remaining===10)setPhase(install ? "installing" : "checking");
    try {
      if (install) {
        const installed = await engine.install?.(options);
        if (generation.current !== token) return;
        if (!installed) { setPhase("blocked"); return; }
      }
      const status = await engine.available(options);
      if (generation.current !== token) return;
      if (status === "downloading") {
        setPhase(status);
        if (remaining > 0) {
          timer.current = window.setTimeout(()=>{
            if(generation.current===token)void check(false,remaining-1);
          },3000);
        }
      } else if (status === "available") setPhase(status);
      else if (status === "downloadable" && engine.install) setPhase("downloadable");
      else setPhase("blocked");
    } catch {
      if (generation.current === token) setPhase("blocked");
    }
  }

  useEffect(() => {
    if (managed) void check();
    else setPhase("checking");
    return () => { generation.current++; window.clearTimeout(timer.current); };
  }, [engine,managed]);

  const action = phase === "downloadable" ? "Cài tiếng Việt" :
    phase === "blocked" || phase === "downloading" ? "Kiểm tra lại" : null;
  return {
    ready: !managed || phase === "available",
    message: managed ? labels[phase] : null,
    action: managed ? action : null,
    refresh: () => check(),
    run: () => check(phase === "downloadable"),
  };
}
