import { Lock, MessageSquare } from "lucide-react";
import { useState } from "react";
import type { AdminFeedbackRecord } from "../../features/visitor/p507SessionAdapter.ts";

export function AdminFeedbackTab({
  records = [],
  backendAvailable = false,
}: {
  records?: AdminFeedbackRecord[];
  backendAvailable?: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "reviewed" | "resolved">("all");
  const filtered = records.filter((r) => statusFilter === "all" || r.status === statusFilter);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <div>
          <h2>Câu hỏi &amp; Phản hồi từ người tham quan</h2>
          <p style={{ fontSize: "0.88rem", marginTop: "4px" }}>
            Theo dõi và phản hồi câu hỏi gắn theo phiên tham quan hoặc đối tượng P507.
          </p>
        </div>

        <select
          aria-label="Lọc trạng thái câu hỏi"
          className="select"
          style={{ width: "auto" }}
          disabled={!backendAvailable}
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "open" | "reviewed" | "resolved")
          }
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="open">Chờ xử lý</option>
          <option value="reviewed">Đã xem</option>
          <option value="resolved">Đã phản hồi</option>
        </select>
      </div>

      {!backendAvailable && (
        <div className="notice-bar" role="status" data-testid="admin-feedback-blocker">
          <Lock size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Chức năng quản lý Câu hỏi / Phản hồi đang bị khóa (BLOCKED — chờ backend):</strong>{" "}
            <code>apps/api</code> hiện chưa có bảng dữ liệu và các route{" "}
            <code>GET/PATCH /api/v1/admin/feedback</code>. Khi hợp đồng{" "}
            <code>VisitorFeedback</code> được Codex bàn giao, bảng lịch sử bên dưới sẽ kết nối trực
            tiếp mà không cần dựng lại giao diện.
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Ngữ cảnh P507</th>
              <th>Phân loại</th>
              <th>Nội dung</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "28px", color: "var(--ink-muted)" }}>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                    <MessageSquare size={16} aria-hidden="true" />
                    <span>
                      {backendAvailable
                        ? "Chưa có câu hỏi hoặc phản hồi nào."
                        : "Chưa có dữ liệu từ máy chủ (chờ endpoint GET /api/v1/admin/feedback)."}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id}>
                  <td className="tabular">{item.created_at}</td>
                  <td className="mono">{item.target_logical_id ?? item.room_code}</td>
                  <td>{item.category}</td>
                  <td>{item.message}</td>
                  <td>
                    <span className="badge badge-neutral">{item.status}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
