import { useRef, useState, type FormEvent } from "react";
import type { RoomIdentity } from "../features/rooms/registry.ts";
import { browserProof } from "../features/visitor/browserProof.ts";

type Kind = "questions" | "feedback";
type Target = "airc" | "room" | "object";
type Receipt = { kind: Kind; id: string };
interface Draft extends Receipt {
  preparation: { proof: string; delete_proof: string } | null;
  content: object;
}
const PATH = "/api/v1/submissions";
const STORAGE = "airc-submission-receipts-v1";
const RECEIPT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const feedbackCriteria = [
  ["overall_satisfaction", "Hài lòng chung"],
  ["usability", "Dễ sử dụng"],
  ["navigation", "Điều hướng"],
  ["visual_quality", "Chất lượng hình ảnh"],
  ["information_quality", "Chất lượng thông tin"],
  ["xr_experience", "Trải nghiệm XR"],
] as const;

class SubmissionError extends Error {
  constructor(readonly status: number) { super("Submission failed"); }
}

async function request<T>(path: string, method: string, data?: object): Promise<T> {
  const reply = await fetch(PATH + path, {
    method, cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(6000),
    headers: { "X-AIRC-Submission": "1", ...(data ? { "Content-Type": "application/json" } : {}) },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!reply.ok) throw new SubmissionError(reply.status);
  return reply.json() as Promise<T>;
}

function readReceipts(): Receipt[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is Receipt =>
      (entry?.kind === "questions" || entry?.kind === "feedback")
      && typeof entry.id === "string" && RECEIPT_ID.test(entry.id)).slice(0, 60);
  } catch {
    return [];
  }
}

interface Props {
  enabled: Record<Kind, boolean>;
  room: RoomIdentity;
  object: { id: string; label: string } | null;
}

