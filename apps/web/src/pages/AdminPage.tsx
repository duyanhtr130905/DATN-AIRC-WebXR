import { lazy, Suspense } from "react";
import { agentsEnabled } from "../features/agents/flag.ts";
const AgentAdmin = lazy(() => import("../features/agents/AgentAdmin.tsx"));
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
  Activity,
  Box,
  Building2,
  ClipboardList,
  Compass,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  adminErrorMessage,
  adminFetchStateHistory,
  adminFetchVisitorReports,
  adminGetSession,
  adminLogin,
  adminLogout,
  adminProbeVisitorStatus,
  adminSaveCatalogObject,
  AdminRequestError,
  type AdminCatalogObject,
  type AdminLoginInfo,
  type AdminProvenanceValue,
} from "../api/admin.ts";
import { AdminInspectorPanel, type AdminViewerContext } from "../components/AdminInspectorPanel.tsx";
import { ConfirmDialog } from "../components/ConfirmDialog.tsx";
import { RoomAvailabilityBadge, RoomScheduleBadge } from "../components/StatusBadge.tsx";
import { useToast } from "../components/ToastRegion.tsx";
import {
  EMPTY_ADMIN_SNAPSHOT,
  startAdminP507Sync,
  type AdminP507SyncController,
  type AdminP507SyncState,
} from "../features/p507/adminP507Sync.ts";
import { buildAdminViewerProjection } from "../features/p507/adminViewerAdapter.ts";
import {
  P507_CATALOG_UUID_MAP,
  P507_R5_DIMENSIONS_LABEL,
  P507_ROOM_CODE,
  P507_ROOM_ID,
  UNSURVEYED_AIRC_SPACES,
} from "../features/p507/catalogMetadata.ts";
import { formatTimestampVi } from "../features/p507/timeFormat.ts";
import { navigateTo } from "../hooks/useRouter.ts";
import { p507Viewer } from "../runtime/p507/viewerAdapter.tsx";
import { ViewerPage } from "./ViewerPage.tsx";
import { AdminFeedbackTab } from "./admin/AdminFeedbackTab.tsx";
import { AdminHistoryTab } from "./admin/AdminHistoryTab.tsx";
import { AdminProductReports } from "./admin/AdminProductReports.tsx";
import { AdminSessionsTab } from "./admin/AdminSessionsTab.tsx";
import { AdminStatesTab } from "./admin/AdminStatesTab.tsx";

type AdminTab = "agents" | "overview" | "viewer" | "rooms" | "objects" | "states" | "history" | "legacy" | "sessions" | "feedback" | "reports";

const TASK_HELP: Record<AdminTab,string> = {
  overview: "Chọn tác vụ bên dưới để xem phòng, cập nhật thiết bị hoặc kiểm tra một phiên tham quan.",
  viewer: "Chọn vật để xem hồ sơ. Dùng Hướng về đối tượng khi muốn xoay góc nhìn.",
  rooms: "Kiểm tra mã phòng và gói dữ liệu trước khi sửa thông tin.",
  objects: "Tìm theo mã vật và đối chiếu vị trí trước khi cập nhật hồ sơ.",
  states: "Đối chiếu nguồn và thời điểm quan sát. Lưu trạng thái ở đây không điều khiển thiết bị.",
  history: "Chọn đúng vật rồi đối chiếu phiên bản trước và sau thay đổi.",
  agents: "Chọn hồ sơ để sửa tri thức hoặc xem hiệu năng. Thời gian phản hồi không cho biết câu trả lời đúng hay sai.",
  sessions: "Tìm phiên tham quan Product theo thời gian. Khách cần đồng ý ghi phiên. Phiên M4 được xem riêng.",
  legacy: "Đây là dữ liệu thử nghiệm M4. Để tìm khách vừa tham quan, chọn Phiên & Báo cáo.",
  feedback: "Xác định đúng phòng và đối tượng trước khi xử lý câu hỏi.",
  reports: "Kiểm tra khoảng thời gian và phạm vi phiên Product trước khi đọc số liệu.",
};

const ADMIN_TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { id: "viewer", label: "Không gian 3D P507", icon: Compass },
  { id: "rooms", label: "Danh mục phòng", icon: Building2 },
  { id: "objects", label: "Quản lý đối tượng", icon: Box },
  { id: "states", label: "Trạng thái & Lịch", icon: Activity },
  ...(agentsEnabled ? [{ id: "agents" as const, label: "Agent", icon: MessageSquare }] : []),
  { id: "history", label: "Lịch sử thay đổi", icon: History },
  { id: "sessions", label: "Phiên & Báo cáo", icon: ClipboardList },
  { id: "feedback", label: "Câu hỏi & Phản hồi", icon: MessageSquare },
  { id: "legacy", label: "Phiên M4", icon: ClipboardList },
  { id: "reports", label: "Phân tích sản phẩm", icon: Activity },
];

const EXPECTED_LOGICAL_BY_UUID = new Map<string, string>(
  Object.entries(P507_CATALOG_UUID_MAP).map(([logicalId, uuid]) => [uuid.toLowerCase(), logicalId]),
);

