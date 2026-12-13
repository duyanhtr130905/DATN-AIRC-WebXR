import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Archive, History, Layers } from "lucide-react";
import type { AdminStateHistoryResponse, AdminTwinState } from "../api/admin.ts";
import {
  describeAdminProvenance,
  formatAdminFreshnessVi,
  type AdminEntryMappingStatus,
  type AdminViewerEntry,
  type AdminViewerProjection,
} from "../features/p507/adminViewerAdapter.ts";
import type { AdminSnapshotStatus, AdminSyncConnection } from "../features/p507/adminP507Sync.ts";
import { EquipmentStatusBadge, RoomScheduleBadge } from "./StatusBadge.tsx";

export interface AdminInspectorRenderArgs {
  roomName: string;
  roomCatalogCode: string;
  roomPackageRevision: string;
  assetLabel: string;
  geometryHeading?: string;
  geometryLabel: string;
  geometryEvidence: string;
  runtimeAsset?: { hash: string; geometry: { placedIDs: number } };
  selectedManifestDetail?: { kind: string; status: string; source: string; position: string };
  projection: AdminViewerProjection;
  selectedEntry: AdminViewerEntry | null;
  invalidSelectionId: string | null;
  onClearSelection: () => void;
  objectActions?: ReactNode;
  nowMs: number;
}

export interface AdminViewerContext {
  sync: AdminSyncConnection;
  snapshotStatus: AdminSnapshotStatus;
  snapshotError: string;
  lastSyncedAt: string | null;
  lastSequence: number | null;
  hasSyncedOnce: boolean;
  refresh: () => void;
  selectionHref: (key: string | null, currentSearch: string) => string;
  buildProjection: (
    sceneIds: ReadonlySet<string>,
    roomId: string,
    unplacedIds: ReadonlySet<string>,
  ) => AdminViewerProjection;
  renderInspector: (args: AdminInspectorRenderArgs) => ReactNode;
}

const ADMIN_MAPPING_BADGES: Record<
  AdminEntryMappingStatus,
  { label: string; className: string; testId: string }
> = {
  verified_mapped: { label: "Đã ánh xạ Catalog (UUID)", className: "badge-ok", testId: "inspector-mapping-badge" },
  unlinked: { label: "Chưa liên kết mô hình 3D", className: "badge-neutral", testId: "unlinked-mapping-badge" },
  pending_verification: { label: "Đang kiểm tra kênh Admin", className: "badge-info", testId: "pending-mapping-badge" },
  unavailable: { label: "Kênh Admin không khả dụng", className: "badge-neutral", testId: "unavailable-mapping-badge" },
  unseeded: { label: "Catalog chưa seed", className: "badge-warn", testId: "unseeded-mapping-badge" },
  invalid_mapping: { label: "Xung đột mapping UUID", className: "badge-danger", testId: "invalid-mapping-badge" },
  unplaced: { label: "Chưa bố trí (UNPLACED)", className: "badge-neutral", testId: "unplaced-mapping-badge" },
  unmapped: { label: "Chưa ánh xạ trong Catalog Admin", className: "badge-neutral", testId: "unmapped-mapping-badge" },
};

