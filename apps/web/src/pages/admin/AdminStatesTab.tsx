import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Globe, Lock, RefreshCw } from "lucide-react";
import {
  adminErrorMessage,
  adminFetchPublicStates,
  adminSaveState,
  AdminRequestError,
  describePublicStatesError,
  type AdminCatalogObject,
  type AdminProvenanceValue,
  type AdminTwinState,
  type PublicTwinState,
} from "../../api/admin.ts";
import { EquipmentStatusBadge, RoomScheduleBadge } from "../../components/StatusBadge.tsx";
import { useToast } from "../../components/ToastRegion.tsx";
import { P507_CATALOG_UUID_MAP, P507_ROOM_ID } from "../../features/p507/catalogMetadata.ts";
import { formatTimestampVi } from "../../features/p507/timeFormat.ts";
import { subscribe } from "../../features/realtime/client.ts";

const publicObjectIds = new Set(Object.values(P507_CATALOG_UUID_MAP));

function toLocalDatetimeInput(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date();
  if (!Number.isFinite(date.getTime())) return toLocalDatetimeInput();
  const tzOffsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 19);
}

function provenanceDefault(label?: string | null): AdminProvenanceValue {
  return label?.startsWith("SYNTHETIC_TEST") ? "SYNTHETIC_TEST" : "OWNER_ENTERED";
}

interface AdminStatesTabProps {
  objects: AdminCatalogObject[];
  states: AdminTwinState[];
  csrf: string;
  onAuthExpired: () => void;
  onSaved: () => void;
}

