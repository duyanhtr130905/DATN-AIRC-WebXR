import type { AdminCatalogObject, AdminSnapshot, AdminTwinState } from "../../api/admin.ts";
import { observationAge } from "../live/observationAge.ts";
import {
  categorizeLogicalId,
  describeLogicalId,
  P507_CATALOG_UUID_MAP,
  P507_ROOM_ID,
  P507_UNPLACED_SET,
  type ObjectCategory,
} from "./catalogMetadata.ts";
import type { MappingResolutionStatus } from "./mappingAdapter.ts";
import { formatTimestampVi } from "./timeFormat.ts";
import type { AdminSnapshotStatus, AdminSyncConnection } from "./adminP507Sync.ts";

export type AdminEntryMappingStatus = MappingResolutionStatus | "unlinked";

export interface AdminProvenanceSummary {
  kind: "pending_verification" | "synthetic_not_airc" | "unknown";
  sourceLabel: string;
  verificationLabel: string;
  badgeText: string;
  badgeClass: "badge-warn" | "badge-info" | "badge-neutral";
}

export interface AdminFreshnessSummary {
  observedLabel: string;
  committedLabel: string;
  freshnessLabel: string;
  clockUncertain: boolean;
}

export interface AdminViewerEntry {
  entryKey: string;
  logicalId: string | null;
  sceneLogicalId: string | null;
  catalogUuid: string | null;
  label: string;
  category: ObjectCategory;
  kind: string;
  groupName: string;
  archived: boolean;
  linked: boolean;
  mappingStatus: AdminEntryMappingStatus;
  modeling: "MODELED" | "NOT_MODELED" | "INFO_ONLY" | null;
  modelingClaimWithoutMapping: boolean;
  catalogObject: AdminCatalogObject | null;
  states: AdminTwinState[];
  equipmentState: AdminTwinState | null;
  exhibitState: AdminTwinState | null;
}

export interface AdminViewerProjection {
  roomSchedule: AdminTwinState | null;
  entries: AdminViewerEntry[];
  entryByKey: Map<string, AdminViewerEntry>;
  entryBySceneLogicalId: Map<string, AdminViewerEntry>;
  entryKeyByCatalogUuid: Map<string, string>;
}

/**
 * Maps server provenance strings to explicit verification badges without
 * ever promoting unverified or synthetic data to `real_verified`.
 */
export function describeAdminProvenance(provenance: string | null | undefined): AdminProvenanceSummary {
  if (provenance === "OWNER_ENTERED / PENDING_VERIFICATION") {
    return {
      kind: "pending_verification",
      sourceLabel: "OWNER_ENTERED (Quản trị viên nhập thủ công)",
      verificationLabel: "Chờ xác minh (PENDING_VERIFICATION · chưa xác nhận thực địa AIRC)",
      badgeText: "Chờ xác minh",
      badgeClass: "badge-warn",
    };
  }
  if (provenance === "SYNTHETIC_TEST / NOT_AIRC") {
    return {
      kind: "synthetic_not_airc",
      sourceLabel: "SYNTHETIC_TEST (Dữ liệu thử nghiệm tổng hợp)",
      verificationLabel: "Dữ liệu tổng hợp · Không phải AIRC (NOT_AIRC)",
      badgeText: "Tổng hợp · Không phải AIRC",
      badgeClass: "badge-info",
    };
  }
  return {
    kind: "unknown",
    sourceLabel: provenance && provenance.trim() ? provenance : "UNKNOWN (Chưa rõ nguồn)",
    verificationLabel: "Chưa rõ mức xác minh (UNKNOWN)",
    badgeText: "Chưa rõ xác minh",
    badgeClass: "badge-neutral",
  };
}

/**
 * Formats observed/committed timestamps and explicitly reports unknown freshness
 * when no cadence/SLA has been approved for P507.
 */
