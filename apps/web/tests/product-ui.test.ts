import assert from "node:assert/strict";
import test from "node:test";
import {
  adminErrorMessage,
  adminProbeVisitorStatus,
  AdminRequestError,
  describePublicStatesError,
} from "../src/api/admin.ts";
import { CatalogError } from "../src/api/catalog.ts";
import type { CatalogObject } from "../src/features/live/contracts.ts";
import {
  categorizeLogicalId,
  describeLogicalId,
  expectedCatalogUuidForLogical,
  P507_CATALOG_UUID_MAP,
  P507_PLACED_IDS,
  P507_ROOM_ID,
  P507_UNPLACED_IDS,
  R4_EVIDENCE_REF,
  R5_ADDITION_SPECS,
  R5_EVIDENCE_REF,
  UNSURVEYED_AIRC_SPACES,
} from "../src/features/p507/catalogMetadata.ts";
import {
  CatalogMappingError,
  reconcileP507CatalogRows,
  resolveLogicalMapping,
} from "../src/features/p507/mappingAdapter.ts";
import { formatObservationAgeVi } from "../src/features/p507/timeFormat.ts";
import { probeP507VisitorCapabilities } from "../src/features/visitor/p507SessionAdapter.ts";

function buildValidR5CatalogRows(): CatalogObject[] {
  const now = "2026-11-29T00:00:00Z";
  return Object.entries(P507_CATALOG_UUID_MAP).map(([logicalId, id]) => {
    const addition = R5_ADDITION_SPECS[logicalId];
    return {
      id,
      room_id: P507_ROOM_ID,
      name: logicalId,
      type: addition ? addition.type : "p507_fixture",
      source_kind: "synthetic",
      metadata: {
        label: logicalId,
        description: addition ? R5_EVIDENCE_REF : R4_EVIDENCE_REF,
      },
      created_at: now,
      updated_at: now,
    };
  });
}

test("Authoritative R5 package mapping covers exact 150 placed IDs and 2 unplaced IDs", () => {
  assert.equal(P507_PLACED_IDS.length, 150);
  assert.equal(Object.keys(P507_CATALOG_UUID_MAP).length, 150);
  assert.equal(Object.keys(R5_ADDITION_SPECS).length, 29);
  assert.equal(P507_UNPLACED_IDS.length, 2);

  for (const unplaced of P507_UNPLACED_IDS) {
    assert.equal(expectedCatalogUuidForLogical(unplaced), null);
  }
  assert.equal(
    expectedCatalogUuidForLogical("P507-COMPUTER-01"),
    R5_ADDITION_SPECS["P507-COMPUTER-01"].id,
  );
  assert.equal(categorizeLogicalId("P507-COMPUTER-01"), "equipment");
  assert.equal(categorizeLogicalId("P507-POSTER-01"), "exhibit");
  assert.equal(categorizeLogicalId("P507-WINDOW-01"), "architecture");
  assert.equal(categorizeLogicalId("P507-DESK-A01"), "furniture");
  assert.ok(describeLogicalId("P507-SPRAY-BOTTLE-01").length > 0);
  assert.ok(describeLogicalId("P507-SHELF-DETERGENT-01").length > 0);
});

test("reconcileP507CatalogRows accepts valid 150-ID R5 Catalog and rejects mismatches or label inference", () => {
  const validRows = buildValidR5CatalogRows();
  const reconciled = reconcileP507CatalogRows(validRows);
  assert.equal(reconciled.verifiedCount, 150);
  assert.equal(resolveLogicalMapping("P507-AC-01", reconciled, "ready").status, "verified_mapped");
  assert.equal(resolveLogicalMapping("P507-COMPUTER-03", reconciled, "ready").status, "verified_mapped");
  assert.equal(resolveLogicalMapping("P507-CHAIR-C-09", reconciled, "ready").status, "unplaced");

  // Never mark verified when Catalog is not yet verified
  assert.equal(resolveLogicalMapping("P507-AC-01", null, "loading").status, "pending_verification");
  assert.equal(resolveLogicalMapping("P507-AC-01", null, "offline").status, "unavailable");
  assert.equal(resolveLogicalMapping("P507-AC-01", null, "unseeded").status, "unseeded");
  assert.equal(resolveLogicalMapping("P507-AC-01", null, "invalid_mapping").status, "invalid_mapping");
  assert.equal(resolveLogicalMapping("P507-AC-01", null, "offline").catalogUuid, null);

  // Reject incomplete 121-ID R4-only Catalog
  const r4OnlyRows = validRows.filter((row) => !(row.name in R5_ADDITION_SPECS));
  assert.equal(r4OnlyRows.length, 121);
  assert.throws(
    () => reconcileP507CatalogRows(r4OnlyRows),
    (err: unknown) => err instanceof CatalogMappingError && err.reason === "incomplete_catalog",
  );

  // Reject unknown UUID even if name and metadata.label match a valid logical ID (no label/name inference)
  const wrongUuidRows = validRows.map((row) =>
    row.name === "P507-COMPUTER-01"
      ? { ...row, id: "99999999-9999-4999-8999-999999999999" }
      : row,
  );
  assert.throws(
    () => reconcileP507CatalogRows(wrongUuidRows),
    (err: unknown) => err instanceof CatalogMappingError && err.reason === "unknown_uuid",
  );

  // Reject mismatched room_id
  const wrongRoomRows = validRows.map((row, idx) =>
    idx === 0 ? { ...row, room_id: "00000000-0000-4000-8000-000000000000" } : row,
  );
  assert.throws(
    () => reconcileP507CatalogRows(wrongRoomRows),
    (err: unknown) => err instanceof CatalogMappingError && err.reason === "wrong_room",
  );

  // Reject mismatched provenance (non-synthetic)
  const wrongProvRows = validRows.map((row, idx) =>
    idx === 0 ? ({ ...row, source_kind: "real_verified" } as unknown as CatalogObject) : row,
  );
  assert.throws(
    () => reconcileP507CatalogRows(wrongProvRows),
    (err: unknown) => err instanceof CatalogMappingError && err.reason === "wrong_provenance",
  );

  // Reject mismatched type
  const wrongTypeRows = validRows.map((row) =>
    row.name === "P507-COMPUTER-01" ? { ...row, type: "furniture" } : row,
  );
  assert.throws(
    () => reconcileP507CatalogRows(wrongTypeRows),
    (err: unknown) => err instanceof CatalogMappingError && err.reason === "wrong_type",
  );

  // Reject mismatched revision/evidence_ref description
  const wrongRevisionRows = validRows.map((row) =>
    row.name === "P507-COMPUTER-01"
      ? { ...row, metadata: { ...row.metadata, description: R4_EVIDENCE_REF } }
      : row,
  );
  assert.throws(
    () => reconcileP507CatalogRows(wrongRevisionRows),
    (err: unknown) => err instanceof CatalogMappingError && err.reason === "wrong_revision",
  );
});

