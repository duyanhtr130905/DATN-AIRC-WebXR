import { agentConversationKey, guide, lecturer } from "../features/agents/contract.ts";
import { lazy, Suspense } from "react";
import { agentsEnabled } from "../features/agents/flag.ts";
const AgentPanel = lazy(() => import("../features/agents/AgentPanel.tsx"));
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
  Archive,
  ArrowLeft,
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
import type { AdminViewerContext } from "../components/AdminInspectorPanel.tsx";
import {
  EquipmentStatusBadge,
  RoomScheduleBadge,
  SyncStatusBadge,
  type LiveConnectionState,
} from "../components/StatusBadge.tsx";
import { useToast } from "../components/ToastRegion.tsx";
import { ProductVisitPanel } from "../components/ProductVisitPanel.tsx";
import { ProductSubmissionsPanel, type SubmissionDraft } from "../components/ProductSubmissionsPanel.tsx";
import { VisitorFeedbackPanel } from "../components/VisitorFeedbackPanel.tsx";
import { VisitorSessionPanel } from "../components/VisitorSessionPanel.tsx";
import type { AdminViewerEntry, AdminViewerProjection } from "../features/p507/adminViewerAdapter.ts";
import type { ObjectCategory } from "../features/p507/catalogMetadata.ts";
import { normalizeObjectSearch } from "../features/rooms/objectSearch.ts";
import type { MappingResolution } from "../features/p507/mappingAdapter.ts";
import { formatObservationAgeVi, formatTimestampVi } from "../features/p507/timeFormat.ts";
import { useRoomDigitalTwin } from "../features/p507/useP507DigitalTwin.ts";
import {
  DEFAULT_FEEDBACK_BLOCKED_REASON,
  DEFAULT_SESSION_BLOCKED_REASON,
  probeP507VisitorCapabilities,
  type P507SessionCapabilities,
  type P507ViewedObjectEntry,
} from "../features/visitor/p507SessionAdapter.ts";
import { useVisitor } from "../features/visitor/useVisitor.ts";
import { useProductVisitor, type ProductInteraction } from "../features/visitor/useProductVisitor.ts";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";
import { navigateTo } from "../hooks/useRouter.ts";
import { isWebGL2Supported } from "../runtime/RendererLifecycle.tsx";
import { XR_STATUS_LABELS, XR_SUPPORT_LABELS } from "../runtime/p507/session.ts";
import type { RoomViewerAdapter, ViewerRuntime } from "../runtime/viewerAdapter.ts";
import { roomHref } from "../features/rooms/registry.ts";

export interface ViewerRouteProps {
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
  entryKey: string;
  logicalId: string | null;
  sceneLogicalId: string | null;
  label: string;
  category: ObjectCategory;
  mapping: MappingResolution;
  catalogUuid: string | null;
  archived?: boolean;
  kind?: string;
  groupName?: string;
  adminEntry?: AdminViewerEntry;
}

type ViewerStatusFilter =
  | "all"
  | "available"
  | "maintenance"
  | "offline"
  | "no_observation"
  | "unlinked"
  | "archived";

const MAPPING_BADGE_INFO: Record<
  MappingResolution["status"],
  { label: string; className: string; testId: string }
> = {
  verified_mapped: { label: "Đã ánh xạ Catalog", className: "badge-ok", testId: "inspector-mapping-badge" },
  pending_verification: { label: "Chờ kiểm chứng Catalog", className: "badge-info", testId: "pending-mapping-badge" },
  unavailable: { label: "Catalog không khả dụng", className: "badge-neutral", testId: "unavailable-mapping-badge" },
  unseeded: { label: "Catalog chưa seed", className: "badge-warn", testId: "unseeded-mapping-badge" },
  invalid_mapping: { label: "Mapping không hợp lệ", className: "badge-danger", testId: "invalid-mapping-badge" },
  unplaced: { label: "Chưa bố trí (UNPLACED)", className: "badge-neutral", testId: "unplaced-mapping-badge" },
  unmapped: { label: "Chưa ánh xạ", className: "badge-neutral", testId: "unmapped-mapping-badge" },
};

