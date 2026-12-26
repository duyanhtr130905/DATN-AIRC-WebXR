import { useEffect, useState, type FormEvent } from "react";
import { Download, Eye, Info, X } from "lucide-react";
import {
  adminErrorMessage,
  adminExportVisitorReports,
  adminFetchVisitorReports,
  adminProbeVisitorStatus,
  AdminRequestError,
  type VisitorModuleProbe,
  type VisitorReportResponse,
  type VisitorSessionSummary,
} from "../../api/admin.ts";
import { useToast } from "../../components/ToastRegion.tsx";
import { formatTimestampVi } from "../../features/p507/timeFormat.ts";

const utcDay = (offset = 0) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

interface AdminSessionsTabProps {
  csrf: string;
  onAuthExpired: () => void;
}

export function AdminSessionsTab({ csrf, onAuthExpired }: AdminSessionsTabProps) {
  const { pushToast } = useToast();
  const [probe, setProbe] = useState<VisitorModuleProbe | null>(null);
  const [start, setStart] = useState(() => utcDay(-29));
  const [until, setUntil] = useState(() => utcDay(1));
  const [applied, setApplied] = useState(() => ({ start: utcDay(-29), until: utcDay(1) }));
  const [page, setPage] = useState(1);
  const [data, setData] = useState<VisitorReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<VisitorSessionSummary | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    adminProbeVisitorStatus(controller.signal).then((result) => {
      if (!controller.signal.aborted) setProbe(result);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (probe?.status !== "enabled") return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    adminFetchVisitorReports(applied.start, applied.until, page, 25, controller.signal)
      .then((report) => {
        if (!controller.signal.aborted && report.scope === "synthetic_local") {
          setData(report);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof AdminRequestError && err.status === 401) {
          onAuthExpired();
          return;
        }
        setError(adminErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [probe, applied, page, onAuthExpired]);

  function handleFilterSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const startMs = Date.parse(start);
    const untilMs = Date.parse(until);
    if (!Number.isFinite(startMs) || !Number.isFinite(untilMs) || untilMs <= startMs) {
      setError("Ngày kết thúc (until, không bao gồm) phải lớn hơn ngày bắt đầu.");
      return;
    }
    if ((untilMs - startMs) / 86_400_000 > 31) {
      setError("Khoảng lọc báo cáo tối đa 31 ngày theo quy định backend.");
      return;
    }
    setPage(1);
    setApplied({ start, until });
  }

  async function handleExport(format: "csv" | "json") {
    setError("");
    try {
      const blob = await adminExportVisitorReports(applied.start, applied.until, format, csrf);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `synthetic-local-sessions.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      pushToast(`Đã tải xuống báo cáo ${format.toUpperCase()}.`, "success");
    } catch (err) {
      if (err instanceof AdminRequestError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(
        err instanceof AdminRequestError && err.status === 413
          ? "Báo cáo vượt giới hạn xuất (200 phiên / 10.000 sự kiện). Hãy thu hẹp khoảng ngày."
          : adminErrorMessage(err),
      );
    }
  }

  if (probe === null) {
    return (
      <div className="panel" style={{ padding: "24px" }} role="status">
        Đang kiểm tra trạng thái mô-đun báo cáo phiên…
      </div>
    );
  }

  if (probe.status === "error") {
    return (
      <div className="notice-bar danger" role="alert" data-testid="visitor-reports-error">
        <Info size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Lỗi kiểm tra mô-đun báo cáo phiên:</strong> {probe.reason}
        </div>
      </div>
    );
  }

  if (probe.status === "disabled") {
    return (
      <div className="notice-bar" role="status" data-testid="visitor-reports-disabled">
        <Info size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Báo cáo phiên tham quan đang tắt (`VISITOR_SYNTHETIC_ENABLED=false` hoặc database không phải `airc_visitor_local`).</strong>{" "}
          {probe.reason} Bật cờ theo runbook M4 (`docs/m4/VISITOR-SESSIONS.md`) để xem danh sách
          phiên và xuất CSV/JSON.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <h2>Phiên tham quan &amp; Báo cáo lưu vết (M4)</h2>
          <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>
            {data ? (
              <span data-testid="visitor-totals">
                <strong className="tabular">{data.sessions}</strong> phiên ·{" "}
                <strong className="tabular">{data.events}</strong> sự kiện (phạm vi{" "}
                <code>{data.scope}</code>)
              </span>
            ) : (
              "Đang tải số liệu từ /api/v1/admin/visitor-reports…"
            )}
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!data || data.sessions === 0}
            onClick={() => void handleExport("csv")}
          >
            <Download size={15} aria-hidden="true" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!data || data.sessions === 0}
            onClick={() => void handleExport("json")}
          >
            <Download size={15} aria-hidden="true" />
            <span>Xuất JSON</span>
          </button>
        </div>
      </div>

      <form
        className="panel"
        style={{ padding: "14px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", alignItems: "end" }}
        onSubmit={handleFilterSubmit}
      >
        <div className="field">
          <label className="field-label" htmlFor="rep-start">Từ ngày (UTC)</label>
          <input id="rep-start" type="date" className="input" required value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rep-until">Đến trước ngày (UTC)</label>
          <input id="rep-until" type="date" className="input" required value={until} onChange={(e) => setUntil(e.target.value)} />
        </div>
        <div>
          <button type="submit" className="btn btn-secondary" disabled={loading}>
            Lọc báo cáo
          </button>
        </div>
      </form>

      {error && (
        <div className="notice-bar danger" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className={selected ? "admin-split" : undefined}>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0 }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mã phiên</th>
                  <th>Bắt đầu (UTC)</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Sự kiện</th>
                  <th style={{ textAlign: "right" }}>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {loading && !data ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "24px" }}>Đang tải…</td>
                  </tr>
                ) : !data || data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "var(--ink-muted)" }}>
                      Không có phiên nào trong khoảng ngày đã chọn.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((row) => (
                    <tr key={row.session_id} data-selected={selected?.session_id === row.session_id}>
                      <td className="mono" style={{ fontSize: "0.78rem" }}>{row.session_id.slice(0, 14)}…</td>
                      <td className="tabular" style={{ fontSize: "0.8rem" }}>{formatTimestampVi(row.started_at)}</td>
                      <td>
                        <span className={`badge ${row.ended_at ? "badge-ok" : "badge-warn"}`}>
                          {row.ended_at ? "Đã kết thúc" : "Đang mở"}
                        </span>
                      </td>
                      <td className="tabular" style={{ textAlign: "right", fontWeight: 600 }}>{row.event_count}</td>
                      <td style={{ textAlign: "right" }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(row)}>
                          <Eye size={14} aria-hidden="true" />
                          <span>Xem</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {data && (page > 1 || data.next_page !== null) && (
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Trang trước
              </button>
              <button type="button" className="btn btn-secondary btn-sm" disabled={data.next_page === null} onClick={() => setPage(data.next_page!)}>
                Trang sau
              </button>
            </div>
          )}
        </div>

        {selected && (
          <aside className="panel" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }} data-testid="admin-session-detail">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
              <div>
                <h3 style={{ fontSize: "1rem" }}>Tóm tắt phiên tham quan</h3>
                <code style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>{selected.session_id}</code>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Đóng chi tiết phiên" onClick={() => setSelected(null)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <dl className="kv-list">
              <div className="kv-item">
                <dt>Phạm vi &amp; schema</dt>
                <dd>{selected.scope} · v{selected.schema_version}</dd>
              </div>
              <div className="kv-item">
                <dt>Bắt đầu</dt>
                <dd className="tabular">{formatTimestampVi(selected.started_at)}</dd>
              </div>
              <div className="kv-item">
                <dt>Hoạt động cuối</dt>
                <dd className="tabular">{formatTimestampVi(selected.last_seen_at)}</dd>
              </div>
              <div className="kv-item">
                <dt>Kết thúc</dt>
                <dd className="tabular">{selected.ended_at ? formatTimestampVi(selected.ended_at) : "Chưa kết thúc"}</dd>
              </div>
              <div className="kv-item">
                <dt>Số sự kiện</dt>
                <dd className="tabular">{selected.event_count}</dd>
              </div>
            </dl>
            <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
              Để xem danh sách từng sự kiện chi tiết (<code>event_id</code>, <code>ordinal</code>,{" "}
              <code>object_id</code>), sử dụng nút <strong>Xuất JSON</strong> hoặc{" "}
              <strong>Xuất CSV</strong>.
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}