function AdminObservationMeta({
  state,
  nowMs,
  fetchStateHistory,
}: {
  state: AdminTwinState;
  nowMs: number;
  fetchStateHistory: (stateId: string, afterVersion: number, signal?: AbortSignal) => Promise<AdminStateHistoryResponse>;
}) {
  const prov = describeAdminProvenance(state.provenance);
  const fresh = formatAdminFreshnessVi(state.source_observed_at, state.committed_at, nowMs);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
        <span className={`badge ${prov.badgeClass}`} data-testid="admin-verification-badge" data-verification={prov.kind}>
          {prov.badgeText}
        </span>
        <span className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
          v{state.version}
        </span>
        {state.operator && (
          <span className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
            · {state.operator}
          </span>
        )}
      </div>
      <dl className="kv-list" style={{ gap: "6px" }}>
        <div className="kv-item" style={{ paddingBottom: "4px" }}>
          <dt>Nguồn &amp; mức xác minh</dt>
          <dd style={{ fontSize: "0.8rem" }}>
            {prov.sourceLabel} · {prov.verificationLabel}
            {state.source_note ? ` · Ghi chú: ${state.source_note}` : ""}
          </dd>
        </div>
        <div className="kv-item" style={{ paddingBottom: "4px" }}>
          <dt>Giờ quan sát</dt>
          <dd className="tabular" style={{ fontSize: "0.8rem" }}>{fresh.observedLabel}</dd>
        </div>
        <div className="kv-item" style={{ paddingBottom: "4px" }}>
          <dt>Giờ ghi nhận</dt>
          <dd className="tabular" style={{ fontSize: "0.8rem" }}>{fresh.committedLabel}</dd>
        </div>
        <div className="kv-item" style={{ paddingBottom: "4px", borderBottom: "none" }}>
          <dt>Độ mới</dt>
          <dd style={{ fontSize: "0.8rem", color: fresh.clockUncertain ? "var(--status-warn-fg)" : "var(--ink-secondary)" }}>
            {fresh.freshnessLabel}
          </dd>
        </div>
      </dl>
      <AdminStateHistoryBlock stateId={state.id} version={state.version} fetchStateHistory={fetchStateHistory} />
    </div>
  );
}

