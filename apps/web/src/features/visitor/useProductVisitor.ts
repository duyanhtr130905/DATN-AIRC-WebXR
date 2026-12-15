import { useCallback, useEffect, useRef, useState } from "react";
import { getJson } from "../../api/catalog.ts";
import type { RoomIdentity } from "../rooms/registry.ts";
import { browserProof } from "./browserProof.ts";

const PATH = "/api/v1/visitor/product";
const STORAGE = "airc-product-visitor-v2";
const LOCK = "airc-product-visitor-v2";
const MAX_PENDING = 128;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CONSENT = "product_tracking_v1";
const TYPES = ["object_select", "info_open", "info_close", "xr_enter", "xr_exit", "session_end"] as const;
type EventType = typeof TYPES[number];
type XRMode = "immersive-ar" | "immersive-vr";
export interface ProductInteraction {
  event_type: EventType;
  object_id?: string;
  xr_mode?: XRMode;
  xr_lifecycle_id?: string;
}
interface Interaction {
  id: string;
  schema_version: 2;
  event_type: EventType;
  room_visit_id: string;
  object_id?: string;
  xr_mode?: XRMode;
  xr_lifecycle_id?: string;
  occurred_at: string;
}
interface Visit {
  id: string;
  room_id: string;
  room_slug: string;
  package_revision: string;
  manifest_digest: string;
  entered_at: string;
}
interface Session {
  id: string;
  status: "active" | "ended";
  expires_at: string;
  room_visit: Visit | null;
  remaining_events: number;
  delete_expires_at?: string | null;

  latest_interaction: { object_id: string; event_type: string } | null;
}
interface RoomTarget {
  room_slug: string;
  package_revision: string;
  manifest_digest: string;
}
interface Intent extends RoomTarget {
  attempt_id: string;
  consent: typeof CONSENT;
}
interface Transition extends RoomTarget {
  operation_id: string;
  expected_room_visit_id: string;
}
interface Store {
  session: Session | null;
  pending: Interaction[];
  intent?: Intent;
  transition?: Transition;
  proofLost?: boolean;
  deleting?: boolean;
  capacityBlocked?: boolean;
  unrecorded?: Interaction[];
  removable?: Array<{ id: string; expiresAt: string }>;
}

class RequestError extends Error {
  constructor(readonly status: number, readonly pendingAttempt?: string) {
    super("Product visitor request failed");
  }
}

function validId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function validDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function validEvent(value: Interaction, visitId: string | undefined): boolean {
  if (!value || !visitId || !validId(value.id) || value.schema_version !== 2
      || !TYPES.includes(value.event_type) || value.room_visit_id !== visitId
      || !validDate(value.occurred_at)) return false;
  const needsObject = ["object_select", "info_open", "info_close"].includes(value.event_type);
  const needsMode = value.event_type === "xr_enter" || value.event_type === "xr_exit";
  return (needsObject ? validId(value.object_id) : value.object_id === undefined)
    && (needsMode ? validId(value.xr_lifecycle_id)
      && (value.xr_mode === "immersive-ar" || value.xr_mode === "immersive-vr")
      : value.xr_mode === undefined && value.xr_lifecycle_id === undefined);
}

function target(room: RoomIdentity): RoomTarget {
  return { room_slug: room.slug, package_revision: room.packageRevision, manifest_digest: room.manifestDigest };
}

function validTarget(value: RoomTarget): boolean {
  return typeof value.room_slug === "string" && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value.room_slug)
    && typeof value.package_revision === "string" && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(value.package_revision)
    && typeof value.manifest_digest === "string" && /^[0-9a-f]{64}$/.test(value.manifest_digest);
}

