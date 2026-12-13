import assert from "node:assert/strict";
import test from "node:test";
import { AdminRequestError, type AdminCatalogObject, type AdminSnapshot, type AdminTwinState } from "../src/api/admin.ts";
import { startAdminP507Sync, type AdminP507SyncState } from "../src/features/p507/adminP507Sync.ts";
import {
  buildAdminViewerProjection,
  describeAdminProvenance,
  formatAdminFreshnessVi,
} from "../src/features/p507/adminViewerAdapter.ts";
import { P507_CATALOG_UUID_MAP, P507_PLACED_IDS, P507_ROOM_ID } from "../src/features/p507/catalogMetadata.ts";

class FakeWebSocket {
  static OPEN = 1;
  readyState = 1;
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onclose: ((ev: { code?: number }) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  closed = false;

  emitMessage(payload: unknown) {
    this.onmessage?.({ data: typeof payload === "string" ? payload : JSON.stringify(payload) });
  }

  close(code = 1000) {
    if (this.closed) return;
    this.closed = true;
    this.readyState = 3;
    this.onclose?.({ code });
  }
}

function makeAdminObject(overrides: Partial<AdminCatalogObject> & Pick<AdminCatalogObject, "id" | "name">): AdminCatalogObject {
  return {
    logical_id: null,
    version: 1,
    kind: "fixture",
    group_name: "P507",
    description: "",
    location: "",
    archived: false,
    modeling: "NOT_MODELED",
    provenance: "OWNER_ENTERED / PENDING_VERIFICATION",
    operator: "qa_operator",
    source_observed_at: "2026-12-13T08:00:00Z",
    committed_at: "2026-12-13T08:01:00Z",
    source_note: "Kiểm thử",
    ...overrides,
  };
}

function makeAdminState(overrides: Partial<AdminTwinState> & Pick<AdminTwinState, "id" | "target_id" | "state_type" | "value">): AdminTwinState {
  return {
    room_id: P507_ROOM_ID,
    target_kind: overrides.state_type === "room_schedule" ? "room" : "object",
    version: 1,
    provenance: "OWNER_ENTERED / PENDING_VERIFICATION",
    operator: "qa_operator",
    source_note: "Ghi chú nguồn",
    source_observed_at: "2026-12-13T08:00:00Z",
    committed_at: "2026-12-13T08:01:00Z",
    ...overrides,
  };
}

test("startAdminP507Sync ignores late HTTP snapshot responses and non-invalidate frames", async () => {
  const sockets: FakeWebSocket[] = [];
  const states: AdminP507SyncState[] = [];
  const resolvers: Array<{ resolve: (snap: AdminSnapshot) => void; signal: AbortSignal }> = [];

  const controller = startAdminP507Sync({
    url: "ws://127.0.0.1/ws/v1/admin/p507",
    createSocket: () => {
      const ws = new FakeWebSocket();
      sockets.push(ws);
      return ws as unknown as WebSocket;
    },
    fetchSnapshot: (signal) =>
      new Promise<AdminSnapshot>((resolve) => {
        resolvers.push({ resolve, signal });
      }),
    checkSession: async () => ({ username: "qa_operator", csrf: "ok" }),
    onState: (next) => states.push(next),
    onAuthExpired: () => assert.fail("Unexpected auth expiration"),
  });

  assert.equal(sockets.length, 1);
  // Ignore unrelated frame
  sockets[0].emitMessage({ type: "ping" });
  assert.equal(resolvers.length, 0);

  // First invalidation -> slow fetch #1
  sockets[0].emitMessage({ type: "admin.invalidate", sequence: 10 });
  assert.equal(resolvers.length, 1);

  // Second invalidation -> fast fetch #2 (aborts #1 and bumps generation)
  sockets[0].emitMessage({ type: "admin.invalidate", sequence: 11 });
  assert.equal(resolvers.length, 2);
  assert.equal(resolvers[0].signal.aborted, true);

  const newerSnap: AdminSnapshot = {
    objects: [makeAdminObject({ id: P507_CATALOG_UUID_MAP["P507-AC-01"], logical_id: "P507-AC-01", name: "Mới v2", modeling: "MODELED" })],
    states: [],
  };
  const staleSnap: AdminSnapshot = {
    objects: [makeAdminObject({ id: P507_CATALOG_UUID_MAP["P507-AC-01"], logical_id: "P507-AC-01", name: "Cũ v1", modeling: "MODELED" })],
    states: [],
  };

  // Newer resolves first, stale resolves second (even if transport ignored abort)
  resolvers[1].resolve(newerSnap);
  await new Promise((r) => setTimeout(r, 10));
  resolvers[0].resolve(staleSnap);
  await new Promise((r) => setTimeout(r, 10));

  const latest = states.at(-1)!;
  assert.equal(latest.sync, "CONNECTED");
  assert.equal(latest.lastSequence, 11);
  assert.equal(latest.snapshot.objects[0].name, "Mới v2");
  controller.stop();
});

test("startAdminP507Sync recovers after WebSocket reconnect and clears private data on 401/stop", async () => {
  const sockets: FakeWebSocket[] = [];
  const states: AdminP507SyncState[] = [];
  let expiredCount = 0;
  let fetchStep = 0;

  const controller = startAdminP507Sync({
    url: "ws://127.0.0.1/ws/v1/admin/p507",
    reconnectDelayMs: 25,
    createSocket: () => {
      const ws = new FakeWebSocket();
      sockets.push(ws);
      return ws as unknown as WebSocket;
    },
    fetchSnapshot: async () => {
      fetchStep += 1;
      if (fetchStep === 1) {
        return {
          objects: [makeAdminObject({ id: P507_CATALOG_UUID_MAP["P507-AC-01"], logical_id: "P507-AC-01", name: "Trước ngắt mạng", modeling: "MODELED" })],
          states: [],
        };
      }
      if (fetchStep === 2) {
        return {
          objects: [makeAdminObject({ id: P507_CATALOG_UUID_MAP["P507-AC-01"], logical_id: "P507-AC-01", name: "Sau reconnect", modeling: "MODELED" })],
          states: [],
        };
      }
      throw new AdminRequestError(401);
    },
    checkSession: async () => ({ username: "qa_operator", csrf: "ok" }),
    onState: (next) => states.push(next),
    onAuthExpired: () => {
      expiredCount += 1;
    },
  });

  sockets[0].emitMessage({ type: "admin.invalidate", sequence: 1 });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(states.at(-1)?.sync, "CONNECTED");
  assert.equal(states.at(-1)?.snapshot.objects[0].name, "Trước ngắt mạng");

  // Simulate disconnect -> STALE -> reconnect -> CONNECTED with updated snapshot
  sockets[0].close(1006);
  assert.equal(states.at(-1)?.sync, "STALE");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(sockets.length, 2);
  sockets[1].emitMessage({ type: "admin.invalidate", sequence: 2 });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(states.at(-1)?.sync, "CONNECTED");
  assert.equal(states.at(-1)?.snapshot.objects[0].name, "Sau reconnect");

  // Next invalidation returns 401 -> clears private data immediately
  sockets[1].emitMessage({ type: "admin.invalidate", sequence: 3 });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(expiredCount, 1);
  assert.deepEqual(states.at(-1)?.snapshot, { objects: [], states: [] });
  assert.equal(states.at(-1)?.lastSyncedAt, null);
  controller.stop();
});

test("buildAdminViewerProjection maps strictly by UUID, handles unlinked MODELED and archived objects", () => {
  const acUuid = P507_CATALOG_UUID_MAP["P507-AC-01"];
  const tvUuid = P507_CATALOG_UUID_MAP["P507-TV-LARGE"];
  const unlinkedSensorUuid = "aaaaaaaa-1111-4111-8111-111111111111";
  const spoofedModeledUuid = "bbbbbbbb-2222-4222-8222-222222222222";
  const archivedUnlinkedUuid = "cccccccc-3333-4333-8333-333333333333";

  const snapshot: AdminSnapshot = {
    objects: [
      // Renamed mapped object: must still resolve to P507-AC-01 by UUID
      makeAdminObject({
        id: acUuid,
        logical_id: "P507-AC-01",
        name: "Điều hòa đã đổi tên ở Admin",
        modeling: "MODELED",
      }),
      // Archived mapped R5 object: stays mapped in R5 scene and preserves history/states
      makeAdminObject({
        id: tvUuid,
        logical_id: "P507-TV-LARGE",
        name: "TV lớn (đã lưu trữ)",
        modeling: "MODELED",
        archived: true,
      }),
      // Unlinked NOT_MODELED object
      makeAdminObject({
        id: unlinkedSensorUuid,
        logical_id: null,
        name: "Cảm biến CO2 tường Bắc",
        kind: "sensor",
        group_name: "Environment",
        modeling: "NOT_MODELED",
      }),
      // Spoofed/fixture object with modeling=MODELED and name matching an R5 ID, but non-R5 UUID
      makeAdminObject({
        id: spoofedModeledUuid,
        logical_id: null,
        name: "P507-DESK-A01",
        modeling: "MODELED",
      }),
      // Archived unlinked object with state
      makeAdminObject({
        id: archivedUnlinkedUuid,
        logical_id: null,
        name: "Thiết bị cũ đã lưu trữ",
        modeling: "INFO_ONLY",
        archived: true,
      }),
    ],
    states: [
      makeAdminState({
        id: "10000000-0000-4000-8000-000000000001",
        target_id: P507_ROOM_ID,
        state_type: "room_schedule",
        value: { status: "occupied", activity: "Họp nhóm P507" },
      }),
      makeAdminState({
        id: "10000000-0000-4000-8000-000000000002",
        target_id: acUuid,
        state_type: "equipment_status",
        value: { status: "maintenance" },
      }),
      makeAdminState({
        id: "10000000-0000-4000-8000-000000000003",
        target_id: unlinkedSensorUuid,
        state_type: "exhibit_info",
        value: { title: "Cảm biến CO2", text: "Theo dõi thủ công" },
      }),
      makeAdminState({
        id: "10000000-0000-4000-8000-000000000004",
        target_id: archivedUnlinkedUuid,
        state_type: "equipment_status",
        value: { status: "offline" },
      }),
    ],
  };

  const proj = buildAdminViewerProjection({
    snapshot,
    snapshotStatus: "ready",
    hasSyncedOnce: true,
    sync: "CONNECTED",
    sceneIds: new Set(P507_PLACED_IDS),
  });

  assert.equal(proj.roomSchedule?.value.activity, "Họp nhóm P507");
  assert.equal(proj.entries.length, P507_PLACED_IDS.length + 3);

  const acEntry = proj.entryByKey.get("P507-AC-01");
  assert.ok(acEntry);
  assert.equal(acEntry.label, "Điều hòa đã đổi tên ở Admin");
  assert.equal(acEntry.sceneLogicalId, "P507-AC-01");
  assert.equal(acEntry.catalogUuid, acUuid);
  assert.equal(acEntry.equipmentState?.value.status, "maintenance");

  const tvEntry = proj.entryByKey.get("P507-TV-LARGE");
  assert.ok(tvEntry);
  assert.equal(tvEntry.archived, true);
  assert.equal(tvEntry.linked, true);
  assert.equal(tvEntry.sceneLogicalId, "P507-TV-LARGE");

  const sensorEntry = proj.entryByKey.get(unlinkedSensorUuid);
  assert.ok(sensorEntry);
  assert.equal(sensorEntry.linked, false);
  assert.equal(sensorEntry.sceneLogicalId, null);
  assert.equal(sensorEntry.mappingStatus, "unlinked");
  assert.equal(sensorEntry.exhibitState?.value.title, "Cảm biến CO2");

  // MODELED label + R5 name must NEVER prove mapping when UUID is not in R5 package
  const spoofedEntry = proj.entryByKey.get(spoofedModeledUuid);
  assert.ok(spoofedEntry);
  assert.equal(spoofedEntry.linked, false);
  assert.equal(spoofedEntry.sceneLogicalId, null);
  assert.equal(spoofedEntry.modelingClaimWithoutMapping, true);
  assert.equal(proj.entryByKey.get("P507-DESK-A01")?.mappingStatus, "unmapped");

  const archivedUnlinked = proj.entryByKey.get(archivedUnlinkedUuid);
  assert.ok(archivedUnlinked);
  assert.equal(archivedUnlinked.archived, true);
  assert.equal(archivedUnlinked.equipmentState?.value.status, "offline");
});

test("describeAdminProvenance and formatAdminFreshnessVi distinguish verification and unknown freshness without real_verified", () => {
  const owner = describeAdminProvenance("OWNER_ENTERED / PENDING_VERIFICATION");
  assert.equal(owner.kind, "pending_verification");
  assert.equal(owner.badgeText, "Chờ xác minh");
  assert.doesNotMatch(owner.verificationLabel, /real_verified/i);

  const synthetic = describeAdminProvenance("SYNTHETIC_TEST / NOT_AIRC");
  assert.equal(synthetic.kind, "synthetic_not_airc");
  assert.match(synthetic.verificationLabel, /NOT_AIRC/);
  assert.doesNotMatch(synthetic.verificationLabel, /real_verified/i);

  const unknown = describeAdminProvenance("UNKNOWN");
  assert.equal(unknown.kind, "unknown");
  assert.doesNotMatch(unknown.verificationLabel, /real_verified/i);

  const now = Date.parse("2026-12-13T09:00:00Z");
  const missingObs = formatAdminFreshnessVi(null, "2026-12-13T08:30:00Z", now);
  assert.match(missingObs.observedLabel, /Chưa có thời điểm quan sát/);
  assert.match(missingObs.freshnessLabel, /Chưa rõ độ mới/);

  const validObs = formatAdminFreshnessVi("2026-12-13T08:00:00Z", "2026-12-13T08:01:00Z", now);
  assert.equal(validObs.clockUncertain, false);
  assert.match(validObs.freshnessLabel, /Chưa rõ độ mới/);
});

test("a delayed session probe cannot expire a newer authenticated snapshot", async () => {
  const sockets: FakeWebSocket[] = [];
  const states: AdminP507SyncState[] = [];
  let expireOld!: (reason: Error) => void;
  let expired = 0;
  const controller = startAdminP507Sync({
    url: "ws://127.0.0.1/ws/v1/admin/p507",
    reconnectDelayMs: 0,
    createSocket: () => {
      const socket = new FakeWebSocket();
      sockets.push(socket);
      return socket as unknown as WebSocket;
    },
    fetchSnapshot: async () => ({ objects: [], states: [] }),
    checkSession: () => new Promise((_, reject) => { expireOld = reject; }),
    onState: state => states.push(state),
    onAuthExpired: () => { expired++; },
  });
  try {
    sockets[0].close();
    await new Promise(resolve => setTimeout(resolve, 0));
    sockets[1].emitMessage({ type: "admin.invalidate", sequence: 17 });
    await Promise.resolve();
    assert.equal(states.at(-1)?.lastSequence, 17);
    expireOld(new AdminRequestError(401));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(expired, 0);
    assert.equal(states.at(-1)?.sync, "CONNECTED");
  } finally {
    controller.stop();
  }
});

test("conflicting logical identity cannot label or focus the wrong scene object", () => {
  const logicalId = "P507-AC-01";
  const id = P507_CATALOG_UUID_MAP[logicalId];
  const wrong = makeAdminObject({ id, logical_id: "P507-AC-02", name: "Conflicting asset" });
  const projection = buildAdminViewerProjection({
    snapshot: { objects: [wrong], states: [] },
    snapshotStatus: "ready",
    hasSyncedOnce: true,
    sync: "CONNECTED",
    sceneIds: new Set([logicalId]),
  });
  const scene = projection.entryBySceneLogicalId.get(logicalId);
  assert.equal(scene?.mappingStatus, "invalid_mapping");
  assert.notEqual(scene?.label, wrong.name);
  assert.equal(scene?.catalogObject, null);
  assert.equal(projection.entryKeyByCatalogUuid.has(id), false);
});
