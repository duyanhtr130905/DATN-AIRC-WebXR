import { useCallback, useEffect, useMemo, useState } from "react";
import { CatalogError, readObjects, readRooms, readStates } from "../../api/catalog.ts";
import type { LiveConnectionState } from "../../components/StatusBadge.tsx";
import type { CatalogObject, Room, TwinState } from "../live/contracts.ts";
import { subscribe } from "../realtime/client.ts";
import type { Replica } from "../realtime/reducer.ts";
import { p507RoomIdentity, type RoomIdentity } from "../rooms/registry.ts";
import { P507_ROOM_CODE, P507_ROOM_ID, P507_UNPLACED_SET } from "./catalogMetadata.ts";
import {
  CatalogMappingError,
  reconcileP507CatalogRows,
  resolveLogicalMapping,
  type DigitalTwinCatalogPhase,
  type MappingResolution,
  type ReconciledCatalog,
} from "./mappingAdapter.ts";

export interface P507DigitalTwinState {
  phase: DigitalTwinCatalogPhase;
  connectionStatus: LiveConnectionState;
  errorMessage: string;
  rooms: Room[];
  p507Room: Room | null;
  objectsByLogicalId: Map<string, CatalogObject>;
  reconciledCatalog: ReconciledCatalog | null;
  resolveMapping: (logicalId: string) => MappingResolution;
  replica: Replica | null;
  roomSchedule: TwinState | null;
  statesByLogicalId: Map<string, TwinState[]>;
  reload: () => void;
}

function describeCatalogError(error: unknown, name = "P507"): string {
  if (error instanceof CatalogMappingError) {
    return `Mapping Catalog không hợp lệ: ${error.message}`;
  }
  if (error instanceof CatalogError) {
    if (error.kind === "unavailable") return "Cơ sở dữ liệu hoặc dịch vụ Catalog chưa sẵn sàng (503).";
    if (error.kind === "network" || error.kind === "timeout") {
      return "Máy chủ backend chưa kết nối hoặc quá thời gian phản hồi.";
    }
    if (error.kind === "not_found") return `Không tìm thấy phòng ${name} trong Catalog công khai.`;
    if (error.kind === "contract") return "Phản hồi Catalog không khớp hợp đồng.";
  }
  return `Không thể xác minh Catalog ${name}; giữ chế độ xem 3D cục bộ.`;
}

export interface RoomCatalogProfile {
  room: RoomIdentity;
  name: string;
  unplaced: ReadonlySet<string>;
  expectedCount: number;
  reconcile: (rows: CatalogObject[]) => ReconciledCatalog;
}

const p507Profile: RoomCatalogProfile = {
  room: p507RoomIdentity,
  name: "P507",
  unplaced: P507_UNPLACED_SET,
  expectedCount: 150,
  reconcile: reconcileP507CatalogRows,
};

export function useP507DigitalTwin(): P507DigitalTwinState {
  return useRoomDigitalTwin(p507Profile);
}

