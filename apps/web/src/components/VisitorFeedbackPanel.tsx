import { MessageSquare, Send } from "lucide-react";
import { useState } from "react";
import type { P507SessionCapabilities } from "../features/visitor/p507SessionAdapter.ts";

interface VisitorFeedbackPanelProps {
  capabilities: P507SessionCapabilities;
  selectedLogicalId: string | null;
  selectedLabel: string | null;
}

export function VisitorFeedbackPanel({
  capabilities,
  selectedLogicalId,
  selectedLabel,
}: VisitorFeedbackPanelProps) {
  const [category, setCategory] = useState<"question" | "issue" | "suggestion">("question");
  const [draft, setDraft] = useState("");
  const blocked = !capabilities.feedbackSupported;

  return (
    <div
      id="tabpanel-qa"
      role="tabpanel"
      aria-labelledby="tab-btn-qa"
      data-testid="visitor-qa-tab"
      style={{ display: "flex", flexDirection: "column", gap: "14px" }}
    >
      <div className="notice-bar" role="status" data-testid="qa-backend-blocker">
        <MessageSquare size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: "0.82rem" }}>
          <strong>Gửi câu hỏi / phản hồi đang bị khóa (BLOCKED):</strong>{" "}
          {capabilities.feedbackBlockedReason} Giao diện không lưu giả cục bộ thay cho máy chủ.
        </div>
      </div>

      <fieldset
        disabled={blocked}
        style={{ border: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "12px", opacity: blocked ? 0.68 : 1 }}
      >
        <div className="field">
          <label className="field-label" htmlFor="fb-target-context">Ngữ cảnh đính kèm</label>
          <input
            id="fb-target-context"
            className="input"
            readOnly
            value={selectedLogicalId ? `${selectedLabel ?? selectedLogicalId} (${selectedLogicalId})` : "Toàn phòng P507"}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="fb-category">Phân loại</label>
          <select
            id="fb-category"
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value as "question" | "issue" | "suggestion")}
          >
            <option value="question">Câu hỏi về thiết bị / trưng bày</option>
            <option value="issue">Báo lỗi mô hình / thông tin</option>
            <option value="suggestion">Góp ý trải nghiệm tham quan</option>
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="fb-message-disabled">Nội dung câu hỏi / phản hồi</label>
          <textarea
            id="fb-message-disabled"
            className="textarea"
            maxLength={1000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Chờ backend VisitorFeedback & chính sách lưu trữ dữ liệu…"
          />
        </div>

        <button type="button" className="btn btn-primary" disabled={blocked} aria-disabled={blocked}>
          <Send size={14} aria-hidden="true" />
          <span>Gửi câu hỏi / phản hồi (Chờ backend)</span>
        </button>
      </fieldset>
    </div>
  );
}