function sessionView(data: unknown): Session {
  const value = data as Session;
  const visit = value?.room_visit;
  if (!validId(value?.id) || !validDate(value.expires_at)
      || (value.delete_expires_at != null && !validDate(value.delete_expires_at))
      || !Number.isInteger(value.remaining_events) || value.remaining_events < 0 || value.remaining_events > 500
      || (value.status === "active"
        ? !visit || !validId(visit.id) || !validId(visit.room_id) || !validTarget(visit)
          || !validDate(visit.entered_at)
        : value.status !== "ended" || visit !== null)
      || (value.latest_interaction !== null && (!validId(value.latest_interaction?.object_id)
        || !["object_select", "info_open", "info_close"].includes(value.latest_interaction.event_type)))) {
    throw new RequestError(422);
  }
  return value;
}

function readStore(): Store {
  const raw = localStorage.getItem(STORAGE);
  if (raw === null) return { session: null, pending: [] };
  const stored = JSON.parse(raw) as Store;
  const session = stored.session === null ? null : sessionView(stored.session);
  if (!Array.isArray(stored.pending) || stored.pending.length > MAX_PENDING
      || !stored.pending.every((item, index) => validEvent(item, session?.room_visit?.id)
        && (item.event_type !== "session_end" || index === stored.pending.length - 1))
      || new Set(stored.pending.map((item) => item.id)).size !== stored.pending.length
      || (stored.intent && (!validId(stored.intent.attempt_id)
        || stored.intent.consent !== CONSENT || !validTarget(stored.intent)))
      || (stored.transition && (!validId(stored.transition.operation_id)
        || stored.transition.expected_room_visit_id !== session?.room_visit?.id
        || !validTarget(stored.transition)))
      || (stored.unrecorded !== undefined && (!Array.isArray(stored.unrecorded)
        || stored.unrecorded.length >= MAX_PENDING
        || !stored.unrecorded.every((item) => item?.event_type !== "session_end"
          && validId(item?.room_visit_id) && validEvent(item, item.room_visit_id))))
      || (stored.proofLost !== undefined && typeof stored.proofLost !== "boolean")
      || (stored.deleting !== undefined && (typeof stored.deleting !== "boolean" || !session))
      || (stored.capacityBlocked !== undefined && typeof stored.capacityBlocked !== "boolean")
      || (stored.removable !== undefined && (!Array.isArray(stored.removable)
        || !stored.removable.every((entry) => validId(entry?.id) && validDate(entry?.expiresAt))))) {
    throw new Error("Invalid stored visit");
  }
  return stored;
}

function save(stored: Store) {
  localStorage.setItem(STORAGE, JSON.stringify(stored));
  return stored;
}

async function api(path: string, method = "GET", body?: unknown): Promise<unknown> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await fetch(PATH + path, {
        method, credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(4000),
        headers: { "X-AIRC-Visitor": "1", ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) {
        const pendingAttempt = response.headers.get("X-AIRC-Pending-Attempt");
        throw new RequestError(response.status, validId(pendingAttempt) ? pendingAttempt : undefined);
      }
      return await response.json();
    } catch (error) {
      if (attempt >= 2 || !navigator.onLine || (error instanceof RequestError && error.status < 500)) throw error;
      await new Promise((resolve) => window.setTimeout(resolve, 200 * 2 ** attempt + Math.random() * 150));
    }
  }
}

function matches(visit: Visit | null | undefined, room: RoomIdentity) {
  return visit?.room_id === room.roomId && visit.package_revision === room.packageRevision
    && visit.manifest_digest === room.manifestDigest && visit.room_slug === room.slug;
}

async function move(sessionId: string, operation: Transition) {
  const result = await api(`/sessions/${sessionId}/room-visits`, "POST", operation) as {
    transition_room_visit?: Visit;
  };
  const visit = result?.transition_room_visit;
  if (visit?.id !== operation.operation_id || visit?.room_slug !== operation.room_slug
      || visit.package_revision !== operation.package_revision
      || visit.manifest_digest !== operation.manifest_digest) throw new RequestError(422);
  return sessionView(result);
}

async function currentSession(): Promise<Session | null> {
  try {
    return sessionView(await api("/sessions/current"));
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) return null;
    throw error;
  }
}

