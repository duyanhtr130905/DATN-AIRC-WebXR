import { useEffect, useState } from "react";
import {
  adminErrorMessage,
  adminFetchStateHistory,
  AdminRequestError,
  type AdminCatalogObject,
  type AdminTwinState,
} from "../../api/admin.ts";
import { formatTimestampVi } from "../../features/p507/timeFormat.ts";

interface AdminHistoryTabProps {
  objects: AdminCatalogObject[];
  states: AdminTwinState[];
  onAuthExpired: () => void;
}

export function AdminHistoryTab({ objects, states, onAuthExpired }: AdminHistoryTabProps) {
  const [selectedStateId, setSelectedStateId] = useState<string>(states[0]?.id ?? "");
  const [rows, setRows] = useState<AdminTwinState[]>([]);
  const [nextAfter, setNextAfter] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (selectedStateId && states.some((s) => s.id === selectedStateId)) return;
    setSelectedStateId(states[0]?.id ?? "");
  }, [states, selectedStateId]);

  useEffect(() => {
    if (!selectedStateId) {
      setRows([]);
      setNextAfter(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    adminFetchStateHistory(selectedStateId, 0, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setRows(res.data);
        setNextAfter(res.next_after_version);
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
  }, [selectedStateId, onAuthExpired]);

  async function loadMore() {
    if (!selectedStateId || nextAfter === null) return;
    setLoading(true);
    try {
      const res = await adminFetchStateHistory(selectedStateId, nextAfter);
      setRows((prev) => [...prev, ...res.data]);
      setNextAfter(res.next_after_version);
    } catch (err) {
      if (err instanceof AdminRequestError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(adminErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const labelForState = (s: AdminTwinState) => {
    if (s.target_kind === "room") return `Phòng P507 · ${s.state_type} (v${s.version})`;
    const obj = objects.find((o) => o.id === s.target_id);
    const name = obj ? obj.logical_id ?? obj.name : s.target_id.slice(0, 8);
    return `${name} · ${s.state_type} (v${s.version})`;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div>
        <h2>Lịch sử thay đổi trạng thái (Audit History)</h2>
        <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>
          Đọc trực tiếp từ <code>GET /api/v1/admin/p507/state/&lt;state_id&gt;/history</code>.
        </p>
      </div>

      {states.length === 0 ? (
        <div className="panel" style={{ padding: "28px", textAlign: "center" }}>
          <p>Chưa có bản ghi trạng thái nào trong cơ sở dữ liệu Admin.</p>
        </div>
      ) : (
        <>
          <div className="panel" style={{ padding: "14px" }}>
            <div className="field" style={{ maxWidth: "560px" }}>
              <label className="field-label" htmlFor="history-state-select">
                Chọn bản ghi trạng thái cần xem lịch sử
              </label>
              <select
                id="history-state-select"
                className="select"
                value={selectedStateId}
                onChange={(e) => setSelectedStateId(e.target.value)}
              >
                {states.map((s) => (
                  <option key={s.id} value={s.id}>
                    {labelForState(s)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="notice-bar danger" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Phiên bản</th>
                  <th>Giá trị</th>
                  <th>Người nhập</th>
                  <th>Nguồn</th>
                  <th>Quan sát</th>
                  <th>Ghi nhận DB</th>
                </tr>
              </thead>
              <tbody>
                {loading && rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "24px" }}>
                      Đang tải lịch sử…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "24px", color: "var(--ink-muted)" }}>
                      Chưa có bản ghi lịch sử.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={`${row.id}:${row.version}`}>
                      <td className="tabular">v{row.version}</td>
                      <td>
                        <div>{Object.entries(row.value).map(([k, v]) => `${k}: ${v}`).join(" · ")}</div>
                        {row.source_note && (
                          <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                            Ghi chú: {row.source_note}
                          </div>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: "0.8rem" }}>{row.operator ?? "—"}</td>
                      <td><span className="badge badge-neutral mono">{row.provenance}</span></td>
                      <td className="tabular" style={{ fontSize: "0.8rem" }}>{formatTimestampVi(row.source_observed_at)}</td>
                      <td className="tabular" style={{ fontSize: "0.8rem" }}>{formatTimestampVi(row.committed_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {nextAfter !== null && (
            <div>
              <button type="button" className="btn btn-secondary btn-sm" disabled={loading} onClick={loadMore}>
                {loading ? "Đang tải thêm…" : "Tải thêm lịch sử"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