test("P507 visitor capability probe never infers from P507- prefix and keeps unimplemented buttons locked", async () => {
  const originalFetch = globalThis.fetch;
  try {
    // Prefix-only object list must NOT unlock P507 session
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          scope: "synthetic_local",
          objects: ["P507-AC-01", "demo-object-cube"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;

    const prefixAttempt = await probeP507VisitorCapabilities();
    assert.equal(prefixAttempt.apiEnabled, true);
    assert.equal(prefixAttempt.p507SessionSupported, false);
    assert.equal(prefixAttempt.feedbackSupported, false);

    // Even explicit advertisement stays locked until frontend handlers exist
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          scope: "synthetic_local",
          p507_sessions_enabled: true,
          room_id: P507_ROOM_ID,
          feedback_enabled: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;

    const handlerGated = await probeP507VisitorCapabilities();
    assert.equal(handlerGated.p507SessionSupported, false);
    assert.equal(handlerGated.feedbackSupported, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Admin visitor probe distinguishes disabled (404/403) from server/network error (503)", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () => new Response(null, { status: 404 })) as typeof fetch;
    const disabled = await adminProbeVisitorStatus();
    assert.equal(disabled.status, "disabled");

    globalThis.fetch = (async () => new Response(null, { status: 503 })) as typeof fetch;
    const errored = await adminProbeVisitorStatus();
    assert.equal(errored.status, "error");
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.match(describePublicStatesError(new CatalogError("unavailable")), /503/);
  assert.match(describePublicStatesError(new CatalogError("network")), /Lỗi mạng/);
});

test("unsurveyed AIRC spaces remain locked placeholders", () => {
  assert.equal(UNSURVEYED_AIRC_SPACES.length, 2);
  assert.deepEqual(
    UNSURVEYED_AIRC_SPACES.map((s) => s.code),
    ["AIRC-R02", "AIRC-R03"],
  );
  assert.ok(UNSURVEYED_AIRC_SPACES.every((s) => s.availability === "unverified"));
});

test("Vietnamese observation age formatter preserves UNKNOWN and TIME_UNCERTAIN", () => {
  const now = Date.parse("2026-11-29T10:00:00Z");
  assert.match(formatObservationAgeVi(null, now), /UNKNOWN/);
  assert.match(formatObservationAgeVi("2026-11-29T10:05:00Z", now), /^TIME_UNCERTAIN/);
  assert.equal(formatObservationAgeVi("2026-11-29T09:59:30Z", now, "2026-11-29T09:59:35Z"), "30 giây trước");
  assert.equal(formatObservationAgeVi("2026-11-29T09:55:00Z", now, "2026-11-29T09:55:05Z"), "5 phút trước");
});

test("Admin error formatter handles expected HTTP status codes safely", () => {
  assert.match(adminErrorMessage(new AdminRequestError(401)), /401/);
  assert.match(adminErrorMessage(new AdminRequestError(403)), /403/);
  assert.match(adminErrorMessage(new AdminRequestError(409)), /409/);
  assert.match(adminErrorMessage(new AdminRequestError(422)), /422/);
  assert.match(adminErrorMessage(new AdminRequestError(429)), /429/);
  assert.match(adminErrorMessage(new AdminRequestError(503)), /503/);
});
