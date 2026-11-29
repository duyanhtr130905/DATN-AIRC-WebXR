import type { TwinState } from "../features/live/contracts.ts";
import { CatalogError, readStates } from "./catalog.ts";

export type AdminProvenanceValue = "SYNTHETIC_TEST" | "OWNER_ENTERED";

export interface AdminLoginInfo {
  username: string;
  csrf: string;
}

export interface AdminProvenanceFields {
  provenance: string;
  operator: string | null;
  source_note: string | null;
  source_observed_at: string | null;
  committed_at: string | null;
}

export interface AdminCatalogObject extends AdminProvenanceFields {
  id: string;
  logical_id: string | null;
  version: number;
  name: string;
  kind: string;
  group_name: string;
  description: string;
  location: string;
  modeling: "MODELED" | "NOT_MODELED" | "INFO_ONLY";
  archived: boolean;
}

export interface AdminTwinState extends AdminProvenanceFields {
  id: string;
  room_id: string;
  target_kind: "room" | "object";
  target_id: string;
  state_type: "room_schedule" | "equipment_status" | "exhibit_info";
  value: Record<string, string>;
  version: number;
}

export interface AdminSnapshot {
  objects: AdminCatalogObject[];
  states: AdminTwinState[];
}

export interface AdminStateHistoryResponse {
  data: AdminTwinState[];
  next_after_version: number | null;
}

export interface VisitorSessionSummary {
  session_id: string;
  scope: "synthetic_local";
  schema_version: number;
  started_at: string;
  last_seen_at: string;
  ended_at: string | null;
  event_count: number;
}

export interface VisitorReportResponse {
  scope: "synthetic_local";
  sessions: number;
  events: number;
  rows: VisitorSessionSummary[];
  next_page: number | null;
}

export class AdminRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

const ADMIN_BASE = "/api/v1/admin";
const P507_BASE = `${ADMIN_BASE}/p507`;
const REPORTS_BASE = `${ADMIN_BASE}/visitor-reports`;

async function adminRequest<T>(
  path: string,
  method = "GET",
  data?: unknown,
  csrf?: string,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(8000);
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers:
      data === undefined
        ? csrf
          ? { "X-Admin-CSRF": csrf }
          : {}
        : {
            "Content-Type": "application/json",
            ...(csrf ? { "X-Admin-CSRF": csrf } : {}),
          },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!response.ok) throw new AdminRequestError(response.status);
  return response.json() as Promise<T>;
}

export function adminErrorMessage(error: unknown): string {
  if (error instanceof AdminRequestError) {
    if (error.status === 401) return "Phiên đăng nhập quản trị đã hết hạn hoặc thông tin không đúng (401).";
    if (error.status === 403) return "Yêu cầu bị từ chối bởi kiểm tra Origin/CSRF hoặc chế độ Admin đang tắt (403).";
    if (error.status === 409) return "Dữ liệu đã thay đổi ở phiên bản mới hơn hoặc thao tác xung đột (409). Hãy nạp lại bản mới.";
    if (error.status === 422) return "Dữ liệu nhập không hợp lệ theo hợp đồng API (422).";
    if (error.status === 429) return "Quá nhiều lần thử đăng nhập. Đợi một phút rồi thử lại (429).";
    if (error.status === 503) return "Cơ sở dữ liệu PostgreSQL chưa sẵn sàng (503).";
    return `Yêu cầu bị từ chối (${error.status}).`;
  }
  return "Máy chủ backend chưa khả dụng.";
}

export const adminGetSession = (signal?: AbortSignal) =>
  adminRequest<AdminLoginInfo>(`${ADMIN_BASE}/session`, "GET", undefined, undefined, signal);

export const adminLogin = (username: string, password: string) =>
  adminRequest<AdminLoginInfo>(`${ADMIN_BASE}/login`, "POST", { username, password });

export const adminLogout = (csrf: string) =>
  adminRequest<{ signed_out: boolean }>(`${ADMIN_BASE}/logout`, "POST", undefined, csrf);

export const adminFetchSnapshot = (signal?: AbortSignal) =>
  adminRequest<AdminSnapshot>(P507_BASE, "GET", undefined, undefined, signal);

