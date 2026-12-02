import { useEffect, useState, type FormEvent } from "react";
import {
  adminErrorMessage, adminGetSubmission, adminListSubmissions, AdminRequestError,
  adminSetQuestionStatus, type AdminSubmission, type QuestionStatus, type SubmissionKind,
} from "../../api/admin.ts";
import { readRooms } from "../../api/catalog.ts";
import { feedbackCriteria } from "../../components/ProductSubmissionsPanel.tsx";
import type { Room } from "../../features/live/contracts.ts";

const STATUSES: Record<QuestionStatus, string> = {
  open: "Chờ xử lý",
  reviewed: "Đã xem",
  resolved: "Đã xử lý",
};
const emptyFilters = { room_id: "", start: "", until: "", status: "" };

export function AdminFeedbackTab({ csrf, onAuthExpired }: { csrf: string; onAuthExpired: () => void }) {
  const [kind, setKind] = useState<SubmissionKind>("questions");
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [offset, setOffset] = useState(0);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [entries, setEntries] = useState<AdminSubmission[]>([]);
  const [detail, setDetail] = useState<AdminSubmission | null>(null);
  const [revision, setRevision] = useState(0);
  const [phase, setPhase] = useState<"loading" | "ready" | "off" | "error">("loading");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void readRooms(controller.signal).then(setRooms).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ limit: "25", offset: String(offset) });
    for (const [key, value] of Object.entries(filters)) {
      if (value && (key !== "status" || kind === "questions")) query.set(key, value);
    }
    setPhase("loading");
    void adminListSubmissions(kind, query, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setEntries(result.items);
      setNextOffset(result.next_offset);
      setPhase("ready");
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error instanceof AdminRequestError && error.status === 401) onAuthExpired();
      if (error instanceof AdminRequestError && error.status === 404) setPhase("off");
      else {
        setPhase("error");
        setMessage(adminErrorMessage(error));
      }
    });
    return () => controller.abort();
  }, [kind, filters, offset, onAuthExpired, revision]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const duration = Date.parse(draft.until) - Date.parse(draft.start);
    if ((draft.start || draft.until) && !(duration > 0 && duration <= 31 * 86_400_000)) {
      setMessage("Chọn cả hai ngày theo thứ tự tăng dần, cách nhau tối đa 31 ngày (UTC).");
      return;
    }
    setMessage("");
    setDetail(null);
    setOffset(0);
    setFilters({ ...draft });
  }

  async function show(id: string) {
    setMessage("");
    setSaving(true);
    try {
      setDetail(await adminGetSubmission(kind, id));
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) onAuthExpired();
      setMessage(adminErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function update(status: QuestionStatus) {
    if (!detail?.revision) return;
    setMessage("");
    setSaving(true);
    try {
      setDetail(await adminSetQuestionStatus(detail.id, status, detail.revision, csrf));
      setRevision((value) => value + 1);
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) onAuthExpired();
      if (error instanceof AdminRequestError && error.status === 409) {
        try {
          setDetail(await adminGetSubmission("questions", detail.id));
          setRevision((value) => value + 1);
        } catch {
          setDetail(null);
        }
      }
      setMessage(adminErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function roomLabel(id: string | null) {
    return id ? rooms.find((room) => room.id === id)?.name ?? id : "Toàn AIRC";
  }

  return (
    <section style={{ display: "grid", gap: "14px" }}>
      <h2>Câu hỏi và đánh giá</h2>
      <div role="group" aria-label="Loại dữ liệu">
        {(["questions", "feedback"] as const).map((item) => (
          <button type="button" key={item} className="btn btn-ghost btn-sm" disabled={saving}
            aria-pressed={kind === item} onClick={() => {
              setKind(item);
              setOffset(0);
              setDetail(null);
              setMessage("");
            }}>{item === "questions" ? "Câu hỏi" : "Đánh giá"}</button>
        ))}
      </div>
      <form className="spaces-toolbar" onSubmit={applyFilters}>
        <label className="field">Phòng
          <select className="select" value={draft.room_id}
            onChange={(event) => setDraft({ ...draft, room_id: event.target.value })}>
            <option value="">Tất cả</option>
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
          </select>
        </label>
        <label className="field">Từ ngày UTC
          <input className="input" type="date" value={draft.start}
            onChange={(event) => setDraft({ ...draft, start: event.target.value })} />
        </label>
        <label className="field">Trước ngày UTC
          <input className="input" type="date" value={draft.until}
            onChange={(event) => setDraft({ ...draft, until: event.target.value })} />
        </label>
        {kind === "questions" && (
          <label className="field">Trạng thái
            <select className="select" value={draft.status}
              onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
              <option value="">Tất cả</option>
              {Object.entries(STATUSES).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
        )}
        <button type="submit" className="btn btn-secondary btn-sm" disabled={phase === "loading" || saving}>Áp dụng</button>
      </form>
      {message && <p role="alert">{message}</p>}
      {phase === "loading" && <p role="status">Đang tải dữ liệu…</p>}
      {phase === "off" && <p role="status" data-testid="admin-feedback-blocker">Tính năng này đang tắt trên máy chủ demo.</p>}
      {phase === "ready" && entries.length === 0 && <p role="status">Chưa có lượt gửi trong bộ lọc này.</p>}
      {phase === "ready" && entries.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Thời gian</th><th>Phạm vi</th><th>{kind === "questions" ? "Trạng thái" : "Hài lòng chung"}</th><th>Chi tiết</th></tr></thead>
            <tbody>{entries.map((item) => (
              <tr key={item.id}>
                <td>{new Date(item.submitted_at).toLocaleString("vi-VN")}</td>
                <td>{roomLabel(item.room_id)}</td>
                <td>{item.status ? STATUSES[item.status] : item.answers?.overall_satisfaction ?? "—"}</td>
                <td><button type="button" className="btn btn-secondary btn-sm" disabled={saving}
                  onClick={() => { void show(item.id); }}>Xem</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {phase === "ready" && (offset > 0 || nextOffset !== null) && (
        <div role="group" aria-label="Phân trang">
          <button type="button" className="btn btn-ghost btn-sm" disabled={!offset || saving}
            onClick={() => { setDetail(null); setOffset(Math.max(0, offset - 25)); }}>Trang trước</button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={nextOffset === null || saving}
            onClick={() => { if (nextOffset !== null) { setDetail(null); setOffset(nextOffset); } }}>Trang sau</button>
        </div>
      )}
      {detail && (
        <section className="panel" style={{ padding: "16px" }} data-testid="admin-submission-detail">
          <h3>{kind === "questions" ? "Chi tiết câu hỏi" : "Chi tiết đánh giá"}</h3>
          <p>{roomLabel(detail.room_id)} {detail.package_revision && `· ${detail.package_revision}`}</p>
          {detail.object_id && <p>Định danh đối tượng {detail.object_id}</p>}
          {kind === "questions" && detail.status ? (
            <>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{detail.message}</p>
              <p role="status">{STATUSES[detail.status]}</p>
              <div role="group" aria-label="Cập nhật trạng thái câu hỏi">
                {(detail.status === "resolved" ? ["open"] as const : ["reviewed", "resolved"] as const)
                  .map((status) => (
                    <button type="button" className="btn btn-secondary btn-sm" key={status}
                      disabled={saving || status === detail.status} onClick={() => { void update(status); }}>
                      {status === "open" ? "Mở lại" : status === "resolved" ? "Đánh dấu đã xử lý" : "Đánh dấu đã xem"}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <dl>{feedbackCriteria.map(([key, label]) => {
              const answer = detail.answers?.[key];
              return <div key={key}><dt>{label}</dt><dd>{answer === "not_applicable" ? "Không áp dụng" : answer ?? "Bỏ qua"}</dd></div>;
            })}</dl>
          )}
        </section>
      )}
    </section>
  );
}