async function deleteSession(id: string, independent: boolean) {
  const result = await api("/sessions/" + id, "DELETE") as { cleared?: boolean; id?: string };
  if (result?.cleared !== true || (independent && result.id !== id)) throw new RequestError(422);
}

async function confirmDeletion(stored: Store) {
  if (!stored.session) throw new RequestError(409);
  await deleteSession(stored.session.id, !!stored.session.delete_expires_at);
  return save({ session: null, pending: [], removable: stored.removable, unrecorded: stored.unrecorded });
}

async function flush(stored: Store) {
  if (!stored.session || stored.pending.length === 0 || !navigator.onLine) return stored;
  let remaining = stored.pending;
  let size = 16;
  while (remaining.length > 0) {
    const batch = remaining.slice(0, size);
    let receipt;
    try {
      receipt = await api(`/sessions/${stored.session.id}/events`, "POST", {
        events: batch,
      }) as { receipts?: Array<{ id: string; status: string; ordinal: number; received_at: string }>; remaining_events?: number };
    } catch (error) {
      if (!(error instanceof RequestError) || error.status !== 413) throw error;
      if (batch.length === 1) {
        save({ ...stored, capacityBlocked: true });
        throw error;
      }
      // A 413 rolls back the whole batch. Keep order and retry a smaller prefix.
      size = Math.floor(batch.length / 2);
      continue;
    }
    if (!Array.isArray(receipt?.receipts) || receipt.receipts.length !== batch.length
        || !receipt.receipts.every((line, index) => line.id === batch[index].id
          && (line.status === "accepted" || line.status === "duplicate")
          && Number.isInteger(line.ordinal) && line.ordinal > 0 && validDate(line.received_at))
        || !Number.isInteger(receipt.remaining_events) || receipt.remaining_events! < 0 || receipt.remaining_events! > 500) {
      throw new RequestError(422);
    }
    remaining = remaining.slice(batch.length);
    stored.session.remaining_events = receipt.remaining_events!;
    stored.pending = remaining;
    delete stored.capacityBlocked;
    save(stored);
  }
  return stored;
}

const expired = "Máy chủ không còn xác nhận quyền ghi phiên. Các thao tác mới sẽ không được lưu.";

