// Test-only probe for the owned, disposable Admin Viewer cluster.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

export function observationTrace({ tab1, tab2, targetDbUrl, python, out, report, acUuid, pkg }) {
  const samples = report.observations = [];
  let sample;
  const sql = (query, params = []) => JSON.parse(execFileSync(python, ["-c", `
import psycopg, json, time, sys
with psycopg.connect(sys.argv[1]) as db:
    a = time.time_ns() / 1e6
    row = db.execute(sys.argv[2], json.loads(sys.argv[3])).fetchone()
    print(json.dumps([a, time.time_ns()/1e6, row]))
`, targetDbUrl.replace("+psycopg", ""), query, JSON.stringify(params)], { encoding: "utf8" }));

  function estimate([a, b, [at]]) {
    return { offset_ms: at - (a + b) / 2, uncertainty_ms: (b - a) / 2 + 1 };
  }
  async function offset(page) {
    const a = Date.now();
    const at = await page.evaluate(() => Date.now());
    return estimate([a, Date.now(), [at]]);
  }
  async function clocks() {
    return [
      { offset_ms: 0, uncertainty_ms: 1 }, { offset_ms: 0, uncertainty_ms: 1 },
      estimate(sql("SELECT (extract(epoch from clock_timestamp()) * 1000)::float8")),
      { offset_ms: 0, uncertainty_ms: 1 }, await offset(tab2),
    ];
  }

  tab2.on("websocket", socket => {
    if (!socket.url().endsWith("/ws/v1/admin/p507")) return;
    socket.on("framereceived", ({ payload }) => {
      if (!sample) return;
      const t = Date.now();
      const event = JSON.parse(String(payload));
      if (event.type === "admin.invalidate") sample.received.push({ ...event, t });
    });
  });

  const path = "/api/v1/admin/p507";
  tab1.on("response", res => {
    if (sample && res.url().endsWith(path + "/state") && res.request().method() === "PUT") {
      sample.ack = Date.now();
      sample.write = res.json();
    }
  });
  tab2.on("response", res => {
    if (sample && res.url().endsWith(path) && res.ok()) sample.snapshots.push(res.json());
  });

  return {
    async begin(prefix, state_type, value) {
      sample = {
        kind: "synthetic", network: "loopback Vite proxy", before: await clocks(),
        expected: { state_type, room_id: pkg.room.id, target_id: prefix === "sched" ? pkg.room.id : acUuid,
          value, version: 1 }, received: [], snapshots: [], error: "incomplete",
      };
      samples.push(sample);
      sample.t0 = Date.now();
      const source = await tab1.evaluate(t =>
        new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 19), sample.t0);
      sample.t1 = Date.now();
      await tab1.locator("#" + prefix + "-observed").fill(source);
    },
    async end(testId) {
      const s = sample;
      const node = tab2.getByTestId(testId);
      const panel = s.expected.state_type === "room_schedule" ? node.locator("xpath=..") : node;
      const values = Object.values(s.expected.value);
      for (const text of values) await panel.filter({ hasText: text }).waitFor();
      await panel.scrollIntoViewIfNeeded();
      s.t4 = await panel.evaluate(async (el, values) => {
        // Require the same visible text over two animation callbacks before the capture.
        for (let i = 0; i < 2; i++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          if (!el.checkVisibility() || !values.every(text => el.innerText.includes(text))
            || !/\bv1\b/.test(el.innerText)) throw Error("Unstable observation");
        }
        return Date.now();
      }, values);
      s.capture = s.expected.state_type + ".png";
      await panel.screenshot({ path: resolve(out, s.capture) });
      s.captureEnd = Date.now();
      if (s.expected.target_id === acUuid) {
        assert.equal(await tab2.getByTestId("inspector-catalog-uuid").innerText(), acUuid);
      }
      const { state, sequence, message_id } = await s.write;
      for (const [key, value] of Object.entries(s.expected)) assert.deepEqual(state[key], value);
      assert.equal(Date.parse(state.source_observed_at), Math.floor(s.t0 / 1000) * 1000);
      const event = s.received.find(e => e.sequence === sequence);
      assert.ok(event, "Missing exact cursor");
      s.t3 = event.t;
      const snapshots = await Promise.all(s.snapshots);
      sample = null;
      const snapshot = snapshots.flatMap(x => x.states).find(x => x.id === state.id && x.version === state.version);
      // PostgreSQL returns the same instant in the session timezone.
      const canonical = item => ({ ...item, source_observed_at: Date.parse(item.source_observed_at) });
      assert.deepEqual(canonical(snapshot), canonical(state));
      const history = await tab2.request.get(new URL(path + "/state/" + state.id + "/history", tab2.url()).href);
      const row = (await history.json()).data.find(x => x.version === state.version);
      assert.deepEqual(canonical(row), canonical(state));
      assert.ok(row.operator);
      const [, , [commit, payload]] = sql(`
        SELECT (extract(epoch from pg_xact_commit_timestamp(h.xmin))*1000)::float8, o.payload
        FROM state_history h JOIN outbox o ON o.room_id=%s AND o.sequence=%s
        WHERE h.state_id=%s AND h.version=%s AND o.audience='admin' AND o.message_id=%s`,
      [state.room_id, sequence, state.id, state.version, message_id]);
      assert.deepEqual(payload, { state_id: state.id, version: state.version });
      assert.ok(Number.isFinite(commit));
      s.t2 = commit;
      s.after = await clocks();
      s.join = { message_id, sequence, ...payload, mutation: state.committed_at, observed: state.source_observed_at,
        auditHistoryAndSnapshotEqual: true, provenance: state.provenance };
      delete s.write;
      delete s.snapshots;
      delete s.error;
    },
  };
}
