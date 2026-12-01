import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from "react";
import type { RoomIdentity } from "../features/rooms/registry.ts";
import { browserProof } from "../features/visitor/browserProof.ts";

type Kind = "questions" | "feedback";
type Target = "airc" | "room" | "object";
type Receipt = { kind: Kind; id: string };
interface SubmissionTarget {
  scope: Target;
  room: string;
  revision: string;
  object: { id: string; label: string } | null;
}
interface PendingSubmission extends Receipt {
  target: SubmissionTarget;
}
export interface SubmissionDraft extends PendingSubmission {
  preparation: { proof: string; delete_proof: string } | null;
  content: object;
}
const PATH = "/api/v1/submissions";
const STORAGE = "airc-submission-receipts-v1";
const PENDING = "airc-submission-pending-v1";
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

function readReceipts(strict = false): Receipt[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? "[]");
    if (!Array.isArray(value)) throw new Error("Invalid local receipts");
    return value.filter((entry): entry is Receipt =>
      (entry?.kind === "questions" || entry?.kind === "feedback")
      && typeof entry.id === "string" && RECEIPT_ID.test(entry.id)).slice(0, 60);
  } catch (error) {
    if (strict) throw error;
    return [];
  }
}

function readPending(): PendingSubmission | null {
  const raw = localStorage.getItem(PENDING);
  if (raw === null) return null;
  const value = JSON.parse(raw) as PendingSubmission;
  const target = value?.target;
  if ((value?.kind !== "questions" && value?.kind !== "feedback") || !RECEIPT_ID.test(value.id)
      || !target || !["airc", "room", "object"].includes(target.scope)
      || typeof target.room !== "string" || typeof target.revision !== "string"
      || (target.scope === "object"
        ? value.kind !== "questions" || !target.object || typeof target.object.id !== "string"
          || typeof target.object.label !== "string"
        : target.object !== null)) throw new Error("Invalid pending submission");
  return value;
}

interface Props {
  enabled: Record<Kind, boolean>;
  room: RoomIdentity;
  object: { id: string; label: string } | null;
  draft: RefObject<SubmissionDraft | null>;
}