function AdminStateHistoryBlock({
  stateId,
  version,
  fetchStateHistory,
}: {
  stateId: string;
  version: number;
  fetchStateHistory: (stateId: string, afterVersion: number, signal?: AbortSignal) => Promise<AdminStateHistoryResponse>;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<AdminTwinState[]>([]);
  const [nextAfter, setNextAfter] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Both pages share the lifetime of this open state revision.
  const historyRequest = useRef<AbortController | null>(null);
  useLayoutEffect(() => {
    setRows([]);
    setNextAfter(null);
    setError("");
    setLoading(open);
    if (!open) return;
    const controller = new AbortController();
    historyRequest.current = controller;
    fetchStateHistory(stateId, 0, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setRows(res.data);
        setNextAfter(res.next_after_version);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Không đọc được lịch sử quan sát.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      historyRequest.current = null;
    };
  }, [open, stateId, version, fetchStateHistory]);

  async function loadMore() {
    const signal = historyRequest.current?.signal;
    if (!signal || signal.aborted || nextAfter === null || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetchStateHistory(stateId, nextAfter, signal);
      if (signal.aborted) return;
      setRows((prev) => [...prev, ...res.data]);
      setNextAfter(res.next_after_version);
    } catch {
      if (!signal.aborted) setError("Không đọc được trang lịch sử tiếp theo.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        style={{ paddingInline: 0, minHeight: "34px", fontSize: "0.78rem" }}
        aria-expanded={open}
        data-testid={`history-toggle-${stateId}`}
        onClick={() => setOpen((v) => !v)}
      >
        <History size={13} aria-hidden="true" />
        <span>{open ? "Ẩn lịch sử quan sát" : "Xem lịch sử quan sát"}</span>
      </button>
      {open && (
        <div
          style={{
            marginTop: "6px",
            padding: "8px 10px",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
            borderRadius: "var(--radius-sm)",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            fontSize: "0.76rem",
          }}
          data-testid={`history-list-${stateId}`}
        >
          {loading && rows.length === 0 && <span role="status">Đang tải lịch sử…</span>}
          {error && <span role="alert" style={{ color: "var(--status-danger-fg)" }}>{error}</span>}
          {!loading && !error && rows.length === 0 && <span>Chưa có mục lịch sử.</span>}
          {rows.map((item) => {
            const prov = describeAdminProvenance(item.provenance);
            const fresh = formatAdminFreshnessVi(item.source_observed_at, item.committed_at, Date.now());
            return (
              <div key={`${item.id}-v${item.version}`} style={{ paddingBottom: "6px", borderBottom: "1px solid var(--border-hairline)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "6px", flexWrap: "wrap" }}>
                  <strong>v{item.version} · {Object.values(item.value).join(" — ")}</strong>
                  <span className={`badge ${prov.badgeClass}`} style={{ fontSize: "0.68rem", padding: "1px 6px" }}>
                    {prov.badgeText}
                  </span>
                </div>
                <div style={{ color: "var(--ink-muted)", marginTop: "2px" }}>
                  Quan sát: {fresh.observedLabel} · Ghi nhận: {fresh.committedLabel}
                  {item.operator ? ` · ${item.operator}` : ""}
                </div>
              </div>
            );
          })}
          {nextAfter !== null && (
            <button type="button" className="btn btn-secondary btn-sm" disabled={loading} onClick={() => void loadMore()}>
              {loading ? "Đang tải…" : "Tải thêm lịch sử"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminInspectorPanel({
  roomName,
  roomCatalogCode,
  roomPackageRevision,
  assetLabel,
  geometryHeading,
  geometryLabel,
  geometryEvidence,
  runtimeAsset,
  selectedManifestDetail,
  adminViewer,
  projection,
  selectedEntry,
  invalidSelectionId,
  onClearSelection,
  objectActions,
  nowMs,
  fetchStateHistory,
}: AdminInspectorRenderArgs & {
  adminViewer: Pick<AdminViewerContext, "sync" | "snapshotStatus" | "hasSyncedOnce">;
  fetchStateHistory: (stateId: string, afterVersion: number, signal?: AbortSignal) => Promise<AdminStateHistoryResponse>;
}) {
  const roomSchedule = projection.roomSchedule;
  const scheduleStatus = roomSchedule?.value.status;
  const scheduleActivity = roomSchedule?.value.activity;
  const disconnected = adminViewer.sync === "STALE" || adminViewer.sync === "UNAVAILABLE";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <section className="panel-subtle" style={{ padding: "12px" }} aria-label={`Lịch phòng ${roomName} (Admin)`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "6px", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.84rem" }}>Lịch phòng {roomName} (Admin · Private)</strong>
          {roomSchedule ? (
            <RoomScheduleBadge status={scheduleStatus} />
          ) : (
            <span className="badge badge-neutral" data-testid="room-schedule-empty-badge">
              Chưa có quan sát
            </span>
          )}
        </div>
        <p style={{ fontSize: "0.84rem", color: "var(--ink-primary)" }} data-testid="viewer-room-activity">
          {scheduleActivity ??
            (adminViewer.snapshotStatus === "loading" && !adminViewer.hasSyncedOnce
              ? "Đang đồng bộ snapshot riêng từ /api/v1/admin/p507…"
              : "Chưa có quan sát lịch phòng trong kênh Admin.")}
        </p>
        {roomSchedule && (
          <AdminObservationMeta
            state={roomSchedule}
            nowMs={nowMs}
            fetchStateHistory={fetchStateHistory}
          />
        )}
      </section>

      {invalidSelectionId ? (
        <div className="notice-bar" role="status" data-testid="invalid-object-notice" style={{ flexDirection: "column", gap: "8px" }}>
          <div>
            <strong>Không tìm thấy đối tượng <code>{invalidSelectionId}</code></strong> trong gói mô hình hoặc danh mục Admin.
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ alignSelf: "flex-start" }}
            onClick={onClearSelection}
          >
            Xóa lựa chọn
          </button>
        </div>
      ) : !selectedEntry ? (
        <div className="panel-subtle" style={{ padding: "14px", fontSize: "0.86rem" }}>
          <p>
            Chọn một đối tượng trên cảnh 3D (nhấp chuột hoặc nhấn Enter tại tâm ngắm) hoặc chọn từ
            danh sách bên trái (gồm cả đối tượng chưa liên kết và đã lưu trữ) để kiểm chứng dữ liệu Admin theo UUID.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "6px" }}>
              <span
                className={`badge ${ADMIN_MAPPING_BADGES[selectedEntry.mappingStatus].className}`}
                data-testid={ADMIN_MAPPING_BADGES[selectedEntry.mappingStatus].testId}
                data-mapping-status={selectedEntry.mappingStatus}
              >
                {ADMIN_MAPPING_BADGES[selectedEntry.mappingStatus].label}
              </span>
              {selectedEntry.modeling && (
                <span className="badge badge-neutral" data-testid="inspector-modeling-badge">
                  {selectedEntry.modeling}
                </span>
              )}
              {selectedEntry.archived && (
                <span className="badge badge-danger" data-testid="inspector-archived-badge">
                  <Archive size={12} aria-hidden="true" />
                  Đã lưu trữ · Ngừng nhận quan sát mới
                </span>
              )}
              {disconnected && (
                <span className="badge badge-warn" data-testid="inspector-sync-stale-badge">
                  Mất kết nối kênh Admin
                </span>
              )}
              {!selectedEntry.catalogObject && (
                <span className="badge badge-info">{assetLabel} · R5</span>
              )}
            </div>

            <h2 style={{ fontSize: "1.12rem" }} data-testid="inspector-object-name">
              {selectedEntry.label}
            </h2>
            <p className="mono" style={{ fontSize: "0.76rem", color: "var(--ink-muted)", marginTop: "4px" }} data-testid="inspector-logical-id">
              {selectedEntry.logicalId ?? `UUID ${selectedEntry.catalogUuid}`}
            </p>
          </div>

          {selectedEntry.archived && (
            <div className="notice-bar" role="status" data-testid="inspector-archived-notice">
              <Archive size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: "0.82rem" }}>
                <strong>Bản ghi đã lưu trữ:</strong> Đối tượng này đã ngừng nhận quan sát mới
                (mọi ghi trạng thái mới bị từ chối 409). Lịch sử quan sát và hình học/collider R5
                vẫn được giữ nguyên.
              </div>
            </div>
          )}

          {selectedEntry.modelingClaimWithoutMapping && (
            <div className="notice-bar" role="status" data-testid="unlinked-modeled-notice">
              <Layers size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: "0.82rem" }}>
                <strong>Nhãn MODELED không tự chứng minh có mapping:</strong> UUID của bản ghi không
                khớp với mapping gói R5 hiện hành, nên không bật định vị hoặc tương tác 3D.
              </div>
            </div>
          )}

          {!selectedEntry.modelingClaimWithoutMapping && selectedEntry.mappingStatus === "unlinked" && (
            <div className="notice-bar" role="status" data-testid="unlinked-object-notice">
              <Layers size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: "0.82rem" }}>
                <strong>Đối tượng chưa liên kết mô hình 3D:</strong> Bản ghi quản lý theo UUID trong
                danh sách Admin ({selectedEntry.modeling ?? "NOT_MODELED"}); thêm hoặc lưu trữ không
                tự thay mesh, collider hoặc hình học R5.
              </div>
            </div>
          )}

          {objectActions}

          <div className="panel-subtle" style={{ padding: "10px 12px" }} data-testid="inspector-equipment-status">
            <div style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--ink-muted)", marginBottom: "6px" }}>
              Tình trạng thiết bị (Admin · Private)
            </div>
            {selectedEntry.equipmentState ? (
              <>
                <EquipmentStatusBadge status={selectedEntry.equipmentState.value.status} />
                <AdminObservationMeta
                  state={selectedEntry.equipmentState}
                  nowMs={nowMs}
                  fetchStateHistory={fetchStateHistory}
                />
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <span className="badge badge-neutral" style={{ alignSelf: "flex-start" }} data-testid="equipment-empty-badge">
                  Chưa có quan sát
                </span>
                <span style={{ fontSize: "0.83rem", color: "var(--ink-muted)" }}>
                  {selectedEntry.archived
                    ? "Chưa có quan sát tình trạng thiết bị; bản ghi đã lưu trữ và ngừng nhận quan sát mới."
                    : "Chưa có quan sát tình trạng thiết bị trong kênh Admin."}
                </span>
              </div>
            )}
          </div>

          <div className="panel-subtle" style={{ padding: "10px 12px" }} data-testid="inspector-exhibit-info">
            <div style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--ink-muted)", marginBottom: "6px" }}>
              Thông tin trưng bày (Admin · Private)
            </div>
            {selectedEntry.exhibitState ? (
              <>
                <strong style={{ fontSize: "0.88rem", display: "block" }}>
                  {selectedEntry.exhibitState.value.title}
                </strong>
                <p style={{ fontSize: "0.84rem", marginTop: "4px" }}>
                  {selectedEntry.exhibitState.value.text}
                </p>
                <AdminObservationMeta
                  state={selectedEntry.exhibitState}
                  nowMs={nowMs}
                  fetchStateHistory={fetchStateHistory}
                />
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <span className="badge badge-neutral" style={{ alignSelf: "flex-start" }} data-testid="exhibit-empty-badge">
                  Chưa có quan sát
                </span>
                <span style={{ fontSize: "0.83rem", color: "var(--ink-muted)" }}>
                  {selectedEntry.archived
                    ? "Chưa có quan sát thông tin trưng bày; bản ghi đã lưu trữ và ngừng nhận quan sát mới."
                    : "Chưa có quan sát thông tin trưng bày trong kênh Admin."}
                </span>
              </div>
            )}
          </div>

          <details style={{ borderTop: "1px solid var(--border-hairline)", paddingTop: "10px" }} open>
            <summary style={{ cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, color: "var(--ink-secondary)" }}>
              Định danh kỹ thuật &amp; dữ liệu danh mục
            </summary>
            <dl className="kv-list" style={{ marginTop: "8px" }}>
              <div className="kv-item">
                <dt>Catalog UUID</dt>
                <dd className="mono" style={{ fontSize: "0.76rem" }} data-testid="inspector-catalog-uuid">
                  {selectedEntry.catalogUuid ?? "Chưa xác minh với Catalog"}
                </dd>
              </div>
              <div className="kv-item">
                <dt>Mapping R5</dt>
                <dd className="mono" style={{ fontSize: "0.76rem" }}>
                  {selectedEntry.logicalId
                    ? `${selectedEntry.logicalId} (${roomCatalogCode} · ${roomPackageRevision})`
                    : "Không có mapping 3D trong gói R5"}
                </dd>
              </div>
              {selectedEntry.catalogObject && (
                <>
                  <div className="kv-item">
                    <dt>Nhóm, loại &amp; phiên bản danh mục</dt>
                    <dd>
                      {selectedEntry.catalogObject.group_name} · {selectedEntry.catalogObject.kind} · v{selectedEntry.catalogObject.version}
                    </dd>
                  </div>
                  {(selectedEntry.catalogObject.location || selectedEntry.catalogObject.description) && (
                    <div className="kv-item">
                      <dt>Vị trí &amp; mô tả quản lý</dt>
                      <dd>
                        {[selectedEntry.catalogObject.location, selectedEntry.catalogObject.description]
                          .filter(Boolean)
                          .join(" — ")}
                      </dd>
                    </div>
                  )}
                  <div className="kv-item">
                    <dt>Nguồn danh mục &amp; mức xác minh</dt>
                    <dd>
                      {describeAdminProvenance(selectedEntry.catalogObject.provenance).verificationLabel}
                      {selectedEntry.catalogObject.operator ? ` · ${selectedEntry.catalogObject.operator}` : ""}
                      {selectedEntry.catalogObject.source_observed_at &&
                        ` · Quan sát ${formatAdminFreshnessVi(selectedEntry.catalogObject.source_observed_at, selectedEntry.catalogObject.committed_at, nowMs).observedLabel}`}
                      {selectedEntry.catalogObject.committed_at &&
                        ` · Ghi nhận ${formatAdminFreshnessVi(selectedEntry.catalogObject.source_observed_at, selectedEntry.catalogObject.committed_at, nowMs).committedLabel}`}
                    </dd>
                  </div>
                </>
              )}
              <div className="kv-item">
                <dt>Phiên bản hình học{geometryHeading ? ` & ${geometryHeading}` : ""}</dt>
                <dd>
                  {geometryLabel}
                  {runtimeAsset && (
                    <span className="mono" style={{ display: "block", fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                      {geometryEvidence} ({runtimeAsset.geometry.placedIDs} IDs) · SHA {runtimeAsset.hash.slice(0, 12)}…
                    </span>
                  )}
                </dd>
              </div>
              {selectedManifestDetail && (
                <div className="kv-item">
                  <dt>Thông tin hình học mô hình (R5)</dt>
                  <dd>
                    {selectedManifestDetail.kind} · {selectedManifestDetail.status} · {selectedManifestDetail.source} ({selectedManifestDetail.position})
                  </dd>
                </div>
              )}
            </dl>
          </details>
        </div>
      )}
    </div>
  );
}
