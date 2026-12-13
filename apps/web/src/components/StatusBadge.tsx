import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Wifi,
  WifiOff,
  XCircle,
} from "lucide-react";
import type { Connection } from "../features/realtime/reducer.ts";

export function RoomAvailabilityBadge({ available }: { available: boolean }) {
  if (available) {
    return (
      <span className="badge badge-ok">
        <CheckCircle2 size={13} aria-hidden="true" />
        Khả dụng (Prototype R5)
      </span>
    );
  }
  return (
    <span className="badge badge-neutral">
      <Clock size={13} aria-hidden="true" />
      Chưa khảo sát / Chưa xác nhận
    </span>
  );
}

export function EquipmentStatusBadge({ status }: { status?: string }) {
  if (status === "available") {
    return (
      <span className="badge badge-ok">
        <CheckCircle2 size={13} aria-hidden="true" />
        Sẵn sàng (available)
      </span>
    );
  }
  if (status === "maintenance") {
    return (
      <span className="badge badge-warn">
        <AlertTriangle size={13} aria-hidden="true" />
        Đang bảo trì (maintenance)
      </span>
    );
  }
  if (status === "offline") {
    return (
      <span className="badge badge-danger">
        <XCircle size={13} aria-hidden="true" />
        Ngoại tuyến (offline)
      </span>
    );
  }
  return (
    <span className="badge badge-neutral">
      <Info size={13} aria-hidden="true" />
      Chưa có trạng thái từ máy chủ
    </span>
  );
}

export function RoomScheduleBadge({ status }: { status?: string }) {
  if (status === "free") {
    return (
      <span className="badge badge-ok">
        <CheckCircle2 size={13} aria-hidden="true" />
        Đang trống (free)
      </span>
    );
  }
  if (status === "occupied") {
    return (
      <span className="badge badge-warn">
        <Clock size={13} aria-hidden="true" />
        Đang sử dụng (occupied)
      </span>
    );
  }
  if (status === "closed") {
    return (
      <span className="badge badge-danger">
        <XCircle size={13} aria-hidden="true" />
        Đóng cửa (closed)
      </span>
    );
  }
  return <span className="badge badge-neutral">Chưa có lịch phòng</span>;
}

export type LiveConnectionState =
  | Connection
  | "unseeded"
  | "invalid-mapping"
  | "offline-only";

export function SyncStatusBadge({ status, roomName, revision, channel = "public" }: {
  status: LiveConnectionState;
  roomName: string;
  revision: string;
  channel?: "public" | "admin";
}) {
  if (status === "connected") {
    return (
      <span className="badge badge-ok" data-testid="sync-badge" data-status="connected">
        <Wifi size={13} aria-hidden="true" />
        {channel === "admin"
          ? "Kênh Admin · Đã kết nối"
          : `Realtime WS · Đã kết nối (synthetic ${revision})`}
      </span>
    );
  }
  if (status === "connecting" || status === "synchronizing") {
    return (
      <span className="badge badge-info" data-testid="sync-badge" data-status={status}>
        <Clock size={13} aria-hidden="true" />
        {channel === "admin"
          ? "Kênh Admin · Đang đồng bộ snapshot…"
          : status === "synchronizing"
            ? "Đang đồng bộ snapshot…"
            : "Đang kết nối WS…"}
      </span>
    );
  }
  if (status === "stale" || status === "reconnecting" || status === "resync_required") {
    return (
      <span className="badge badge-warn" data-testid="sync-badge" data-status={status}>
        <AlertTriangle size={13} aria-hidden="true" />
        {channel === "admin"
          ? "Mất kết nối kênh Admin · Đang kết nối lại (STALE)"
          : `STALE · ${status === "reconnecting" ? "Đang kết nối lại" : "Dữ liệu có thể cũ"}`}
      </span>
    );
  }
  if (status === "unseeded") {
    return (
      <span className="badge badge-neutral" data-testid="sync-badge" data-status="unseeded">
        <Info size={13} aria-hidden="true" />
        Chưa seed Catalog {roomName}
      </span>
    );
  }
  if (status === "invalid-mapping") {
    return (
      <span className="badge badge-danger" data-testid="sync-badge" data-status="invalid-mapping">
        <AlertTriangle size={13} aria-hidden="true" />
        Mapping Catalog {revision} không hợp lệ
      </span>
    );
  }
  if (status === "offline-only") {
    return (
      <span className="badge badge-neutral" data-testid="sync-badge" data-status="offline-only">
        <WifiOff size={13} aria-hidden="true" />
        {channel === "admin"
          ? "Mất kết nối kênh Admin · Chế độ 3D cục bộ"
          : "Chỉ 3D cục bộ · Backend không khả dụng"}
      </span>
    );
  }
  return (
    <span className="badge badge-danger" data-testid="sync-badge" data-status="error">
      <WifiOff size={13} aria-hidden="true" />
      {channel === "admin" ? "Mất kết nối kênh Admin · Lỗi đồng bộ" : "Lỗi đồng bộ Backend"}
    </span>
  );
}
