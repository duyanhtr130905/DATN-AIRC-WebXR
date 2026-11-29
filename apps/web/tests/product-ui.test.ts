import assert from "node:assert/strict";
import test from "node:test";
import { adminErrorMessage, AdminRequestError } from "../src/api/admin.ts";
import type { CatalogObject } from "../src/features/live/contracts.ts";
import {
  catalogUuidForLogical,
  categorizeLogicalId,
  describeLogicalId,
  isNewR5UnmappedId,
  P507_EVIDENCE_REF,
  P507_ROOM_ID,
  R4_LOGICAL_TO_UUID,
  R5_NEW_LOGICAL_IDS,
  UNPLACED_R4_IDS,
  UNSURVEYED_AIRC_SPACES,
} from "../src/features/p507/catalogMetadata.ts";
import {
  reconcileP507CatalogRows,
  resolveLogicalMapping,
} from "../src/features/p507/mappingAdapter.ts";
import { formatObservationAgeVi } from "../src/features/p507/timeFormat.ts";
import { probeP507VisitorCapabilities } from "../src/features/visitor/p507SessionAdapter.ts";

function buildR4CatalogRows(): CatalogObject[] {
  const now = "2026-11-29T00:00:00Z";
  return Object.entries(R4_LOGICAL_TO_UUID).map(([logicalId, id]) => ({
    id,
    room_id: P507_ROOM_ID,
    name: logicalId,
    type: "p507_fixture",
    source_kind: "synthetic",
    metadata: { label: logicalId, description: P507_EVIDENCE_REF },
    created_at: now,
    updated_at: now,
  }));
}

test("R4 mapping and R5 unmapped IDs remain disjoint and exact", () => {
  const r4Keys = Object.keys(R4_LOGICAL_TO_UUID);
  assert.equal(r4Keys.length, 121);
  assert.equal(R5_NEW_LOGICAL_IDS.length, 29);

  for (const r5Id of R5_NEW_LOGICAL_IDS) {
    assert.equal(catalogUuidForLogical(r5Id), null);
    assert.equal(isNewR5UnmappedId(r5Id), true);
  }
  for (const unplaced of UNPLACED_R4_IDS) {
    assert.equal(catalogUuidForLogical(unplaced), null);
  }
  assert.equal(catalogUuidForLogical("P507-TV-LARGE"), R4_LOGICAL_TO_UUID["P507-TV-LARGE"]);
  assert.equal(categorizeLogicalId("P507-COMPUTER-01"), "equipment");
  assert.equal(categorizeLogicalId("P507-POSTER-01"), "exhibit");
  assert.equal(categorizeLogicalId("P507-WINDOW-01"), "architecture");
  assert.equal(categorizeLogicalId("P507-DESK-A01"), "furniture");
  assert.ok(describeLogicalId("P507-TV-LARGE").length > 0);
});

test("versioned mapping adapter handles R4 baseline, R5 Catalog extensions, archived rows and strict bounds", () => {
  const r4Rows = buildR4CatalogRows();
  const baseResult = reconcileP507CatalogRows(r4Rows);
  assert.equal(baseResult.verifiedCount, 121);
  assert.equal(baseResult.extensionCount, 0);
  assert.equal(baseResult.unmappedR5Count, 29);
  assert.equal(resolveLogicalMapping("P507-AC-01", baseResult).status, "verified_mapped");
  assert.equal(resolveLogicalMapping("P507-COMPUTER-01", baseResult).status, "r5_unmapped");
  assert.equal(resolveLogicalMapping("P507-CHAIR-C-09", baseResult).status, "unmapped");

  // Extended Catalog with R5 object + archived marker
  const extRows: CatalogObject[] = [
    ...r4Rows,
    {
      id: "99999999-9999-4999-8999-999999999999",
      room_id: P507_ROOM_ID,
      name: "P507-COMPUTER-01",
      type: "equipment",
      source_kind: "synthetic",
      metadata: { label: "P507-COMPUTER-01", description: "p507-r5-provisional-v1" },
      created_at: "2026-11-29T00:00:00Z",
      updated_at: "2026-11-29T00:00:00Z",
    },
    {
      id: "88888888-8888-4888-8888-888888888888",
      room_id: P507_ROOM_ID,
      name: "P507-PRINTER-01",
      type: "equipment",
      source_kind: "synthetic",
      metadata: { label: "P507-PRINTER-01", description: "[ARCHIVED] p507-r5-provisional-v1" },
      created_at: "2026-11-29T00:00:00Z",
      updated_at: "2026-11-29T00:00:00Z",
    },
  ];
  const extResult = reconcileP507CatalogRows(extRows);
  assert.equal(extResult.verifiedCount, 121);
  assert.equal(extResult.extensionCount, 1);
  assert.equal(extResult.archivedCount, 1);
  assert.equal(extResult.unmappedR5Count, 27);
  assert.equal(resolveLogicalMapping("P507-COMPUTER-01", extResult).status, "provisional_extension");
  assert.equal(
    resolveLogicalMapping("P507-COMPUTER-01", extResult).catalogUuid,
    "99999999-9999-4999-8999-999999999999",
  );
  assert.equal(resolveLogicalMapping("P507-PRINTER-01", extResult).status, "archived");

  // Reject wrong room or non-synthetic rows
  assert.throws(
    () =>
      reconcileP507CatalogRows([
        ...r4Rows,
        { ...r4Rows[0], id: "77777777-7777-4777-8777-777777777777", room_id: "00000000-0000-4000-8000-000000000000" },
      ]),
    /unexpected room or source_kind/,
  );
});

test("P507 visitor capability probe stays blocked for demo-room-foundation and unlocks only when P507/feedback advertised", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          scope: "synthetic_local",
          objects: ["demo-object-cube", "demo-object-column"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;

    const currentCaps = await probeP507VisitorCapabilities();
    assert.equal(currentCaps.apiEnabled, true);
    assert.equal(currentCaps.p507SessionSupported, false);
    assert.equal(currentCaps.feedbackSupported, false);

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          scope: "synthetic_local",
          rooms: ["DEMO-P507"],
          objects: ["P507-AC-01"],
          feedback: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch;

    const futureCaps = await probeP507VisitorCapabilities();
    assert.equal(futureCaps.p507SessionSupported, true);
    assert.equal(futureCaps.feedbackSupported, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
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