export function ViewerPage<T extends ViewerRuntime>({
  adapter, search, onNavigate, adminViewer,
}: ViewerRouteProps & { adapter: RoomViewerAdapter<T>; adminViewer?: AdminViewerContext }) {
  const { Canvas, room, name } = adapter;
  const roomSlug = room.slug;
  const isAdminViewer = Boolean(adminViewer);
  const { pushToast } = useToast();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const webglParam = import.meta.env.MODE === "guest-preview" ? null : params.get("webgl");

  const [selectedId, setSelectedId] = useState<string | null>(() => params.get("obj") || null);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [rendererReady, setRendererReady] = useState(false);
  const [renderCalls, setRenderCalls] = useState(0);
  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => isWebGL2Supported());

  const [objQuery, setObjQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ObjectCategory>("all");
  const [statusFilter, setStatusFilter] = useState<ViewerStatusFilter>("all");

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
  const listContainerRef = useRef<HTMLDivElement>(null);
  const rightToggleBtnRef = useRef<HTMLButtonElement>(null);
  useFocusTrap(helpOpen, helpModalRef, () => setHelpOpen(false));

  const clearSelection = useCallback(() => {
    setSelectedId(null);
  }, []);

  const runtime = adapter.useRuntime({ onClearSelection: clearSelection });
  const twin = useRoomDigitalTwin(adapter.catalog, !isAdminViewer);
  const visitor = useVisitor(Boolean(adapter.legacyVisitor) && !isAdminViewer);
  const productVisitor = useProductVisitor(room, !isAdminViewer);
  const guest = import.meta.env.MODE === "guest-preview";
  const sessionTab = !isAdminViewer && (!guest || productVisitor.enabled);
  const questionsTab = !isAdminViewer && (!guest || productVisitor.submissions.questions || productVisitor.submissions.feedback);
  const inspectorTabs = [
    "info",
    ...(sessionTab ? ["session" as const] : []),
    ...(questionsTab ? ["qa" as const] : []),
  ] as const;
  const submissionDraft = useRef<SubmissionDraft | null>(null);
  const xrTracking = useRef<{
    mode: "immersive-ar" | "immersive-vr";
    visitId: string;
    lifecycleId: string;
    queued: Promise<boolean>;
  } | null>(null);
  const sendProductEvent = useRef(productVisitor.record);
  const sendSelectionEvents = useRef(productVisitor.recordMany);
  useEffect(() => { sendProductEvent.current = productVisitor.record; }, [productVisitor.record]);
  useEffect(() => { sendSelectionEvents.current = productVisitor.recordMany; }, [productVisitor.recordMany]);
  const trackedVisitId = !productVisitor.proofLost && !productVisitor.deleting
    ? productVisitor.session?.room_visit?.id : undefined;
  useEffect(() => {
    const previous = xrTracking.current;
    if (previous?.mode === runtime.xr.active && previous?.visitId === trackedVisitId) return;
    xrTracking.current = null;
    const record = sendProductEvent.current;
    if (previous && previous.visitId === trackedVisitId) {
      void previous.queued.then((queued) => {
        if (queued) void record("xr_exit", { xr_mode: previous.mode, xr_lifecycle_id: previous.lifecycleId });
      });
    }
    if (runtime.xr.active && trackedVisitId) {
      const lifecycleId = crypto.randomUUID();
      xrTracking.current = {
        mode: runtime.xr.active, visitId: trackedVisitId, lifecycleId,
        queued: record("xr_enter", { xr_mode: runtime.xr.active, xr_lifecycle_id: lifecycleId }),
      };
    }
  }, [runtime.xr.active, trackedVisitId]);

  useEffect(() => {
    if (!adapter.legacyVisitor || isAdminViewer) return;
    const controller = new AbortController();
    probeP507VisitorCapabilities(controller.signal).then((caps) => {
      if (!controller.signal.aborted) setVisitorCaps(caps);
    });
    return () => controller.abort();
  }, [adapter.legacyVisitor, isAdminViewer]);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(t);
  }, []);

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

  useEffect(() => {
    if (!xrInfoOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setXrInfoOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [xrInfoOpen]);

  const adminProjection: AdminViewerProjection | null = useMemo(() => {
    if (!adminViewer) return null;
    return adminViewer.buildProjection(runtime.ids, room.roomId, adapter.unplaced);
  }, [adminViewer, runtime.ids, room.roomId, adapter.unplaced]);

  const { resolveMapping, objectsByLogicalId } = twin;
  const allEntries = useMemo<ViewerObjectEntry[]>(() => {
    if (adminProjection) {
      return adminProjection.entries.map((adminEntry) => ({
        entryKey: adminEntry.entryKey,
        logicalId: adminEntry.logicalId,
        sceneLogicalId: adminEntry.sceneLogicalId,
        label: adminEntry.label,
        category: adminEntry.category,
        mapping: {
          logicalId: adminEntry.logicalId ?? adminEntry.entryKey,
          status:
            adminEntry.mappingStatus === "unlinked"
              ? "unmapped"
              : adminEntry.mappingStatus,
          revision: room.packageRevision,
          catalogUuid: adminEntry.catalogUuid,
        },
        catalogUuid: adminEntry.catalogUuid,
        archived: adminEntry.archived,
        kind: adminEntry.kind,
        groupName: adminEntry.groupName,
        adminEntry,
      }));
    }
    const idSource = Array.from(runtime.ids);
    return idSource.sort().map((logicalId) => {
      const mapping = resolveMapping(logicalId);
      const apiObj = mapping.catalogObject ?? objectsByLogicalId.get(logicalId);
      const catalogLabel = apiObj?.metadata.label?.trim();
      return {
        entryKey: logicalId,
        logicalId,
        sceneLogicalId: logicalId,
        label: catalogLabel && catalogLabel !== logicalId ? catalogLabel : adapter.describe(logicalId),
        category: adapter.categorize(logicalId),
        mapping,
        catalogUuid: mapping.catalogUuid,
      };
    });
  }, [adminProjection, adapter, objectsByLogicalId, resolveMapping, room.packageRevision, runtime.ids]);

  const filteredEntries = useMemo(() => {
    const q = objQuery.trim().toLowerCase();
    const displayQuery = normalizeObjectSearch(q);
    const codeQuery = displayQuery.replace(/\s+/g, "-");
    return allEntries.filter((entry) => {
      if (catFilter !== "all" && entry.category !== catFilter) return false;
      if (statusFilter !== "all") {
        if (entry.adminEntry) {
          if (statusFilter === "archived") {
            if (!entry.archived) return false;
          } else if (statusFilter === "unlinked") {
            if (entry.adminEntry.mappingStatus !== "unlinked") return false;
          } else if (statusFilter === "no_observation") {
            if (entry.adminEntry.states.length > 0) return false;
          } else {
            if (entry.adminEntry.equipmentState?.value.status !== statusFilter) return false;
          }
        } else {
          const states = entry.logicalId ? twin.statesByLogicalId.get(entry.logicalId) ?? [] : [];
          const eq = states.find((s) => s.state_type === "equipment_status");
          if (eq?.value.status !== statusFilter) return false;
        }
      }
      if (!q) return true;
      return (
        (displayQuery !== "" && (
          normalizeObjectSearch(entry.label).includes(displayQuery) ||
          normalizeObjectSearch(entry.groupName ?? "").includes(displayQuery)
        )) ||
        (entry.logicalId ?? "").toLowerCase().includes(codeQuery) ||
        (entry.catalogUuid ?? "").toLowerCase().includes(q)
      );
    });
  }, [allEntries, objQuery, catFilter, statusFilter, twin.statesByLogicalId]);

  const restoredRoomVisit = useRef<string | null>(null);
  useEffect(() => {
    if (isAdminViewer) return;
    const roomVisit = productVisitor.session?.room_visit;
    const latest = productVisitor.session?.latest_interaction;
    if (!roomVisit || roomVisit.room_slug !== roomSlug || !latest
        || restoredRoomVisit.current === roomVisit.id || !twin.reconciledCatalog) return;
    const logicalId = twin.reconciledCatalog.uuidToLogicalId.get(latest.object_id);
    if (!logicalId) return;
    restoredRoomVisit.current = roomVisit.id;
    if (!params.has("obj") && !selectedId) {
      setSelectedId(logicalId);
      if (latest.event_type === "info_close") setRightTab((current) => current === "info" ? "session" : current);
    }
  }, [isAdminViewer, params, productVisitor.session, roomSlug, selectedId, twin.reconciledCatalog]);

  const selectEntryKey = useCallback(
    (key: string | null, fromScene = false) => {
      if (!isAdminViewer) {
        const changed = selectedId !== key;
        const events: ProductInteraction[] = [];
        const inspectorVisible = showRightPane && rightTab === "info"
          && (window.innerWidth > 900 || mobilePane === "inspector");
        const oldId = allEntries.find((entry) => entry.entryKey === selectedId)?.catalogUuid;
        const newId = allEntries.find((entry) => entry.entryKey === key)?.catalogUuid;
        if (changed && oldId && inspectorVisible) {
          events.push({ event_type: "info_close", object_id: oldId });
        }
        if (newId) {
          if (changed) events.push({ event_type: "object_select", object_id: newId });
          // Both list and scene selections reveal the inspector, even on reselect.
          if (rightTab === "info" && (changed || !inspectorVisible)) {
            events.push({ event_type: "info_open", object_id: newId });
          }
        }
        if (events.length) void sendSelectionEvents.current(events);
      }
      setSelectedId(key);
      if (key !== null) {
        setShowRightPane(true);
      }
      if (adminViewer) {
        navigateTo(adminViewer.selectionHref(key, search), { replace: true });
      } else {
        const nextParams = new URLSearchParams(search);
        if (key) nextParams.set("obj", key);
        else nextParams.delete("obj");
        const query = nextParams.toString();
        navigateTo(`${roomHref(roomSlug)}${query ? `?${query}` : ""}`, { replace: true });
      }
      if (fromScene && key !== null && window.innerWidth <= 900) {
        setMobilePane("inspector");
      }
    },
    [adminViewer, allEntries, isAdminViewer, mobilePane, rightTab, roomSlug, search, selectedId, showRightPane],
  );

  const selectFromScene = useCallback(
    (logicalId: string | null) => {
      if (!logicalId) {
        selectEntryKey(null, true);
        return;
      }
      const match = allEntries.find((entry) => entry.sceneLogicalId === logicalId);
      selectEntryKey(match?.entryKey ?? logicalId, true);
    },
    [allEntries, selectEntryKey],
  );

  const selectedEntry = allEntries.find((e) => e.entryKey === selectedId) ?? null;
  const waitingAdminInitialSync =
    Boolean(adminViewer && !adminViewer.hasSyncedOnce && adminViewer.snapshotStatus === "loading");
  const invalidSelectionId =
    selectedId && runtime.ids && !selectedEntry && !waitingAdminInitialSync ? selectedId : null;
  const selectedLogical = selectedEntry?.logicalId ?? null;
  const selectedSceneId = selectedEntry?.sceneLogicalId ?? null;
  const selectedManifestDetail = selectedLogical ? runtime.details.get(selectedLogical) : undefined;
  const selectedTwinStates = selectedLogical ? twin.statesByLogicalId.get(selectedLogical) ?? [] : [];
  const selectedEquipState = selectedTwinStates.find((s) => s.state_type === "equipment_status");
  const selectedExhibitState = selectedTwinStates.find((s) => s.state_type === "exhibit_info");
  const selectedCatalogObj = selectedLogical ? twin.objectsByLogicalId.get(selectedLogical) : undefined;

  const selectedLabel = selectedEntry?.label ?? null;

  const focusSelectedRowOrFallback = useCallback(
    (fallbackEl: HTMLElement | null) => {
      window.requestAnimationFrame(() => {
        if (selectedId && listContainerRef.current) {
          const rowBtn = listContainerRef.current.querySelector<HTMLButtonElement>(
            `[data-object-key="${CSS.escape(selectedId)}"]`,
          );
          if (rowBtn && rowBtn.offsetParent !== null) {
            rowBtn.scrollIntoView({ block: "nearest" });
            rowBtn.focus();
            return;
          }
        }
        fallbackEl?.focus();
      });
    },
    [selectedId],
  );

  const closeDesktopInspector = useCallback(() => {
    if (!isAdminViewer) {
      const object = selectedEntry?.catalogUuid;
      if (object && rightTab === "info") {
        void sendProductEvent.current("info_close", { object_id: object });
      }
    }
    setShowRightPane(false);
    focusSelectedRowOrFallback(rightToggleBtnRef.current);
  }, [focusSelectedRowOrFallback, isAdminViewer, rightTab, selectedEntry?.catalogUuid]);

  const backToMobileList = useCallback(() => {
    setMobilePane("list");
    focusSelectedRowOrFallback(document.getElementById("mob-tab-list"));
  }, [focusSelectedRowOrFallback]);

  function changeRightTab(next: typeof rightTab) {
    if (next === rightTab) return;
    if (!isAdminViewer) {
      const object = selectedEntry?.catalogUuid;
      if (object && showRightPane && (window.innerWidth > 900 || mobilePane === "inspector")) {
        if (rightTab === "info") void sendProductEvent.current("info_close", { object_id: object });
        if (next === "info") void sendProductEvent.current("info_open", { object_id: object });
      }
    }
    setRightTab(next);
  }

  useEffect(() => {
    if (isAdminViewer || !selectedLogical || !selectedLabel) return;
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
  }, [isAdminViewer, selectedLogical, selectedLabel]);

  const scheduleVal = twin.roomSchedule?.value as
    | { status?: string; activity?: string }
    | undefined;

  const effectiveConnectionStatus: LiveConnectionState = useMemo(() => {
    if (adminViewer) {
      if (adminViewer.sync === "CONNECTED") return "connected";
      if (adminViewer.sync === "CONNECTING") return "connecting";
      if (adminViewer.sync === "STALE") return "stale";
      return "error";
    }
    return twin.connectionStatus;
  }, [adminViewer, twin.connectionStatus]);

  const wsStale =
    effectiveConnectionStatus === "stale" ||
    effectiveConnectionStatus === "reconnecting" ||
    effectiveConnectionStatus === "resync_required";

  const xrDisabled =
    !rendererReady ||
    runtime.xr.contextLost ||
    runtime.xr.status === "requesting" ||
    runtime.xr.status === "ending" ||
    Boolean(runtime.xr.active);

  const entryBlocked = xrDisabled || !runtime.asset || renderCalls === 0 || adapter.immersiveBlocked?.(runtime) === true;
  const arSupport = runtime.xr.support[1];
  const arHint = runtime.xr.status !== "idle"
    ? XR_STATUS_LABELS[runtime.xr.status]
    : arSupport !== "supported"
      ? `${XR_SUPPORT_LABELS[arSupport]}. Bạn có thể tiếp tục với Web 3D.`
      : entryBlocked
        ? "AR sẽ khả dụng khi cảnh sẵn sàng và bạn đã kết thúc thao tác ghế."
        : "Hướng camera về mặt bàn, di chuyển nhẹ và chạm để đặt mô hình.";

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
  const canFocusAgent = (id: string) =>
    !showWebglFallback && !xrDisabled && renderCalls > 0 &&
    (runtime.ids.has(id) || id === guide || id === lecturer);

  return (
    <main
      className={isAdminViewer ? "viewer-shell viewer-shell--embedded" : "viewer-shell"}
      data-twin-phase={adminViewer ? adminViewer.snapshotStatus : twin.phase}
      data-twin-status={effectiveConnectionStatus}
    >
      <div className="viewer-topbar">
        <div className="viewer-topbar-group">
          {isAdminViewer ? (
            <span className="badge badge-info" data-testid="admin-viewer-scope-badge">
              Phạm vi Admin · Dữ liệu riêng
            </span>
          ) : (
            <a
              href="/spaces"
              className="btn btn-secondary btn-sm"
              onClick={(e) => onNavigate(e, "/spaces")}
            >
              ← Không gian
            </a>
          )}

          <span className="badge badge-info" data-testid="viewer-baseline-badge">
            {adapter.heading}
          </span>

          <SyncStatusBadge
            status={effectiveConnectionStatus}
            roomName={name}
            revision={runtime.revision}
            channel={isAdminViewer ? "admin" : "public"}
          />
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
            ref={rightToggleBtnRef}
            type="button"
            className="btn btn-ghost btn-sm desktop-only-btn"
            aria-pressed={!showRightPane}
            onClick={() => {
              if (showRightPane) {
                closeDesktopInspector();
                return;
              }
              if (!isAdminViewer) {
                const object = selectedEntry?.catalogUuid;
                if (object && rightTab === "info") {
                  void sendProductEvent.current("info_open", { object_id: object });
                }
              }
              setShowRightPane(true);
            }}
          >
            {showRightPane ? <PanelRightClose size={15} aria-hidden="true" /> : <PanelRightOpen size={15} aria-hidden="true" />}
            <span>{showRightPane ? "Ẩn thông tin" : "Hiện thông tin"}</span>
          </button>

          {adapter.xrAvailable && !runtime.xr.active && (
            <button
              type="button"
              className="btn btn-primary viewer-ar-button"
              data-testid="xr-enter-immersive-ar"
              data-support={arSupport}
              disabled={entryBlocked || arSupport !== "supported"}
              aria-describedby="viewer-ar-status"
              onClick={() => void runtime.xr.enter("immersive-ar")}
            >
              <Smartphone size={16} aria-hidden="true" />
              <span>Trải nghiệm AR</span>
            </button>
          )}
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

      {adapter.xrAvailable && (
        <p className="viewer-ar-status" id="viewer-ar-status" role="status">{arHint}</p>
      )}

      {(wsStale ||
        effectiveConnectionStatus === "error" ||
        (!isAdminViewer && (twin.phase === "invalid_mapping" || twin.phase === "unseeded"))) && (
        <div
          className={`notice-bar ${
            effectiveConnectionStatus === "error" || (!isAdminViewer && twin.phase === "invalid_mapping") ? "danger" : ""
          }`}
          role={!isAdminViewer && twin.phase === "invalid_mapping" ? "alert" : "status"}
          data-testid={wsStale || effectiveConnectionStatus === "error" ? "ws-stale-banner" : "twin-status-banner"}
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
              {adminViewer ? (
                <>
                  <strong>
                    Mất kết nối kênh đồng bộ Admin ({adminViewer.sync})
                  </strong>
                  <span>
                    {adminViewer.hasSyncedOnce
                      ? ` — Đang giữ bản chụp nội bộ gần nhất${adminViewer.lastSequence !== null ? ` (#${adminViewer.lastSequence})` : ""}; mất kết nối không làm thay đổi mức xác minh hay trạng thái vật lý. Đang tự kết nối lại.`
                      : ` — ${adminViewer.snapshotError || "Đang thử kết nối lại kênh đồng bộ Admin."}`}
                  </span>
                </>
              ) : (
                <>
                  <strong>
                    {twin.phase === "invalid_mapping"
                      ? `Danh mục chưa khớp mô hình ${runtime.revision}`
                      : twin.phase === "unseeded"
                        ? `Chưa có danh mục ${name}`
                        : wsStale ? "Dữ liệu có thể đã cũ" : "Chưa nhận được dữ liệu mới"}
                  </strong>
                  {twin.replica ? (
                    <span> — Đang hiển thị bản lưu gần nhất (#{twin.replica.sequence}).</span>
                  ) : (
                    <span> — {twin.errorMessage || "Đang thử kết nối lại với máy chủ."}</span>
                  )}
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={adminViewer ? adminViewer.refresh : twin.reload}
          >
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
            aria-label={`Danh mục đối tượng ${name}`}
            data-mobile-hidden={mobilePane !== "list"}
          >
            <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border-hairline)", display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong role="status" style={{ fontSize: "0.9rem" }}>Đối tượng {name} ({filteredEntries.length})</strong>
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                  {runtime.revision} · {allEntries.length} {isAdminViewer ? "mục" : "ID"}
                </span>
              </div>

              <div style={{ position: "relative" }}>
                <Search
                  size={15}
                  aria-hidden="true"
                  style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                />
                <label htmlFor="object-search-input" className="sr-only">
                  {isAdminViewer ? "Tìm kiếm đối tượng theo tên, Logical ID hoặc UUID" : "Tìm kiếm đối tượng theo tên hoặc Logical ID"}
                </label>
                <input
                  id="object-search-input"
                  type="search"
                  className="input"
                  style={{ minHeight: "40px", paddingLeft: "32px", paddingRight: objQuery ? "54px" : "8px", fontSize: "0.9rem" }}
                  placeholder={isAdminViewer ? "Tên, mã vật hoặc UUID…" : "Tên hoặc mã, ví dụ AC-02"}
                  value={objQuery}
                  onChange={(e) => setObjQuery(e.target.value)}
                />
                {objQuery && <button type="button" className="search-reset" aria-label="Xóa từ khóa đối tượng"
                  onClick={()=>{setObjQuery("");document.getElementById("object-search-input")?.focus()}}>Xóa</button>}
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
                    setStatusFilter(e.target.value as ViewerStatusFilter)
                  }
                >
                  <option value="all">Trạng thái</option>
                  <option value="available">Sẵn sàng</option>
                  <option value="maintenance">Bảo trì</option>
                  <option value="offline">Ngoại tuyến</option>
                  {isAdminViewer && (
                    <>
                      <option value="no_observation">Chưa có quan sát</option>
                      <option value="unlinked">Chưa liên kết 3D</option>
                      <option value="archived">Đã lưu trữ</option>
                    </>
                  )}
                </select>
              </div>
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
                    }}
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                <div
                  ref={listContainerRef}
                  className="object-picker-list"
                  role="group"
                  aria-label={`Danh sách đối tượng phòng ${name}`}
                >
                  {filteredEntries.map((entry) => {
                    const eq = entry.adminEntry
                      ? entry.adminEntry.equipmentState
                      : entry.logicalId
                        ? (twin.statesByLogicalId.get(entry.logicalId) ?? []).find((s) => s.state_type === "equipment_status")
                        : undefined;
                    const isSelected = selectedId === entry.entryKey;
                    return (
                      <button
                        key={entry.entryKey}
                        type="button"
                        className="object-picker-btn"
                        data-object-key={entry.entryKey}
                        data-object-logical-id={entry.logicalId ?? undefined}
                        data-object-archived={entry.archived ? "true" : undefined}
                        data-object-unlinked={entry.adminEntry?.mappingStatus === "unlinked" ? "true" : undefined}
                        aria-pressed={isSelected}
                        onClick={() => {
                          selectEntryKey(entry.entryKey, false);
                          if (window.innerWidth <= 900) setMobilePane("inspector");
                        }}
                      >
                        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "6px" }}>
                          <span style={{ overflowWrap: "anywhere", fontSize: "0.86rem", fontWeight: 600, color: "var(--ink-primary)", lineHeight: 1.3 }}>
                            {entry.label}
                          </span>
                          <span style={{ display: "inline-flex", gap: "4px", flexWrap: "wrap", justifyContent: "flex-end", maxWidth: "100%" }}>
                            {entry.archived && (
                              <span className="badge badge-danger" style={{ fontSize: "0.68rem", padding: "1px 6px" }}>
                                <Archive size={11} aria-hidden="true" />
                                Đã lưu trữ
                              </span>
                            )}
                            {entry.adminEntry?.mappingStatus === "unlinked" && (
                              <span className="badge badge-neutral" style={{ fontSize: "0.68rem", padding: "1px 6px" }}>
                                Chưa liên kết
                              </span>
                            )}
                            {eq ? (
                              <span
                                className={`badge ${
                                  eq.value.status === "available"
                                    ? "badge-ok"
                                    : eq.value.status === "maintenance"
                                      ? "badge-warn"
                                      : "badge-danger"
                                }`}
                                style={{ fontSize: "0.68rem", padding: "1px 6px" }}
                              >
                                {eq.value.status}
                              </span>
                            ) : null}
                          </span>
                        </div>
                        <span className="mono" style={{ fontSize: "0.71rem", color: "var(--ink-muted)" }}>
                          {entry.logicalId ?? `${entry.adminEntry?.modeling ?? "NOT_MODELED"} · ${entry.catalogUuid?.slice(0, 8) ?? ""}`}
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
          aria-label={`Không gian 3D ${name}`}
          data-scene-rendered={renderCalls > 0 ? "true" : "false"}
          data-render-calls={renderCalls}
        >
          {agentsEnabled && roomSlug === "p507" && !isAdminViewer &&
            <Suspense fallback={null}><AgentPanel
              key={agentConversationKey(room.packageRevision, productVisitor.session)}
              active={productVisitor.session?.status === "active"}
              selected={selectedLogical}
              canLook={canFocusAgent}
              look={id => {
                if (canFocusAgent(id)) runtime.controlsRef.current?.({ lookAtObject: id });
              }}
            /></Suspense>}
          <div className="stage-hud-top">
            {runtime.asset ? (
              <div
                className="stage-pill"
                data-testid="asset-status"
                data-result={adapter.geometryHeading === "E0" ? "E0_SCENE_PASS" : "ROOM_SCENE_PASS"}
                data-sha={runtime.asset.hash}
              >
                <Compass size={14} aria-hidden="true" />
                <span>
                  {name} · {runtime.revision} · {runtime.dimensionsLabel} m
                </span>
              </div>
            ) : (
              <div className="stage-pill">
                <Compass size={14} aria-hidden="true" />
                <span>
                  {name} · {runtime.revision} · {runtime.dimensionsLabel} m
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
                  {guest ? "Hãy thử tải lại mô hình hoặc báo người phụ trách."
                    : "Kiểm tra tệp asset đã chuẩn bị ở `.local/` và chạy lại bước kiểm chứng SHA-256."}{" "}
                  Mở Danh sách để tra cứu đối tượng.
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={runtime.retryAsset}>
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Thử tải {runtime.revision} lại</span>
                  </button>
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
                      href={roomHref(roomSlug)}
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => onNavigate(e, roomHref(roomSlug))}
                    >
                      Bật lại WebGL
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : runtime.asset && runtime.canvasAvailable ? (
            <Canvas
              runtime={runtime}
              selectedId={selectedEntry?.sceneLogicalId ?? null}
              onSelect={selectFromScene}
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
            {!runtime.xr.active && (
              <>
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

                {adapter.xrAvailable && (
                  <button
                    type="button"
                    className="hud-btn"
                    data-testid="xr-enter-immersive-vr"
                    data-support={runtime.xr.support[0]}
                    disabled={entryBlocked || runtime.xr.support[0] !== "supported"}
                    title={XR_SUPPORT_LABELS[runtime.xr.support[0]]}
                    onClick={() => void runtime.xr.enter("immersive-vr")}
                  >
                    <Glasses size={14} aria-hidden="true" />
                    <span>Vào VR</span>
                  </button>
                )}
              </>
            )}

            {runtime.xr.active && (
              <button type="button" className="hud-btn" disabled={runtime.xr.status === "ending"} onClick={runtime.xr.exit}>
                Thoát XR
              </button>
            )}

            {adapter.xrAvailable && <button
              type="button"
              className="hud-btn"
              aria-label="Xem trạng thái WebXR AR và VR"
              aria-expanded={xrInfoOpen}
              onClick={() => setXrInfoOpen((prev) => !prev)}
            >
              <Info size={14} aria-hidden="true" />
            </button>}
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
            {guest || isAdminViewer ? "Thông tin" : "Thông tin & Phiên"}
          </button>
        </div>

          <aside
            className="viewer-sidebar-right"
            style={showRightPane ? undefined : { display: "none" }}
            aria-label={guest || isAdminViewer ? "Bảng thông tin Digital Twin" : "Bảng thông tin Digital Twin và phiên tham quan"}
            data-mobile-hidden={mobilePane !== "inspector"}
            onKeyDown={(e) => {
              if (e.key !== "Escape" || e.defaultPrevented || helpOpen || xrInfoOpen) return;
              e.preventDefault();
              if (window.innerWidth <= 900) {
                backToMobileList();
              } else {
                closeDesktopInspector();
              }
            }}
          >
            {selectedEntry && (
              <div className="mobile-inspector-bar">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  data-testid="back-to-list-btn"
                  onClick={backToMobileList}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>Quay lại danh sách</span>
                </button>
                <strong className="mobile-inspector-title" data-testid="mobile-inspector-object-name">
                  {selectedEntry.label}
                </strong>
              </div>
            )}

            {inspectorTabs.length === 1 && (
              <div className="inspector-panel-header">
                <strong style={{ fontSize: "0.86rem" }}>
                  {isAdminViewer ? "Bảng thông tin Admin" : "Thông tin"}
                </strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm desktop-only-btn"
                  style={{ minHeight: "34px", paddingInline: "8px" }}
                  aria-label="Đóng bảng thông tin"
                  data-testid="close-inspector-btn"
                  onClick={closeDesktopInspector}
                >
                  <X size={15} aria-hidden="true" />
                  <span>Đóng bảng</span>
                </button>
              </div>
            )}

            {inspectorTabs.length > 1 && (
              <div
                className="panel-tabs"
                role="tablist"
                aria-label="Chế độ bảng thông tin"
                onKeyDown={(e) => handleTabListKeyDown(e, inspectorTabs, rightTab, changeRightTab)}
              >
                <button
                  id="tab-btn-info"
                  type="button"
                  className="panel-tab"
                  role="tab"
                  tabIndex={rightTab === "info" ? 0 : -1}
                  aria-selected={rightTab === "info"}
                  aria-controls="tabpanel-info"
                  onClick={() => changeRightTab("info")}
                >
                  Thông tin
                </button>
                {sessionTab && (
                  <button
                    id="tab-btn-session"
                    type="button"
                    className="panel-tab"
                    role="tab"
                    tabIndex={rightTab === "session" ? 0 : -1}
                    aria-selected={rightTab === "session"}
                    aria-controls="tabpanel-session"
                    onClick={() => changeRightTab("session")}
                  >
                    Phiên
                  </button>
                )}
                {questionsTab && (
                  <button
                    id="tab-btn-qa"
                    type="button"
                    className="panel-tab"
                    role="tab"
                    tabIndex={rightTab === "qa" ? 0 : -1}
                    aria-selected={rightTab === "qa"}
                    aria-controls="tabpanel-qa"
                    onClick={() => changeRightTab("qa")}
                  >
                    Hỏi &amp; Phản hồi
                  </button>
                )}
              </div>
            )}

            <div className="pane-scroll">
              {rightTab === "info" && (
                <div
                  id="tabpanel-info"
                  role={inspectorTabs.length > 1 ? "tabpanel" : "region"}
                  aria-labelledby={inspectorTabs.length > 1 ? "tab-btn-info" : undefined}
                  aria-label={inspectorTabs.length === 1 ? "Thông tin phòng và đối tượng" : undefined}
                  data-testid="digital-twin-panel"
                  style={{ display: "flex", flexDirection: "column", gap: "14px" }}
                >
                  {selectedSceneId && selectedEntry?.mapping.status === "verified_mapped" &&
                    runtime.ids.has(selectedSceneId) && !showWebglFallback && !xrDisabled && renderCalls > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => runtime.controlsRef.current?.({ lookAtObject: selectedSceneId })}
                      >
                        Hướng về đối tượng
                      </button>
                  )}
                  {agentsEnabled && !isAdminViewer && roomSlug === "p507" && selectedLogical &&
                    selectedEntry?.mapping.status === "verified_mapped" && (
                      <button type="button" className="btn btn-primary btn-sm"
                        onClick={() => window.dispatchEvent(new CustomEvent("agent-select", {detail:selectedLogical}))}>
                        Hỏi về {selectedEntry.label}
                      </button>
                    )}
                  {adminViewer && adminProjection ? (
                    adminViewer.renderInspector({
                      roomName: name,
                      roomCatalogCode: room.catalogCode,
                      roomPackageRevision: room.packageRevision,
                      assetLabel: adapter.assetLabel,
                      geometryHeading: adapter.geometryHeading,
                      geometryLabel: adapter.geometryLabel,
                      geometryEvidence: adapter.geometryEvidence,
                      runtimeAsset: runtime.asset,
                      selectedManifestDetail: selectedManifestDetail,
                      projection: adminProjection,
                      selectedEntry: selectedEntry?.adminEntry ?? null,
                      invalidSelectionId,
                      onClearSelection: () => selectEntryKey(null),
                      objectActions:
                        adapter.ObjectActions &&
                        selectedEntry?.adminEntry?.mappingStatus === "verified_mapped" &&
                        selectedEntry.sceneLogicalId ? (
                          <adapter.ObjectActions
                            key={selectedEntry.sceneLogicalId}
                            runtime={runtime}
                            id={selectedEntry.sceneLogicalId}
                            disabled={xrDisabled}
                          />
                        ) : undefined,
                      nowMs,
                    })
                  ) : (
                    <>
                  <section className="panel-subtle" style={{ padding: "12px" }} aria-label={`Lịch phòng ${name}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "4px", flexWrap: "wrap" }}>
                      <strong style={{ fontSize: "0.84rem" }}>Lịch phòng {name}</strong>
                      <RoomScheduleBadge status={scheduleVal?.status} />
                    </div>
                    <p style={{ fontSize: "0.84rem", color: "var(--ink-primary)" }} data-testid="viewer-room-activity">
                      {scheduleVal?.activity ??
                        (twin.phase === "ready"
                          ? "Chưa có bản ghi lịch phòng công khai từ API (dữ liệu nội bộ Admin không tự công bố)."
                          : twin.phase === "invalid_mapping"
                            ? twin.errorMessage
                            : twin.phase === "unseeded"
                              ? `Backend đang chạy nhưng chưa seed dữ liệu ${name}.`
                              : `Chưa kết nối Catalog/State API (chế độ xem 3D ${runtime.revision} cục bộ).`)}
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
                        trong gói mô hình {runtime.revision}.
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ alignSelf: "flex-start" }}
                        onClick={() => selectEntryKey(null)}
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
                      {adapter.unplaced.size > 0 && (
                        <p style={{ marginTop: "8px", fontSize: "0.78rem", color: "var(--ink-muted)" }}>
                          Hồ sơ chưa bố trí trong {runtime.revision}: {[...adapter.unplaced].join(", ")} (UNPLACED).
                        </p>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "6px" }}>
                          <span
                            className={`badge ${MAPPING_BADGE_INFO[selectedEntry.mapping.status].className}`}
                            data-testid={MAPPING_BADGE_INFO[selectedEntry.mapping.status].testId}
                            data-mapping-status={selectedEntry.mapping.status}
                          >
                            {MAPPING_BADGE_INFO[selectedEntry.mapping.status].label}
                          </span>
                          <span className="badge badge-info">
                            {adapter.assetLabel} · Synthetic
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

                      {selectedEntry.mapping.status !== "verified_mapped" && (
                        <div
                          className={`notice-bar ${selectedEntry.mapping.status === "invalid_mapping" ? "danger" : ""}`}
                          role={selectedEntry.mapping.status === "invalid_mapping" ? "alert" : "status"}
                          data-testid="unverified-mapping-notice"
                        >
                          <Layers size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                          <div style={{ fontSize: "0.82rem" }}>
                            {selectedEntry.mapping.status === "invalid_mapping" ? (
                              <>
                                <strong>Mapping Catalog không hợp lệ:</strong> {twin.errorMessage}
                              </>
                            ) : selectedEntry.mapping.status === "unseeded" ? (
                              <>
                                <strong>Catalog {name} chưa seed:</strong> {twin.errorMessage}
                              </>
                            ) : selectedEntry.mapping.status === "pending_verification" ? (
                              <>
                                <strong>Đang kiểm chứng Catalog:</strong> Chưa xác nhận ánh xạ 150 ID với máy chủ.
                              </>
                            ) : (
                              <>
                                <strong>Catalog không khả dụng:</strong> Không thể đối chiếu UUID máy chủ khi backend ngoại tuyến; chỉ hiển thị thông tin hình học cục bộ.
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {adapter.ObjectActions && selectedEntry.sceneLogicalId && (
                        <adapter.ObjectActions key={selectedEntry.sceneLogicalId} runtime={runtime}
                          id={selectedEntry.sceneLogicalId} disabled={xrDisabled} />
                      )}

                      <div className="panel-subtle" style={{ padding: "10px 12px" }} data-testid="inspector-equipment-status">
                        <div style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--ink-muted)", marginBottom: "6px" }}>
                          Tình trạng thiết bị (Công khai)
                        </div>
                        {selectedEntry.mapping.status !== "verified_mapped" ? (
                          <span style={{ fontSize: "0.83rem", color: "var(--ink-muted)" }}>
                            Chưa khả dụng ({MAPPING_BADGE_INFO[selectedEntry.mapping.status].label}).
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
                            {selectedEntry.mapping.status !== "verified_mapped"
                              ? `Chưa khả dụng (${MAPPING_BADGE_INFO[selectedEntry.mapping.status].label}).`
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
                              {room.catalogCode} · {room.packageRevision}
                            </dd>
                          </div>
                          <div className="kv-item">
                            <dt>Catalog UUID</dt>
                            <dd className="mono" style={{ fontSize: "0.76rem" }}>
                              {selectedEntry.catalogUuid ?? "Chưa xác minh với Catalog"}
                            </dd>
                          </div>
                          <div className="kv-item">
                            <dt>Phiên bản hình học{adapter.geometryHeading ? ` & ${adapter.geometryHeading}` : ""}</dt>
                            <dd>
                              {adapter.geometryLabel}
                              {runtime.asset && (
                                <span className="mono" style={{ display: "block", fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                                  {adapter.geometryEvidence} ({runtime.asset.geometry.placedIDs} IDs) · SHA {runtime.asset.hash.slice(0, 12)}…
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
                    </>
                  )}
                </div>
              )}

              {rightTab === "session" && (productVisitor.enabled ? (
                <ProductVisitPanel visitor={productVisitor} />
              ) : adapter.legacyVisitor ? (
                <VisitorSessionPanel
                  capabilities={visitorCaps}
                  viewedObjects={viewedObjects}
                  legacySession={visitor.session}
                  legacyAvailable={visitor.available}
                  legacySuspended={visitor.suspended}
                  legacyMessage={visitor.message}
                  onRetryLegacy={() => visitor.actions?.retry()}
                />
              ) : <p role="status">Ghi phiên tham quan chưa khả dụng cho phòng này.</p>)}

              {(productVisitor.submissions.questions || productVisitor.submissions.feedback) ? (
                <div hidden={rightTab !== "qa"}>
                  <ProductSubmissionsPanel
                    enabled={productVisitor.submissions}
                    room={room}
                    draft={submissionDraft}
                    object={selectedEntry?.catalogUuid ? { id: selectedEntry.catalogUuid, label: selectedEntry.label } : null}
                  />
                </div>
              ) : rightTab === "qa" && (adapter.legacyVisitor ? (
                <VisitorFeedbackPanel
                  capabilities={visitorCaps}
                  selectedLogicalId={selectedEntry?.logicalId ?? null}
                  selectedLabel={selectedEntry?.label ?? null}
                />
              ) : <p role="status">Hỏi đáp và phản hồi chưa khả dụng cho phòng này.</p>)}
            </div>
          </aside>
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
              <h2 id="help-modal-title">Hướng dẫn thao tác {name} Web3D{adapter.xrAvailable ? " & WebXR" : ""}</h2>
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
              {agentsEnabled && roomSlug==="p507" && !isAdminViewer && (
                <li><strong>Hỏi đáp:</strong> Chọn Hỏi để nhập chữ hoặc Nói trực tiếp để dùng micro sau khi đồng ý.
                  Khi có đề xuất, chọn Nhìn tới để xoay camera hoặc Hỏi tiếp để đổi vai.</li>
              )}
              {adapter.interactionHelp}
              {adapter.xrAvailable && <li><strong>WebXR VR/AR:</strong> Nút <em>Vào VR</em> / <em>Trải nghiệm AR</em> chỉ bật khi trình duyệt và thiết bị báo hỗ trợ ngữ cảnh an toàn.</li>}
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