export interface CatalogSavePayload {
  name: string;
  kind: string;
  group_name: string;
  description: string;
  location: string;
  modeling: "MODELED" | "NOT_MODELED" | "INFO_ONLY";
  archived: boolean;
  expected_version: number;
  provenance?: AdminProvenanceValue;
  observed_at?: string | null;
  source_note?: string;
}

export const adminSaveCatalogObject = (
  objectId: string | null,
  payload: CatalogSavePayload,
  csrf: string,
) =>
  adminRequest<AdminCatalogObject>(
    objectId ? `${P507_BASE}/objects/${objectId}` : `${P507_BASE}/objects`,
    objectId ? "PUT" : "POST",
    payload,
    csrf,
  );

export interface StateSavePayload {
  target_id: string;
  state_type: "room_schedule" | "equipment_status" | "exhibit_info";
  value: Record<string, string>;
  observed_at: string;
  source_note: string;
  provenance: AdminProvenanceValue;
  expected_version: number;
}

export const adminSaveState = (payload: StateSavePayload, csrf: string) =>
  adminRequest<{ state: AdminTwinState; sequence: number }>(
    `${P507_BASE}/state`,
    "PUT",
    payload,
    csrf,
  );

export const adminFetchStateHistory = (
  stateId: string,
  afterVersion = 0,
  signal?: AbortSignal,
) =>
  adminRequest<AdminStateHistoryResponse>(
    `${P507_BASE}/state/${stateId}/history?after_version=${afterVersion}`,
    "GET",
    undefined,
    undefined,
    signal,
  );

export type VisitorModuleProbe =
  | { status: "enabled" }
  | { status: "disabled"; reason: string }
  | { status: "error"; reason: string };

export async function adminProbeVisitorStatus(signal?: AbortSignal): Promise<VisitorModuleProbe> {
  try {
    const res = await fetch("/api/v1/visitor/status", {
      cache: "no-store",
      credentials: "same-origin",
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(4000)]) : AbortSignal.timeout(4000),
    });
    if (res.ok) return { status: "enabled" };
    if (res.status === 403 || res.status === 404) {
      return {
        status: "disabled",
        reason: `VISITOR_SYNTHETIC_ENABLED=false hoặc không phải database visitor (HTTP ${res.status}).`,
      };
    }
    return {
      status: "error",
      reason: `Kiểm tra /api/v1/visitor/status thất bại (HTTP ${res.status}).`,
    };
  } catch (error) {
    if (signal?.aborted) {
      return { status: "error", reason: "Yêu cầu bị hủy." };
    }
    return {
      status: "error",
      reason: error instanceof Error ? `Lỗi kết nối khi kiểm tra Visitor API: ${error.message}` : "Lỗi mạng khi kiểm tra Visitor API.",
    };
  }
}

export type PublicTwinState = TwinState;

export async function adminFetchPublicStates(
  roomId: string,
  signal?: AbortSignal,
): Promise<PublicTwinState[]> {
  return readStates("rooms", roomId, signal);
}

export function describePublicStatesError(error: unknown): string {
  if (error instanceof CatalogError) {
    if (error.kind === "unavailable") return "Cơ sở dữ liệu hoặc dịch vụ Public Catalog chưa sẵn sàng (503).";
    if (error.kind === "not_found") return "Không tìm thấy phòng P507 trên kênh công khai (404).";
    if (error.kind === "timeout") return "Quá thời gian đọc trạng thái công khai.";
    if (error.kind === "contract") return "Phản hồi trạng thái công khai không khớp hợp đồng.";
    return "Lỗi mạng hoặc máy chủ khi đọc trạng thái công khai.";
  }
  return "Không thể kiểm tra trạng thái Public Viewer.";
}

export const adminFetchVisitorReports = (
  start: string,
  until: string,
  page = 1,
  limit = 25,
  signal?: AbortSignal,
) => {
  const qs = new URLSearchParams({ start, until, page: String(page), limit: String(limit) });
  return adminRequest<VisitorReportResponse>(
    `${REPORTS_BASE}?${qs.toString()}`,
    "GET",
    undefined,
    undefined,
    signal,
  );
};

export async function adminExportVisitorReports(
  start: string,
  until: string,
  format: "csv" | "json",
  csrf: string,
): Promise<Blob> {
  const qs = new URLSearchParams({ start, until, format });
  const response = await fetch(`${REPORTS_BASE}/export?${qs.toString()}`, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "X-Admin-CSRF": csrf },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new AdminRequestError(response.status);
  return response.blob();
}
