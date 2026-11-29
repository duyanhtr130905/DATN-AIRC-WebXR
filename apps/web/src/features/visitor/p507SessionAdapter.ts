import { PATH } from "./session.ts";

export interface P507SessionCapabilities {
  status: "checking" | "ready" | "unavailable";
  apiEnabled: boolean;
  scope: string | null;
  p507SessionSupported: boolean;
  feedbackSupported: boolean;
  sessionBlockedReason: string;
  feedbackBlockedReason: string;
}

export interface P507ViewedObjectEntry {
  logicalId: string;
  label: string;
  firstViewedAt: string;
  viewCount: number;
}

export interface P507SessionSyncStatus {
  phase: "blocked" | "idle" | "active" | "ended" | "error";
  optInAccepted: boolean;
  sessionId: string | null;
  pendingCount: number;
  ackedCount: number;
  lastError: string | null;
}

export interface VisitorFeedbackPayload {
  sessionId: string | null;
  roomCode: string;
  targetLogicalId: string | null;
  category: "question" | "issue" | "suggestion";
  message: string;
}

export interface AdminFeedbackRecord {
  id: string;
  session_id: string | null;
  room_code: string;
  target_logical_id: string | null;
  category: "question" | "issue" | "suggestion";
  message: string;
  status: "open" | "reviewed" | "resolved";
  created_at: string;
}

export const DEFAULT_SESSION_BLOCKED_REASON =
  "API M4 (/api/v1/visitor) hiện chỉ nhận phạm vi synthetic demo-room-foundation; hợp đồng phiên P507 và chính sách lưu giữ (VISITOR-POLICY) đang chờ phê duyệt.";

export const DEFAULT_FEEDBACK_BLOCKED_REASON =
  "Backend apps/api chưa có bảng dữ liệu và endpoint POST /api/v1/visitor/feedback hoặc GET/PATCH /api/v1/admin/feedback.";

export async function probeP507VisitorCapabilities(
  signal?: AbortSignal,
): Promise<P507SessionCapabilities> {
  try {
    const response = await fetch(`${PATH}/status`, {
      cache: "no-store",
      credentials: "same-origin",
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000),
      headers: { "X-AIRC-Visitor": "1" },
    });
    if (!response.ok) {
      return {
        status: "unavailable",
        apiEnabled: false,
        scope: null,
        p507SessionSupported: false,
        feedbackSupported: false,
        sessionBlockedReason:
          response.status === 404 || response.status === 403
            ? "Chức năng Visitor M4 đang tắt hoặc bị từ chối trên backend (VISITOR_SYNTHETIC_ENABLED=false)."
            : `Backend visitor trả mã ${response.status}.`,
        feedbackBlockedReason: DEFAULT_FEEDBACK_BLOCKED_REASON,
      };
    }

    const body = (await response.json()) as {
      scope?: unknown;
      objects?: unknown;
      rooms?: unknown;
      feedback?: unknown;
    };
    const scope = typeof body.scope === "string" ? body.scope : null;
    const objects = Array.isArray(body.objects) ? body.objects.filter((v): v is string => typeof v === "string") : [];
    const rooms = Array.isArray(body.rooms) ? body.rooms.filter((v): v is string => typeof v === "string") : [];

    const p507SessionSupported =
      rooms.includes("DEMO-P507") || objects.some((id) => id.startsWith("P507-"));
    const feedbackSupported = body.feedback === true;

    return {
      status: "ready",
      apiEnabled: true,
      scope,
      p507SessionSupported,
      feedbackSupported,
      sessionBlockedReason: p507SessionSupported ? "" : DEFAULT_SESSION_BLOCKED_REASON,
      feedbackBlockedReason: feedbackSupported ? "" : DEFAULT_FEEDBACK_BLOCKED_REASON,
    };
  } catch {
    return {
      status: "unavailable",
      apiEnabled: false,
      scope: null,
      p507SessionSupported: false,
      feedbackSupported: false,
      sessionBlockedReason: "Chưa kết nối được máy chủ backend visitor.",
      feedbackBlockedReason: DEFAULT_FEEDBACK_BLOCKED_REASON,
    };
  }
}
