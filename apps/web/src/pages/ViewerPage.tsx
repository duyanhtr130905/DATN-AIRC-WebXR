import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from "react";
import {
  AlertTriangle,
  Compass,
  Expand,
  Glasses,
  HelpCircle,
  Info,
  Layers,
  Minimize,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  RotateCcw,
  Search,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react";
import {
  EquipmentStatusBadge,
  RoomScheduleBadge,
  SyncStatusBadge,
} from "../components/StatusBadge.tsx";
import { useToast } from "../components/ToastRegion.tsx";
import { VisitorFeedbackPanel } from "../components/VisitorFeedbackPanel.tsx";
import { VisitorSessionPanel } from "../components/VisitorSessionPanel.tsx";
import {
  categorizeLogicalId,
  describeLogicalId,
  isNewR5UnmappedId,
  P507_ROOM_CODE,
  R4_LOGICAL_TO_UUID,
  UNPLACED_R4_IDS,
  type ObjectCategory,
} from "../features/p507/catalogMetadata.ts";
import type { MappingResolution } from "../features/p507/mappingAdapter.ts";
import { formatObservationAgeVi, formatTimestampVi } from "../features/p507/timeFormat.ts";
import { useP507DigitalTwin } from "../features/p507/useP507DigitalTwin.ts";
import {
  DEFAULT_FEEDBACK_BLOCKED_REASON,
  DEFAULT_SESSION_BLOCKED_REASON,
  probeP507VisitorCapabilities,
  type P507SessionCapabilities,
  type P507ViewedObjectEntry,
} from "../features/visitor/p507SessionAdapter.ts";
import { useVisitor } from "../features/visitor/useVisitor.ts";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";
import { navigateTo } from "../hooks/useRouter.ts";
import {
  frozenR4Ids,
  isWebGL2Supported,
  P507Canvas,
  useP507Runtime,
  XR_STATUS_LABELS,
  XR_SUPPORT_LABELS,
} from "../p507-m5/P507Stage.tsx";
import { labels as chairActionLabels } from "../p507-r5/chairs.ts";
import { modes as xrModes } from "../p507-m5/session.ts";

interface ViewerPageProps {
  search: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

const CATEGORY_LABELS: Record<"all" | ObjectCategory, string> = {
  all: "Tất cả",
  equipment: "Thiết bị",
  exhibit: "Trưng bày",
  furniture: "Nội thất",
  architecture: "Kiến trúc",
};

interface ViewerObjectEntry {
  logicalId: string;
  label: string;
  category: ObjectCategory;
  mapping: MappingResolution;
  catalogUuid: string | null;
  mappedInCatalog: boolean;
  isNewR5: boolean;
}

const MAPPING_BADGE_INFO: Record<
  MappingResolution["status"],
  { label: string; className: string; testId?: string }
> = {
  verified_mapped: { label: "Đã ánh xạ Catalog", className: "badge-ok" },
  provisional_extension: { label: "Ánh xạ dự kiến", className: "badge-info" },
  r5_unmapped: { label: "Chưa ánh xạ Catalog", className: "badge-warn", testId: "unmapped-r5-badge" },
  archived: { label: "Đã lưu trữ", className: "badge-neutral" },
  unmapped: { label: "Chưa ánh xạ", className: "badge-neutral" },
};

export function ViewerPage({ search, onNavigate }: ViewerPageProps) {
  const { pushToast } = useToast();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const isR5 = params.get("revision") === "r5";
  const webglParam = params.get("webgl");

  const [selectedId, setSelectedId] = useState<string | null>(() => params.get("obj") || null);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [chairMessage, setChairMessage] = useState("");
  const [rendererReady, setRendererReady] = useState(false);
  const [renderCalls, setRenderCalls] = useState(0);
  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => isWebGL2Supported());

  const [objQuery, setObjQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ObjectCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "available" | "maintenance" | "offline">("all");
  const [mappingFilter, setMappingFilter] = useState<"all" | "mapped" | "unmapped">("all");

  const [showLeftPane, setShowLeftPane] = useState(true);
  const [showRightPane, setShowRightPane] = useState(true);
  const [rightTab, setRightTab] = useState<"info" | "session" | "qa">("info");
  const [mobilePane, setMobilePane] = useState<"list" | "inspector">("inspector");

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [xrInfoOpen, setXrInfoOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [viewedObjects, setViewedObjects] = useState<P507ViewedObjectEntry[]>([]);
  const [visitorCaps, setVisitorCaps] = useState<P507SessionCapabilities>({
    status: "checking",
    apiEnabled: false,
    scope: null,
    p507SessionSupported: false,
    feedbackSupported: false,
    sessionBlockedReason: DEFAULT_SESSION_BLOCKED_REASON,
    feedbackBlockedReason: DEFAULT_FEEDBACK_BLOCKED_REASON,
  });

  const stageRef = useRef<HTMLDivElement>(null);
  const helpModalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(helpOpen, helpModalRef, () => setHelpOpen(false));

  const clearSelection = useCallback(() => {
    setSelectedId(null);
  }, []);

  const runtime = useP507Runtime({ isR5, onClearSelection: clearSelection });
  const twin = useP507DigitalTwin();
  const visitor = useVisitor();

  useEffect(() => {
    const controller = new AbortController();
    probeP507VisitorCapabilities(controller.signal).then((caps) => {
      if (!controller.signal.aborted) setVisitorCaps(caps);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    setRenderCalls(0);
    setBlockedReason(null);
    setChairMessage("");
    setRendererReady(false);
    setMappingFilter("all");
  }, [isR5]);

  useEffect(() => {
    setChairMessage("");
  }, [selectedId]);

  useEffect(() => {
    const qObj = params.get("obj");
    setSelectedId(qObj || null);
  }, [params]);

  useEffect(() => {
    setWebglAvailable(isWebGL2Supported());
    if (webglParam === "off") {
      setRenderCalls(0);
    }
  }, [webglParam]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const { resolveMapping, objectsByLogicalId } = twin;
  const allEntries = useMemo<ViewerObjectEntry[]>(() => {
    const idSource = runtime.ids
      ? Array.from(runtime.ids)
      : Object.keys(R4_LOGICAL_TO_UUID);
    return idSource.sort().map((logicalId) => {
      const mapping = resolveMapping(logicalId);
      const apiObj = mapping.catalogObject ?? objectsByLogicalId.get(logicalId);
      return {
        logicalId,
        label: apiObj?.metadata.label?.trim() || describeLogicalId(logicalId),
        category: categorizeLogicalId(logicalId),
        mapping,
        catalogUuid: mapping.catalogUuid,
        mappedInCatalog: mapping.catalogUuid !== null && mapping.status !== "archived",
        isNewR5: isNewR5UnmappedId(logicalId),
      };
    });
  }, [runtime.ids, resolveMapping, objectsByLogicalId]);

  const filteredEntries = useMemo(() => {
    const q = objQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (catFilter !== "all" && entry.category !== catFilter) return false;
      if (mappingFilter === "mapped" && !entry.mappedInCatalog) return false;
      if (mappingFilter === "unmapped" && entry.mappedInCatalog) return false;
      if (statusFilter !== "all") {
        const states = twin.statesByLogicalId.get(entry.logicalId) ?? [];
        const eq = states.find((s) => s.state_type === "equipment_status");
        if (eq?.value.status !== statusFilter) return false;
      }
      if (!q) return true;
      return (
        entry.logicalId.toLowerCase().includes(q) ||
        entry.label.toLowerCase().includes(q)
      );
    });
  }, [allEntries, objQuery, catFilter, mappingFilter, statusFilter, twin.statesByLogicalId]);

  const selectLogicalId = useCallback(
    (id: string | null, fromScene = false) => {
      setSelectedId(id);
      const nextParams = new URLSearchParams(search);
      if (id) nextParams.set("obj", id);
      else nextParams.delete("obj");
      const query = nextParams.toString();
      navigateTo(`/visit/p507${query ? `?${query}` : ""}`, { replace: true });
      if (fromScene && window.innerWidth <= 900) {
        setMobilePane("inspector");
      }
    },
    [search],
  );

  const selectedEntry = allEntries.find((e) => e.logicalId === selectedId) ?? null;
  const invalidSelectionId =
    selectedId && runtime.ids && !selectedEntry ? selectedId : null;
  const selectedManifestDetail = selectedId ? runtime.details.get(selectedId) : undefined;
  const selectedTwinStates = selectedId ? twin.statesByLogicalId.get(selectedId) ?? [] : [];
  const selectedEquipState = selectedTwinStates.find((s) => s.state_type === "equipment_status");
  const selectedExhibitState = selectedTwinStates.find((s) => s.state_type === "exhibit_info");
  const selectedCatalogObj = selectedId ? twin.objectsByLogicalId.get(selectedId) : undefined;

  const selectedLogical = selectedEntry?.logicalId ?? null;
  const selectedLabel = selectedEntry?.label ?? null;

  useEffect(() => {
    if (!selectedLogical || !selectedLabel) return;
    setViewedObjects((prev) => {
      const existing = prev.find((item) => item.logicalId === selectedLogical);
      if (existing) {
        return prev.map((item) =>
          item.logicalId === selectedLogical
            ? { ...item, viewCount: item.viewCount + 1 }
            : item,
        );
      }
      return [
        {
          logicalId: selectedLogical,
          label: selectedLabel,
          firstViewedAt: new Date().toISOString(),
          viewCount: 1,
        },
        ...prev,
      ];
    });
  }, [selectedLogical, selectedLabel]);

  const scheduleVal = twin.roomSchedule?.value as
    | { status?: string; activity?: string }
    | undefined;

  const wsStale =
    twin.connectionStatus !== "connected" &&
    twin.connectionStatus !== "offline-only" &&
    twin.connectionStatus !== "unseeded";

  const xrDisabled =
    !rendererReady ||
    runtime.xr.contextLost ||
    runtime.xr.status === "requesting" ||
    Boolean(runtime.xr.active);

  const chairState = selectedId ? runtime.chairRoom?.state(selectedId) : undefined;

  const buildRevisionHref = (rev: "r4" | "r5") => {
    const next = new URLSearchParams(search);
    if (rev === "r5") {
      next.set("revision", "r5");
    } else {
      next.delete("revision");
      const currentObj = next.get("obj");
      if (currentObj && !frozenR4Ids.has(currentObj)) {
        next.delete("obj");
      }
    }
    const q = next.toString();
    return `/visit/p507${q ? `?${q}` : ""}`;
  };

  async function toggleFullscreen() {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      pushToast("Trình duyệt không hỗ trợ bật toàn màn hình trong ngữ cảnh hiện tại.", "warn");
    }
  }

  function handleTabListKeyDown<T extends string>(
    e: ReactKeyboardEvent<HTMLDivElement>,
    tabs: readonly T[],
    current: T,
    onSelect: (t: T) => void,
  ) {
    const idx = tabs.indexOf(current);
    if (idx === -1) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    onSelect(tabs[nextIdx]);
    const tabButtons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabButtons[nextIdx]?.focus();
  }

  const showWebglFallback = !webglAvailable || webglParam === "off" || runtime.xr.contextLost;

  return (
    <main className="viewer-shell">
      <div className="viewer-topbar">
        <div className="viewer-topbar-group">
          <a
            href="/spaces"
            className="btn btn-secondary btn-sm"
            onClick={(e) => onNavigate(e, "/spaces")}
          >
            ← Không gian
          </a>

          <div className="filter-tabs" role="group" aria-label="Phiên bản mô hình P507">
            <a
              href={buildRevisionHref("r4")}
              className="filter-tab"
              aria-current={!isR5 ? "page" : undefined}
              style={{
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
                background: !isR5 ? "var(--bg-surface)" : "transparent",
                color: !isR5 ? "var(--ink-primary)" : "var(--ink-secondary)",
                boxShadow: !isR5 ? "var(--shadow-sm)" : "none",
              }}
              onClick={(e) => onNavigate(e, buildRevisionHref("r4"))}
            >
              R4 Gốc (121 ID)
            </a>
            <a
              href={buildRevisionHref("r5")}
              className="filter-tab"
              aria-current={isR5 ? "page" : undefined}
              style={{
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
                background: isR5 ? "var(--bg-surface)" : "transparent",
                color: isR5 ? "var(--ink-primary)" : "var(--ink-secondary)",
                boxShadow: isR5 ? "var(--shadow-sm)" : "none",
              }}
              onClick={(e) => onNavigate(e, buildRevisionHref("r5"))}
            >
              R5 Compact (150 ID)
            </a>
          </div>

          <SyncStatusBadge status={twin.connectionStatus} />
        </div>

        <div className="viewer-topbar-group">
          <button
            type="button"
            className="btn btn-ghost btn-sm desktop-only-btn"
            aria-pressed={!showLeftPane}
            onClick={() => setShowLeftPane((v) => !v)}
          >
            {showLeftPane ? <PanelLeftClose size={15} aria-hidden="true" /> : <PanelLeftOpen size={15} aria-hidden="true" />}
            <span>{showLeftPane ? "Ẩn danh mục" : "Hiện danh mục"}</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm desktop-only-btn"
            aria-pressed={!showRightPane}
            onClick={() => setShowRightPane((v) => !v)}
          >
            {showRightPane ? <PanelRightClose size={15} aria-hidden="true" /> : <PanelRightOpen size={15} aria-hidden="true" />}
            <span>{showRightPane ? "Ẩn thông tin" : "Hiện thông tin"}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setHelpOpen(true)}
          >
            <HelpCircle size={15} aria-hidden="true" />
            <span>Hướng dẫn</span>
          </button>
        </div>
      </div>

      {(twin.connectionStatus === "stale" ||
        twin.connectionStatus === "reconnecting" ||
        twin.connectionStatus === "resync_required" ||
        twin.connectionStatus === "error") && (
        <div
          className={`notice-bar ${twin.connectionStatus === "error" ? "danger" : ""}`}
          role="status"
          data-testid="ws-stale-banner"
          style={{
            borderRadius: 0,
            borderLeft: "none",
            borderRight: "none",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", flex: "1 1 280px" }}>
            <WifiOff size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Trạng thái đồng bộ Digital Twin: {twin.connectionStatus.toUpperCase()}</strong>
              {twin.replica ? (
                <span> — Đang giữ snapshot sequence #{twin.replica.sequence}; dữ liệu có thể chưa cập nhật.</span>
              ) : (
                <span> — {twin.errorMessage || "Đang thử kết nối lại với /ws/v1/state."}</span>
              )}
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={twin.reload}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>Thử đồng bộ lại</span>
          </button>
        </div>
      )}

      <div
        className="viewer-grid"
        data-left-open={showLeftPane}
        data-right-open={showRightPane}
      >
        {showLeftPane && (
          <aside
            className="viewer-sidebar-left"
            aria-label="Danh mục đối tượng P507"
            data-mobile-hidden={mobilePane !== "list"}
          >
            <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border-hairline)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: "0.9rem" }}>Đối tượng P507 ({filteredEntries.length})</strong>
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                  {runtime.revision} · {allEntries.length} ID
                </span>
              </div>

              <div style={{ position: "relative" }}>
                <Search
                  size={15}
                  aria-hidden="true"
                  style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                />
                <label htmlFor="object-search-input" className="sr-only">
                  Tìm kiếm đối tượng theo tên hoặc Logical ID
                </label>
                <input
                  id="object-search-input"
                  type="search"
                  className="input"
                  style={{ minHeight: "38px", paddingLeft: "32px", fontSize: "0.86rem" }}
                  placeholder="Tìm tên, Logical ID…"
                  value={objQuery}
                  onChange={(e) => setObjQuery(e.target.value)}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: "6px" }}>
                <select
                  aria-label="Lọc theo nhóm đối tượng"
                  className="select"
                  style={{ minWidth: 0, minHeight: "36px", padding: "4px 6px", fontSize: "0.78rem" }}
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value as "all" | ObjectCategory)}
                >
                  {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Lọc theo trạng thái thiết bị"
                  className="select"
                  style={{ minWidth: 0, minHeight: "36px", padding: "4px 6px", fontSize: "0.78rem" }}
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | "available" | "maintenance" | "offline")
                  }
                >
                  <option value="all">Trạng thái</option>
                  <option value="available">Sẵn sàng</option>
                  <option value="maintenance">Bảo trì</option>
                  <option value="offline">Ngoại tuyến</option>
                </select>
              </div>

              {isR5 && (
                <select
                  aria-label="Lọc theo ánh xạ Catalog"
                  className="select"
                  style={{ minHeight: "36px", padding: "4px 8px", fontSize: "0.82rem" }}
                  value={mappingFilter}
                  onChange={(e) => setMappingFilter(e.target.value as "all" | "mapped" | "unmapped")}
                >
                  <option value="all">Tất cả ID (121 đã ánh xạ + 29 mới R5)</option>
                  <option value="mapped">Đã ánh xạ Catalog (121)</option>
                  <option value="unmapped">R5 chưa ánh xạ Catalog (29)</option>
                </select>
              )}
            </div>

            <div className="pane-scroll">
              {filteredEntries.length === 0 ? (
                <div style={{ textAlign: "center", padding: "24px 8px" }}>
                  <p style={{ fontSize: "0.86rem" }}>Không có đối tượng khớp bộ lọc.</p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: "10px" }}
                    onClick={() => {
                      setObjQuery("");
                      setCatFilter("all");
                      setStatusFilter("all");
                      setMappingFilter("all");
                    }}
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                <div className="object-picker-list" role="group" aria-label="Danh sách đối tượng phòng P507">
                  {filteredEntries.map((entry) => {
                    const states = twin.statesByLogicalId.get(entry.logicalId) ?? [];
                    const eq = states.find((s) => s.state_type === "equipment_status");
                    const isSelected = selectedId === entry.logicalId;
                    return (
                      <button
                        key={entry.logicalId}
                        type="button"
                        className="object-picker-btn"
                        data-object-logical-id={entry.logicalId}
                        aria-pressed={isSelected}
                        onClick={() => {
                          selectLogicalId(entry.logicalId, false);
                          if (window.innerWidth <= 900) setMobilePane("inspector");
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "6px" }}>
                          <span style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--ink-primary)", lineHeight: 1.3 }}>
                            {entry.label}
                          </span>
                          {entry.mapping.status === "r5_unmapped" ? (
                            <span className="badge badge-warn" style={{ fontSize: "0.66rem", padding: "1px 6px", flexShrink: 0 }}>
                              R5 mới
                            </span>
                          ) : entry.mapping.status === "archived" ? (
                            <span className="badge badge-neutral" style={{ fontSize: "0.66rem", padding: "1px 6px", flexShrink: 0 }}>
                              Lưu trữ
                            </span>
                          ) : eq ? (
                            <span
                              className={`badge ${
                                eq.value.status === "available"
                                  ? "badge-ok"
                                  : eq.value.status === "maintenance"
                                    ? "badge-warn"
                                    : "badge-danger"
                              }`}
                              style={{ fontSize: "0.68rem", padding: "1px 6px", flexShrink: 0 }}
                            >
                              {eq.value.status}
                            </span>
                          ) : null}
                        </div>
                        <span className="mono" style={{ fontSize: "0.71rem", color: "var(--ink-muted)" }}>
                          {entry.logicalId}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        )}

        <section
          className="viewer-stage"
          ref={stageRef}
          aria-label="Không gian 3D P507"
          data-scene-rendered={renderCalls > 0 ? "true" : "false"}
          data-render-calls={renderCalls}
        >
          <div className="stage-hud-top">
            {runtime.asset ? (
              <div
                className="stage-pill"
                data-testid="asset-status"
                data-result="E0_SCENE_PASS"
                data-sha={runtime.asset.hash}
              >
                <Compass size={14} aria-hidden="true" />
                <span>
                  P507 · {runtime.revision} · {runtime.dimensionsLabel} m
                </span>
              </div>
            ) : (
              <div className="stage-pill">
                <Compass size={14} aria-hidden="true" />
                <span>
                  P507 · {runtime.revision} · {runtime.dimensionsLabel} m
                </span>
              </div>
            )}

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {selectedId && (
                <div className="stage-pill mono" data-testid="hud-selected-object">
                  {selectedId}
                </div>
              )}
              {blockedReason && (
                <div className="stage-pill" role="status" data-testid="collision" style={{ borderColor: "#fbbf24" }}>
                  Giới hạn tuyến: {blockedReason}
                </div>
              )}
            </div>
          </div>

          {runtime.assetError ? (
            <div
              data-testid="asset-status"
              data-result={runtime.assetError}
              role="alert"
              style={{
                height: "100%",
                display: "grid",
                placeItems: "center",
                padding: "24px",
                color: "#f1f5f3",
                textAlign: "center",
              }}
            >
              <div style={{ maxWidth: "460px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
                <AlertTriangle size={34} color="#fbbf24" aria-hidden="true" />
                <h2 style={{ color: "#ffffff" }}>
                  Không tải được gói 3D {runtime.revision} ({runtime.assetError})
                </h2>
                <p style={{ color: "#cbd5e1", fontSize: "0.9rem" }}>
                  Kiểm tra tệp asset đã chuẩn bị ở `.local/` và chạy lại bước kiểm chứng SHA-256.
                  Bạn vẫn có thể tra cứu toàn bộ danh mục đối tượng ở bảng bên cạnh.
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={runtime.retryAsset}>
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Thử tải {runtime.revision} lại</span>
                  </button>
                  {isR5 && (
                    <a
                      href={buildRevisionHref("r4")}
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => onNavigate(e, buildRevisionHref("r4"))}
                    >
                      Chuyển sang R4 Gốc
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : showWebglFallback ? (
            <div
              data-testid="webgl-fallback"
              style={{
                height: "100%",
                display: "grid",
                placeItems: "center",
                padding: "24px",
                color: "#f1f5f3",
                textAlign: "center",
              }}
            >
              <div style={{ maxWidth: "460px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
                <AlertTriangle size={34} color="#fbbf24" aria-hidden="true" />
                <h2 style={{ color: "#ffffff" }}>
                  {runtime.xr.contextLost ? "Mất ngữ cảnh đồ họa WebGL" : "WebGL2 không khả dụng"}
                </h2>
                <p style={{ color: "#cbd5e1", fontSize: "0.9rem" }}>
                  Không thể khởi tạo khung dựng 3D. Bạn vẫn có thể chọn đối tượng từ danh sách để
                  xem thông tin Digital Twin.
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setWebglAvailable(isWebGL2Supported());
                      runtime.xr.restoredContext();
                      setRenderCalls(0);
                    }}
                  >
                    Thử khởi tạo lại WebGL
                  </button>
                  {webglParam === "off" && (
                    <a
                      href="/visit/p507"
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => onNavigate(e, "/visit/p507")}
                    >
                      Bật lại WebGL
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : runtime.asset && runtime.ids && runtime.xr.store ? (
            <P507Canvas
              runtime={runtime}
              selectedId={selectedId}
              onSelect={(id) => selectLogicalId(id, true)}
              onBlocked={setBlockedReason}
              onFirstRender={(calls) => setRenderCalls(calls)}
              onAttachRenderer={setRendererReady}
            />
          ) : (
            <div
              role="status"
              style={{
                height: "100%",
                display: "grid",
                placeItems: "center",
                padding: "24px",
                color: "#f1f5f3",
              }}
            >
              <span>Đang kiểm tra hash SHA-256 và nạp mô hình {runtime.revision}…</span>
            </div>
          )}

          <div className="stage-hud-bottom" role="toolbar" aria-label="Điều khiển góc nhìn và WebXR">
            {(
              [
                ["forward", "Tiến"],
                ["back", "Lùi"],
                ["turn-left", "Xoay trái"],
                ["turn-right", "Xoay phải"],
              ] as const
            ).map(([action, label]) => (
              <button
                key={action}
                type="button"
                className="hud-btn"
                disabled={xrDisabled}
                onClick={() => runtime.controlsRef.current?.(action)}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              className="hud-btn"
              disabled={xrDisabled}
              onClick={() => runtime.controlsRef.current?.("reset")}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Đặt lại</span>
            </button>

            <button type="button" className="hud-btn" onClick={toggleFullscreen}>
              {isFullscreen ? <Minimize size={14} aria-hidden="true" /> : <Expand size={14} aria-hidden="true" />}
              <span>{isFullscreen ? "Thoát rộng" : "Toàn màn hình"}</span>
            </button>

            {xrModes.map((mode, idx) => {
              const support = runtime.xr.support[idx];
              const isVr = mode === "immersive-vr";
              return (
                <button
                  key={mode}
                  type="button"
                  className="hud-btn"
                  data-testid={`xr-enter-${mode}`}
                  data-support={support}
                  disabled={
                    xrDisabled ||
                    Boolean(runtime.chairRoom?.seat || runtime.chairRoom?.moving) ||
                    support !== "supported"
                  }
                  title={XR_SUPPORT_LABELS[support]}
                  onClick={() => runtime.xr.enter(mode)}
                >
                  {isVr ? <Glasses size={14} aria-hidden="true" /> : <Smartphone size={14} aria-hidden="true" />}
                  <span>{isVr ? "Vào VR" : "Vào AR"}</span>
                </button>
              );
            })}

            {runtime.xr.active && (
              <button type="button" className="hud-btn" onClick={runtime.xr.exit}>
                Thoát XR
              </button>
            )}

            <button
              type="button"
              className="hud-btn"
              aria-label="Xem trạng thái WebXR AR và VR"
              aria-expanded={xrInfoOpen}
              onClick={() => setXrInfoOpen((prev) => !prev)}
            >
              <Info size={14} aria-hidden="true" />
            </button>
          </div>

          {xrInfoOpen && (
            <div
              role="status"
              data-testid="xr-status-popover"
              style={{
                position: "absolute",
                bottom: "64px",
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 8,
                width: "min(440px, calc(100% - 24px))",
                background: "var(--bg-surface)",
                color: "var(--ink-primary)",
                border: "1px solid var(--border-strong)",
                borderRadius: "var(--radius-sm)",
                padding: "12px 14px",
                boxShadow: "var(--shadow-lg)",
                fontSize: "0.84rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <strong>Trạng thái WebXR Runtime ({runtime.revision})</strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  style={{ minWidth: 30, width: 30, minHeight: 30 }}
                  aria-label="Đóng thông tin WebXR"
                  onClick={() => setXrInfoOpen(false)}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              <p style={{ fontSize: "0.82rem", marginBottom: "6px" }} data-testid="xr-status" data-status={runtime.xr.status}>
                {XR_STATUS_LABELS[runtime.xr.status]}
              </p>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                <li>VR (`immersive-vr`): {XR_SUPPORT_LABELS[runtime.xr.support[0]]}</li>
                <li>AR (`immersive-ar`): {XR_SUPPORT_LABELS[runtime.xr.support[1]]}</li>
              </ul>
            </div>
          )}
        </section>

        <div
          className="mobile-viewer-tabs"
          role="tablist"
          aria-label="Chuyển bảng điều khiển di động"
          onKeyDown={(e) => handleTabListKeyDown(e, ["list", "inspector"] as const, mobilePane, setMobilePane)}
        >
          <button
            id="mob-tab-list"
            type="button"
            className="panel-tab"
            role="tab"
            tabIndex={mobilePane === "list" ? 0 : -1}
            aria-selected={mobilePane === "list"}
            onClick={() => setMobilePane("list")}
          >
            Danh sách ({filteredEntries.length})
          </button>
          <button
            id="mob-tab-inspector"
            type="button"
            className="panel-tab"
            role="tab"
            tabIndex={mobilePane === "inspector" ? 0 : -1}
            aria-selected={mobilePane === "inspector"}
            onClick={() => setMobilePane("inspector")}
          >
            Thông tin &amp; Phiên
          </button>
        </div>

        {showRightPane && (
          <aside
            className="viewer-sidebar-right"
            aria-label="Bảng thông tin Digital Twin và phiên tham quan"
            data-mobile-hidden={mobilePane !== "inspector"}
          >
            <div
              className="panel-tabs"
              role="tablist"
              aria-label="Chế độ bảng thông tin"
              onKeyDown={(e) => handleTabListKeyDown(e, ["info", "session", "qa"] as const, rightTab, setRightTab)}
            >
              <button
                id="tab-btn-info"
                type="button"
                className="panel-tab"
                role="tab"
                tabIndex={rightTab === "info" ? 0 : -1}
                aria-selected={rightTab === "info"}
                aria-controls="tabpanel-info"
                onClick={() => setRightTab("info")}
              >
                Thông tin
              </button>
              <button
                id="tab-btn-session"
                type="button"
                className="panel-tab"
                role="tab"
                tabIndex={rightTab === "session" ? 0 : -1}
                aria-selected={rightTab === "session"}
                aria-controls="tabpanel-session"
                onClick={() => setRightTab("session")}
              >
                Phiên
              </button>
              <button
                id="tab-btn-qa"
                type="button"
                className="panel-tab"
                role="tab"
                tabIndex={rightTab === "qa" ? 0 : -1}
                aria-selected={rightTab === "qa"}
                aria-controls="tabpanel-qa"
                onClick={() => setRightTab("qa")}
              >
                Hỏi &amp; Phản hồi
              </button>
            </div>

            <div className="pane-scroll">
              {rightTab === "info" && (
                <div
                  id="tabpanel-info"
                  role="tabpanel"
                  aria-labelledby="tab-btn-info"
                  data-testid="digital-twin-panel"
                  style={{ display: "flex", flexDirection: "column", gap: "14px" }}
                >
                  <section className="panel-subtle" style={{ padding: "12px" }} aria-label="Lịch phòng P507">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "4px", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "0.84rem" }}>Lịch phòng P507</strong>
                      <RoomScheduleBadge status={scheduleVal?.status} />
                    </div>
                    <p style={{ fontSize: "0.84rem", color: "var(--ink-primary)" }} data-testid="viewer-room-activity">
                      {scheduleVal?.activity ??
                        (twin.phase === "ready"
                          ? "Chưa có bản ghi lịch phòng công khai từ API (dữ liệu nội bộ Admin không tự công bố)."
                          : twin.phase === "unseeded"
                            ? "Backend đang chạy nhưng chưa seed dữ liệu P507."
                            : "Chưa kết nối Catalog/State API (chế độ xem 3D cục bộ).")}
                    </p>
                    {twin.roomSchedule && (
                      <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)", marginTop: "6px" }}>
                        v{twin.roomSchedule.version} · {twin.roomSchedule.source_kind} ·{" "}
                        {formatObservationAgeVi(
                          twin.roomSchedule.source_observed_at,
                          nowMs,
                          twin.roomSchedule.committed_at,
                        )}
                        {wsStale && " · STALE"}
                      </div>
                    )}
                  </section>

                  {invalidSelectionId ? (
                    <div className="notice-bar" role="status" data-testid="invalid-object-notice" style={{ flexDirection: "column", gap: "8px" }}>
                      <div>
                        <strong>Không tìm thấy đối tượng <code>{invalidSelectionId}</code></strong>{" "}
                        trong phiên bản mô hình {runtime.revision}. Có thể ID không hợp lệ hoặc chỉ tồn tại ở phiên bản khác.
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ alignSelf: "flex-start" }}
                        onClick={() => selectLogicalId(null)}
                      >
                        Xóa lựa chọn
                      </button>
                    </div>
                  ) : !selectedEntry ? (
                    <div className="panel-subtle" style={{ padding: "14px", fontSize: "0.86rem" }}>
                      <p>
                        Chọn một đối tượng trên cảnh 3D (nhấp chuột hoặc nhấn Enter tại tâm ngắm)
                        hoặc chọn từ danh sách để xem thông tin Digital Twin.
                      </p>
                      <p style={{ marginTop: "8px", fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                        Hồ sơ chưa bố trí trong R4/R5: {UNPLACED_R4_IDS.join(", ")} (UNPLACED).
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "6px" }}>
                          <span
                            className={`badge ${MAPPING_BADGE_INFO[selectedEntry.mapping.status].className}`}
                            data-testid={MAPPING_BADGE_INFO[selectedEntry.mapping.status].testId ?? "inspector-mapping-badge"}
                          >
                            {MAPPING_BADGE_INFO[selectedEntry.mapping.status].label}
                          </span>
                          <span className="badge badge-info">
                            {selectedEntry.isNewR5 ? "R5 Proposal" : "Provisional · Synthetic"}
                          </span>
                          {wsStale && <span className="badge badge-warn">STALE</span>}
                        </div>

                        <h2 style={{ fontSize: "1.12rem" }} data-testid="inspector-object-name">
                          {selectedEntry.label}
                        </h2>
                        <p className="mono" style={{ fontSize: "0.76rem", color: "var(--ink-muted)", marginTop: "4px" }} data-testid="inspector-logical-id">
                          {selectedEntry.logicalId}
                        </p>
                      </div>

                      {selectedEntry.mapping.status === "r5_unmapped" && (
                        <div className="notice-bar" role="status" data-testid="unmapped-r5-notice">
                          <Layers size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                          <div style={{ fontSize: "0.82rem" }}>
                            <strong>Đối tượng mới của đề xuất R5 (chưa ánh xạ Catalog):</strong>{" "}
                            ID <code>{selectedEntry.logicalId}</code> chưa có UUID trong mapping{" "}
                            <code>{twin.reconciledCatalog?.revision ?? selectedEntry.mapping.revision}</code> và
                            chưa có trạng thái máy chủ.
                          </div>
                        </div>
                      )}

                      {selectedEntry.mapping.status === "provisional_extension" && (
                        <div className="notice-bar info" role="status" data-testid="provisional-mapping-notice">
                          <Layers size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                          <div style={{ fontSize: "0.82rem" }}>
                            <strong>Mapping dự kiến ({selectedEntry.mapping.revision}):</strong>{" "}
                            Đã nhận diện UUID mở rộng từ Catalog công khai, đang chờ hợp đồng R5 chính thức.
                          </div>
                        </div>
                      )}

                      {selectedEntry.mapping.status === "archived" && (
                        <div className="notice-bar" role="status" data-testid="archived-mapping-notice">
                          <div style={{ fontSize: "0.82rem" }}>
                            <strong>Đối tượng đã lưu trữ:</strong> Hồ sơ được giữ lại để đối chiếu lịch sử và không còn trạng thái hoạt động mới.
                          </div>
                        </div>
                      )}

                      {runtime.chairRoom && chairState && (
                        <div
                          className="panel-subtle"
                          style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "8px" }}
                          data-testid="chair-actions"
                          data-state={chairState}
                          data-moving={runtime.chairRoom.moving === selectedEntry.logicalId}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <strong style={{ fontSize: "0.84rem" }}>Tương tác ghế R5</strong>
                            <span className="badge badge-neutral">
                              {runtime.chairRoom.moving === selectedEntry.logicalId
                                ? "Đang di chuyển"
                                : { stored: "Đã cất", "pulled-out": "Đã kéo ra", occupied: "Đang ngồi" }[chairState]}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {runtime.chairRoom.actions(selectedEntry.logicalId, "web").map((action) => (
                              <button
                                key={action}
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={xrDisabled || Boolean(runtime.chairRoom?.moving)}
                                onClick={() => {
                                  const res = runtime.chairCommandRef.current?.(selectedEntry.logicalId, action);
                                  setChairMessage(res ?? "");
                                }}
                              >
                                {chairActionLabels[action]}
                              </button>
                            ))}
                          </div>
                          {chairMessage && (
                            <p role="status" style={{ fontSize: "0.8rem", color: "var(--status-warn-fg)" }}>
                              {chairMessage}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="panel-subtle" style={{ padding: "10px 12px" }} data-testid="inspector-equipment-status">
                        <div style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--ink-muted)", marginBottom: "6px" }}>
                          Tình trạng thiết bị (Công khai)
                        </div>
                        {selectedEntry.mapping.status === "r5_unmapped" || selectedEntry.mapping.status === "unmapped" ? (
                          <span style={{ fontSize: "0.83rem", color: "var(--ink-muted)" }}>
                            Chưa khả dụng (chưa ánh xạ Catalog UUID).
                          </span>
                        ) : selectedEquipState ? (
                          <>
                            <EquipmentStatusBadge status={selectedEquipState.value.status} />
                            <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)", marginTop: "6px" }}>
                              v{selectedEquipState.version} · {selectedEquipState.source_kind} ·{" "}
                              {formatObservationAgeVi(
                                selectedEquipState.source_observed_at,
                                nowMs,
                                selectedEquipState.committed_at,
                              )}
                            </div>
                          </>
                        ) : (
                          <span style={{ fontSize: "0.83rem", color: "var(--ink-muted)" }}>
                            Chưa có trạng thái công khai từ máy chủ (kênh nội bộ Admin tách riêng).
                          </span>
                        )}
                      </div>

                      <div className="panel-subtle" style={{ padding: "10px 12px" }} data-testid="inspector-exhibit-info">
                        <div style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--ink-muted)", marginBottom: "4px" }}>
                          Thông tin trưng bày (Công khai)
                        </div>
                        {selectedExhibitState ? (
                          <>
                            <strong style={{ fontSize: "0.88rem", display: "block" }}>
                              {selectedExhibitState.value.title}
                            </strong>
                            <p style={{ fontSize: "0.84rem", marginTop: "4px" }}>
                              {selectedExhibitState.value.text}
                            </p>
                            <div style={{ fontSize: "0.75rem", color: "var(--ink-muted)", marginTop: "6px" }}>
                              v{selectedExhibitState.version} · {selectedExhibitState.source_kind} · Ghi nhận{" "}
                              {formatTimestampVi(selectedExhibitState.committed_at)}
                            </div>
                          </>
                        ) : (
                          <span style={{ fontSize: "0.84rem", color: "var(--ink-muted)" }}>
                            {selectedEntry.mapping.status === "r5_unmapped" || selectedEntry.mapping.status === "unmapped"
                              ? "Chưa khả dụng (chưa ánh xạ Catalog UUID)."
                              : "Chưa có bản ghi thông tin trưng bày công khai."}
                          </span>
                        )}
                      </div>

                      <details style={{ borderTop: "1px solid var(--border-hairline)", paddingTop: "10px" }}>
                        <summary style={{ cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, color: "var(--ink-secondary)" }}>
                          Định danh kỹ thuật &amp; nguồn dữ liệu
                        </summary>
                        <dl className="kv-list" style={{ marginTop: "8px" }}>
                          <div className="kv-item">
                            <dt>Mã phòng &amp; phiên bản mapping</dt>
                            <dd className="mono" style={{ fontSize: "0.76rem" }}>
                              {P507_ROOM_CODE} · {selectedEntry.mapping.revision}
                            </dd>
                          </div>
                          <div className="kv-item">
                            <dt>Catalog UUID</dt>
                            <dd className="mono" style={{ fontSize: "0.76rem" }}>
                              {selectedEntry.catalogUuid ?? "Chưa ánh xạ (R5 proposal)"}
                            </dd>
                          </div>
                          <div className="kv-item">
                            <dt>Phiên bản hình học &amp; E0</dt>
                            <dd>
                              {runtime.revision} · {frozenR4Ids.has(selectedEntry.logicalId) ? "Thuộc tập 121 ID R4" : "Mới bổ sung ở R5"}
                              {runtime.asset && (
                                <span className="mono" style={{ display: "block", fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                                  E0 PASS ({runtime.asset.geometry.placedIDs} IDs) · SHA {runtime.asset.hash.slice(0, 12)}…
                                </span>
                              )}
                            </dd>
                          </div>
                          {selectedManifestDetail && (
                            <>
                              <div className="kv-item">
                                <dt>Thông tin hình học mô hình (không phải trạng thái thiết bị)</dt>
                                <dd>{selectedManifestDetail.kind} · {selectedManifestDetail.status}</dd>
                              </div>
                              <div className="kv-item">
                                <dt>Nguồn vị trí mô hình</dt>
                                <dd>{selectedManifestDetail.source} · {selectedManifestDetail.position}</dd>
                              </div>
                            </>
                          )}
                          {selectedCatalogObj && (
                            <div className="kv-item">
                              <dt>Cập nhật Catalog</dt>
                              <dd className="tabular">{formatTimestampVi(selectedCatalogObj.updated_at)}</dd>
                            </div>
                          )}
                        </dl>
                      </details>
                    </div>
                  )}
                </div>
              )}

              {rightTab === "session" && (
                <VisitorSessionPanel
                  capabilities={visitorCaps}
                  viewedObjects={viewedObjects}
                  legacySession={visitor.session}
                  legacyAvailable={visitor.available}
                  legacySuspended={visitor.suspended}
                  legacyMessage={visitor.message}
                  onRetryLegacy={() => visitor.actions?.retry()}
                />
              )}

              {rightTab === "qa" && (
                <VisitorFeedbackPanel
                  capabilities={visitorCaps}
                  selectedLogicalId={selectedEntry?.logicalId ?? null}
                  selectedLabel={selectedEntry?.label ?? null}
                />
              )}
            </div>
          </aside>
        )}
      </div>

      {helpOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false);
          }}
        >
          <div
            ref={helpModalRef}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
          >
            <div className="modal-header">
              <h2 id="help-modal-title">Hướng dẫn thao tác P507 Web3D &amp; WebXR</h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                aria-label="Đóng hướng dẫn"
                onClick={() => setHelpOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "0.9rem" }}>
              <li><strong>Nhìn quanh:</strong> Giữ chuột trái (hoặc chạm) kéo trên khung 3D; dùng phím ← → khi canvas đang được chọn.</li>
              <li><strong>Di chuyển:</strong> Nhấp vào khung 3D rồi dùng phím WASD, hoặc dùng các nút Tiến / Lùi / Xoay ở thanh công cụ phía dưới.</li>
              <li><strong>Chọn đối tượng:</strong> Nhấp trực tiếp vào vật thể 3D, nhấn <code>Enter</code> tại tâm ngắm hoặc chọn từ danh mục bên trái.</li>
              <li><strong>Tương tác ghế (R5):</strong> Chọn ghế <code>P507-CHAIR-*</code> trong phiên bản R5 để kéo ghế, ngồi thử hoặc cất ghế.</li>
              <li><strong>WebXR VR/AR:</strong> Nút <em>Vào VR</em> / <em>Vào AR</em> chỉ bật khi trình duyệt và thiết bị báo hỗ trợ ngữ cảnh an toàn.</li>
            </ul>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setHelpOpen(false)}>
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
