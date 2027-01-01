import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { acknowledged, appendLocked, applyEvent, clockPrefix, queueWatermark, waitForQueueClock, enqueue, hasInteractionCapacity, interactionCapacity, KEY, MAX_SYNC_BATCHES, QUEUE_LIMIT, BATCH_SIZE, readLocal, readView, ROOM, type LocalSession } from "../src/features/visitor/session.ts";

const empty = (): LocalSession => ({
    view: { id: randomUUID(), room_id: ROOM, scope: "synthetic_local", selected_id: null, info_open: false, ended: false, remaining_events: 499 },
    clearing: false, queue: [], clock: 0,
});

test("visitor IDs and interaction state survive a serialized queue round trip", () => {
    const start = empty();
    const first = enqueue(start, "object_select", "demo-object-cube", 100, randomUUID());
    const second = enqueue(first, "info_close", "demo-object-cube", 50, randomUUID());
    const stored = readLocal({ getItem: key => key === KEY ? JSON.stringify(second) : null });
    assert.deepEqual(stored, second);
    assert.equal(second.clock, 101);
    assert.equal(second.view.info_open, false);
    assert.deepEqual(second.queue.reduce(applyEvent, start.view), second.view);
});

test("only complete matching receipts clear queued IDs", () => {
    const stored = enqueue(empty(), "room_enter", null, 100, randomUUID());
    const id = stored.queue[0].id;
    assert.throws(() => acknowledged(stored.queue, { receipts: [] }));
    assert.throws(() => acknowledged(stored.queue, { receipts: [{ id: randomUUID(), status: "accepted" }] }));
    assert.throws(() => acknowledged(stored.queue, { receipts: [{ id, status: "conflict" }] }));
    assert.deepEqual(acknowledged(stored.queue, { receipts: [{ id, status: "duplicate" }] }), new Set([id]));
});

test("queue cap and ended or withdrawn sessions do not record new items", () => {
    const start = empty();
    const full = Array.from({ length: QUEUE_LIMIT - 1 }).reduce<LocalSession>(
        (session) => enqueue(session, "room_enter", null, 100, randomUUID()), start,
    );
    assert.throws(() => enqueue(full, "room_enter", null, 100, randomUUID()));
    assert.equal(enqueue(full, "session_end", null, 100, randomUUID()).queue.length, QUEUE_LIMIT);
    const end = enqueue(start, "session_end", null, 100, randomUUID());
    assert.equal(enqueue(end, "room_enter", null, 100, randomUUID()), end);
    const revoked = { ...start, clearing: true };
    assert.equal(enqueue(revoked, "room_enter", null, 100, randomUUID()), revoked);
    assert.throws(() => readLocal({ getItem: () => "malformed" }));
    assert.throws(() => readLocal({ getItem: () => { throw new Error("denied"); } }));
});

test("the last interaction can be queued once and the terminal event has a separate slot", () => {
    const start = empty();
    start.view.remaining_events = 1;
    const interaction = enqueue(start, "object_select", "demo-object-cube", 100, randomUUID());
    assert.equal(hasInteractionCapacity(interaction), false);
    assert.throws(() => enqueue(interaction, "info_close", "demo-object-cube", 101, randomUUID()));
    const end = enqueue(interaction, "session_end", null, 102, randomUUID());
    assert.deepEqual(end.queue.map(item => item.event_type), ["object_select", "session_end"]);
    const stored = readLocal({ getItem: () => JSON.stringify(end) });
    assert.deepEqual(stored, end);
    assert.throws(() => readView({ ...start.view, remaining_events: -1 }));
});

