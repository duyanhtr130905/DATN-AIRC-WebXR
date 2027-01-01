import { useEffect, useState } from "react";
import {
    acknowledged, applyEvent, BATCH_SIZE, enqueue, hasInteractionCapacity, KEY, MAX_SYNC_BATCHES, PATH, PENDING_KEY, readLocal, readPending,
    appendLocked, publishClock, queueCheckpoint, queueWatermark, readRemaining, readView, settled, waitForQueueClock,
    type Kind, type LocalSession, type PendingStart,
} from "./session.ts";

class VisitorError extends Error {
    constructor(readonly status: number) { super(String(status)); }
}

async function request(path: string, signal: AbortSignal, method = "GET", body?: unknown) {
    const response = await fetch(PATH + path, {
        method, credentials: "same-origin", cache: "no-store",
        signal: AbortSignal.any([signal, AbortSignal.timeout(3500)]),
        headers: { "X-AIRC-Visitor": "1", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new VisitorError(response.status);
    return response.json() as Promise<unknown>;
}

const eligible = () => import.meta.env.DEV && ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
const sessionPath = (session: LocalSession) => "/sessions/" + session.view.id;

export function useVisitor(enabled = true) {
    const [session, setSession] = useState<LocalSession | null>(null);
    const [pending, setPending] = useState<PendingStart | null>(null);
    const [available, setAvailable] = useState(false);
    const [suspended, setSuspended] = useState(false);
    const [message, setMessage] = useState("");
    const [actions, setActions] = useState<{
        start(previousId: string | null): void;
        record(sessionId: string, kind: Kind, object?: string): void;
        clear(sessionId: string): void;
        retry(): void;
    } | null>(null);

    useEffect(() => {
        if (!enabled || !eligible()) return;
        const controller = new AbortController();
        const { signal } = controller;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let pumping = false;
        let again = false;
        let attempts = 0;
        let blocked = false;

        function storageFailure() {
            if (signal.aborted) return;
            setSession(null);
            setAvailable(false);
            setMessage("Bộ nhớ trình duyệt không khả dụng. Bạn vẫn có thể dùng cảnh mẫu.");
        }

        if (!navigator.locks || !crypto.randomUUID) {
            storageFailure();
            return;
        }

        const read = () => readLocal(localStorage);
        const readStart = () => readPending(localStorage);
        function saveStart(value: PendingStart | null) {
            if (value) localStorage.setItem(PENDING_KEY, JSON.stringify(value));
            else localStorage.removeItem(PENDING_KEY);
            setPending(value);
        }
        const watermark = queueWatermark();
        let marker: { id: string; clock: number; release: () => void } | undefined;
        function observe(value: LocalSession | null) {
            watermark.observe(value);
            if (marker && (value?.view.id !== marker.id ||
                (value.clock >= marker.clock && !value.queue.length))) {
                marker.release();
                marker = undefined;
            }
            setSession(value);
        }
        function save(value: LocalSession | null) {
            if (value) localStorage.setItem(KEY, JSON.stringify(value));
            else localStorage.removeItem(KEY);
            observe(value);
        }
        async function saveEvent(next: LocalSession, source: LocalSession | null) {
            const prior = await queueCheckpoint({ id: next.view.id, clock: next.clock }, source ?? undefined);
            try {
                signal.throwIfAborted();
                if (JSON.stringify(read()) !== JSON.stringify(source)) {
                    throw new Error("Stale visitor queue");
                }
                save(next);
            } catch (error) {
                await queueCheckpoint(prior);
                throw error;
            }
        }
        function locked<T>(operation: () => T | Promise<T>) {
            return navigator.locks.request(KEY, { signal }, async () => {
                const local = read();
                const checkpoint = local && !local.clearing ? await queueCheckpoint() : null;
                await waitForQueueClock(navigator.locks, window, read,
                    AbortSignal.any([signal, AbortSignal.timeout(3500)]), watermark, checkpoint);
                signal.throwIfAborted();
                return operation();
            });
        }

        function recover() {
            if (signal.aborted) return;
            attempts = 0;
            clearTimeout(timer);
            if (pumping) again = true;
            else void pump();
        }

        async function synchronize() {
            if (readStart()) return;
            let local = read();
            if (!local) return;
            if (local.clearing) {
                try {
                    await request(sessionPath(local), signal, "DELETE");
                } catch (error) {
                    if (!(error instanceof VisitorError && error.status === 401)) throw error;
                    setMessage("Đã xóa bộ nhớ cục bộ. Máy chủ chưa xác nhận xóa dữ liệu của phiên.");
                }
                const clearedId = local.view.id;
                await locked(() => {
                    const current = read();
                    if (current?.view.id === clearedId && current.clearing) save(null);
                });
                return;
            }
            // A bounded pass re-reads before every send so withdrawal in another tab stops the queue.
            for (let pass = 0; pass < MAX_SYNC_BATCHES; pass++) {
                local = read();
                if (!local || local.clearing || !local.queue.length) break;
                const sent = local.queue.slice(0, BATCH_SIZE);
                const sourceId = local.view.id;
                const result = await request(sessionPath(local) + "/events", signal, "POST", { events: sent });
                const ids = acknowledged(sent, result);
                const remaining = readRemaining(result as { remaining_events?: unknown });
                await locked(() => {
                    const current = read();
                    if (current?.view.id === sourceId && !current.clearing) {
                        save({
                            ...current,
                            view: { ...current.view, remaining_events: remaining },
                            queue: current.queue.filter(item => !ids.has(item.id)),
                        });
                    }
                });
            }
            local = read();
            if (!local || local.clearing) return;
            const remote = readView(await request(sessionPath(local), signal));
            await locked(() => {
                const current = read();
                if (current?.view.id === remote.id && !current.clearing) {
                    save({ ...current, proofLost: false, view: current.queue.reduce(applyEvent, remote) });
                }
            });
            blocked = false;
            setSuspended(false);
            setAvailable(true);
            setMessage("");
        }

        async function pump() {
            if (signal.aborted || !navigator.onLine || pumping) return;
            pumping = true;
            let currentId: string | undefined;
            try {
                await navigator.locks.request(KEY + ".network", { signal }, () => {
                    if (!navigator.onLine) return;
                    currentId = read()?.view.id;
                    return synchronize();
                });
                attempts = 0;
            } catch (error) {
                if (signal.aborted) return;
                if (error instanceof VisitorError && error.status === 401) {
                    await locked(() => {
                        const current = read();
                        if (!current || current.view.id !== currentId || readStart()) return;
                        save({ ...current, proofLost: true });
                    }).catch(storageFailure);
                    setMessage("Mã phiên hết hiệu lực. Sự kiện chưa xác nhận vẫn được giữ. Bạn có thể dừng và xóa dữ liệu cục bộ.");
                } else if (error instanceof VisitorError && error.status === 413) {
                    setMessage("Máy chủ từ chối lô sự kiện (413). Các sự kiện chưa xác nhận vẫn được giữ. Hãy kiểm tra giới hạn phiên trước khi thử lại.");
                } else if (error instanceof VisitorError && error.status < 500) {
                    if (error.status === 403 || error.status === 404) {
                        blocked = true;
                        setSuspended(true);
                        setAvailable(false);
                    }
                    setMessage(`Máy chủ từ chối đồng bộ (${error.status}). Kiểm tra hoặc xóa phiên.`);
                } else {
                    setMessage("Chưa đồng bộ được. Hàng đợi vẫn được lưu trên trình duyệt.");
                    if (attempts < 3 && navigator.onLine) {
                        timer = setTimeout(() => void pump(), 500 * 2 ** attempts++);
                    }
                }
            } finally {
                pumping = false;
                if (again && !signal.aborted) {
                    again = false;
                    recover();
                }
            }
        }

        function changed(event: StorageEvent) {
            if (event.key === KEY || event.key === PENDING_KEY || event.key === null) {
                try {
                    if (event.key === KEY && event.newValue !== null) {
                        // The event can arrive before getItem reflects the write.
                        watermark.observe(readLocal({ getItem: () => event.newValue }));
                    }
                    observe(read());
                    setPending(readStart());
                } catch { storageFailure(); }
            }
        }

        try {
            const initial = read();
            observe(initial);
            setPending(readStart());
            if (initial) recover();
        } catch {
            storageFailure();
            return;
        }

        request("/status", signal).then(() => setAvailable(true)).catch(error => {
            if (!signal.aborted && error instanceof VisitorError &&
                (error.status === 403 || error.status === 404)) {
                blocked = true;
                setSuspended(true);
            }
        });
        window.addEventListener("storage", changed);
        window.addEventListener("online", recover);
        window.addEventListener("offline", () => clearTimeout(timer), { signal });
        function start(previousId: string | null, retryOnly = false) {
            // Use the same lock order as the sync worker. No old request can race
            // rotation, and stale UI actions carry their original session ID.
            void navigator.locks.request(KEY + ".network", { signal }, () => locked(async () => {
                if (blocked) return;
                if (!navigator.onLine) {
                    setMessage("Cần kết nối để xác nhận lượt tham quan mới.");
                    return;
                }
                const existing = read();
                let attempt = readStart();
                if (!attempt) {
                    if (retryOnly || (existing?.view.id ?? null) !== previousId ||
                        (existing && !settled(existing))) return;
                    attempt = { id: crypto.randomUUID(), previousId, prepared: false };
                    saveStart(attempt); // A failed storage write must precede any network write.
                } else if (!retryOnly) return;
                if (existing?.view.id === attempt.previousId && !settled(existing)) {
                    throw new Error("The previous visit still needs confirmation");
                }

                const body = {
                    consent: "synthetic_opt_in_v1", attempt_id: attempt.id, previous_id: attempt.previousId,
                };
                if (!attempt.prepared) {
                    await request("/sessions/intent", signal, "POST", body);
                    attempt = { ...attempt, prepared: true };
                    saveStart(attempt);
                }
                const view = readView(await request("/sessions", signal, "POST", body));
                if (existing?.view.id !== view.id) {
                    const initial = { view, queue: [], clock: Date.now(), clearing: false };
                    await saveEvent(enqueue(initial, "room_enter", null, Date.now(), crypto.randomUUID()), existing);
                }
                saveStart(null);
            })).then(recover).catch(error => {
                if (!signal.aborted) setMessage(error instanceof VisitorError
                    ? `Máy chủ chưa xác nhận lượt mới (${error.status}). Yêu cầu cũ được giữ để thử lại.`
                    : "Chưa xác nhận được lượt mới. Bạn có thể thử lại hoặc tiếp tục dùng cảnh mẫu.");
            });
        }
        setActions({
            start,
            record(sessionId, kind, object) {
                void locked(() => appendLocked(
                    sessionId, kind, object ?? null, crypto.randomUUID(), signal, watermark,
                    () => {
                        if (blocked || readStart()) return null;
                        const current = read();
                        if (current?.view.id === sessionId && kind !== "session_end" &&
                            !hasInteractionCapacity(current)) {
                            setSession(current);
                            return null;
                        }
                        return current;
                    },
                    next => publishClock(navigator.locks, next, signal),
                    async (next, release, source) => {
                        await saveEvent(next, source);
                        marker?.release();
                        marker = { id: sessionId, clock: next.clock, release };
                    },
                )).then(recover).catch(() => {
                    if (!signal.aborted) setMessage(kind === "session_end"
                        ? "Không thể lưu yêu cầu kết thúc phiên trên trình duyệt. Hãy thử lại."
                        : "Không thể lưu thao tác trên trình duyệt. Hãy thử lại.");
                });
            },
            clear(sessionId) {
                // Withdrawal must work even after a crash between the two writes.
                void navigator.locks.request(KEY, { signal }, async () => {
                    const current = read();
                    if (readStart() || current?.view.id !== sessionId) return;
                    const checkpoint = await queueCheckpoint();
                    signal.throwIfAborted();
                    if (checkpoint && checkpoint.id !== sessionId) return;
                    save({
                        ...current, queue: [], clearing: true,
                        view: { ...current.view, selected_id: null, info_open: false, ended: true },
                    });
                    await queueCheckpoint(null);
                }).then(recover).catch(storageFailure);
            },
            retry() {
                try {
                    if (readStart()) start(null, true);
                    else recover();
                } catch { storageFailure(); }
            },
        });


        return () => {
            controller.abort();
            marker?.release();
            clearTimeout(timer);
            window.removeEventListener("storage", changed);
            window.removeEventListener("online", recover);
        };
    }, [enabled]);

    return { session, pending, available, suspended, message, actions };
}