export function ProductSubmissionsPanel({ enabled, room, object }: Props) {
  const [objectTarget] = useState(object);
  const [kind, setKind] = useState<Kind>(enabled.questions ? "questions" : "feedback");
  const [target, setTarget] = useState<Target>(enabled.questions && objectTarget ? "object" : "room");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [receipts, setReceipts] = useState(readReceipts);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const pending = useRef<Draft | null>(null);
  const processing = useRef(false);
  const isQuestion = kind === "questions";

  function saveReceiptList(values: Receipt[]) {
    const bounded = values.slice(0, 60);
    setReceipts(bounded);
    try { localStorage.setItem(STORAGE, JSON.stringify(bounded)); } catch {
      // The scoped receipt remains available in this page if storage is denied.
    }
  }

  function changeKind(value: Kind) {
    setKind(value);
    setTarget(value === "questions" && objectTarget ? "object" : "room");
    setConsent(false);
    setMessage("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing.current || !consent || !enabled[kind]) return;
    const form = event.currentTarget;
    if (!pending.current) {
      const formData = new FormData(form);
      if (target === "object" && !objectTarget) return;
      const context = target === "airc" ? { target_type: target } : {
        target_type: target, room_slug: room.slug, package_revision: room.packageRevision,
        ...(target === "object" && objectTarget ? { object_id: objectTarget.id } : {}),
      };
      const content = isQuestion
        ? { ...context, consent: "question_synthetic_v1", message: String(formData.get("message") ?? "").trim() }
        : {
            ...context, consent: "feedback_synthetic_v1", questionnaire_version: "airc-experience-v1",
            answers: Object.fromEntries(feedbackCriteria.flatMap(([key]) => {
              const value = formData.get(key);
              return value ? [[key, value === "not_applicable" ? value : Number(value)]] : [];
            })),
          };
      pending.current = {
        kind, id: crypto.randomUUID(), content,
        preparation: { proof: browserProof(), delete_proof: browserProof() },
      };
      const existing = readReceipts();
      saveReceiptList([{ kind, id: pending.current.id }, ...existing, ...receipts.filter(
        (entry) => !existing.some((saved) => saved.id === entry.id),
      )]);
    }
    const draft = pending.current;
    const path = `/${draft.kind}/${draft.id}`;
    processing.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (draft.preparation) {
        const intent = await request<{ id?: string }>(path + "/intent", "POST", draft.preparation);
        if (intent?.id !== draft.id) throw new Error("Invalid intent receipt");
        draft.preparation = null;
      }
      const result = await request<Receipt>(path, "POST", draft.content);
      if (result?.id !== draft.id || result.kind !== draft.kind) throw new Error("Invalid submission receipt");
      pending.current = null;
      setConsent(false);
      form.reset();
      setMessage(isQuestion ? "Máy chủ đã ghi nhận câu hỏi." : "Máy chủ đã ghi nhận đánh giá.");
    } catch (failure) {
      if (failure instanceof SubmissionError && failure.status === 422) {
        pending.current = null;
        setError("Nội dung hoặc ngữ cảnh gửi chưa hợp lệ. Kiểm tra và gửi lại.");
      } else {
        setError("Chưa xác nhận được lượt gửi. Thử gửi lại để sử dụng cùng mã yêu cầu.");
      }
    } finally {
      processing.current = false;
      setBusy(false);
    }
  }

  async function remove(receipt: Receipt) {
    if (processing.current || !window.confirm("Xóa lượt gửi này khỏi máy chủ demo?")) return;
    processing.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await request<{ id?: string; deleted?: boolean }>(`/${receipt.kind}/${receipt.id}`, "DELETE");
      if (result?.id !== receipt.id || result.deleted !== true) throw new Error("Invalid deletion receipt");
      if (pending.current?.id === receipt.id) pending.current = null;
      saveReceiptList(receipts.filter((entry) => entry.id !== receipt.id));
      setMessage("Máy chủ đã xác nhận xóa lượt gửi.");
    } catch {
      setError("Máy chủ chưa xác nhận xóa. Quyền xóa có thể không còn hiệu lực.");
    } finally {
      processing.current = false;
      setBusy(false);
    }
  }

  return (
    <div id="tabpanel-qa" role="tabpanel" aria-labelledby="tab-btn-qa"
      data-testid="product-submissions" style={{ display: "grid", gap: "12px" }}>
      {enabled.questions && enabled.feedback && (
        <div role="group" aria-label="Loại lượt gửi">
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={isQuestion}
            disabled={busy || pending.current !== null} onClick={() => changeKind("questions")}>Câu hỏi</button>
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={!isQuestion}
            disabled={busy || pending.current !== null} onClick={() => changeKind("feedback")}>Đánh giá</button>
        </div>
      )}
      <form key={kind} onSubmit={(event) => { void submit(event); }}>
        <fieldset disabled={busy || pending.current !== null} style={{ border: 0, padding: 0, margin: "0 0 12px" }}>
          <label className="field">Về không gian
            <select className="select" value={target} onChange={(event) => setTarget(event.target.value as Target)}>
              <option value="airc">Toàn AIRC</option>
              <option value="room">Phòng {room.packageCode}</option>
              {isQuestion && objectTarget && <option value="object">{objectTarget.label}</option>}
            </select>
          </label>
          {isQuestion ? (
            <label className="field">Câu hỏi
              <textarea className="textarea" name="message" required maxLength={1000} />
            </label>
          ) : feedbackCriteria.map(([key, label]) => (
            <label className="field" key={key}>{label}
              <select className="select" name={key} required={key === "overall_satisfaction"} defaultValue="">
                <option value="">Chọn mức đánh giá</option>
                {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating}</option>)}
                {key === "xr_experience" && <option value="not_applicable">Không áp dụng</option>}
              </select>
            </label>
          ))}
          <label className="checkbox-label">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>Đồng ý gửi {isQuestion ? "câu hỏi" : "đánh giá"} đến người vận hành bản demo.</span>
          </label>
        </fieldset>
        <button type="submit" className="btn btn-primary btn-sm" disabled={!consent || busy}>
          {pending.current ? "Thử gửi lại" : isQuestion ? "Gửi câu hỏi" : "Gửi đánh giá"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {receipts.length > 0 && (
        <ul aria-label="Lượt gửi trên trình duyệt này">
          {receipts.map((receipt) => (
            <li key={receipt.id}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => { void remove(receipt); }}>
                Xóa {receipt.kind === "questions" ? "câu hỏi" : "đánh giá"} {receipt.id.slice(0, 8)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
