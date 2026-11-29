import assert from "node:assert/strict";
import test from "node:test";
import { adminErrorMessage, AdminRequestError } from "../src/api/admin.ts";
import {
  catalogUuidForLogical,
  categorizeLogicalId,
  describeLogicalId,
  isNewR5UnmappedId,
  R4_LOGICAL_TO_UUID,
  R5_NEW_LOGICAL_IDS,
  UNPLACED_R4_IDS,
  UNSURVEYED_AIRC_SPACES,
} from "../src/features/p507/catalogMetadata.ts";
import { formatObservationAgeVi } from "../src/features/p507/timeFormat.ts";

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
