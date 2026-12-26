import { useEffect, useState, type FormEvent } from "react";
import {
  adminErrorMessage, adminExportProductReports, AdminRequestError, adminProductAnalytics,
  adminProductSession, adminProductSessions, type ProductAnalytics, type ProductSessionDetail,
  type ProductSessionSummary,
} from "../../api/admin.ts";
import { readRooms } from "../../api/catalog.ts";
import { feedbackCriteria } from "../../components/ProductSubmissionsPanel.tsx";
import type { Room } from "../../features/live/contracts.ts";

function initialDates() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  return {
    start: new Date(now - 6 * day).toISOString().slice(0, 10),
    until: new Date(now + day).toISOString().slice(0, 10),
    room_id: "",
    status: "",
  };
}
const labels = { active: "Đang mở", completed: "Đã kết thúc", expired: "Hết hạn" };
const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const value = (item: number | null | undefined) => item == null ? "Không có mẫu" : number.format(item);

interface Props {
  initialMode: "overview" | "sessions";
  csrf: string;
  onAuthExpired: () => void;
}

export function AdminProductReports({ initialMode, csrf, onAuthExpired }: Props) {
  const [draft, setDraft] = useState(initialDates);
  const [filters, setFilters] = useState(draft);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [mode, setMode] = useState<"overview" | "sessions">(initialMode);
  const [analytics, setAnalytics] = useState<ProductAnalytics | null>(null);
  const [sessions, setSessions] = useState<ProductSessionSummary[]>([]);
  const [page, setPage] = useState(1);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [detailId, setDetailId] = useState("");
  const [detail, setDetail] = useState<ProductSessionDetail | null>(null);
  const [detailPage, setDetailPage] = useState(1);
  const [phase, setPhase] = useState<"loading" | "ready" | "off" | "error">("loading");
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const [detailedExport, setDetailedExport] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void readRooms(controller.signal).then(setRooms).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(filters);
    if (!filters.room_id) query.delete("room_id");
    if (!filters.status || mode === "overview") query.delete("status");
    query.set("page", String(page));
    setPhase("loading");
    const task = mode === "overview"
      ? adminProductAnalytics(query, controller.signal).then((data) => {
          if (!controller.signal.aborted) setAnalytics(data);
        })
      : adminProductSessions(query, controller.signal).then((data) => {
          if (controller.signal.aborted) return;
          setSessions(data.items);
          setNextPage(data.next_page);
        });
    void task.then(() => {
      if (!controller.signal.aborted) setPhase("ready");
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
  }, [filters, mode, onAuthExpired, page]);

  useEffect(() => {
    if (!detailId || mode !== "sessions") return;
    const controller = new AbortController();
    const query = new URLSearchParams({ ...filters, page: String(detailPage), limit: "50" });
    if (!filters.room_id) query.delete("room_id");
    query.delete("status");
    setDetail(null);
    void adminProductSession(detailId, query, controller.signal).then((data) => {
      if (!controller.signal.aborted) setDetail(data);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error instanceof AdminRequestError && error.status === 401) onAuthExpired();
      setMessage(adminErrorMessage(error));
    });
    return () => controller.abort();
  }, [detailId, detailPage, filters, mode, onAuthExpired]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const duration = Date.parse(draft.until) - Date.parse(draft.start);
    if (!(duration > 0 && duration <= 31 * 86_400_000)) {
      setMessage("Chọn ngày kết thúc sau ngày bắt đầu, trong khoảng tối đa 31 ngày (UTC).");
      return;
    }
    setMessage("");
    setDetailId("");
    setDetail(null);
    setPage(1);
    setFilters({ ...draft });
  }

  async function exportReport(format: "json" | "csv") {
    setExporting(true);
    setMessage("");
    try {
      const query = new URLSearchParams({ ...filters, format, detail: String(detailedExport) });
      if (!filters.room_id) query.delete("room_id");
      query.delete("status");
      const blob = await adminExportProductReports(query, csrf);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `airc-synthetic-${detailedExport ? "detail" : "summary"}.${format}`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) onAuthExpired();
      setMessage(error instanceof AdminRequestError && error.status === 404
        ? "Xuất báo cáo đang tắt trên máy chủ demo." : adminErrorMessage(error));
    } finally {
      setExporting(false);
    }
  }

  const roomName = (id: string) => rooms.find((room) => room.id === id)?.name ?? id;
  return (
    <section style={{ display: "grid", gap: "14px" }} data-testid="admin-product-reports">
      <h2>Phân tích tham quan mô phỏng</h2>
      <p>Phiên Product theo ngày vào phòng (UTC). Xem dữ liệu thử nghiệm M4 ở mục Phiên M4.</p>
      <div role="group" aria-label="Dạng báo cáo">
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={mode === "overview"}
          onClick={() => { setMode("overview"); setMessage(""); }}>Tổng hợp</button>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={mode === "sessions"}
          onClick={() => { setMode("sessions"); setMessage(""); }}>Phiên tham quan</button>
      </div>
      <form className="spaces-toolbar" onSubmit={apply}>
        <label className="field">Phòng
          <select className="select" value={draft.room_id} onChange={(e) => setDraft({ ...draft, room_id: e.target.value })}>
            <option value="">Toàn AIRC</option>
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
          </select>
        </label>
        <label className="field">Từ ngày UTC
          <input className="input" type="date" required value={draft.start}
            onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
        </label>
        <label className="field">Trước ngày UTC
          <input className="input" type="date" required value={draft.until}
            onChange={(e) => setDraft({ ...draft, until: e.target.value })} />
        </label>
        {mode === "sessions" && (
          <label className="field">Trạng thái phiên
            <select className="select" value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
              <option value="">Tất cả</option>
              {Object.entries(labels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </label>
        )}
        <button type="submit" className="btn btn-secondary btn-sm">Áp dụng</button>
      </form>
      {message && <p role="alert">{message}</p>}
      {phase === "loading" && <p role="status">Đang tải báo cáo…</p>}
      {phase === "off" && <p role="status">Báo cáo sản phẩm đang tắt trên máy chủ demo.</p>}
      {phase === "ready" && (
        <div role="group" aria-label="Xuất báo cáo">
          <label className="checkbox-label">
            <input type="checkbox" checked={detailedExport} onChange={(e) => setDetailedExport(e.target.checked)} />
            <span>Xuất cả phiên và từng sự kiện</span>
          </label>
          <button type="button" className="btn btn-secondary btn-sm" disabled={exporting}
            onClick={() => { void exportReport("json"); }}>Xuất JSON</button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={exporting}
            onClick={() => { void exportReport("csv"); }}>Xuất CSV</button>
        </div>
      )}
      {phase === "ready" && mode === "overview" && analytics && (
        <>
          <dl className="stat-grid">
            {([
              ["Phiên phân biệt", analytics.visitors.distinct_sessions],
              ["Lượt ghé phòng", analytics.visitors.room_visits],
              ["Phiên đã kết thúc", analytics.visitors.completed_sessions],
              ["Phiên hết hạn", analytics.visitors.expired_sessions],
              ["Lần mở thông tin", analytics.visitors.object_info_open_events],
              ["Phiên đã mở thông tin", analytics.visitors.object_info_open_sessions],
              ["Thời lượng trung bình (giây)", analytics.visitors.completed_duration_seconds.average],
            ] as const).map(([name, metric]) => (
              <div key={name} className="panel" style={{ padding: "12px" }}><dt>{name}</dt><dd>{value(metric)}</dd></div>
            ))}
          </dl>
          <h3>Lượt ghé theo phòng</h3>
          <ul>{analytics.visitors.rooms.map((room) => (
            <li key={room.room_id}>{roomName(room.room_id)} · {room.room_visits} lượt · {room.distinct_sessions} phiên</li>
          ))}</ul>
          {analytics.visitors.objects.length > 0 && (
            <>
              <h3>Đối tượng được mở thông tin nhiều nhất</h3>
              <ol>{analytics.visitors.objects.map((item) => (
                <li key={item.object_id}>{item.object_id} · {item.info_open_events} lần · {item.distinct_sessions} phiên</li>
              ))}</ol>
            </>
          )}
          {analytics.questions.enabled && analytics.questions.counts && (
            <>
              <h3>Câu hỏi</h3>
              <p>{analytics.questions.counts.open} chờ xử lý · {analytics.questions.counts.reviewed} đã xem · {analytics.questions.counts.resolved} đã xử lý</p>
              <p>{analytics.questions.reopened} lần mở lại · Tỷ lệ xử lý {analytics.questions.resolution_rate == null ? "không có mẫu" : `${value(analytics.questions.resolution_rate * 100)}%`}</p>
            </>
          )}
          {analytics.feedback.enabled && (
            <>
              <h3>Đánh giá</h3>
              <p>{analytics.feedback.submission_count} lượt gửi</p>
              <div className="table-wrap"><table className="data-table">
                <thead><tr><th>Tiêu chí</th><th>Trung bình</th><th>Số mẫu</th><th>Không áp dụng</th><th>Bỏ qua</th></tr></thead>
                <tbody>{analytics.feedback.criteria.map((item) => (
                  <tr key={item.criterion}>
                    <td>{feedbackCriteria.find(([key]) => key === item.criterion)?.[1] ?? item.criterion}</td>
                    <td>{value(item.average)}</td><td>{item.sample_size}</td><td>{item.not_applicable}</td><td>{item.skipped}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            </>
          )}
        </>
      )}
      {phase === "ready" && mode === "sessions" && (
        <>
          {sessions.length === 0 ? <p role="status">Bộ lọc này chưa có phiên tham quan.</p> : (
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Bắt đầu</th><th>Trạng thái</th><th>Lượt ghé</th><th>Sự kiện</th><th>Chi tiết</th></tr></thead>
              <tbody>{sessions.map((session) => (
                <tr key={session.session_id}>
                  <td>{new Date(session.started_at).toLocaleString("vi-VN")} · <code>{session.session_id.slice(0, 8)}</code></td>
                  <td>{labels[session.status]}</td><td>{session.room_visit_count}</td><td>{session.event_count}</td>
                  <td><button type="button" className="btn btn-ghost btn-sm"
                    onClick={() => { setDetailPage(1); setDetailId(session.session_id); }}>Xem phiên</button></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
          {(nextPage !== null || page > 1) && (
            <div role="group" aria-label="Phân trang phiên">
              <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1}
                onClick={() => { setDetailId(""); setDetail(null); setPage(page - 1); }}>Trang trước</button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={nextPage === null}
                onClick={() => { if (nextPage) { setDetailId(""); setDetail(null); setPage(nextPage); } }}>Trang sau</button>
            </div>
          )}
          {detail && <section className="panel" style={{ padding: "16px" }}>
            <h3>Chi tiết phiên</h3>
            <code style={{ overflowWrap: "anywhere" }}>{detailId}</code>
            <ul>{detail.room_visits.map((visit) => (
              <li key={visit.room_visit_id}>{roomName(visit.room_id)} · {visit.package_revision}</li>
            ))}</ul>
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Thứ tự</th><th>Loại sự kiện</th><th>Thời gian</th><th>Đối tượng</th></tr></thead>
              <tbody>{detail.events.map((event) => (
                <tr key={event.event_id}><td>{event.ordinal}</td><td>{event.event_type}</td>
                  <td>{new Date(event.occurred_at).toLocaleString("vi-VN")}</td><td>{event.object_id ?? "—"}</td></tr>
              ))}</tbody>
            </table></div>
            {(detailPage > 1 || detail.next_page) && (
              <div role="group" aria-label="Phân trang sự kiện">
                <button type="button" className="btn btn-ghost btn-sm" disabled={detailPage <= 1}
                  onClick={() => setDetailPage(detailPage - 1)}>Trang trước</button>
                <button type="button" className="btn btn-ghost btn-sm" disabled={!detail.next_page}
                  onClick={() => { if (detail.next_page) setDetailPage(detail.next_page); }}>Trang sau</button>
              </div>
            )}
          </section>}
        </>
      )}
    </section>
  );
}
