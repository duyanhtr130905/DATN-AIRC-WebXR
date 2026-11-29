import { CheckCircle2, Clock, Lock, RefreshCw } from "lucide-react";
import type {
  P507SessionCapabilities,
  P507ViewedObjectEntry,
} from "../features/visitor/p507SessionAdapter.ts";
import type { LocalSession } from "../features/visitor/session.ts";

interface VisitorSessionPanelProps {
  capabilities: P507SessionCapabilities;
  viewedObjects: P507ViewedObjectEntry[];
  legacySession: LocalSession | null;
  legacyAvailable: boolean;
  legacySuspended: boolean;
  legacyMessage: string;
  onRetryLegacy?: () => void;
}

export function VisitorSessionPanel({
  capabilities,
  viewedObjects,
  legacySession,
  legacyAvailable,
  legacySuspended,
  legacyMessage,
  onRetryLegacy,
}: VisitorSessionPanelProps) {
  const locked = !capabilities.p507SessionSupported;

  return (
    <div
      id="tabpanel-session"
      role="tabpanel"
      aria-labelledby="tab-btn-session"
      data-testid="visitor-session-tab"
      style={{ display: "flex", flexDirection: "column", gap: "14px" }}
    >
      <div className="notice-bar" role="status" data-testid="p507-session-blocker">
        <Lock size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: "0.82rem" }}>
          <strong>Ghi phiên tham quan P507 đang bị khóa (BLOCKED):</strong>{" "}
          {capabilities.sessionBlockedReason}
        </div>
      </div>

      <div className="panel-subtle" style={{ padding: "12px", fontSize: "0.83rem", display: "flex", flexDirection: "column", gap: "8px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <strong>Trạng thái kết nối M4</strong>
          <span className={`badge ${capabilities.apiEnabled ? "badge-info" : "badge-neutral"}`}>
            {capabilities.status === "checking"
              ? "Đang kiểm tra"
              : capabilities.apiEnabled
                ? `M4: ${capabilities.scope ?? "synthetic_local"}`
                : legacySuspended
                  ? "M4: Đã tắt (403/404)"
                  : "Chưa kết nối"}
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "6px", fontSize: "0.76rem", color: "var(--ink-secondary)" }}>
          <div className="panel" style={{ padding: "6px 8px" }}>
            <div style={{ color: "var(--ink-muted)" }}>Pending</div>
            <strong className="tabular">{legacySession?.queue.length ?? 0}</strong>
          </div>
          <div className="panel" style={{ padding: "6px 8px" }}>
            <div style={{ color: "var(--ink-muted)" }}>ACK</div>
            <strong className="tabular">0</strong>
          </div>
          <div className="panel" style={{ padding: "6px 8px" }}>
            <div style={{ color: "var(--ink-muted)" }}>Đã xem (cục bộ)</div>
            <strong className="tabular">{viewedObjects.length}</strong>
          </div>
        </div>
        {legacyMessage && (
          <p style={{ color: "var(--status-warn-fg)", fontSize: "0.8rem" }}>{legacyMessage}</p>
        )}
      </div>

      <fieldset
        disabled={locked}
        style={{ border: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px", opacity: locked ? 0.68 : 1 }}
      >
        <label className="checkbox-label">
          <input type="checkbox" disabled={locked} checked={false} readOnly />
          <span>
            Đồng ý ghi phiên tham quan P507 (opt-in tường minh; chỉ kích hoạt khi hợp đồng sự kiện
            P507 và chính sách lưu giữ được phê duyệt).
          </span>
        </label>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={locked}
            aria-disabled={locked}
            data-testid="p507-session-start-btn"
          >
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>Bắt đầu phiên (Chờ backend)</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled
            aria-disabled="true"
          >
            <Clock size={14} aria-hidden="true" />
            <span>Kết thúc phiên</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled
            aria-disabled="true"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Phục hồi / Thử lại</span>
          </button>
        </div>
      </fieldset>

      <section className="panel-subtle" style={{ padding: "12px" }} aria-label="Đối tượng đã xem trong lượt mở">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
          <strong style={{ fontSize: "0.82rem" }}>Đối tượng đã xem trong lượt này (UI tạm thời)</strong>
          <span className="tabular" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
            {viewedObjects.length} mục
          </span>
        </div>
        {viewedObjects.length === 0 ? (
          <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)" }}>
            Chưa chọn đối tượng nào. Danh sách này chỉ hiển thị trong bộ nhớ trang, không gửi lên
            máy chủ khi hợp đồng P507 chưa mở.
          </p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.8rem", display: "flex", flexDirection: "column", gap: "4px" }}>
            {viewedObjects.slice(0, 8).map((item) => (
              <li key={item.logicalId}>
                <span>{item.label}</span>{" "}
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                  ({item.logicalId})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {legacySession && (
        <div className="panel-subtle" style={{ padding: "12px", fontSize: "0.82rem", display: "flex", flexDirection: "column", gap: "8px" }}>
          <strong>Phiên synthetic cục bộ hiện có (`demo-room-foundation`):</strong>
          <div className="mono">{legacySession.view.id}</div>
          <div>
            Hàng đợi: {legacySession.queue.length} sự kiện chờ ·{" "}
            {legacySession.view.ended ? "Đã kết thúc" : "Đang mở"}
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {legacyAvailable && onRetryLegacy && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRetryLegacy}
              >
                Thử đồng bộ lại M4
              </button>
            )}
            <a href="/?mode=offline" className="btn btn-secondary btn-sm">
              Mở màn hình M4 đầy đủ
            </a>
          </div>
        </div>
      )}

      {!legacySession && (
        <a href="/?mode=offline" className="btn btn-secondary btn-sm">
          Mở luồng kiểm thử M4 synthetic (`/?mode=offline`)
        </a>
      )}
    </div>
  );
}