export function formatAdminFreshnessVi(
  observedAt: string | null | undefined,
  committedAt: string | null | undefined,
  nowMs: number,
): AdminFreshnessSummary {
  const observedLabel = observedAt ? formatTimestampVi(observedAt) : "Chưa có thời điểm quan sát";
  const committedLabel = committedAt ? formatTimestampVi(committedAt) : "Chưa rõ thời điểm ghi nhận";
  const age = observationAge(observedAt ?? null, nowMs, committedAt ?? null);
  const clockUncertain = age.startsWith("TIME_UNCERTAIN");
  return {
    observedLabel,
    committedLabel,
    freshnessLabel: clockUncertain
      ? "Chưa rõ độ mới (chưa có SLA) · Cảnh báo lệch đồng hồ (TIME_UNCERTAIN)"
      : "Chưa rõ độ mới (chưa có SLA chu kỳ cập nhật)",
    clockUncertain,
  };
}

function categoryFromAdminKind(kind: string): ObjectCategory {
  const normalized = kind.trim().toLowerCase();
  if (normalized === "equipment" || normalized === "sensor" || normalized === "device") return "equipment";
  if (normalized === "exhibit" || normalized === "poster") return "exhibit";
  if (normalized === "architecture" || normalized === "door" || normalized === "window") return "architecture";
  return "furniture";
}

export interface BuildAdminProjectionInput {
  snapshot: AdminSnapshot;
  snapshotStatus: AdminSnapshotStatus;
  hasSyncedOnce: boolean;
  sync: AdminSyncConnection;
  sceneIds: ReadonlySet<string>;
  roomId?: string;
  packageCatalogMap?: Record<string, string>;
  unplacedIds?: ReadonlySet<string>;
}

/**
 * Joins Admin private Catalog objects and states strictly by UUID against the
 * authoritative R5 package mapping. Never keys by object name and never treats
 * `modeling === "MODELED"` alone as proof of 3D mapping.
 */