export function AdminStatesTab({
  objects,
  states,
  csrf,
  onAuthExpired,
  onSaved,
}: AdminStatesTabProps) {
  const { pushToast } = useToast();

  const activeObjects = useMemo(() => objects.filter((o) => !o.archived), [objects]);
  const [selectedObjId, setSelectedObjId] = useState<string>(activeObjects[0]?.id ?? "");
  const [publicLoad, setPublicLoad] = useState<{
    status: "loading" | "ready" | "error";
    rows: PublicTwinState[];
    error: string;
    checkedAt: string | null;
  }>({ status: "loading", rows: [], error: "", checkedAt: null });
  const [publicRefreshKey, setPublicRefreshKey] = useState(0);
  const [publicLive, setPublicLive] = useState({ status: "connecting", sequence: 0 });

  useEffect(() => subscribe(P507_ROOM_ID, publicObjectIds, ({ status, sequence }) => {
    setPublicLive((previous) => previous.status === status && previous.sequence === sequence
      ? previous : { status, sequence });
  }), []);

  useEffect(() => {
    const controller = new AbortController();
    setPublicLoad((prev) => ({ ...prev, status: "loading", error: "" }));
    adminFetchPublicStates(P507_ROOM_ID, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) {
          setPublicLoad({
            status: "ready",
            rows,
            error: "",
            checkedAt: new Date().toISOString(),
          });
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setPublicLoad({
          status: "error",
          rows: [],
          error: describePublicStatesError(error),
          checkedAt: new Date().toISOString(),
        });
      });
    return () => controller.abort();
  }, [publicLive, publicRefreshKey]);

  const publicStates = publicLoad.rows;

  const roomSchedule = states.find(
    (s) => s.target_id === P507_ROOM_ID && s.state_type === "room_schedule",
  );
  const publicRoomSchedule = publicStates.find(
    (s) => s.target_id === P507_ROOM_ID && s.state_type === "room_schedule",
  );
  const eqState = states.find(
    (s) => s.target_id === selectedObjId && s.state_type === "equipment_status",
  );
  const publicEqState = publicStates.find(
    (s) => s.target_id === selectedObjId && s.state_type === "equipment_status",
  );
  const exState = states.find(
    (s) => s.target_id === selectedObjId && s.state_type === "exhibit_info",
  );
  const publicExState = publicStates.find(
    (s) => s.target_id === selectedObjId && s.state_type === "exhibit_info",
  );

  // Room schedule form (dirty + baseVersion tracking)
  const [schedStatus, setSchedStatus] = useState<"free" | "occupied" | "closed">(
    (roomSchedule?.value.status as "free" | "occupied" | "closed" | undefined) ?? "occupied",
  );
  const [schedActivity, setSchedActivity] = useState(roomSchedule?.value.activity ?? "");
  const [schedProv, setSchedProv] = useState<AdminProvenanceValue>(() =>
    provenanceDefault(roomSchedule?.provenance),
  );
  const [schedObserved, setSchedObserved] = useState(() => toLocalDatetimeInput());
  const [schedNote, setSchedNote] = useState(roomSchedule?.source_note ?? "");
  const [schedBaseVersion, setSchedBaseVersion] = useState(roomSchedule?.version ?? 0);
  const [schedDirty, setSchedDirty] = useState(false);
  const [schedSaving, setSchedSaving] = useState(false);
  const [schedError, setSchedError] = useState("");
  const [schedConflict, setSchedConflict] = useState(false);

  // Equipment status form
  const [eqStatus, setEqStatus] = useState<"available" | "maintenance" | "offline">(
    (eqState?.value.status as "available" | "maintenance" | "offline" | undefined) ?? "available",
  );
  const [eqProv, setEqProv] = useState<AdminProvenanceValue>(() =>
    provenanceDefault(eqState?.provenance),
  );
  const [eqObserved, setEqObserved] = useState(() => toLocalDatetimeInput());
  const [eqNote, setEqNote] = useState(eqState?.source_note ?? "");
  const [eqBaseVersion, setEqBaseVersion] = useState(eqState?.version ?? 0);
  const [eqDirty, setEqDirty] = useState(false);
  const [eqSaving, setEqSaving] = useState(false);
  const [eqError, setEqError] = useState("");
  const [eqConflict, setEqConflict] = useState(false);

  // Exhibit info form
  const [exTitle, setExTitle] = useState(exState?.value.title ?? "");
  const [exText, setExText] = useState(exState?.value.text ?? "");
  const [exProv, setExProv] = useState<AdminProvenanceValue>(() =>
    provenanceDefault(exState?.provenance),
  );
  const [exObserved, setExObserved] = useState(() => toLocalDatetimeInput());
  const [exNote, setExNote] = useState(exState?.source_note ?? "");
  const [exBaseVersion, setExBaseVersion] = useState(exState?.version ?? 0);
  const [exDirty, setExDirty] = useState(false);
  const [exSaving, setExSaving] = useState(false);
  const [exError, setExError] = useState("");
  const [exConflict, setExConflict] = useState(false);

  const loadSchedule = useCallback(() => {
    setSchedStatus(
      (roomSchedule?.value.status as "free" | "occupied" | "closed" | undefined) ?? "occupied",
    );
    setSchedActivity(roomSchedule?.value.activity ?? "");
    setSchedProv(provenanceDefault(roomSchedule?.provenance));
    setSchedObserved(toLocalDatetimeInput());
    setSchedNote(roomSchedule?.source_note ?? "");
    setSchedBaseVersion(roomSchedule?.version ?? 0);
    setSchedDirty(false);
    setSchedError("");
    setSchedConflict(false);
  }, [roomSchedule]);

  const loadEquipment = useCallback(() => {
    setEqStatus(
      (eqState?.value.status as "available" | "maintenance" | "offline" | undefined) ?? "available",
    );
    setEqProv(provenanceDefault(eqState?.provenance));
    setEqObserved(toLocalDatetimeInput());
    setEqNote(eqState?.source_note ?? "");
    setEqBaseVersion(eqState?.version ?? 0);
    setEqDirty(false);
    setEqError("");
    setEqConflict(false);
  }, [eqState]);

  const loadExhibit = useCallback(() => {
    setExTitle(exState?.value.title ?? "");
    setExText(exState?.value.text ?? "");
    setExProv(provenanceDefault(exState?.provenance));
    setExObserved(toLocalDatetimeInput());
    setExNote(exState?.source_note ?? "");
    setExBaseVersion(exState?.version ?? 0);
    setExDirty(false);
    setExError("");
    setExConflict(false);
  }, [exState]);

  useEffect(() => {
    if (selectedObjId && activeObjects.some((o) => o.id === selectedObjId)) return;
    setSelectedObjId(activeObjects[0]?.id ?? "");
  }, [activeObjects, selectedObjId]);

  useEffect(() => {
    loadEquipment();
    loadExhibit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedObjId]);

  useEffect(() => {
    const ver = roomSchedule?.version ?? 0;
    if (!schedDirty && ver !== schedBaseVersion) loadSchedule();
  }, [roomSchedule?.version, schedDirty, schedBaseVersion, loadSchedule]);

  useEffect(() => {
    const ver = eqState?.version ?? 0;
    if (!eqDirty && ver !== eqBaseVersion) loadEquipment();
  }, [eqState?.version, eqDirty, eqBaseVersion, loadEquipment]);

  useEffect(() => {
    const ver = exState?.version ?? 0;
    if (!exDirty && ver !== exBaseVersion) loadExhibit();
  }, [exState?.version, exDirty, exBaseVersion, loadExhibit]);

  async function handleSaveSchedule(e: FormEvent) {
    e.preventDefault();
    setSchedError("");
    setSchedConflict(false);
    const trimmed = schedActivity.trim();
    if (!trimmed) {
      setSchedError("Vui lòng nhập nội dung hoạt động cho lịch phòng.");
      return;
    }
    const parsed = new Date(schedObserved);
    if (!Number.isFinite(parsed.getTime())) {
      setSchedError("Thời điểm quan sát không hợp lệ.");
      return;
    }
    setSchedSaving(true);
    try {
      const res = await adminSaveState(
        {
          target_id: P507_ROOM_ID,
          state_type: "room_schedule",
          value: { status: schedStatus, activity: trimmed },
          observed_at: parsed.toISOString(),
          source_note: schedNote.trim(),
          provenance: schedProv,
          expected_version: schedBaseVersion,
        },
        csrf,
      );
      setSchedBaseVersion(res.state.version);
      setSchedDirty(false);
      onSaved();
      pushToast(`Đã lưu lịch phòng P507 (v${res.state.version}).`, "success");
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) {
        onAuthExpired();
        return;
      }
      setSchedConflict(error instanceof AdminRequestError && error.status === 409);
      setSchedError(adminErrorMessage(error));
    } finally {
      setSchedSaving(false);
    }
  }

  async function handleSaveEquipment(e: FormEvent) {
    e.preventDefault();
    if (!selectedObjId) return;
    setEqError("");
    setEqConflict(false);
    const parsed = new Date(eqObserved);
    if (!Number.isFinite(parsed.getTime())) {
      setEqError("Thời điểm quan sát không hợp lệ.");
      return;
    }
    setEqSaving(true);
    try {
      const res = await adminSaveState(
        {
          target_id: selectedObjId,
          state_type: "equipment_status",
          value: { status: eqStatus },
          observed_at: parsed.toISOString(),
          source_note: eqNote.trim(),
          provenance: eqProv,
          expected_version: eqBaseVersion,
        },
        csrf,
      );
      setEqBaseVersion(res.state.version);
      setEqDirty(false);
      onSaved();
      pushToast(`Đã lưu tình trạng thiết bị (v${res.state.version}).`, "success");
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) {
        onAuthExpired();
        return;
      }
      setEqConflict(error instanceof AdminRequestError && error.status === 409);
      setEqError(adminErrorMessage(error));
    } finally {
      setEqSaving(false);
    }
  }

  async function handleSaveExhibit(e: FormEvent) {
    e.preventDefault();
    if (!selectedObjId) return;
    setExError("");
    setExConflict(false);
    const title = exTitle.trim();
    if (!title) {
      setExError("Vui lòng nhập tiêu đề trưng bày.");
      return;
    }
    const parsed = new Date(exObserved);
    if (!Number.isFinite(parsed.getTime())) {
      setExError("Thời điểm quan sát không hợp lệ.");
      return;
    }
    setExSaving(true);
    try {
      const res = await adminSaveState(
        {
          target_id: selectedObjId,
          state_type: "exhibit_info",
          value: { title, text: exText.trim() },
          observed_at: parsed.toISOString(),
          source_note: exNote.trim(),
          provenance: exProv,
          expected_version: exBaseVersion,
        },
        csrf,
      );
      setExBaseVersion(res.state.version);
      setExDirty(false);
      onSaved();
      pushToast(`Đã lưu thông tin trưng bày (v${res.state.version}).`, "success");
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) {
        onAuthExpired();
        return;
      }
      setExConflict(error instanceof AdminRequestError && error.status === 409);
      setExError(adminErrorMessage(error));
    } finally {
      setExSaving(false);
    }
  }

  const selectedObj = activeObjects.find((o) => o.id === selectedObjId);
  const schedRemoteAhead = schedDirty && (roomSchedule?.version ?? 0) !== schedBaseVersion;
  const eqRemoteAhead = eqDirty && (eqState?.version ?? 0) !== eqBaseVersion;
  const exRemoteAhead = exDirty && (exState?.version ?? 0) !== exBaseVersion;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="notice-bar info" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 320px" }}>
          <strong>Ranh giới Private Admin → Public Viewer:</strong> Mọi thao tác lưu tại đây ghi vào
          kênh riêng tư (<code>audience=&quot;admin&quot;</code>) và <strong>không tự động công bố</strong>{" "}
          sang Viewer công khai (<code>audience=&quot;public&quot;</code>).
          {publicLoad.checkedAt && (
            <span style={{ display: "block", fontSize: "0.78rem", color: "var(--ink-muted)", marginTop: "4px" }}>
              Kiểm tra kênh công khai lúc {formatTimestampVi(publicLoad.checkedAt)}
              {publicLive.status !== "connected" && " · Chưa đồng bộ realtime"}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPublicRefreshKey((k) => k + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Làm mới kênh công khai</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled
            aria-disabled="true"
            data-testid="publish-contract-blocked"
            title="Chờ hợp đồng publish chính thức từ backend để duyệt bản Admin sang kênh công khai"
          >
            <Lock size={14} aria-hidden="true" />
            <span>Công bố ra Viewer (Chờ contract)</span>
          </button>
        </div>
      </div>

      {publicLoad.status === "error" && (
        <div className="notice-bar danger" role="alert" data-testid="public-states-error">
          <span>
            <strong>Lỗi đọc kênh công khai Public Viewer:</strong> {publicLoad.error} Không hiển thị
            trạng thái rỗng giả khi kiểm tra thất bại.
          </span>
        </div>
      )}

      {/* 1. Room Schedule */}
      <section className="panel" style={{ padding: "18px" }} aria-label="Cập nhật lịch phòng P507">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "14px" }}>
          <div>
            <h3>1. Lịch phòng P507 (room_schedule)</h3>
            {roomSchedule && (
              <p style={{ fontSize: "0.8rem" }} className="tabular">
                Bản chỉnh: v{schedBaseVersion} · Máy chủ: v{roomSchedule.version} · Ghi nhận{" "}
                {formatTimestampVi(roomSchedule.committed_at)}
              </p>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            {schedDirty && <span className="badge badge-warn">Chưa lưu</span>}
            <span className="badge badge-neutral" data-testid="sched-visibility-status">
              <Lock size={12} aria-hidden="true" />
              {publicLoad.status === "error"
                ? "Public: lỗi kiểm tra API"
                : publicLoad.status === "loading"
                  ? "Public: đang kiểm tra…"
                  : publicRoomSchedule
                    ? "Public: đã có bản synthetic"
                    : "Chưa công bố công khai"}
            </span>
            <RoomScheduleBadge status={roomSchedule?.value.status} />
          </div>
        </div>

        <div
          className="panel-subtle"
          style={{ padding: "10px 12px", marginBottom: "12px", fontSize: "0.8rem", display: "flex", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}
          data-testid="sched-boundary-summary"
        >
          <div>
            <strong>Admin Private:</strong>{" "}
            {roomSchedule
              ? `v${roomSchedule.version} · ${roomSchedule.value.status} (${roomSchedule.provenance})`
              : "Chưa có bản ghi Admin"}
          </div>
          <div style={{ color: "var(--ink-secondary)" }}>
            <Globe size={13} aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 4 }} />
            <strong>Public Viewer:</strong>{" "}
            {publicLoad.status === "error"
              ? `Không kiểm tra được (${publicLoad.error})`
              : publicLoad.status === "loading"
                ? "Đang kiểm tra kênh công khai…"
                : publicRoomSchedule
                  ? `v${publicRoomSchedule.version} · ${publicRoomSchedule.value.status} · "${publicRoomSchedule.value.activity}" (${publicRoomSchedule.source_kind})`
                  : "Chưa công bố (không tự lấy từ Admin)"}
          </div>
        </div>

        {schedRemoteAhead && (
          <div className="notice-bar" role="status" style={{ marginBottom: "12px" }} data-testid="sched-remote-update">
            <div>
              <strong>Phát hiện phiên bản mới v{roomSchedule?.version}:</strong> Bản nháp của bạn
              đang được giữ nguyên.
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadSchedule}>
              <RefreshCw size={14} aria-hidden="true" />
              <span>Nạp bản mới</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSaveSchedule} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }} noValidate>
          <div className="field">
            <label className="field-label" htmlFor="sched-status">Trạng thái phòng</label>
            <select
              id="sched-status"
              className="select"
              value={schedStatus}
              onChange={(e) => {
                setSchedStatus(e.target.value as "free" | "occupied" | "closed");
                setSchedDirty(true);
              }}
            >
              <option value="free">Đang trống (free)</option>
              <option value="occupied">Đang sử dụng (occupied)</option>
              <option value="closed">Đóng cửa (closed)</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sched-prov">Nguồn dữ liệu</label>
            <select
              id="sched-prov"
              className="select"
              value={schedProv}
              onChange={(e) => {
                setSchedProv(e.target.value as AdminProvenanceValue);
                setSchedDirty(true);
              }}
            >
              <option value="OWNER_ENTERED">OWNER_ENTERED / PENDING_VERIFICATION</option>
              <option value="SYNTHETIC_TEST">SYNTHETIC_TEST / NOT_AIRC</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="sched-observed">Thời điểm quan sát</label>
            <input
              id="sched-observed"
              type="datetime-local"
              step="1"
              className="input"
              value={schedObserved}
              onChange={(e) => {
                setSchedObserved(e.target.value);
                setSchedDirty(true);
              }}
              required
            />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label className="field-label" htmlFor="sched-activity">Hoạt động / Ghi chú lịch phòng *</label>
            <input
              id="sched-activity"
              className="input"
              maxLength={160}
              required
              aria-invalid={Boolean(schedError)}
              value={schedActivity}
              onChange={(e) => {
                setSchedActivity(e.target.value);
                setSchedDirty(true);
                if (schedError) setSchedError("");
              }}
            />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label className="field-label" htmlFor="sched-note">Ghi chú nguồn</label>
            <input
              id="sched-note"
              className="input"
              maxLength={256}
              value={schedNote}
              onChange={(e) => {
                setSchedNote(e.target.value);
                setSchedDirty(true);
              }}
            />
          </div>

          {schedError && (
            <div className="notice-bar danger" role="alert" style={{ gridColumn: "1 / -1" }} data-testid="sched-error-banner">
              <span>{schedError}</span>
              {schedConflict && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadSchedule}>
                  Nạp v{roomSchedule?.version ?? 0}
                </button>
              )}
            </div>
          )}

          <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: "8px", flexWrap: "wrap" }}>
            {schedDirty && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadSchedule}>
                Hoàn tác
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={schedSaving} data-testid="save-room-schedule">
              {schedSaving ? "Đang lưu…" : "Lưu lịch phòng"}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Object Equipment & Exhibit */}
      <section className="panel" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <div className="field">
          <label className="field-label" htmlFor="state-target-object">
            2. Chọn đối tượng P507 để cập nhật Tình trạng thiết bị / Thông tin trưng bày
          </label>
          <select
            id="state-target-object"
            className="select"
            value={selectedObjId}
            onChange={(e) => setSelectedObjId(e.target.value)}
            disabled={activeObjects.length === 0}
          >
            {activeObjects.length === 0 ? (
              <option value="">Chưa có đối tượng nào trong Catalog</option>
            ) : (
              activeObjects.map((o) => (
                <option key={o.id} value={o.id}>
                  {(o.logical_id ?? o.modeling) + " — " + o.name}
                </option>
              ))
            )}
          </select>
          {selectedObj && (
            <span className="field-hint mono">
              UUID: {selectedObj.id} · Nhóm: {selectedObj.group_name}
            </span>
          )}
        </div>

        {selectedObj && (
          <div className="admin-split">
            <form onSubmit={handleSaveEquipment} className="panel-subtle" style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "12px" }} noValidate>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <h3>Tình trạng thiết bị</h3>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  {eqDirty && <span className="badge badge-warn">Chưa lưu</span>}
                  <EquipmentStatusBadge status={eqState?.value.status} />
                </div>
              </div>

              {eqRemoteAhead && (
                <div className="notice-bar" role="status" data-testid="eq-remote-update">
                  <span>Có bản mới v{eqState?.version}. Bản nháp được giữ nguyên.</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={loadEquipment}>
                    Nạp bản mới
                  </button>
                </div>
              )}

              <div className="field">
                <label className="field-label" htmlFor="eq-status">Trạng thái</label>
                <select
                  id="eq-status"
                  className="select"
                  value={eqStatus}
                  onChange={(e) => {
                    setEqStatus(e.target.value as "available" | "maintenance" | "offline");
                    setEqDirty(true);
                  }}
                >
                  <option value="available">Sẵn sàng (available)</option>
                  <option value="maintenance">Đang bảo trì (maintenance)</option>
                  <option value="offline">Ngoại tuyến (offline)</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="eq-prov">Nguồn dữ liệu</label>
                <select
                  id="eq-prov"
                  className="select"
                  value={eqProv}
                  onChange={(e) => {
                    setEqProv(e.target.value as AdminProvenanceValue);
                    setEqDirty(true);
                  }}
                >
                  <option value="OWNER_ENTERED">OWNER_ENTERED / PENDING_VERIFICATION</option>
                  <option value="SYNTHETIC_TEST">SYNTHETIC_TEST / NOT_AIRC</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="eq-observed">Thời điểm quan sát</label>
                <input
                  id="eq-observed"
                  type="datetime-local"
                  step="1"
                  className="input"
                  value={eqObserved}
                  onChange={(e) => {
                    setEqObserved(e.target.value);
                    setEqDirty(true);
                  }}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="eq-note">Ghi chú nguồn</label>
                <input
                  id="eq-note"
                  className="input"
                  maxLength={256}
                  value={eqNote}
                  onChange={(e) => {
                    setEqNote(e.target.value);
                    setEqDirty(true);
                  }}
                />
              </div>

              <span className="field-hint tabular">
                Admin Private: v{eqBaseVersion} · Máy chủ: v{eqState?.version ?? 0} · Public Viewer:{" "}
                {publicLoad.status === "error"
                  ? "Lỗi kiểm tra API"
                  : publicLoad.status === "loading"
                    ? "Đang kiểm tra…"
                    : publicEqState
                      ? `v${publicEqState.version} (${publicEqState.value.status})`
                      : "Chưa công bố"}
              </span>

              {eqError && (
                <div className="notice-bar danger" role="alert" data-testid="eq-error-banner">
                  <span>{eqError}</span>
                  {eqConflict && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadEquipment}>
                      Nạp v{eqState?.version ?? 0}
                    </button>
                  )}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={eqSaving} data-testid="save-equipment-status">
                {eqSaving ? "Đang lưu…" : "Lưu tình trạng thiết bị"}
              </button>
            </form>

            <form onSubmit={handleSaveExhibit} className="panel-subtle" style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "12px" }} noValidate>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <h3>Thông tin trưng bày</h3>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  {exDirty && <span className="badge badge-warn">Chưa lưu</span>}
                  <span className="badge badge-neutral tabular">
                    {exState ? `v${exState.version}` : "Chưa có"}
                  </span>
                </div>
              </div>

              {exRemoteAhead && (
                <div className="notice-bar" role="status" data-testid="ex-remote-update">
                  <span>Có bản mới v{exState?.version}. Bản nháp được giữ nguyên.</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={loadExhibit}>
                    Nạp bản mới
                  </button>
                </div>
              )}

              <div className="field">
                <label className="field-label" htmlFor="ex-title">Tiêu đề trưng bày *</label>
                <input
                  id="ex-title"
                  className="input"
                  maxLength={160}
                  required
                  value={exTitle}
                  onChange={(e) => {
                    setExTitle(e.target.value);
                    setExDirty(true);
                    if (exError) setExError("");
                  }}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="ex-text">Nội dung mô tả</label>
                <textarea
                  id="ex-text"
                  className="textarea"
                  maxLength={800}
                  value={exText}
                  onChange={(e) => {
                    setExText(e.target.value);
                    setExDirty(true);
                  }}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="ex-prov">Nguồn dữ liệu</label>
                <select
                  id="ex-prov"
                  className="select"
                  value={exProv}
                  onChange={(e) => {
                    setExProv(e.target.value as AdminProvenanceValue);
                    setExDirty(true);
                  }}
                >
                  <option value="OWNER_ENTERED">OWNER_ENTERED / PENDING_VERIFICATION</option>
                  <option value="SYNTHETIC_TEST">SYNTHETIC_TEST / NOT_AIRC</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="ex-observed">Thời điểm quan sát</label>
                <input
                  id="ex-observed"
                  type="datetime-local"
                  step="1"
                  className="input"
                  value={exObserved}
                  onChange={(e) => {
                    setExObserved(e.target.value);
                    setExDirty(true);
                  }}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="ex-note">Ghi chú nguồn</label>
                <input
                  id="ex-note"
                  className="input"
                  maxLength={256}
                  value={exNote}
                  onChange={(e) => {
                    setExNote(e.target.value);
                    setExDirty(true);
                  }}
                />
              </div>

              <span className="field-hint tabular">
                Admin Private: v{exBaseVersion} · Máy chủ: v{exState?.version ?? 0} · Public Viewer:{" "}
                {publicLoad.status === "error"
                  ? "Lỗi kiểm tra API"
                  : publicLoad.status === "loading"
                    ? "Đang kiểm tra…"
                    : publicExState
                      ? `v${publicExState.version} ("${publicExState.value.title}")`
                      : "Chưa công bố"}
              </span>

              {exError && (
                <div className="notice-bar danger" role="alert" data-testid="ex-error-banner">
                  <span>{exError}</span>
                  {exConflict && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadExhibit}>
                      Nạp v{exState?.version ?? 0}
                    </button>
                  )}
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={exSaving} data-testid="save-exhibit-info">
                {exSaving ? "Đang lưu…" : "Lưu thông tin trưng bày"}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
