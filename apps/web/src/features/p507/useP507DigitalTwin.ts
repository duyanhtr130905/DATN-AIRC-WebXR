import { useCallback, useEffect, useMemo, useState } from "react";
import { CatalogError, readObjects, readRooms, readStates } from "../../api/catalog.ts";
import type { LiveConnectionState } from "../../components/StatusBadge.tsx";
import type { CatalogObject, Room, TwinState } from "../live/contracts.ts";
import { subscribe } from "../realtime/client.ts";
import type { Replica } from "../realtime/reducer.ts";
import { P507_ROOM_CODE, P507_ROOM_ID } from "./catalogMetadata.ts";
import {
  reconcileP507CatalogRows,
  resolveLogicalMapping,
  type MappingResolution,
  type ReconciledCatalog,
} from "./mappingAdapter.ts";

export interface P507DigitalTwinState {
  phase: "loading" | "ready" | "unseeded" | "offline";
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

function describeCatalogError(error: unknown): string {
  if (error instanceof CatalogError) {
    if (error.kind === "unavailable") return "Cơ sở dữ liệu hoặc dịch vụ Catalog chưa sẵn sàng.";
    if (error.kind === "network" || error.kind === "timeout") {
      return "Máy chủ backend chưa kết nối hoặc quá thời gian phản hồi.";
    }
    if (error.kind === "not_found") return "Không tìm thấy phòng P507 trong Catalog công khai.";
  }
  return "Phản hồi Catalog không khớp hợp đồng; giữ chế độ xem 3D cục bộ.";
}

export function useP507DigitalTwin(): P507DigitalTwinState {
  const [revision, setRevision] = useState(0);
  const [phase, setPhase] = useState<P507DigitalTwinState["phase"]>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [p507Room, setP507Room] = useState<Room | null>(null);
  const [reconciledCatalog, setReconciledCatalog] = useState<ReconciledCatalog | null>(null);
  const [replica, setReplica] = useState<Replica | null>(null);

  const reload = useCallback(() => {
    setRevision((v) => v + 1);
  }, []);

  useEffect(() => {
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
        const found = allRooms.find((r) => r.id === P507_ROOM_ID && r.code === P507_ROOM_CODE) ?? null;
        if (!found) {
          setPhase("unseeded");
          return;
        }
        setP507Room(found);
        const rows = await readObjects(P507_ROOM_ID, controller.signal);
        if (!active) return;
        if (rows.length === 0) {
          setPhase("unseeded");
          return;
        }
        const reconciled = reconcileP507CatalogRows(rows);
        setReconciledCatalog(reconciled);
        setPhase("ready");
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        setErrorMessage(describeCatalogError(error));
        setPhase("offline");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [revision]);

  const objectsByLogicalId = useMemo(
    () => reconciledCatalog?.objectsByLogicalId ?? new Map<string, CatalogObject>(),
    [reconciledCatalog],
  );

  useEffect(() => {
    if (phase !== "ready" || objectsByLogicalId.size === 0) return;
    const objectIds = new Set(Array.from(objectsByLogicalId.values(), (o) => o.id));
    return subscribe(P507_ROOM_ID, objectIds, setReplica);
  }, [phase, objectsByLogicalId]);

  const scopedReplica = replica?.roomId === P507_ROOM_ID ? replica : null;

  const connectionStatus: LiveConnectionState = useMemo(() => {
    if (phase === "offline") return "offline-only";
    if (phase === "unseeded") return "unseeded";
    if (phase === "loading") return "connecting";
    return scopedReplica?.status ?? "connecting";
  }, [phase, scopedReplica?.status]);

  const { roomSchedule, statesByLogicalId } = useMemo(() => {
    const allStates = Object.values(scopedReplica?.states ?? {});
    let schedule: TwinState | null = null;
    const byLogical = new Map<string, TwinState[]>();

    for (const s of allStates) {
      if (s.target_kind === "room" && s.target_id === P507_ROOM_ID && s.state_type === "room_schedule") {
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
  }, [scopedReplica, reconciledCatalog]);

  const resolveMapping = useCallback(
    (logicalId: string) => resolveLogicalMapping(logicalId, reconciledCatalog),
    [reconciledCatalog],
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
  status: "loading" | "ready" | "error";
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
        let objectCount: number | null = null;
        let schedule: TwinState | null = null;
        if (p507) {
          const [objects, states] = await Promise.all([
            readObjects(P507_ROOM_ID, controller.signal),
            readStates("rooms", P507_ROOM_ID, controller.signal),
          ]);
          if (!active) return;
          objectCount = objects.length;
          schedule = states.find((s) => s.state_type === "room_schedule") ?? null;
        }
        setState({
          status: "ready",
          errorMessage: "",
          rooms,
          p507Room: p507,
          p507ObjectCount: objectCount,
          p507Schedule: schedule,
        });
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        setState({
          status: "error",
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