export function buildAdminViewerProjection({
  snapshot,
  snapshotStatus,
  hasSyncedOnce,
  sceneIds,
  roomId = P507_ROOM_ID,
  packageCatalogMap = P507_CATALOG_UUID_MAP,
  unplacedIds = P507_UNPLACED_SET,
}: BuildAdminProjectionInput): AdminViewerProjection {
  const normalizedRoomId = roomId.toLowerCase();
  const expectedUuidByLogical = new Map<string, string>();
  const expectedLogicalByUuid = new Map<string, string>();

  for (const [logicalId, uuid] of Object.entries(packageCatalogMap)) {
    const lowerUuid = uuid.toLowerCase();
    expectedUuidByLogical.set(logicalId, lowerUuid);
    expectedLogicalByUuid.set(lowerUuid, logicalId);
  }

  const adminObjByUuid = new Map<string, AdminCatalogObject>();
  for (const obj of snapshot.objects) {
    adminObjByUuid.set(obj.id.toLowerCase(), obj);
  }

  let roomSchedule: AdminTwinState | null = null;
  const statesByTargetUuid = new Map<string, AdminTwinState[]>();
  for (const st of snapshot.states) {
    const targetId = st.target_id.toLowerCase();
    if (st.target_kind === "room" && targetId === normalizedRoomId && st.state_type === "room_schedule") {
      roomSchedule = st;
    } else if (st.target_kind === "object") {
      const list = statesByTargetUuid.get(targetId) ?? [];
      list.push(st);
      statesByTargetUuid.set(targetId, list);
    }
  }

  const entries: AdminViewerEntry[] = [];
  const entryByKey = new Map<string, AdminViewerEntry>();
  const entryBySceneLogicalId = new Map<string, AdminViewerEntry>();
  const entryKeyByCatalogUuid = new Map<string, string>();
  const matchedAdminUuids = new Set<string>();

  for (const logicalId of Array.from(sceneIds).sort()) {
    const expectedUuid = expectedUuidByLogical.get(logicalId) ?? null;
    const isUnplaced = unplacedIds.has(logicalId);
    const candidate = expectedUuid ? adminObjByUuid.get(expectedUuid) : undefined;
    if (candidate) matchedAdminUuids.add(candidate.id.toLowerCase());

    let mappingStatus: AdminEntryMappingStatus;
    if (isUnplaced) {
      mappingStatus = "unplaced";
    } else if (!hasSyncedOnce && snapshotStatus === "loading") {
      mappingStatus = "pending_verification";
    } else if (!hasSyncedOnce && snapshotStatus === "error") {
      mappingStatus = "unavailable";
    } else if (candidate && expectedUuid) {
      mappingStatus =
        candidate.logical_id !== null && candidate.logical_id !== logicalId
          ? "invalid_mapping"
          : "verified_mapped";
    } else {
      mappingStatus = "unmapped";
    }

    const linked = mappingStatus === "verified_mapped";
    const adminObj = linked ? candidate : undefined;
    const states = adminObj ? statesByTargetUuid.get(adminObj.id.toLowerCase()) ?? [] : [];
    const entry: AdminViewerEntry = {
      entryKey: logicalId,
      logicalId,
      sceneLogicalId: logicalId,
      catalogUuid: linked && adminObj ? adminObj.id : null,
      label: adminObj?.name?.trim() && adminObj.name.trim() !== logicalId
        ? adminObj.name.trim() : describeLogicalId(logicalId),
      category: categorizeLogicalId(logicalId),
      kind: adminObj?.kind ?? "p507_fixture",
      groupName: adminObj?.group_name ?? "P507",
      archived: Boolean(adminObj?.archived),
      linked,
      mappingStatus,
      modeling: adminObj?.modeling ?? null,
      modelingClaimWithoutMapping: false,
      catalogObject: adminObj ?? null,
      states,
      equipmentState: states.find((s) => s.state_type === "equipment_status") ?? null,
      exhibitState: states.find((s) => s.state_type === "exhibit_info") ?? null,
    };

    entries.push(entry);
    entryByKey.set(entry.entryKey, entry);
    entryBySceneLogicalId.set(logicalId, entry);
    if (adminObj) {
      entryKeyByCatalogUuid.set(adminObj.id.toLowerCase(), entry.entryKey);
    }
  }

  // Unlinked Admin Catalog objects (NOT_MODELED, INFO_ONLY, archived unlinked,
  // or MODELED records whose UUID is absent from the authoritative package mapping).
  const unlinkedObjects = snapshot.objects
    .filter((obj) => {
      const uuid = obj.id.toLowerCase();
      if (matchedAdminUuids.has(uuid)) return false;
      const mappedLogical = expectedLogicalByUuid.get(uuid);
      return !(mappedLogical && sceneIds.has(mappedLogical));
    })
    .sort((a, b) => a.name.localeCompare(b.name, "vi") || a.id.localeCompare(b.id));

  for (const adminObj of unlinkedObjects) {
    const uuid = adminObj.id.toLowerCase();
    const states = statesByTargetUuid.get(uuid) ?? [];
    const entry: AdminViewerEntry = {
      entryKey: uuid,
      logicalId: null,
      sceneLogicalId: null,
      catalogUuid: adminObj.id,
      label: adminObj.name,
      category: categoryFromAdminKind(adminObj.kind),
      kind: adminObj.kind,
      groupName: adminObj.group_name,
      archived: adminObj.archived,
      linked: false,
      mappingStatus: "unlinked",
      modeling: adminObj.modeling,
      modelingClaimWithoutMapping: adminObj.modeling === "MODELED",
      catalogObject: adminObj,
      states,
      equipmentState: states.find((s) => s.state_type === "equipment_status") ?? null,
      exhibitState: states.find((s) => s.state_type === "exhibit_info") ?? null,
    };

    entries.push(entry);
    entryByKey.set(entry.entryKey, entry);
    entryKeyByCatalogUuid.set(uuid, entry.entryKey);
  }

  return {
    roomSchedule,
    entries,
    entryByKey,
    entryBySceneLogicalId,
    entryKeyByCatalogUuid,
  };
}
