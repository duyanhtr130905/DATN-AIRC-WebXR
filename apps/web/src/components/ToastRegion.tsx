import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastTone = "success" | "warn" | "error" | "info";

interface ToastMessage {
  id: number;
  tone: ToastTone;
  title: string;
}

interface ToastContextValue {
  pushToast: (title: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue>({ pushToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((title: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems([{ id, tone, title }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {items.map((item) => (
          <div key={item.id} className="toast-item" data-tone={item.tone} role="status">
            {item.tone === "success" && <CheckCircle2 size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />}
            {(item.tone === "warn" || item.tone === "error") && (
              <AlertTriangle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            )}
            {item.tone === "info" && <Info size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />}
            <span style={{ flex: 1 }}>{item.title}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              style={{ color: "#fff", minWidth: 28, width: 28, minHeight: 28 }}
              aria-label="Đóng thông báo"
              onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
