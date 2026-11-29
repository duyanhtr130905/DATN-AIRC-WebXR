import type { CatalogObject } from "../live/contracts.ts";
import {
  P507_EVIDENCE_REF,
  P507_MAPPING_REVISION,
  P507_ROOM_ID,
  R4_LOGICAL_TO_UUID,
  R4_UUID_TO_LOGICAL,
  R5_NEW_ID_SET,
  UNPLACED_R4_IDS,
} from "./catalogMetadata.ts";

export type MappingResolutionStatus =
  | "verified_mapped"
  | "provisional_extension"
  | "r5_unmapped"
  | "archived"
  | "unmapped";

export interface MappingResolution {
  logicalId: string;
  status: MappingResolutionStatus;
  revision: string;
  catalogUuid: string | null;
  catalogObject?: CatalogObject;
}

export interface ReconciledCatalog {
  revision: string;
  objectsByLogicalId: Map<string, CatalogObject>;
  uuidToLogicalId: Map<string, string>;
  resolutions: Map<string, MappingResolution>;
  verifiedCount: number;
  extensionCount: number;
  archivedCount: number;
  unmappedR5Count: number;
  unexpectedRows: number;
}

const UNPLACED_SET = new Set<string>(UNPLACED_R4_IDS);

function inferArchived(obj: CatalogObject): boolean {
  const desc = obj.metadata.description?.toLowerCase() ?? "";
  const label = obj.metadata.label?.toLowerCase() ?? "";
  return desc.includes("[archived]") || label.includes("[archived]");
}

function candidateLogicalId(obj: CatalogObject): string | null {
  const r4Logical = R4_UUID_TO_LOGICAL[obj.id];
  if (r4Logical) return r4Logical;
  const fromLabel = obj.metadata.label?.trim();
  if (fromLabel && R5_NEW_ID_SET.has(fromLabel)) return fromLabel;
  const fromName = obj.name.trim();
  if (R5_NEW_ID_SET.has(fromName)) return fromName;
  return null;
}

/**
 * Versioned adapter that reconciles public Catalog rows with pinned R4 mapping
 * and safely accepts future R5 synthetic extensions without fabricating UUIDs.
 */
export function reconcileP507CatalogRows(rows: CatalogObject[]): ReconciledCatalog {
  const objectsByLogicalId = new Map<string, CatalogObject>();
  const uuidToLogicalId = new Map<string, string>();
  const resolutions = new Map<string, MappingResolution>();

  let verifiedCount = 0;
  let extensionCount = 0;
  let archivedCount = 0;
  let unexpectedRows = 0;

  for (const obj of rows) {
    if (obj.room_id !== P507_ROOM_ID || obj.source_kind !== "synthetic") {
      throw new Error("P507 Catalog contract violation: unexpected room or source_kind");
    }

    const r4Logical = R4_UUID_TO_LOGICAL[obj.id];
    if (r4Logical) {
      if (objectsByLogicalId.has(r4Logical)) {
        throw new Error(`P507 Catalog mapping duplicate: ${r4Logical}`);
      }
      if (obj.metadata.description && obj.metadata.description !== P507_EVIDENCE_REF) {
        // Keep accepting recognized R4 UUIDs if revision evidence string is upgraded,
        // but mark non-pinned descriptions as provisional extension.
        const isArchived = inferArchived(obj);
        objectsByLogicalId.set(r4Logical, obj);
        uuidToLogicalId.set(obj.id, r4Logical);
        resolutions.set(r4Logical, {
          logicalId: r4Logical,
          status: isArchived ? "archived" : "provisional_extension",
          revision: obj.metadata.description,
          catalogUuid: obj.id,
          catalogObject: obj,
        });
        if (isArchived) archivedCount += 1;
        else extensionCount += 1;
        continue;
      }

      const isArchived = inferArchived(obj);
      objectsByLogicalId.set(r4Logical, obj);
      uuidToLogicalId.set(obj.id, r4Logical);
      resolutions.set(r4Logical, {
        logicalId: r4Logical,
        status: isArchived ? "archived" : "verified_mapped",
        revision: P507_MAPPING_REVISION,
        catalogUuid: obj.id,
        catalogObject: obj,
      });
      if (isArchived) archivedCount += 1;
      else verifiedCount += 1;
      continue;
    }

    const logical = candidateLogicalId(obj);
    if (logical && !objectsByLogicalId.has(logical)) {
      const isArchived = inferArchived(obj);
      objectsByLogicalId.set(logical, obj);
      uuidToLogicalId.set(obj.id, logical);
      resolutions.set(logical, {
        logicalId: logical,
        status: isArchived ? "archived" : "provisional_extension",
        revision: obj.metadata.description?.trim() || "r5-catalog-extension",
        catalogUuid: obj.id,
        catalogObject: obj,
      });
      if (isArchived) archivedCount += 1;
      else extensionCount += 1;
    } else {
      unexpectedRows += 1;
    }
  }

  const r4Expected = Object.keys(R4_LOGICAL_TO_UUID).length;
  if (verifiedCount + extensionCount + archivedCount < r4Expected && rows.length > 0) {
    const presentR4 = Object.keys(R4_LOGICAL_TO_UUID).filter((id) => objectsByLogicalId.has(id)).length;
    if (presentR4 !== r4Expected) {
      throw new Error(`P507 Catalog mapping incomplete (${presentR4}/${r4Expected} R4 IDs)`);
    }
  }

  let unmappedR5Count = 0;
  for (const r5Id of R5_NEW_ID_SET) {
    if (!resolutions.has(r5Id)) {
      unmappedR5Count += 1;
      resolutions.set(r5Id, {
        logicalId: r5Id,
        status: "r5_unmapped",
        revision: "R5 Proposal",
        catalogUuid: null,
      });
    }
  }

  for (const unplaced of UNPLACED_SET) {
    if (!resolutions.has(unplaced)) {
      resolutions.set(unplaced, {
        logicalId: unplaced,
        status: "unmapped",
        revision: "UNPLACED",
        catalogUuid: null,
      });
    }
  }

  return {
    revision:
      extensionCount > 0 ? `${P507_MAPPING_REVISION}+ext(${extensionCount})` : P507_MAPPING_REVISION,
    objectsByLogicalId,
    uuidToLogicalId,
    resolutions,
    verifiedCount,
    extensionCount,
    archivedCount,
    unmappedR5Count,
    unexpectedRows,
  };
}

export function resolveLogicalMapping(
  logicalId: string,
  reconciled: ReconciledCatalog | null,
): MappingResolution {
  const fromCatalog = reconciled?.resolutions.get(logicalId);
  if (fromCatalog) return fromCatalog;

  const pinnedUuid = R4_LOGICAL_TO_UUID[logicalId] ?? null;
  if (pinnedUuid) {
    return {
      logicalId,
      status: "verified_mapped",
      revision: P507_MAPPING_REVISION,
      catalogUuid: pinnedUuid,
    };
  }
  if (R5_NEW_ID_SET.has(logicalId)) {
    return {
      logicalId,
      status: "r5_unmapped",
      revision: "R5 Proposal",
      catalogUuid: null,
    };
  }
  return {
    logicalId,
    status: "unmapped",
    revision: UNPLACED_SET.has(logicalId) ? "UNPLACED" : "UNKNOWN",
    catalogUuid: null,
  };
}
