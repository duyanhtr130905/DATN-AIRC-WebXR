import { observationAge } from "../live/observationAge.ts";

export function formatObservationAgeVi(
  observed: string | null | undefined,
  nowMs: number,
  committed?: string | null,
): string {
  const raw = observationAge(observed ?? null, nowMs, committed);
  if (raw === "UNKNOWN") return "Chưa rõ thời điểm quan sát (UNKNOWN)";
  if (raw.startsWith("TIME_UNCERTAIN")) return raw;
  const seconds = Number.parseInt(raw, 10);
  if (!Number.isFinite(seconds)) return raw;
  if (seconds < 60) return `${seconds} giây trước`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

export function formatTimestampVi(iso: string | null | undefined): string {
  if (!iso) return "Chưa rõ (UNKNOWN)";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "medium",
    hour12: false,
  }).format(new Date(ms));
}