export function useRoomDigitalTwin(profile: RoomCatalogProfile, enabled = true): P507DigitalTwinState {
  const { room: { roomId, catalogCode, packageRevision }, name, expectedCount, reconcile, unplaced } = profile;
  const [revision, setRevision] = useState(0);
  const [phase, setPhase] = useState<DigitalTwinCatalogPhase>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [p507Room, setP507Room] = useState<Room | null>(null);
  const [reconciledCatalog, setReconciledCatalog] = useState<ReconciledCatalog | null>(null);
  const [replica, setReplica] = useState<Replica | null>(null);

  const reload = useCallback(() => {
    setRevision((v) => v + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setPhase("loading");
      setErrorMessage("");
      setRooms([]);
      setP507Room(null);
      setReconciledCatalog(null);
      setReplica(null);
      return;
    }
    const controller = new AbortController();
    let active = true;
    setPhase("loading");
    setErrorMessage("");
    setP507Room(null);
    setReconciledCatalog(null);
    setReplica(null);

    readRooms(controller.signal)
      .then(async (allRooms) => {
        if (!active) return;
        setRooms(allRooms);
        const found = allRooms.find((r) => r.id === roomId && r.code === catalogCode) ?? null;
        if (!found) {
          setErrorMessage(`Catalog backend đang hoạt động nhưng chưa seed phòng ${catalogCode}.`);
          setPhase("unseeded");
          return;
        }
        if (found.source_kind !== "synthetic") {
          setErrorMessage(`Nguồn phòng ${catalogCode} không khớp hợp đồng synthetic.`);
          setPhase("invalid_mapping");
          return;
        }
        setP507Room(found);
        const rows = await readObjects(roomId, controller.signal);
        if (!active) return;
        if (rows.length === 0) {
          setErrorMessage(`Phòng ${catalogCode} đã tạo nhưng chưa onboarding ${expectedCount} đối tượng ${packageRevision}.`);
          setPhase("unseeded");
          return;
        }
        const reconciled = reconcile(rows);
        setReconciledCatalog(reconciled);
        setPhase("ready");
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        setErrorMessage(describeCatalogError(error, name));
        if (
          error instanceof CatalogMappingError ||
          (error instanceof CatalogError && error.kind === "contract")
        ) {
          setPhase("invalid_mapping");
        } else {
          setPhase("offline");
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, revision, roomId, catalogCode, packageRevision, name, expectedCount, reconcile]);

  const objectsByLogicalId = useMemo(
    () => reconciledCatalog?.objectsByLogicalId ?? new Map<string, CatalogObject>(),
    [reconciledCatalog],
  );

  useEffect(() => {
    if (!enabled || phase !== "ready" || objectsByLogicalId.size === 0) return;
    const objectIds = new Set(Array.from(objectsByLogicalId.values(), (o) => o.id));
    return subscribe(roomId, objectIds, setReplica);
  }, [enabled, phase, objectsByLogicalId, roomId]);

  const scopedReplica = replica?.roomId === roomId ? replica : null;

  const connectionStatus: LiveConnectionState = useMemo(() => {
    if (phase === "offline") return "offline-only";
    if (phase === "unseeded") return "unseeded";
    if (phase === "invalid_mapping") return "invalid-mapping";
    if (phase === "loading") return "connecting";
    return scopedReplica?.status ?? "connecting";
  }, [phase, scopedReplica?.status]);

  const { roomSchedule, statesByLogicalId } = useMemo(() => {
    const allStates = Object.values(scopedReplica?.states ?? {});
    let schedule: TwinState | null = null;
    const byLogical = new Map<string, TwinState[]>();

    for (const s of allStates) {
      if (s.target_kind === "room" && s.target_id === roomId && s.state_type === "room_schedule") {
        schedule = s;
      } else if (s.target_kind === "object") {
        const logical = reconciledCatalog?.uuidToLogicalId.get(s.target_id);
        if (!logical) continue;
        const list = byLogical.get(logical) ?? [];
        list.push(s);
        byLogical.set(logical, list);
      }
    }
    return { roomSchedule: schedule, statesByLogicalId: byLogical };
  }, [scopedReplica, reconciledCatalog, roomId]);

  const resolveMapping = useCallback(
    (logicalId: string) => resolveLogicalMapping(logicalId, reconciledCatalog, phase, packageRevision, unplaced),
    [reconciledCatalog, phase, packageRevision, unplaced],
  );

  return useMemo(
    () => ({
      phase,
      connectionStatus,
      errorMessage,
      rooms,
      p507Room,
      objectsByLogicalId,
      reconciledCatalog,
      resolveMapping,
      replica: scopedReplica,
      roomSchedule,
      statesByLogicalId,
      reload,
    }),
    [
      phase,
      connectionStatus,
      errorMessage,
      rooms,
      p507Room,
      objectsByLogicalId,
      reconciledCatalog,
      resolveMapping,
      scopedReplica,
      roomSchedule,
      statesByLogicalId,
      reload,
    ],
  );
}

export interface SpacesSummaryState {
  status: "loading" | "ready" | "unseeded" | "invalid_mapping" | "error";
  errorMessage: string;
  rooms: Room[];
  p507Room: Room | null;
  p507ObjectCount: number | null;
  p507Schedule: TwinState | null;
}

export function useSpacesSummary(): SpacesSummaryState {
  const [state, setState] = useState<SpacesSummaryState>({
    status: "loading",
    errorMessage: "",
    rooms: [],
    p507Room: null,
    p507ObjectCount: null,
    p507Schedule: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    readRooms(controller.signal)
      .then(async (rooms) => {
        if (!active) return;
        const p507 = rooms.find((r) => r.id === P507_ROOM_ID && r.code === P507_ROOM_CODE) ?? null;
        if (!p507) {
          setState({
            status: "unseeded",
            errorMessage: "Catalog API hoạt động nhưng chưa seed phòng DEMO-P507.",
            rooms,
            p507Room: null,
            p507ObjectCount: null,
            p507Schedule: null,
          });
          return;
        }
        const [objects, states] = await Promise.all([
          readObjects(P507_ROOM_ID, controller.signal),
          readStates("rooms", P507_ROOM_ID, controller.signal),
        ]);
        if (!active) return;
        if (objects.length === 0) {
          setState({
            status: "unseeded",
            errorMessage: "Phòng DEMO-P507 chưa onboarding 150 đối tượng R5.",
            rooms,
            p507Room: p507,
            p507ObjectCount: 0,
            p507Schedule: states.find((s) => s.state_type === "room_schedule") ?? null,
          });
          return;
        }
        const reconciled = reconcileP507CatalogRows(objects);
        const schedule = states.find((s) => s.state_type === "room_schedule") ?? null;
        setState({
          status: "ready",
          errorMessage: "",
          rooms,
          p507Room: p507,
          p507ObjectCount: reconciled.verifiedCount,
          p507Schedule: schedule,
        });
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        const isMapping =
          error instanceof CatalogMappingError ||
          (error instanceof CatalogError && error.kind === "contract");
        setState({
          status: isMapping ? "invalid_mapping" : "error",
          errorMessage: describeCatalogError(error),
          rooms: [],
          p507Room: null,
          p507ObjectCount: null,
          p507Schedule: null,
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return state;
}
