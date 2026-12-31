import assert from "node:assert/strict";
import { test } from "node:test";
import { summarize } from "./field-summary.mjs";

const sample = {
  kind: "synthetic", network: "fixture", capture: "fixture", expected: { version: 1 },
  join: { message_id: "e", sequence: 5, state_id: "s", auditHistoryAndSnapshotEqual: true, version: 1 },
  t0: 100, t1: 150, t2: 250, t3: 300, t4: 5200,
  received: [{ type: "admin.invalidate", t: 300, sequence: 5 }],
  before: Array(5).fill({ offset_ms: 0, uncertainty_ms: 1 }),
  after: Array(5).fill({ offset_ms: 0, uncertainty_ms: 1 }),
};
test("synthetic clock, missing source, reversed timeline, missing cursor and threshold", () => {
  const observations = [sample, { ...sample, t0: null }, { ...sample, after: [] },
    { ...sample, t2: 400 }, { ...sample, received: [] }, { ...sample, t4: 5100 },
    { ...sample, after: [...sample.after.slice(0, 4), { offset_ms: 400, uncertainty_ms: 10 }] }];
  const result = summarize({ kind: "synthetic", observations })["MT1-04"];
  assert.equal(result.invalid, 4);
  assert.equal(result.rows[0].over_5000, true);
  assert.equal(result.rows[5].over_5000, false);
  assert.equal(result.rows[6].overlaps_limit, true);
  assert.deepEqual(result.metrics_ms.total, { p50: 5000, p95: 5100, max: 5100 });
  assert.throws(() => summarize({ kind: "field", observations }));
});

test("synthetic failures, abandonment and pending stay assigned, by task and device", () => {
  const data = {
    kind: "synthetic", tasks: [{ task_id: "T1" }], devices: [{ device_id: "A" }, { device_id: "B" }],
    assignments: ["success", "fail", "abandoned", null].map((actual, n) => ({
      assignment_id: "fixture-" + n, task_id: "T1", device_id: n % 2 ? "A" : "B",
      study_code: "synthetic", consent_ref: "fixture-only", actual,
    })),
    runs: [{ kpi: "MT2-03", device_id: "B", mode: "Web3D", result: "FAIL", actual: 26, evidence_ref: "fixture" }],
  };
  const result = summarize(data);
  assert.equal(result["MT2-05"].distinct_codes_with_consent_ref, 1);
  assert.equal(result["MT2-05"].groups[0].percent, 25);
  assert.equal(result["MT2-05"].groups.find(g => g.task === "T1" && g.device === "B").percent, 50);
  assert.equal(result.runs[0].counts.FAIL, 1);
  assert.throws(() => summarize({ ...data, assignments: [...data.assignments, data.assignments[0]] }));
});

test("a missing cursor on both sides cannot prove a join", () => {
  const broken = { ...sample, join: { ...sample.join, sequence: undefined },
    received: [{ ...sample.received[0], sequence: undefined }] };
  const result = summarize({ kind: "synthetic", observations: [broken, sample] });
  assert.equal(result["MT1-04"].invalid, 1);
  assert.equal(result["MT1-04"].valid, 1);
});

test("distinguish reported success from documented success without changing the denominator", () => {
  const assignments = [{}, { study_code: " X " }, { consent_ref: " " }, { evidence_ref: " " },
    { elapsed_seconds: -1 }, { study_code: " " }].map((override, i) => ({
    task_id: "T1", device_id: "A", assignment_id: String(i), actual: "success",
    study_code: "X", consent_ref: "ref", evidence_ref: "run", elapsed_seconds: 0, ...override,
  }));
  const summary = summarize({ kind: "synthetic", tasks: [{ task_id: "T1" }],
    devices: [{ device_id: "A" }], assignments });
  assert.equal(summary.acceptance, "NOT_EVALUATED");
  assert.equal(summary["MT2-05"].distinct_codes_with_consent_ref, 1);
  for (const g of summary["MT2-05"].groups) {
    assert.equal(g.assigned, 6);
    assert.equal(g.success, 6);
    assert.equal(g.documented_success, 2);
    assert.equal(g.incomplete, 4);
  }
});

test("survey preflight reports gaps without exposing values or granting rights", () => {
  const room = { survey_input_version: 1, room_id: "private-value", room_code: "A",
    observed_at_with_offset: "2026-12-01T10:30:00", inventory: [{}],
    rights: { modeling: "APPROVED", demo: "PENDING" }, dimensions_m: { height_z: -1 } };
  const report = summarize([room, { ...room, room_code: " a " }]);
  assert.equal(report.acceptance, "NOT_EVALUATED");
  assert.ok(!JSON.stringify(report).includes("private-value"));
  for (const row of report.rooms) {
    for (const key of ["duplicate.room_id", "duplicate.room_code", "observed_at_with_offset",
      "dimensions_m.height_z", "inventory", "sources.room_schedule", "rights.approval_ref"])
      assert.ok(row.missing.includes(key));
    assert.ok(row.rights_review.includes("demo") && !row.rights_review.includes("modeling"));
  }
  assert.throws(() => summarize([]));
  assert.throws(() => summarize([room, { kind: "synthetic" }]));
});
