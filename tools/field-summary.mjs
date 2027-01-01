// Local, descriptive only. Does not publish or confer KPI approval.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const present = value => typeof value === "string" && value.trim().length > 0;
const finite = Number.isFinite;
const ratio = (n, d) => d ? 100 * n / d : null;
const pairs = { total: [4, 0], waiting: [1, 0], entry: [2, 1], distribution: [4, 2] };

function trace(s, i) {
  const invalid = reason => ({ sample: i, invalid: reason });
  if (s.error) return invalid("collection error");
  const j = s.join;
  if (!s.network || !s.capture || !present(j?.message_id) || !present(j.state_id) || j.auditHistoryAndSnapshotEqual !== true
    || !Number.isSafeInteger(j.sequence) || j.sequence < 0 ||
    !(j.version > 0 && j.version === s.expected?.version) ||
    !s.received?.some(e => e.type === "admin.invalidate" && e.sequence === j.sequence && e.t === s.t3))
    return invalid("missing join or evidence");
  const t = [], uncertainty = [];
  for (let n = 0; n <= 4; n++) {
    const a = s.before?.[n], b = s.after?.[n], raw = s["t" + n];
    if (![raw, a?.offset_ms, b?.offset_ms, a?.uncertainty_ms, b?.uncertainty_ms].every(finite)
      || Math.min(a.uncertainty_ms, b.uncertainty_ms) < 0) return invalid("clock/timestamp");
    t.push(raw - (a.offset_ms + b.offset_ms) / 2);
    uncertainty.push(Math.max(a.uncertainty_ms, b.uncertainty_ms) + Math.abs(a.offset_ms - b.offset_ms) / 2);
    if (n && t[n] < t[n - 1]) return invalid("order");
  }
  const ms = {}, error_ms = {};
  for (const [key, [end, start]] of Object.entries(pairs)) {
    ms[key] = t[end] - t[start];
    error_ms[key] = uncertainty[end] + uncertainty[start];
  }
  return { sample: i, ms, error_ms, over_5000: ms.total > 5000,
    overlaps_limit: Math.abs(ms.total - 5000) <= error_ms.total };
}

function stats(samples) {
  const rows = samples.map(trace);
  const valid = rows.filter(r => r.ms);
  const metrics = {};
  for (const key of Object.keys(pairs)) {
    const sorted = valid.map(r => r.ms[key]).sort((a, b) => a - b);
    const q = p => sorted[Math.ceil(p * sorted.length) - 1] ?? null;
    metrics[key] = { p50: q(.5), p95: q(.95), max: q(1) };
  }
  return { rows, valid: valid.length, invalid: rows.length - valid.length, metrics_ms: metrics };
}

// Intake is an offline completeness check. Never emit field values or grant rights.
export function inspectIntake(input) {
  const rooms = Array.isArray(input) ? input : [input];
  assert.ok(rooms.length > 0, "Empty intake");
  const keys = ["room_id", "room_code"];
  const normalized = v => present(v) ? v.trim().toLowerCase() : null;
  const rows = rooms.map((room, index) => {
    assert.equal(room?.survey_input_version, 1, "Unsupported intake");
    const missing = [];
    for (const field of [...keys, "room_name", "room_function", "observer_role", "field_revision",
      "coordinate_origin_description"]) if (!present(room[field])) missing.push(field);
    for (const field of keys) {
      const value = normalized(room[field]);
      if (value && rooms.some((other, i) => i !== index && normalized(other?.[field]) === value))
        missing.push("duplicate." + field);
    }
    const stamp = room.observed_at_with_offset;
    if (!present(stamp) || !/(?:Z|[+-]\d\d:\d\d)$/.test(stamp) || !finite(Date.parse(stamp)))
      missing.push("observed_at_with_offset");
    for (const dim of ["width_x", "length_y", "height_z", "tolerance_m"]) {
      const value = room.dimensions_m?.[dim];
      if (!finite(value) || value <= 0) missing.push("dimensions_m." + dim);
    }
    for (const field of ["openings", "approved_photo_refs", "inventory"]) {
      const list = room[field];
      if (!Array.isArray(list) || !list.length || list.some(item => !present(item)
        && !(item && typeof item === "object" && !Array.isArray(item) && Object.keys(item).length)))
        missing.push(field);
    }
    for (const source of ["room_schedule", "equipment_status", "exhibit_info"])
      if (!present(room.sources?.[source])) missing.push("sources." + source);
    if (!present(room.rights?.approval_ref)) missing.push("rights.approval_ref");
    const rights_review = ["local_storage", "modeling", "demo", "thesis", "website", "github"]
      .filter(scope => room.rights?.[scope] !== "APPROVED");
    return { ordinal: index + 1, missing, rights_review,
      pending_conditions: Array.isArray(room.pending_conditions) ? room.pending_conditions.length : null };
  });
  return { kind: "survey", acceptance: "NOT_EVALUATED", rooms: rows };
}