function toLocalDatetimeInput(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date();
  if (!Number.isFinite(date.getTime())) return toLocalDatetimeInput();
  const tzOffsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 19);
}

export function AdminPage({
  search,
  onNavigate,
}: {
  search: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const [account, setAccount] = useState<AdminLoginInfo | undefined>(undefined);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionCheckError, setSessionCheckError] = useState("");
  const [sessionEndedNotice, setSessionEndedNotice] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    adminGetSession(controller.signal)
      .then((info) => {
        if (!controller.signal.aborted) {
          setAccount(info);
          setSessionCheckError("");
          setSessionEndedNotice("");
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error instanceof AdminRequestError && error.status === 401) {
          setSessionCheckError("");
        } else {
          setSessionCheckError(adminErrorMessage(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSession(false);
      });
    return () => controller.abort();
  }, []);

  const signedOut = useCallback((reason: "expired" | "logout" = "expired") => {
    setAccount(undefined);
    setSessionEndedNotice(
      reason === "logout"
        ? "Đã đăng xuất khỏi phiên quản trị và xóa dữ liệu riêng khỏi giao diện."
        : "Phiên quản trị đã hết hạn (401). Thông tin riêng đã được đóng; vui lòng đăng nhập lại.",
    );
    if (new URLSearchParams(window.location.search).has("obj")) {
      navigateTo("/admin", { replace: true });
    }
  }, []);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError("");
    if (!username.trim() || !password) {
      setLoginError("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }
    setShowPassword(false);
    setLoggingIn(true);
    try {
      const res = await adminLogin(username.trim(), password);
      setAccount(res);
      setSessionEndedNotice("");
      setPassword("");
    } catch (error) {
      setLoginError(adminErrorMessage(error));
    } finally {
      setLoggingIn(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="admin-login-wrap">
        <div className="panel" style={{ padding: "24px" }} role="status">
          Đang kiểm tra phiên quản trị…
        </div>
      </main>
    );
  }

  if (!account) {
    return (
      <main className="admin-login-wrap">
        <div className="admin-login-card">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ShieldCheck size={22} color="var(--accent-primary)" aria-hidden="true" />
            <h1>Đăng nhập quản trị P507</h1>
          </div>

          <div className="notice-bar info">
            <div style={{ fontSize: "0.84rem" }}>
              Dùng tài khoản quản trị đã cấp trên máy này. Nếu chỉ muốn tham quan, chọn “Tham quan P507” trên thanh điều hướng.
            </div>
          </div>

          {sessionEndedNotice && (
            <div className="notice-bar" role="status" data-testid="admin-session-ended-notice">
              <span style={{ fontSize: "0.84rem" }}>{sessionEndedNotice}</span>
            </div>
          )}

          {sessionCheckError && (
            <div className="notice-bar" role="status" data-testid="admin-session-probe-error">
              <span style={{ fontSize: "0.84rem" }}>{sessionCheckError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="admin-user">Tên đăng nhập</label>
              <input
                id="admin-user"
                name="username"
                className="input"
                autoComplete="username"
                spellCheck={false}
                maxLength={64}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="admin-pass">Mật khẩu</label>
              <input
                id="admin-pass"
                name="password"
                type={showPassword ? "text" : "password"}
                className="input"
                autoComplete="current-password"
                maxLength={256}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label className="login-reveal"><input type="checkbox" checked={showPassword}
                disabled={loggingIn} onChange={e=>setShowPassword(e.target.checked)}/>Hiện mật khẩu</label>
            </div>

            {loginError && (
              <div className="notice-bar danger" role="alert">
                <span>{loginError}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loggingIn} data-testid="admin-login-submit">
              {loggingIn ? "Đang xác thực…" : "Đăng nhập"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <AdminWorkspace
      account={account}
      search={search}
      onNavigate={onNavigate}
      onSignedOut={signedOut}
    />
  );
}

function AdminWorkspace({
  account,
  search,
  onNavigate,
  onSignedOut,
}: {
  account: AdminLoginInfo;
  search: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onSignedOut: (reason?: "expired" | "logout") => void;
}) {
  const { pushToast } = useToast();
  const [syncState, setSyncState] = useState<AdminP507SyncState>({
    snapshot: EMPTY_ADMIN_SNAPSHOT,
    snapshotStatus: "loading",
    snapshotError: "",
    lastSyncedAt: null,
    lastSequence: null,
    sync: "CONNECTING",
  });
  const [refreshKey, setRefreshKey] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const syncControllerRef = useRef<AdminP507SyncController | null>(null);
  const visitorAbortRef = useRef<AbortController | null>(null);
  const [visitorTotals, setVisitorTotals] = useState<{
    status: "loading" | "enabled" | "disabled" | "error";
    sessions: number;
    events: number;
    note: string;
  }>({ status: "loading", sessions: 0, events: 0, note: "" });

  const { snapshot, snapshotStatus, snapshotError, lastSyncedAt, lastSequence, sync } = syncState;

  const params = new URLSearchParams(search);
  const rawTab = params.get("tab") as AdminTab | null;
  const activeTab: AdminTab =
    rawTab && ADMIN_TABS.some((t) => t.id === rawTab) ? rawTab : "overview";

  // WebSocket + Snapshot sync (real M3 contract)
  useEffect(() => {
    const controller = startAdminP507Sync({
      onState: setSyncState,
      onAuthExpired: () => onSignedOut("expired"),
    });
    syncControllerRef.current = controller;
    return () => {
      syncControllerRef.current = null;
      controller.stop();
    };
  }, [onSignedOut]);

  const triggerSyncRefresh = useCallback(() => {
    syncControllerRef.current?.refresh();
    setRefreshKey((k) => k + 1);
  }, []);

  // Real visitor totals for Overview KPI
  useEffect(() => {
    if (loggingOut) return;
    const controller = new AbortController();
    visitorAbortRef.current = controller;
    setVisitorTotals({ status: "loading", sessions: 0, events: 0, note: "" });
    adminProbeVisitorStatus(controller.signal).then(async (probe) => {
      if (controller.signal.aborted) return;
      if (probe.status === "disabled") {
        setVisitorTotals({ status: "disabled", sessions: 0, events: 0, note: probe.reason });
        return;
      }
      if (probe.status === "error") {
        setVisitorTotals({ status: "error", sessions: 0, events: 0, note: probe.reason });
        return;
      }
      const start = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
      const until = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
      try {
        const rep = await adminFetchVisitorReports(start, until, 1, 1, controller.signal);
        if (!controller.signal.aborted) {
          setVisitorTotals({
            status: "enabled",
            sessions: rep.sessions,
            events: rep.events,
            note: `${rep.events} sự kiện synthetic_local`,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setVisitorTotals({
            status: "error",
            sessions: 0,
            events: 0,
            note: adminErrorMessage(error),
          });
        }
      }
    });
    return () => {
      if (visitorAbortRef.current === controller) {
        visitorAbortRef.current = null;
      }
      controller.abort();
    };
  }, [loggingOut, refreshKey]);

  // Catalog management state (BUG-05 dirty + baseVersion tracking)
  const [objSearch, setObjSearch] = useState("");
  const [objStatusFilter, setObjStatusFilter] = useState<"active" | "archived" | "available" | "maintenance" | "offline">("active");
  const [editingObjId, setEditingObjId] = useState<string>("new");
  const editingObj = snapshot.objects.find((o) => o.id === editingObjId) ?? null;

  const [objName, setObjName] = useState("");
  const [objKind, setObjKind] = useState("fixture");
  const [objGroup, setObjGroup] = useState("P507");
  const [objLocation, setObjLocation] = useState("");
  const [objDesc, setObjDesc] = useState("");
  const [objModeling, setObjModeling] = useState<"MODELED" | "NOT_MODELED" | "INFO_ONLY">("NOT_MODELED");
  const [objArchived, setObjArchived] = useState(false);
  const [objProv, setObjProv] = useState<"" | AdminProvenanceValue>("OWNER_ENTERED");
  const [objObserved, setObjObserved] = useState(() => toLocalDatetimeInput());
  const [objSourceNote, setObjSourceNote] = useState("");
  const [objBaseVersion, setObjBaseVersion] = useState<number>(0);
  const [objDirty, setObjDirty] = useState(false);
  const [objSaving, setObjSaving] = useState(false);
  const [objError, setObjError] = useState("");
  const [objConflict, setObjConflict] = useState(false);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);

  const [agentLocked,setAgentLocked]=useState(false);
  function selectTab(tab: AdminTab) {
    if(activeTab==="agents" && agentLocked)return;
    navigateTo(`/admin?tab=${tab}`, { replace: false });
  }

  const loadObjectIntoForm = useCallback(
    (id: string, sourceList: AdminCatalogObject[] = snapshot.objects) => {
      setEditingObjId(id);
      setObjError("");
      setObjConflict(false);
      setObjDirty(false);
      if (id === "new") {
        setObjName("");
        setObjKind("fixture");
        setObjGroup("P507");
        setObjLocation("");
        setObjDesc("");
        setObjModeling("NOT_MODELED");
        setObjArchived(false);
        setObjProv("OWNER_ENTERED");
        setObjObserved(toLocalDatetimeInput());
        setObjSourceNote("");
        setObjBaseVersion(0);
        return;
      }
      const found = sourceList.find((o) => o.id === id);
      if (!found) return;
      setObjName(found.name);
      setObjKind(found.kind);
      setObjGroup(found.group_name);
      setObjLocation(found.location);
      setObjDesc(found.description);
      setObjModeling(found.modeling);
      setObjArchived(found.archived);
      setObjProv("");
      setObjObserved("");
      setObjSourceNote("");
      setObjBaseVersion(found.version);
    },
    [snapshot.objects],
  );

  useEffect(() => {
    if (editingObjId !== "new" && editingObj && !objDirty && editingObj.version !== objBaseVersion) {
      loadObjectIntoForm(editingObj.id, snapshot.objects);
    }
  }, [editingObjId, editingObj, objDirty, objBaseVersion, loadObjectIntoForm, snapshot.objects]);

  const kpis = useMemo(() => {
    const activeObjs = snapshot.objects.filter((o) => !o.archived);
    const eqStates = snapshot.states.filter((s) => s.state_type === "equipment_status");
    const eqCounts = { available: 0, maintenance: 0, offline: 0 };
    for (const st of eqStates) {
      const v = st.value.status as keyof typeof eqCounts | undefined;
      if (v && v in eqCounts) eqCounts[v] += 1;
    }
    return {
      activeObjects: activeObjs.length,
      archivedObjects: snapshot.objects.length - activeObjs.length,
      statesTotal: snapshot.states.length,
      eqCounts,
    };
  }, [snapshot]);

  const roomSchedule = snapshot.states.find(
    (s) => s.target_id === P507_ROOM_ID && s.state_type === "room_schedule",
  );

  const eqStatusFor = (id: string) =>
    snapshot.states.find((s) => s.target_id === id && s.state_type === "equipment_status")?.value.status;

  const filteredObjects = useMemo(() => {
    const q = objSearch.trim().toLowerCase();
    return snapshot.objects.filter((o) => {
      if (objStatusFilter === "archived" && !o.archived) return false;
      if (objStatusFilter !== "archived" && o.archived) return false;
      if (
        (objStatusFilter === "available" ||
          objStatusFilter === "maintenance" ||
          objStatusFilter === "offline") &&
        eqStatusFor(o.id) !== objStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        (o.logical_id ?? "").toLowerCase().includes(q) ||
        o.kind.toLowerCase().includes(q) ||
        o.group_name.toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.objects, snapshot.states, objSearch, objStatusFilter]);

  async function executeSaveObject() {
    setConfirmArchiveOpen(false);
    setObjError("");
    setObjConflict(false);
    if (!objName.trim() || !objKind.trim() || !objGroup.trim()) {
      setObjError("Vui lòng nhập đầy đủ Tên, Loại và Nhóm.");
      return;
    }
    if (!editingObj && !objProv) {
      setObjError("Vui lòng chọn nguồn dữ liệu khi tạo đối tượng mới.");
      return;
    }
    if (!objProv && (objObserved.trim() || objSourceNote.trim())) {
      setObjError("Chọn nguồn dữ liệu để lưu thời điểm quan sát hoặc ghi chú nguồn mới.");
      return;
    }
    if (objProv === "OWNER_ENTERED" && !objObserved.trim()) {
      setObjError("Nhập thời điểm quan sát cho dữ liệu do Admin ghi nhận (OWNER_ENTERED).");
      return;
    }
    let observedIso: string | null = null;
    if (objProv && objObserved.trim()) {
      const parsed = new Date(objObserved);
      if (!Number.isFinite(parsed.getTime())) {
        setObjError("Thời điểm quan sát không hợp lệ.");
        return;
      }
      observedIso = parsed.toISOString();
    }

    setObjSaving(true);
    try {
      const saved = await adminSaveCatalogObject(
        editingObj ? editingObj.id : null,
        {
          name: objName.trim(),
          kind: objKind.trim(),
          group_name: objGroup.trim(),
          description: objDesc.trim(),
          location: objLocation.trim(),
          modeling: editingObj?.logical_id ? "MODELED" : objModeling,
          archived: editingObj ? objArchived : false,
          expected_version: editingObj ? objBaseVersion : 0,
          ...(objProv
            ? {
                provenance: objProv,
                observed_at: observedIso,
                source_note: objSourceNote.trim(),
              }
            : {}),
        },
        account.csrf,
      );
      setEditingObjId(saved.id);
      setObjBaseVersion(saved.version);
      setObjDirty(false);
      triggerSyncRefresh();
      pushToast(`Đã lưu đối tượng ${saved.logical_id ?? saved.name} (v${saved.version}).`, "success");
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) {
        syncControllerRef.current?.stop();
        onSignedOut("expired");
        return;
      }
      setObjConflict(error instanceof AdminRequestError && error.status === 409);
      setObjError(adminErrorMessage(error));
    } finally {
      setObjSaving(false);
    }
  }

  function handleSaveObjectSubmit(e: FormEvent) {
    e.preventDefault();
    if (editingObj && !editingObj.archived && objArchived) {
      setConfirmArchiveOpen(true);
      return;
    }
    void executeSaveObject();
  }

  async function handleLogout() {
    if (activeTab==="agents" && agentLocked && !window.confirm("Rời trang khi còn thay đổi chưa lưu?")) return;
    syncControllerRef.current?.stop();
    visitorAbortRef.current?.abort();
    flushSync(() => setLoggingOut(true));
    try {
      await adminLogout(account.csrf);
    } catch {
      // Clear client auth state regardless
    }
    onSignedOut("logout");
  }

  const fetchStateHistoryForViewer = useCallback(
    async (stateId: string, afterVersion: number, signal?: AbortSignal) => {
      try {
        return await adminFetchStateHistory(stateId, afterVersion, signal);
      } catch (error) {
        if (error instanceof AdminRequestError && error.status === 401) {
          syncControllerRef.current?.stop();
          onSignedOut("expired");
        }
        throw error;
      }
    },
    [onSignedOut],
  );

  const adminViewerContext: AdminViewerContext = useMemo(
    () => ({
      sync,
      snapshotStatus,
      snapshotError,
      lastSyncedAt,
      lastSequence,
      hasSyncedOnce: lastSyncedAt !== null,
      refresh: triggerSyncRefresh,
      selectionHref: (key, currentSearch) => {
        const next = new URLSearchParams(currentSearch);
        next.set("tab", "viewer");
        if (key) next.set("obj", key);
        else next.delete("obj");
        return `/admin?${next.toString()}`;
      },
      buildProjection: (sceneIds, roomId, unplacedIds) =>
        buildAdminViewerProjection({
          snapshot,
          snapshotStatus,
          hasSyncedOnce: lastSyncedAt !== null,
          sync,
          sceneIds,
          roomId,
          unplacedIds,
        }),
      renderInspector: (args) => (
        <AdminInspectorPanel
          {...args}
          adminViewer={{
            sync,
            snapshotStatus,
            hasSyncedOnce: lastSyncedAt !== null,
          }}
          fetchStateHistory={fetchStateHistoryForViewer}
        />
      ),
    }),
    [
      sync,
      snapshotStatus,
      snapshotError,
      lastSyncedAt,
      lastSequence,
      snapshot,
      triggerSyncRefresh,
      fetchStateHistoryForViewer,
    ],
  );

  const objRemoteAhead = Boolean(editingObj && objDirty && editingObj.version !== objBaseVersion);

  if (loggingOut) {
    return (
      <main className="admin-login-wrap">
        <div className="panel" style={{ padding: "24px" }} role="status">
          Đang đăng xuất khỏi phiên quản trị…
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <aside className="admin-nav" aria-label="Menu quản trị">
        <div className="admin-nav-user">
          <div>
            <div style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>Người vận hành</div>
            <strong style={{ fontSize: "0.9rem" }}>{account.username}</strong>
          </div>
          <button type="button" className="btn btn-secondary btn-sm admin-mobile-logout" onClick={handleLogout}>
            <LogOut size={14} aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>

        <label className="admin-section-picker">
          <span>Mục quản trị</span>
          <select className="input" value={activeTab} disabled={activeTab==="agents" && agentLocked}
            onChange={e=>selectTab(e.target.value as AdminTab)}>
            {ADMIN_TABS.map(tab=><option value={tab.id} key={tab.id}>{tab.label}</option>)}
          </select>
        </label>
        <div className="admin-nav-list">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className="admin-nav-btn"
                aria-current={activeTab === tab.id ? "page" : undefined}
                disabled={activeTab==="agents" && agentLocked}
                onClick={() => selectTab(tab.id)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="admin-nav-footer">
          <a href="/visit/p507" className="btn btn-secondary btn-sm" onClick={(e) => agentLocked?e.preventDefault():onNavigate(e, "/visit/p507")}>
            Mở trình xem P507
          </a>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            <LogOut size={14} aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <section className="admin-main" aria-label="Nội dung quản trị">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", paddingBottom: "12px", borderBottom: "1px solid var(--border-hairline)" }}>
          <div>
            <h1 style={{ fontSize: "1.5rem" }}>Quản trị Digital Twin P507</h1>
            <p style={{ fontSize: "0.85rem" }}>
              {ADMIN_TABS.find(t=>t.id===activeTab)?.label} · {sync==="CONNECTED"?"Đã đồng bộ":sync==="CONNECTING"?"Đang kết nối":sync==="STALE"?"Cần cập nhật":"Mất kết nối"}
              {lastSyncedAt && ` · Cập nhật ${formatTimestampVi(lastSyncedAt)}`}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span
              className={`badge ${sync === "CONNECTED" ? "badge-ok" : sync === "CONNECTING" ? "badge-info" : sync === "STALE" ? "badge-warn" : "badge-danger"}`}
              data-testid="admin-sync"
            >
              {sync}
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={triggerSyncRefresh}>
              <RefreshCw size={14} aria-hidden="true" />
              <span>Đồng bộ lại</span>
            </button>
          </div>
        </div>

        <p className="task-context" role="status">{TASK_HELP[activeTab]}</p>
        {snapshotStatus === "error" && (
          <div className="notice-bar danger" role="alert" data-testid="admin-snapshot-error">
            <span>
              <strong>Lỗi nạp dữ liệu Admin:</strong> {snapshotError}
            </span>
          </div>
        )}

        {activeTab === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <nav className="admin-shortcuts" aria-label="Tác vụ thường dùng">
              {ADMIN_TABS.filter(({id}) => ["viewer","states","agents","sessions"].includes(id)).map(({id, icon: Icon, label}) =>
                <button key={id} type="button" onClick={() => selectTab(id)}>
                  <Icon size={18} aria-hidden="true" />
                  {id === "agents" ? "Quản lý hội thoại" : id === "states" ? "Cập nhật trạng thái" : id === "sessions" ? "Tra cứu phiên" : "Mở " + label}
                </button>
              )}
            </nav>
            <div className="notice-bar info" data-testid="admin-private-boundary">
              <div>
                <strong>Dữ liệu nội bộ.</strong> Mỗi lần cập nhật đều có lịch sử phiên bản.
                Khách chỉ thấy thông tin được phép công bố.
              </div>
            </div>
            <div className="kpi-strip">
              <div className="kpi-box">
                <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>Không gian AIRC</span>
                <span className="kpi-value">{1 + UNSURVEYED_AIRC_SPACES.length}</span>
                <span style={{ fontSize: "0.8rem" }}>1 P507 khả dụng · 2 chưa khảo sát</span>
              </div>
              <div className="kpi-box">
                <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>Đối tượng P507 (Đang mở)</span>
                <span className="kpi-value">{kpis.activeObjects}</span>
                <span style={{ fontSize: "0.8rem" }}>
                  Sẵn sàng: {kpis.eqCounts.available} · Bảo trì: {kpis.eqCounts.maintenance} · Offline: {kpis.eqCounts.offline}
                </span>
              </div>
              <div className="kpi-box">
                <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>Bản ghi trạng thái Admin</span>
                <span className="kpi-value">{kpis.statesTotal}</span>
                <span style={{ fontSize: "0.8rem" }}>Đã lưu trữ: {kpis.archivedObjects} đối tượng</span>
              </div>
              <div className="kpi-box">
                <span style={{ fontSize: "0.8rem", color: "var(--ink-muted)", fontWeight: 600 }}>Phiên thử M4 · 30 ngày UTC</span>
                <span className="kpi-value">
                  {visitorTotals.status === "loading"
                    ? "…"
                    : visitorTotals.status === "enabled"
                      ? visitorTotals.sessions
                      : visitorTotals.status === "error"
                        ? "Lỗi"
                        : "Tắt"}
                </span>
                <span style={{ fontSize: "0.8rem" }}>
                  {visitorTotals.status === "loading"
                    ? "Đang kiểm tra phiên mẫu…"
                    : visitorTotals.status === "enabled"
                      ? `${visitorTotals.events} sự kiện mẫu · Tách riêng khỏi Product`
                      : visitorTotals.status === "disabled" ? "Theo dõi M4 đang tắt" : "Chưa tải được số liệu M4"}
                </span>
              </div>
            </div>

            <div className="admin-split">
              <div className="panel" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <h3>Lịch phòng P507 (Admin)</h3>
                  <RoomScheduleBadge status={roomSchedule?.value.status} />
                </div>
                <p style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
                  {roomSchedule?.value.activity ?? "Chưa có lịch phòng trong kênh Admin"}
                </p>
                {roomSchedule && (
                  <span className="field-hint tabular">
                    v{roomSchedule.version} · {roomSchedule.provenance} · Ghi nhận{" "}
                    {formatTimestampVi(roomSchedule.committed_at)}
                  </span>
                )}
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => selectTab("states")}>
                    Cập nhật trạng thái / Lịch phòng
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => selectTab("sessions")}>
                    Báo cáo phiên &amp; Xuất CSV/JSON
                  </button>
                </div>
              </div>

              <div className="panel" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>
                <h3>Trạng thái ghi nhận gần nhất</h3>
                {snapshot.states.length === 0 ? (
                  <p style={{ fontSize: "0.85rem" }}>Chưa có bản ghi trạng thái nào trong Admin.</p>
                ) : (
                  snapshot.states.slice(0, 5).map((st) => {
                    const obj = snapshot.objects.find((o) => o.id === st.target_id);
                    return (
                      <div key={st.id} style={{ paddingBottom: "8px", borderBottom: "1px solid var(--border-hairline)", fontSize: "0.82rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
                          <strong className="mono">{obj?.logical_id ?? obj?.name ?? "P507"} · {st.state_type}</strong>
                          <span className="tabular" style={{ color: "var(--ink-muted)" }}>v{st.version}</span>
                        </div>
                        <div style={{ color: "var(--ink-secondary)" }}>
                          {Object.values(st.value).join(" · ")} ({st.provenance})
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "viewer" && (
          <div className="admin-viewer-frame" data-testid="admin-shared-viewer">
            <ViewerPage
              adapter={p507Viewer}
              search={search}
              onNavigate={onNavigate}
              adminViewer={adminViewerContext}
            />
          </div>
        )}

        {activeTab === "rooms" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="notice-bar info">
              <div>
                <strong>Thông tin phòng chỉ đọc:</strong> API hiện tại (<code>admin_catalog.py</code>)
                quản lý đối tượng và trạng thái bên trong <code>{P507_ROOM_CODE}</code>, chưa cung
                cấp endpoint sửa thông tin phòng hoặc thêm phòng khảo sát mới từ giao diện.
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã phòng</th>
                    <th>Tên không gian</th>
                    <th>Trạng thái</th>
                    <th>Kích thước</th>
                    <th>Đối tượng Admin</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">{P507_ROOM_CODE}</td>
                    <td><strong>Phòng nghiên cứu P507 (R5 Compact)</strong></td>
                    <td><RoomAvailabilityBadge available={true} /></td>
                    <td>{P507_R5_DIMENSIONS_LABEL}</td>
                    <td className="tabular">{snapshot.objects.length}</td>
                  </tr>
                  {UNSURVEYED_AIRC_SPACES.map((space) => (
                    <tr key={space.code}>
                      <td className="mono">{space.code}</td>
                      <td><strong>{space.name}</strong></td>
                      <td><RoomAvailabilityBadge available={false} /></td>
                      <td>{space.dimensionsLabel}</td>
                      <td className="tabular">0</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "objects" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h2>Danh mục đối tượng P507 ({filteredObjects.length})</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                data-testid="open-admin-shared-viewer"
                onClick={() => {
                  const targetKey = editingObj
                    ? EXPECTED_LOGICAL_BY_UUID.get(editingObj.id.toLowerCase()) ?? editingObj.id.toLowerCase()
                    : null;
                  navigateTo(
                    targetKey ? `/admin?tab=viewer&obj=${encodeURIComponent(targetKey)}` : "/admin?tab=viewer",
                    { replace: false },
                  );
                }}
              >
                <Compass size={15} aria-hidden="true" />
                <span>{editingObj ? "Xem đối tượng trong Shared Viewer" : "Mở Shared Viewer P507"}</span>
              </button>
            </div>

            <div className="admin-split">
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", minWidth: 0 }}>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  <input
                    type="search"
                    aria-label="Tìm kiếm đối tượng"
                    className="input"
                    style={{ flex: "1 1 200px" }}
                    placeholder="Tìm tên hoặc Logical ID…"
                    value={objSearch}
                    onChange={(e) => setObjSearch(e.target.value)}
                  />
                  <select
                    aria-label="Lọc trạng thái danh mục"
                    className="select"
                    style={{ width: "auto" }}
                    value={objStatusFilter}
                    onChange={(e) =>
                      setObjStatusFilter(
                        e.target.value as "active" | "archived" | "available" | "maintenance" | "offline",
                      )
                    }
                  >
                    <option value="active">Đang hiển thị</option>
                    <option value="archived">Đã lưu trữ</option>
                    <option value="available">Sẵn sàng</option>
                    <option value="maintenance">Bảo trì</option>
                    <option value="offline">Ngoại tuyến</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => loadObjectIntoForm("new")}
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>Thêm đối tượng</span>
                  </button>
                </div>

                <div className="table-wrap" style={{ maxHeight: "540px", overflowY: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID / Mức mô hình</th>
                        <th>Tên đối tượng</th>
                        <th>Nhóm</th>
                        <th>Phiên bản</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredObjects.length === 0 ? (
                        <tr>
                          <td colSpan={4} style={{ textAlign: "center", padding: "24px", color: "var(--ink-muted)" }}>
                            Không có đối tượng khớp bộ lọc.
                          </td>
                        </tr>
                      ) : (
                        filteredObjects.map((o) => (
                          <tr
                            key={o.id}
                            data-selected={editingObjId === o.id}
                            style={{ cursor: "pointer" }}
                            onClick={() => loadObjectIntoForm(o.id)}
                          >
                            <td className="mono" style={{ fontSize: "0.78rem" }}>
                              {o.logical_id ?? o.modeling}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: 0, minHeight: "auto", textAlign: "left", fontWeight: 600 }}
                                onClick={() => loadObjectIntoForm(o.id)}
                              >
                                {o.name}
                              </button>
                            </td>
                            <td>{o.group_name}</td>
                            <td className="tabular">v{o.version}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <form
                className="panel"
                style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }}
                onSubmit={handleSaveObjectSubmit}
                noValidate
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <h3>
                    {editingObj
                      ? `Sửa: ${editingObj.logical_id ?? editingObj.name}`
                      : "Thêm đối tượng mới (NOT_MODELED / INFO_ONLY)"}
                  </h3>
                  {objDirty && <span className="badge badge-warn">Chưa lưu</span>}
                </div>

                {objRemoteAhead && editingObj && (
                  <div className="notice-bar" role="status" data-testid="obj-remote-update">
                    <span>Phiên bản v{editingObj.version} vừa được cập nhật. Bản nháp vẫn được giữ.</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => loadObjectIntoForm(editingObj.id)}
                    >
                      Nạp bản mới
                    </button>
                  </div>
                )}

                {editingObj && (
                  <div style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }} className="mono">
                    UUID: {editingObj.id} · {editingObj.provenance}
                  </div>
                )}

                <div className="field">
                  <label className="field-label" htmlFor="obj-name">Tên đối tượng *</label>
                  <input
                    id="obj-name"
                    className="input"
                    maxLength={256}
                    required
                    value={objName}
                    onChange={(e) => {
                      setObjName(e.target.value);
                      setObjDirty(true);
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div className="field">
                    <label className="field-label" htmlFor="obj-kind">Loại *</label>
                    <input
                      id="obj-kind"
                      className="input"
                      maxLength={64}
                      required
                      value={objKind}
                      onChange={(e) => {
                        setObjKind(e.target.value);
                        setObjDirty(true);
                      }}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="obj-group">Nhóm *</label>
                    <input
                      id="obj-group"
                      className="input"
                      maxLength={64}
                      required
                      value={objGroup}
                      onChange={(e) => {
                        setObjGroup(e.target.value);
                        setObjDirty(true);
                      }}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="obj-loc">Vị trí mô tả</label>
                  <input
                    id="obj-loc"
                    className="input"
                    maxLength={256}
                    value={objLocation}
                    onChange={(e) => {
                      setObjLocation(e.target.value);
                      setObjDirty(true);
                    }}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="obj-desc">Mô tả</label>
                  <textarea
                    id="obj-desc"
                    className="textarea"
                    maxLength={512}
                    value={objDesc}
                    onChange={(e) => {
                      setObjDesc(e.target.value);
                      setObjDirty(true);
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div className="field">
                    <label className="field-label" htmlFor="obj-modeling">Mức mô hình hóa</label>
                    <select
                      id="obj-modeling"
                      className="select"
                      disabled={Boolean(editingObj?.logical_id)}
                      value={objModeling}
                      onChange={(e) => {
                        setObjModeling(e.target.value as "MODELED" | "NOT_MODELED" | "INFO_ONLY");
                        setObjDirty(true);
                      }}
                    >
                      {editingObj?.logical_id && <option value="MODELED">MODELED (R5)</option>}
                      <option value="NOT_MODELED">NOT_MODELED</option>
                      <option value="INFO_ONLY">INFO_ONLY</option>
                    </select>
                  </div>

                  <div className="field">
                    <label className="field-label" htmlFor="obj-prov">Nguồn dữ liệu</label>
                    <select
                      id="obj-prov"
                      className="select"
                      value={objProv}
                      onChange={(e) => {
                        setObjProv(e.target.value as "" | AdminProvenanceValue);
                        setObjDirty(true);
                      }}
                    >
                      {editingObj && <option value="">Giữ nguồn hiện tại</option>}
                      <option value="OWNER_ENTERED">OWNER_ENTERED / PENDING_VERIFICATION</option>
                      <option value="SYNTHETIC_TEST">SYNTHETIC_TEST / NOT_AIRC</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div className="field">
                    <label className="field-label" htmlFor="obj-observed">Thời điểm quan sát</label>
                    <input
                      id="obj-observed"
                      type="datetime-local"
                      step="1"
                      className="input"
                      value={objObserved}
                      onChange={(e) => {
                        setObjObserved(e.target.value);
                        setObjDirty(true);
                      }}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="obj-note">Ghi chú nguồn</label>
                    <input
                      id="obj-note"
                      className="input"
                      maxLength={256}
                      value={objSourceNote}
                      onChange={(e) => {
                        setObjSourceNote(e.target.value);
                        setObjDirty(true);
                      }}
                    />
                  </div>
                </div>

                {editingObj && (
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={objArchived}
                      onChange={(e) => {
                        setObjArchived(e.target.checked);
                        setObjDirty(true);
                      }}
                    />
                    <span>Lưu trữ đối tượng (ẩn khỏi danh sách hoạt động nhưng giữ lịch sử)</span>
                  </label>
                )}

                {objError && (
                  <div className="notice-bar danger" role="alert" data-testid="obj-error-banner">
                    <span>{objError}</span>
                    {objConflict && editingObj && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => loadObjectIntoForm(editingObj.id)}
                      >
                        Nạp v{editingObj.version}
                      </button>
                    )}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={objSaving} data-testid="save-object-btn">
                  {objSaving ? "Đang lưu…" : editingObj ? "Lưu danh mục" : "Tạo đối tượng mới"}
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === "states" && (
          <AdminStatesTab
            objects={snapshot.objects}
            states={snapshot.states}
            csrf={account.csrf}
            onAuthExpired={() => {
              syncControllerRef.current?.stop();
              onSignedOut("expired");
            }}
            onSaved={triggerSyncRefresh}
          />
        )}

        {activeTab === "agents" && agentsEnabled && (
          <Suspense fallback={null}><AgentAdmin onLock={setAgentLocked} csrf={account.csrf} onSignedOut={() => {
            syncControllerRef.current?.stop();
            onSignedOut("expired");
          }} /></Suspense>
        )}
        {activeTab === "history" && (
          <AdminHistoryTab
            objects={snapshot.objects}
            states={snapshot.states}
            onAuthExpired={() => {
              syncControllerRef.current?.stop();
              onSignedOut("expired");
            }}
          />
        )}

        {activeTab === "legacy" && (
          <AdminSessionsTab
            csrf={account.csrf}
            onAuthExpired={() => {
              syncControllerRef.current?.stop();
              onSignedOut("expired");
            }}
          />
        )}

        {activeTab === "feedback" && (
          <AdminFeedbackTab
            csrf={account.csrf}
            onAuthExpired={() => {
              syncControllerRef.current?.stop();
              onSignedOut("expired");
            }}
          />
        )}
        {(activeTab === "reports" || activeTab === "sessions") && (
          <AdminProductReports
            key={activeTab}
            initialMode={activeTab === "sessions" ? "sessions" : "overview"}
            csrf={account.csrf}
            onAuthExpired={() => {
              syncControllerRef.current?.stop();
              onSignedOut("expired");
            }}
          />
        )}
      </section>

      <ConfirmDialog
        open={confirmArchiveOpen}
        title="Lưu trữ đối tượng này?"
        description="Đối tượng sẽ chuyển sang trạng thái đã lưu trữ và chặn ghi trạng thái mới, trong khi lịch sử vẫn được giữ nguyên."
        confirmLabel="Xác nhận lưu trữ"
        tone="danger"
        onConfirm={() => void executeSaveObject()}
        onCancel={() => setConfirmArchiveOpen(false)}
      />
    </main>
  );
}
