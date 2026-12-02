import type { CatalogObject } from "../live/contracts.ts";
import {
  P507_CATALOG_UUID_MAP,
  P507_PACKAGE_REVISION,
  P507_ROOM_ID,
  P507_UNPLACED_SET,
  R4_EVIDENCE_REF,
  R5_ADDITION_SPECS,
  R5_EVIDENCE_REF,
} from "./catalogMetadata.ts";

export type MappingResolutionStatus =
  | "verified_mapped"
  | "pending_verification"
  | "unavailable"
  | "unseeded"
  | "invalid_mapping"
  | "unplaced"
  | "unmapped";

export type CatalogMappingFailureReason =
  | "wrong_room"
  | "wrong_provenance"
  | "unknown_uuid"
  | "duplicate_object"
  | "wrong_type"
  | "wrong_revision"
  | "incomplete_catalog";

export class CatalogMappingError extends Error {
  readonly reason: CatalogMappingFailureReason;

  constructor(reason: CatalogMappingFailureReason, message: string) {
    super(message);
    this.reason = reason;
  }
}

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
}

interface ExpectedCatalogEntry {
  logicalId: string;
  expectedType: string;
  expectedDescription: string;
}

const EXPECTED_BY_UUID = new Map<string, ExpectedCatalogEntry>(
  Object.entries(P507_CATALOG_UUID_MAP).map(([logicalId, uuid]) => {
    const addition = R5_ADDITION_SPECS[logicalId];
    return [
      uuid,
      {
        logicalId,
        expectedType: addition?.type ?? "p507_fixture",
        expectedDescription: addition ? R5_EVIDENCE_REF : R4_EVIDENCE_REF,
      },
    ];
  }),
);

/**
 * Authoritative R5-only Catalog reconciliation (150 placed IDs).
 * Matches strictly by UUID -> expected package entry, rejecting any
 * mismatched UUID, room, type, revision/evidence_ref, or provenance.
 * Never infers UUIDs or logical IDs from label or name.
 */
export function reconcileP507CatalogRows(rows: CatalogObject[]): ReconciledCatalog {
  const objectsByLogicalId = new Map<string, CatalogObject>();
  const uuidToLogicalId = new Map<string, string>();
  const resolutions = new Map<string, MappingResolution>();

  for (const obj of rows) {
    if (obj.room_id !== P507_ROOM_ID) {
      throw new CatalogMappingError(
        "wrong_room",
        `P507 Catalog room mismatch for object ${obj.id} (got ${obj.room_id}).`,
      );
    }
    if (obj.source_kind !== "synthetic") {
      throw new CatalogMappingError(
        "wrong_provenance",
        `P507 Catalog provenance mismatch for object ${obj.id} (got ${obj.source_kind}).`,
      );
    }

    const match = EXPECTED_BY_UUID.get(obj.id);
    if (!match) {
      throw new CatalogMappingError(
        "unknown_uuid",
        `Unexpected Catalog UUID ${obj.id} not present in authoritative ${P507_PACKAGE_REVISION} package.`,
      );
    }
    if (objectsByLogicalId.has(match.logicalId)) {
      throw new CatalogMappingError(
        "duplicate_object",
        `Duplicate Catalog mapping for ${match.logicalId} (${obj.id}).`,
      );
    }
    if (obj.type !== match.expectedType) {
      throw new CatalogMappingError(
        "wrong_type",
        `Catalog type mismatch for ${match.logicalId}: expected ${match.expectedType}, got ${obj.type}.`,
      );
    }
    if (obj.metadata.description !== match.expectedDescription) {
      throw new CatalogMappingError(
        "wrong_revision",
        `Catalog revision/evidence mismatch for ${match.logicalId} (${obj.id}).`,
      );
    }

    objectsByLogicalId.set(match.logicalId, obj);
    uuidToLogicalId.set(obj.id, match.logicalId);
    resolutions.set(match.logicalId, {
      logicalId: match.logicalId,
      status: "verified_mapped",
      revision: P507_PACKAGE_REVISION,
      catalogUuid: obj.id,
      catalogObject: obj,
    });
  }

  if (objectsByLogicalId.size !== EXPECTED_BY_UUID.size) {
    throw new CatalogMappingError(
      "incomplete_catalog",
      `P507 R5 Catalog mapping incomplete (${objectsByLogicalId.size}/${EXPECTED_BY_UUID.size} IDs).`,
    );
  }

  for (const unplaced of P507_UNPLACED_SET) {
    if (!resolutions.has(unplaced)) {
      resolutions.set(unplaced, {
        logicalId: unplaced,
        status: "unplaced",
        revision: "UNPLACED",
        catalogUuid: null,
      });
    }
  }

  return {
    revision: P507_PACKAGE_REVISION,
    objectsByLogicalId,
    uuidToLogicalId,
    resolutions,
    verifiedCount: objectsByLogicalId.size,
  };
}

export type DigitalTwinCatalogPhase =
  | "loading"
  | "ready"
  | "unseeded"
  | "invalid_mapping"
  | "offline";

export function resolveLogicalMapping(
  logicalId: string,
  reconciled: ReconciledCatalog | null,
  phase: DigitalTwinCatalogPhase = reconciled ? "ready" : "offline",
  revision = P507_PACKAGE_REVISION,
  unplaced: ReadonlySet<string> = P507_UNPLACED_SET,
): MappingResolution {
  if (unplaced.has(logicalId)) {
    return {
      logicalId,
      status: "unplaced",
      revision: "UNPLACED",
      catalogUuid: null,
    };
  }

  if (reconciled) {
    const verified = reconciled.resolutions.get(logicalId);
    if (verified) return verified;
    return {
      logicalId,
      status: "unmapped",
      revision,
      catalogUuid: null,
    };
  }

  // Never report verified_mapped when Catalog has not been verified.
  const status: MappingResolutionStatus =
    phase === "invalid_mapping"
      ? "invalid_mapping"
      : phase === "unseeded"
        ? "unseeded"
        : phase === "loading"
          ? "pending_verification"
          : "unavailable";

  return {
    logicalId,
    status,
    revision,
    catalogUuid: null,
  };
}