export function summarize(data) {
  if (Array.isArray(data) || Object.hasOwn(data, "survey_input_version")) return inspectIntake(data);
  // Only the synthetic E2E runner supplies report.observations without an intake kind.
  const { observations = [], assignments = [], runs = [], tasks = [], devices = [] } = data;
  const kind = data.kind ?? (data.chrome && observations.length ? "synthetic" : null);
  assert.ok(["field", "synthetic"].includes(kind) && observations.every(s => s.kind === kind), "Mixed scope");
  const ids = new Set(), people = new Set();
  const groups = new Map(), results = new Map();
  for (const a of assignments) {
    assert.ok(a.assignment_id && !ids.has(a.assignment_id), "Missing/duplicate assignment ID");
    assert.ok(tasks.some(t => t.task_id && t.task_id === a.task_id)
      && devices.some(d => d.device_id && d.device_id === a.device_id), "Unknown task or device");
    assert.ok([null, "success", "fail", "abandoned"].includes(a.actual), "Unknown outcome");
    ids.add(a.assignment_id);
    const consent = present(a.consent_ref) && present(a.study_code);
    if (consent) people.add(a.study_code.trim());
    const complete = consent && present(a.evidence_ref) && finite(a.elapsed_seconds)
      && a.elapsed_seconds >= 0 && a.actual !== null;
    for (const [task, device] of [[null, null], [a.task_id, null], [null, a.device_id], [a.task_id, a.device_id]]) {
      const key = JSON.stringify([task, device]);
      const g = groups.get(key) ?? { task, device, assigned: 0, success: 0, fail: 0, abandoned: 0, pending: 0, incomplete: 0, documented_success: 0 };
      g.assigned++;
      g[a.actual ?? "pending"]++;
      if (!complete) g.incomplete++;
      if (complete && a.actual === "success") g.documented_success++;
      g.percent = ratio(g.success, g.assigned);
      groups.set(key, g);
    }
  }
  for (const { kpi, device_id, mode, result, actual, evidence_ref } of runs) {
    assert.ok(["PASS", "FAIL", "PARTIAL", "BLOCKED", "NOT_RUN"].includes(result));
    if (result === "NOT_RUN") assert.equal(actual, null);
    if (["PASS", "FAIL"].includes(result)) assert.ok(actual != null && evidence_ref);
    const key = JSON.stringify([kpi, device_id, mode]);
    const g = results.get(key) ?? { kpi, device_id, mode, counts: {}, numeric: [] };
    g.counts[result] = (g.counts[result] ?? 0) + 1;
    if (finite(actual)) g.numeric.push(actual);
    results.set(key, g);
  }
  return { kind, acceptance: "NOT_EVALUATED", runs: [...results.values()],
    "MT2-05": { distinct_codes_with_consent_ref: people.size, groups: [...groups.values()] },
    "MT1-04": stats(observations) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = readFileSync(process.argv[2]);
  const summary = summarize(JSON.parse(input.toString("utf8").replace(/^\uFEFF/, "")));
  const output = JSON.stringify({ input_sha256: createHash("sha256").update(input).digest("hex"), ...summary }, null, 2);
  if (process.argv[3]) writeFileSync(process.argv[3], output + "\n", { flag: "wx" });
  else console.log(output);
}