export function useProductVisitor(room: RoomIdentity, active = true) {
  const [enabled, setEnabled] = useState(false);
  const [submissions, setSubmissions] = useState({ questions: false, feedback: false });
  const [state, setState] = useState<Store>({ session: null, pending: [] });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const secret = useRef<{ attemptId: string; write: string; remove: string } | null>(null);
  const supported = typeof navigator !== "undefined" && typeof navigator.locks?.request === "function";

  useEffect(() => {
    if (!active) {
      setEnabled(false);
      setSubmissions({ questions: false, feedback: false });
      return;
    }
    const controller = new AbortController();
    let retry: number | undefined;
    function probe() {
      window.clearTimeout(retry);
      void getJson(`/api/v1/room-contexts/${room.slug}`, controller.signal).then((value) => {
        const context = value as Record<string, unknown>;
        if (!controller.signal.aborted) {
          const verified = context?.mapping === "ready"
            && context.room_id === room.roomId && context.package_revision === room.packageRevision
            && context.manifest_digest === room.manifestDigest && context.route_slug === room.slug;
          setEnabled(verified && context.visitor_enabled === true);
          setSubmissions({
            questions: verified && context.questions_enabled === true,
            feedback: verified && context.feedback_enabled === true,
          });
        }
      }).catch(() => {
        if (!controller.signal.aborted) retry = window.setTimeout(probe, 5000);
      });
    }
    probe();
    return () => {
      controller.abort();
      window.clearTimeout(retry);
    };
  }, [active, room]);

  const run = useCallback(async (
    operation: (stored: Store) => Promise<Store>,
    { showBusy = true, checksWriteProof = true } = {},
  ) => {
    if (!enabled || !supported) return false;
    if (showBusy) setBusy(true);
    try {
      await navigator.locks.request(LOCK, async () => {
        const stored = readStore();
        setState(stored);
        try {
          const next = await operation(stored);
          setState(next);
          setMessage(stored.deleting && !next.session ? "Máy chủ đã xác nhận xóa phiên." : "");
        } catch (error) {
          if (checksWriteProof && error instanceof RequestError && error.status === 401) {
            const current = readStore();
            if (current.session && !current.intent && !current.deleting) save({ ...current, proofLost: true });
          }
          throw error;
        }
      });
      return true;
    } catch (error) {
      let latest: Store | undefined;
      try { latest = readStore(); setState(latest); } catch { /* Keep the last readable state. */ }
      setMessage(latest?.deleting ? "Máy chủ chưa xác nhận xóa phiên. Thử đồng bộ để kiểm lại."
        : error instanceof RequestError && error.status === 401
          ? (latest?.intent ? "Chưa xác nhận được lần bắt đầu phiên trước đó." : expired)
        : error instanceof RequestError && error.status === 409
          ? "Ngữ cảnh phiên đã thay đổi. Thử đồng bộ trước khi tiếp tục."
          : error instanceof RequestError && error.status === 413
            ? "Đã đạt giới hạn lưu thao tác. Bạn vẫn có thể kết thúc phiên."
          : "Chưa đồng bộ được phiên. Bạn vẫn có thể tiếp tục tham quan.");
      return false;
    } finally {
      if (showBusy) setBusy(false);
    }
  }, [enabled, supported]);

  const finishIntent = useCallback(async (intent: Intent, stored: Store) => {
    let session: Session | undefined;
    if (secret.current?.attemptId !== intent.attempt_id) {
      try {
        session = sessionView(await api("/sessions", "POST", intent));
      } catch (error) {
        if (!(error instanceof RequestError) || error.status !== 401) throw error;
        // Reuse the saved ID. Prepare will reject different proofs if the server
        // already reserved this attempt, leaving its outcome untouched.
        secret.current = { attemptId: intent.attempt_id, write: browserProof(), remove: browserProof() };
      }
    }
    if (secret.current?.attemptId === intent.attempt_id && !session) {
      try {
        const reply = await api("/sessions/intent", "POST", {
          ...intent, proof: secret.current.write, delete_proof: secret.current.remove,
        }) as { prepared?: boolean };
        if (reply?.prepared !== true) throw new RequestError(422);
      } catch (error) {
        // Another tab may have consumed the same prepared intent while this tab was suspended.
        if (!(error instanceof RequestError) || error.status !== 401) throw error;
      }
    }
    session ??= sessionView(await api("/sessions", "POST", intent));
    secret.current = null;
    const removable = (stored.removable ?? []).filter((entry) => Date.parse(entry.expiresAt) > Date.now());
    if (stored.session?.delete_expires_at && stored.session.id !== session.id
        && Date.parse(stored.session.delete_expires_at) > Date.now()) {
      removable.push({ id: stored.session.id, expiresAt: stored.session.delete_expires_at });
    }
    return save({ session, pending: [], removable, unrecorded: stored.unrecorded });
  }, []);

  const restoreCurrent = useCallback(async (stored: Store) => {
    try {
      const current = await currentSession();
      return current ? save({ ...stored, session: current }) : stored;
    } catch (error) {
      if (!(error instanceof RequestError) || error.status !== 409 || !error.pendingAttempt) throw error;
      const intent: Intent = { attempt_id: error.pendingAttempt, ...target(room), consent: CONSENT };
      // The server already validated the intent's cookie. Its stored fingerprint
      // will reject a replay if this Viewer is showing a different context.
      return finishIntent(intent, save({ ...stored, intent }));
    }
  }, [finishIntent, room]);

  const recover = useCallback(() => run(async (stored) => {
    if (!navigator.onLine) return stored;
    if (stored.deleting) return confirmDeletion(stored);
    if (stored.intent) stored = await finishIntent(stored.intent, stored);
    if (!stored.session || (stored.session.status === "ended" && !stored.pending.length)) {
      return restoreCurrent(stored);
    }
    if (stored.pending.length > 0) await flush(stored);
    const current = await currentSession();
    if (current?.id !== stored.session.id) throw new RequestError(401);
    if (stored.transition) {
      stored.session = await move(current.id, stored.transition);
      delete stored.transition;
    } else if (current.status === "active" && current.room_visit
               && current.room_visit.room_slug !== room.slug) {
      if (stored.session.room_visit?.id !== current.room_visit.id) throw new RequestError(409);
      stored.transition = {
        operation_id: crypto.randomUUID(), expected_room_visit_id: current.room_visit.id,
        ...target(room),
      };
      save(stored);
      stored.session = await move(current.id, stored.transition);
      delete stored.transition;
    } else {
      stored.session = current;
    }
    delete stored.proofLost;
    return save(stored);
  }), [finishIntent, restoreCurrent, room, run]);

  useEffect(() => {
    if (!enabled || !supported) return;
    void recover();
    const onOnline = () => { void recover(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE && event.key !== null) return;
      try {
        const stored = readStore();
        setState(stored);
        if (!stored.session && !stored.intent) void recover();
      } catch {
        setMessage("Không đọc được thông tin phiên trên trình duyệt.");
      }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("storage", onStorage);
    };
  }, [enabled, recover, supported]);

  const start = () => run(async (stored) => {
    if (stored.deleting || stored.pending.length > 0) throw new RequestError(409);
    if (stored.session?.status === "active") return stored;
    if (!stored.intent) {
      stored = await restoreCurrent(stored);
      if (stored.session?.status === "active") return stored;
    }
    const intent = stored.intent ?? { attempt_id: crypto.randomUUID(), ...target(room), consent: CONSENT };
    if (intent.room_slug !== room.slug || intent.package_revision !== room.packageRevision
        || intent.manifest_digest !== room.manifestDigest) throw new RequestError(409);
    if (!stored.intent) {
      // The random proof lives in memory until the server sets the scoped HttpOnly cookie.
      secret.current = { attemptId: intent.attempt_id, write: browserProof(), remove: browserProof() };
      save({ ...stored, intent });
    }
    return finishIntent(intent, stored);
  });

  const recordMany = async (events: ProductInteraction[]) => {
    const visibleVisit = state.session?.room_visit;
    if (!matches(visibleVisit, room) || !visibleVisit || events.length === 0) return false;
    const occurred = new Date().toISOString();
    const terminal = events.length === 1 && events[0].event_type === "session_end";
    let enqueued = false;
    await run(async (stored) => {
      const session = stored.session;
      if (!session || session.status !== "active" || !matches(session.room_visit, room)
          || visibleVisit.id !== session.room_visit?.id || stored.transition || stored.proofLost || stored.deleting
          || stored.pending.some((event) => event.event_type === "session_end")
          || Date.parse(session.expires_at) <= Date.now()) return stored;
      if (!terminal && stored.pending.length + events.length > Math.min(MAX_PENDING - 1, session.remaining_events)) {
        throw new RequestError(413);
      }
      stored.pending.push(...events.map((event): Interaction => ({
        id: crypto.randomUUID(), schema_version: 2,
        room_visit_id: visibleVisit.id, occurred_at: occurred, ...event,
      })));
      save(stored);
      enqueued = true;
      setState({ ...stored, pending: [...stored.pending] });
      await flush(stored);
      if (terminal && stored.pending.length === 0) {
        stored.session = sessionView(await api("/sessions/current"));
      }
      return save(stored);
    }, { showBusy: terminal });
    return enqueued;
  };

  const record = (eventType: EventType, fields: Omit<ProductInteraction, "event_type"> = {}) =>
    recordMany([{ event_type: eventType, ...fields }]);

  const finishWithUnrecorded = () => run(async (stored) => {
    const last = stored.pending.at(-1);
    if (!stored.session || stored.proofLost || stored.deleting || !stored.capacityBlocked || last?.event_type !== "session_end"
        || stored.pending.length < 2 || !matches(stored.session.room_visit, room)) {
      throw new RequestError(409);
    }
    const retained = stored.pending.slice(0, -1);
    // Persist the visitor's explicit decision and the stable terminal ID together.
    const unrecorded = [...(stored.unrecorded ?? []), ...retained];
    if (unrecorded.length >= MAX_PENDING) throw new RequestError(413);
    stored = save({ ...stored, unrecorded, pending: [last] });
    await flush(stored);
    stored.session = sessionView(await api("/sessions/current"));
    return save(stored);
  });

  const forget = () => run(async (stored) => {
    if (!stored.session || stored.intent) throw new RequestError(409);
    return confirmDeletion(save({ ...stored, deleting: true }));
  }).then((confirmed) => {
    if (confirmed) setMessage("Máy chủ đã xác nhận xóa phiên.");
    return confirmed;
  });

  const forgetPast = (id: string) => run(async (stored) => {
    if (!stored.removable?.some((entry) => entry.id === id)) throw new RequestError(409);
    await deleteSession(id, true);
    return save({ ...stored, removable: stored.removable.filter((entry) => entry.id !== id) });
  }, { checksWriteProof: false }).then((confirmed) => {
    setMessage(confirmed ? "Máy chủ đã xác nhận xóa phiên trước." : "Máy chủ chưa xác nhận xóa phiên trước.");
    return confirmed;
  });

  const dismissStart = () => run(async (stored) => {
    if (!state.intent || stored.intent?.attempt_id !== state.intent.attempt_id) throw new RequestError(409);
    secret.current = null;
    return save({ ...stored, intent: undefined });
  }, { checksWriteProof: false }).then((dismissed) => {
    if (dismissed) setMessage("Đã bỏ theo dõi lần bắt đầu trên máy này. Kết quả trên máy chủ chưa xác nhận.");
    return dismissed;
  });

  const clearUnrecorded = () => run(async (stored) => {
    const ids = new Set(state.unrecorded?.map((entry) => entry.id));
    return save({ ...stored, unrecorded: stored.unrecorded?.filter((entry) => !ids.has(entry.id)) });
  }, { checksWriteProof: false }).then((cleared) => {
    if (cleared) setMessage("Đã xóa thao tác chưa ghi trên trình duyệt.");
  });

  const clearLocal = () => run(async (stored) => {
    if (stored.intent || !stored.proofLost || stored.deleting || stored.pending.length || stored.unrecorded?.length) {
      throw new RequestError(409);
    }
    return save({ session: null, pending: [], removable: stored.removable });
  }).then((cleared) => {
    if (cleared) setMessage("Đã xóa thông tin trên trình duyệt. Máy chủ chưa xác nhận xóa phiên.");
  });

  return { enabled, submissions, supported, session: state.session, pending: state.pending.length,
    busy, message, start, recover, record, recordMany, forget, clearLocal, finishWithUnrecorded,
    canFinishWithUnrecorded: state.capacityBlocked && state.pending.at(-1)?.event_type === "session_end" && state.pending.length > 1,
    deleting: state.deleting === true,
    canDelete: !!state.session && (!state.proofLost || Date.parse(state.session.delete_expires_at ?? "") > Date.now()),
    ending: state.pending.at(-1)?.event_type === "session_end",
    removable: state.removable?.filter((entry) => Date.parse(entry.expiresAt) > Date.now()) ?? [],
    forgetPast, dismissStart, clearUnrecorded,
    canClearLocal: state.proofLost === true && !state.intent && !state.deleting && !state.pending.length && !state.unrecorded?.length,
    unrecorded: state.unrecorded?.length ?? 0,
    proofLost: state.proofLost === true, hasPendingStart: state.intent !== undefined };
}