test("legacy queues reserve exactly one durable terminal after 128 untouched interactions", () => {
    const start = empty();
    delete start.view.remaining_events;
    const legacy: LocalSession = {
        ...start,
        clock: QUEUE_LIMIT,
        queue: Array.from<unknown, LocalSession["queue"][number]>({ length: QUEUE_LIMIT }, (_, i) => ({
            id: `10000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
            schema_version: 1 as const, event_type: "room_enter" as const,
            room_id: ROOM, object_id: null, occurred_at: new Date(i + 1).toISOString(),
        })),
    };
    const restore = (value: LocalSession) => readLocal({ getItem: () => JSON.stringify(value) })!;
    for (const count of [0, 1, 126, 127, 128]) {
        const restored = restore({ ...legacy, queue: legacy.queue.slice(0, count) });
        assert.equal(interactionCapacity(restored), count < 127 ? "server-unknown" : "local-full");
        assert.equal(hasInteractionCapacity(restored), false);
        const known = { ...restored, view: { ...restored.view, remaining_events: 499 } };
        assert.equal(hasInteractionCapacity(known), count < 127);
        assert.throws(() => enqueue(restored, "room_enter", null, 50, randomUUID()));
        const end = enqueue(restored, "session_end", null, 50, randomUUID());
        assert.equal(end.queue.length, count + 1);
        assert.deepEqual(end.queue.slice(0, -1), restored.queue);
        assert.deepEqual(restore(end), end);
        assert.equal(end.queue.at(-1)?.occurred_at, new Date(129).toISOString());
        assert.equal(enqueue(end, "session_end", null, 200, randomUUID()), end);
        assert.equal(enqueue(end, "room_enter", null, 200, randomUUID()), end);
    }

    const end = enqueue(legacy, "session_end", null, 50, randomUUID());
    assert.equal(MAX_SYNC_BATCHES, Math.ceil(end.queue.length / BATCH_SIZE));
    assert.throws(() => restore({ ...end, view: legacy.view }));
    assert.throws(() => restore({ ...legacy, queue: [...legacy.queue, legacy.queue[0]] }));
    assert.throws(() => restore({ ...end, queue: [...end.queue, end.queue[0]] }));
    assert.throws(() => restore({ ...end, queue: [end.queue.at(-1)!, ...end.queue.slice(2)] }));
    assert.throws(() => restore({ ...end, queue: [end.queue.at(-1)!, ...end.queue.slice(2, -1)] }));
});

test("a queued writer waits for the previous tab's clock before appending", async () => {
    const initial = empty();
    const first = enqueue(initial, "object_select", "demo-object-column", 100, randomUUID());
    const events = new EventTarget();
    const controller = new AbortController();
    const locks = { query: async () => ({ held: [
        { name: clockPrefix(initial.view.id) + first.clock },
        { name: clockPrefix(randomUUID()) + 999 },
    ] }) };
    let current = initial;
    let wrote = false;
    const write = waitForQueueClock(locks, events, () => current, controller.signal).then(() => {
        current = enqueue(current, "object_select", "demo-object-cube", 99, randomUUID());
        wrote = true;
    });
    await Promise.resolve();
    events.dispatchEvent(new Event("storage"));
    await Promise.resolve();
    assert.equal(wrote, false);
    current = first;
    events.dispatchEvent(new Event("storage"));
    await write;
    assert.equal(current.queue[0].id, first.queue[0].id);
    assert.equal(current.queue.length, 2);
    assert.equal(current.clock, 101);
    const blocked = waitForQueueClock(locks, events, () => initial, controller.signal);
    await Promise.resolve();
    controller.abort();
    await assert.rejects(blocked, { name: "AbortError" });
});

test("closing the writer cannot erase a clock already seen by another tab", async () => {
    const old = empty();
    const first = enqueue(old, "object_select", "demo-object-column", 100, randomUUID());
    const watermark = queueWatermark();
    watermark.observe(first);
    watermark.observe(old);
    const locks = { query: async () => ({ held: [] }) };
    const events = new EventTarget();
    const signal = new AbortController().signal;
    let visible = old;
    let written = false;
    const work = waitForQueueClock(locks, events, () => visible, signal, watermark).then(() => {
        visible = enqueue(visible, "object_select", "demo-object-cube", 99, randomUUID());
        written = true;
    });
    await new Promise(resolve => setTimeout(resolve, 80));
    assert.equal(written, false);
    visible = first;
    events.dispatchEvent(new Event("storage"));
    await work;
    assert.equal(visible.queue[0].id, first.queue[0].id);
    assert.equal(visible.queue.length, 2);
    const controller = new AbortController();
    const waiting = waitForQueueClock(locks, events, () => old, controller.signal, watermark);
    await Promise.resolve();
    controller.abort(new DOMException("stale", "TimeoutError"));
    await assert.rejects(waiting, { name: "TimeoutError" });
    assert.equal(watermark.minimum(empty().view.id), 0);
    watermark.observe(null);
    assert.equal(watermark.minimum(old.view.id), 0);
});

test("an early storage event needs no second notification", async () => {
    const old = empty();
    const first = enqueue(old, "room_enter", null, 100, randomUUID());
    const events = new EventTarget();
    let current = first;
    const work = waitForQueueClock({ query: async () => {
        current = old;
        return { held: [] };
    } }, events, () => current, AbortSignal.timeout(1500));
    await Promise.resolve();
    events.dispatchEvent(new Event("storage"));
    setTimeout(() => { current = first; }, 45);
    await work;
    assert.equal(current, first);
});

test("a delayed clock publication rebases the same event onto the latest queue", async () => {
    const old = empty();
    const first = enqueue(old, "object_select", "demo-object-column", 100, randomUUID());
    let current = old;
    let releases = 0;
    const id = randomUUID();
    await appendLocked(old.view.id, "object_select", "demo-object-cube", id,
        new AbortController().signal, queueWatermark(), () => current, async next => {
            assert.equal(next.queue.at(-1)?.id, id);
            current = first;
            return () => { releases++; };
        }, next => { current = next; });
    assert.deepEqual(current.queue.map(e => e.id), [first.queue[0].id, id]);
    assert.equal(releases, 1);
});

test("withdrawal, replacement and storage failure release the unpublished marker", async () => {
    for (const change of ["withdraw", "replace", "delete", "abort", "fail", "unstable"]) {
        const old = empty();
        let current: LocalSession | null = old;
        let releases = 0;
        const controller = new AbortController();
        const work = appendLocked(old.view.id, "room_enter", null, randomUUID(),
            controller.signal, queueWatermark(), () => current, async () => {
                if (change === "withdraw") current = { ...old, clearing: true };
                if (change === "replace") current = empty();
                if (change === "delete") current = null;
                if (change === "abort") controller.abort();
                if (change === "unstable") current = { ...old, clock: releases + 1 };
                return () => { releases++; };
            }, () => { throw new Error("storage denied"); });
        if (change === "abort") await assert.rejects(work, { name: "AbortError" });
        else if (change === "fail") await assert.rejects(work, /storage denied/);
        else if (change === "unstable") await assert.rejects(work, /queue changed/);
        else await work;
        assert.equal(releases, change === "unstable" ? 3 : 1);
    }
});

test("a closed writer with no observable lock or storage event leaves a durable floor", async () => {
    const old = empty();
    const first = enqueue(old, "room_enter", null, 20, randomUUID());
    const floor = { id: old.view.id, clock: first.clock };
    const locks = { query: async () => ({ held: [] }) };
    const events = new EventTarget();
    const mark = queueWatermark();
    mark.observe(old);
    const controller = new AbortController();
    const blocked = waitForQueueClock(locks, events, () => old, controller.signal, mark, floor);
    await new Promise(resolve => setTimeout(resolve, 60));
    controller.abort(new DOMException("no visibility", "TimeoutError"));
    await assert.rejects(blocked, { name: "TimeoutError" });
    await assert.rejects(waitForQueueClock(locks, events, () => old,
        new AbortController().signal, mark, { ...floor, id: randomUUID() }), /session changed/);
    let visible = old;
    const signal = AbortSignal.timeout(1500);
    setTimeout(() => { visible = first; }, 80);
    await waitForQueueClock(locks, events, () => visible, signal, mark, floor);
    const second = randomUUID();
    await appendLocked(old.view.id, "object_select", "demo-object-cube", second, signal,
        mark, () => visible, async () => () => {}, next => { visible = next; });
    assert.deepEqual(visible.queue.map(row => row.id), [first.queue[0].id, second]);
});