export function ProductSubmissionsPanel({ enabled, room, object, draft }: Props) {
  const [pending, setPending] = useState<PendingSubmission | null>(() => {
    try { return readPending(); } catch { return null; }
  });
  const [kind, setKind] = useState<Kind>(pending?.kind ?? (enabled.questions ? "questions" : "feedback"));
  const [target, setTarget] = useState<Target | null>(null);
  const [consent, setConsent] = useState(draft.current !== null);
  const [busy, setBusy] = useState(false);
  const [receipts, setReceipts] = useState(() => readReceipts());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const processing = useRef(false);
  const activeKind = pending?.kind ?? kind;
  const isQuestion = activeKind === "questions";
  const objectTarget = pending ? pending.target.object : object;
  const chosenTarget = target ?? (isQuestion && objectTarget ? "object" : "room");
  const selectedTarget = pending?.target.scope ?? (chosenTarget === "object" && !objectTarget ? "room" : chosenTarget);
  const inMemory = !!pending && draft.current?.id === pending.id;
  const canLock = typeof navigator.locks?.request === "function";

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE) setReceipts(readReceipts());
      if (event.key !== PENDING && event.key !== null) return;
      try {
        const current = readPending();
        if (draft.current?.id !== current?.id) draft.current = null;
        setPending(current);
        setConsent(false);
      } catch {
        setError("Không đọc được lượt gửi trên trình duyệt. Dữ liệu hiện có được giữ lại.");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [draft]);

  const saveReceiptList = useCallback((values: Receipt[]) => {
    const bounded = values.slice(0, 60);
    localStorage.setItem(STORAGE, JSON.stringify(bounded));
    setReceipts(bounded);
  }, []);

  const checkStatus = useCallback(async () => {
    if (!canLock) return;
    try {
      await navigator.locks.request(PENDING, async () => {
        const entry = readPending();
        if (!entry) return;
        const state = await request<Receipt & { status: string }>(`/${entry.kind}/${entry.id}`, "GET");
        if (state.id !== entry.id || state.kind !== entry.kind
            || !["prepared", "submitted", "deleted"].includes(state.status)) {
          throw new Error("Invalid submission status");
        }
        if (state.status === "prepared") {
          setError("");
          setMessage("Máy chủ chưa ghi nhận lượt gửi. Có thể thử lại với cùng mã.");
          return;
        }
        const remaining = readReceipts(true).filter((saved) => saved.id !== entry.id);
        saveReceiptList(state.status === "submitted" ? [{ id: entry.id, kind: entry.kind }, ...remaining] : remaining);
        localStorage.removeItem(PENDING);
        draft.current = null;
        setPending(null);
        setConsent(false);
        setError("");
        setMessage(state.status === "deleted" ? "Máy chủ đã xác nhận xóa lượt gửi."
          : entry.kind === "questions" ? "Máy chủ đã ghi nhận câu hỏi." : "Máy chủ đã ghi nhận đánh giá.");
      });
    } catch {
      setError("Chưa đọc được trạng thái lượt gửi. Mã yêu cầu vẫn được giữ lại.");
    }
  }, [canLock, draft, saveReceiptList]);

  const pendingId = pending?.id;
  useEffect(() => {
    if (!pendingId) return;
    void checkStatus();
    const online = () => { void checkStatus(); };
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [checkStatus, pendingId]);

  function changeKind(value: Kind) {
    setKind(value);
    setTarget(null);
    setConsent(false);
    setMessage("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing.current || !consent || !enabled[activeKind] || !canLock) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    processing.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await navigator.locks.request(PENDING, async () => {
        let saved = readPending();
        if (saved?.id !== pending?.id) {
          setPending(saved);
          setConsent(false);
          throw new Error("Another tab changed the submission");
        }
        if (!saved) {
          saved = {
            kind: activeKind, id: crypto.randomUUID(),
            target: {
              scope: selectedTarget, room: room.slug, revision: room.packageRevision,
              object: selectedTarget === "object" ? objectTarget : null,
            },
          };
        }
        const { scope, room: slug, revision, object: objectChoice } = saved.target;
        const context = scope === "airc" ? { target_type: scope } : {
          target_type: scope, room_slug: slug, package_revision: revision,
          ...(objectChoice ? { object_id: objectChoice.id } : {}),
        };
        if (draft.current?.id !== saved.id) {
          const content = saved.kind === "questions"
            ? { ...context, consent: "question_synthetic_v1", message: String(data.get("message") ?? "").trim() }
            : {
                ...context, consent: "feedback_synthetic_v1", questionnaire_version: "airc-experience-v1",
                answers: Object.fromEntries(feedbackCriteria.flatMap(([key]) => {
                  const value = data.get(key);
                  return value ? [[key, value === "not_applicable" ? value : Number(value)]] : [];
                })),
              };
          const preparation = pending ? null : { proof: browserProof(), delete_proof: browserProof() };
          // Persist identity and context only, before making any request.
          localStorage.setItem(PENDING, JSON.stringify(saved));
          draft.current = { ...saved, preparation, content };
          setPending(saved);
        }
        const active = draft.current;
        const path = `/${active.kind}/${active.id}`;
        if (active.preparation) {
          const intent = await request<{ id?: string }>(path + "/intent", "POST", active.preparation);
          if (intent?.id !== active.id) throw new Error("Invalid intent receipt");
          active.preparation = null;
        }
        const result = await request<Receipt>(path, "POST", active.content);
        if (result?.id !== active.id || result.kind !== active.kind) throw new Error("Invalid submission receipt");
        saveReceiptList([{ id: active.id, kind: active.kind }, ...readReceipts(true).filter((entry) => entry.id !== active.id)]);
        localStorage.removeItem(PENDING);
        draft.current = null;
        setPending(null);
        setConsent(false);
        form.reset();
        setMessage(active.kind === "questions" ? "Máy chủ đã ghi nhận câu hỏi." : "Máy chủ đã ghi nhận đánh giá.");
      });
    } catch (failure) {
      if (failure instanceof SubmissionError && (failure.status === 422 || failure.status === 409)
          && draft.current && !draft.current.preparation) {
        draft.current = null;
        setConsent(false);
      }
      setError("Chưa xác nhận được lượt gửi. Kiểm tra nội dung hoặc thử lại với cùng mã yêu cầu.");
    } finally {
      processing.current = false;
      setBusy(false);
    }
  }

  async function remove(receipt: Receipt) {
    if (!canLock || processing.current || !window.confirm("Xóa lượt gửi này khỏi máy chủ demo?")) return;
    processing.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await navigator.locks.request(PENDING, async () => {
        const result = await request<{ id?: string; deleted?: boolean }>(`/${receipt.kind}/${receipt.id}`, "DELETE");
        if (result?.id !== receipt.id || result.deleted !== true) throw new Error("Invalid deletion receipt");
        if (readPending()?.id === receipt.id) {
          localStorage.removeItem(PENDING);
          draft.current = null;
          setPending(null);
          setConsent(false);
        }
        saveReceiptList(readReceipts(true).filter((entry) => entry.id !== receipt.id));
        setMessage("Máy chủ đã xác nhận xóa lượt gửi.");
      });
    } catch {
      setError("Máy chủ chưa xác nhận xóa. Quyền xóa có thể không còn hiệu lực.");
    } finally {
      processing.current = false;
      setBusy(false);
    }
  }

  const listed = useMemo(() => pending
    ? [pending, ...receipts.filter((receipt) => receipt.id !== pending.id)]
    : receipts, [pending, receipts]);

  return (
    <div id="tabpanel-qa" role="tabpanel" aria-labelledby="tab-btn-qa"
      data-testid="product-submissions" style={{ display: "grid", gap: "12px" }}>
      {enabled.questions && enabled.feedback && (
        <div role="group" aria-label="Loại lượt gửi">
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={isQuestion}
            disabled={busy || pending !== null} onClick={() => changeKind("questions")}>Câu hỏi</button>
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={!isQuestion}
            disabled={busy || pending !== null} onClick={() => changeKind("feedback")}>Đánh giá</button>
        </div>
      )}
      {!canLock && <p role="status">Trình duyệt này chưa hỗ trợ gửi phản hồi an toàn giữa các tab.</p>}
      {pending && <div>
        <p role="status">Lượt gửi {pending.id.slice(0, 8)} đang chờ xác nhận.
          {!inMemory && " Có thể nhập lại cùng nội dung với mã cũ."}</p>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy || !canLock}
          onClick={() => { void checkStatus(); }}>Kiểm tra lượt gửi</button>
      </div>}
      <form key={activeKind} onSubmit={(event) => { void submit(event); }}>
        <fieldset disabled={busy || inMemory} style={{ border: 0, padding: 0, margin: "0 0 12px" }}>
          <label className="field">Về không gian
            <select className="select" value={selectedTarget} disabled={!!pending}
              onChange={(event) => setTarget(event.target.value as Target)}>
              <option value="airc">Toàn AIRC</option>
              <option value="room">Phòng {pending?.target.room.toUpperCase() ?? room.packageCode}</option>
              {isQuestion && objectTarget && <option value="object">Đối tượng: {objectTarget.label}</option>}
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
        <button type="submit" className="btn btn-primary btn-sm" disabled={!consent || busy || !canLock}>
          {pending ? "Thử gửi lại" : isQuestion ? "Gửi câu hỏi" : "Gửi đánh giá"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {listed.length > 0 && (
        <ul aria-label="Lượt gửi trên trình duyệt này">
          {listed.map((receipt) => (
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
