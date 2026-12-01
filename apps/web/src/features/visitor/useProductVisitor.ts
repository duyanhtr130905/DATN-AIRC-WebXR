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
  unrecorded?: Interaction[];
}

class RequestError extends Error {
  constructor(readonly status: number) {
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
      || (stored.proofLost !== undefined && typeof stored.proofLost !== "boolean")) {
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
      if (!response.ok) throw new RequestError(response.status);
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

async function flush(stored: Store) {
  if (!stored.session || stored.pending.length === 0 || !navigator.onLine) return stored;
  let remaining = stored.pending;
  while (remaining.length > 0) {
    const batch = remaining.slice(0, 16);
    const receipt = await api(`/sessions/${stored.session.id}/events`, "POST", {
      events: batch,
    }) as { receipts?: Array<{ id: string; status: string; ordinal: number; received_at: string }>; remaining_events?: number };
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
    save(stored);
  }
  return stored;
}

const expired = "Máy chủ không còn xác nhận quyền ghi phiên. Các thao tác mới sẽ không được lưu.";

export function useProductVisitor(room: RoomIdentity) {
  const [enabled, setEnabled] = useState(false);
  const [submissions, setSubmissions] = useState({ questions: false, feedback: false });
  const [state, setState] = useState<Store>({ session: null, pending: [] });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const secret = useRef<{ attemptId: string; value: string } | null>(null);
  const supported = typeof navigator !== "undefined" && typeof navigator.locks?.request === "function";

  useEffect(() => {
    const controller = new AbortController();
    getJson(`/api/v1/room-contexts/${room.slug}`, controller.signal).then((value) => {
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
    }).catch(() => {});
    return () => controller.abort();
  }, [room]);

  const run = useCallback(async (operation: (stored: Store) => Promise<Store>, showBusy = true) => {
    if (!enabled || !supported) return false;
    if (showBusy) setBusy(true);
    try {
      await navigator.locks.request(LOCK, async () => {
        const stored = readStore();
        setState(stored);
        try {
          setState(await operation(stored));
        } catch (error) {
          if (error instanceof RequestError && error.status === 401 && stored.session) {
            const current = readStore();
            save({ ...current, proofLost: true });
          }
          throw error;
        }
        setMessage("");
      });
      return true;
    } catch (error) {
      try { setState(readStore()); } catch { setState({ session: null, pending: [] }); }
      setMessage(error instanceof RequestError && error.status === 401 ? expired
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

  const recover = useCallback(() => run(async (stored) => {
    if (!navigator.onLine) return stored;
    if (stored.intent) {
      stored = save({ session: sessionView(await api("/sessions", "POST", stored.intent)), pending: [] });
      secret.current = null;
    }
    if (!stored.session) return stored;
    if (stored.pending.length > 0) await flush(stored);
    const current = sessionView(await api("/sessions/current"));
    if (current.id !== stored.session.id) throw new RequestError(401);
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
  }), [room, run]);

  useEffect(() => {
    if (!enabled || !supported) return;
    void recover();
    const onOnline = () => { void recover(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE) return;
      try { setState(readStore()); } catch { setState({ session: null, pending: [] }); }
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("storage", onStorage);
    };
  }, [enabled, recover, supported]);

  const start = () => run(async (stored) => {
    if (stored.session?.status === "active") return stored;
    if (stored.pending.length > 0) throw new RequestError(409);
    const intent = stored.intent ?? { attempt_id: crypto.randomUUID(), ...target(room), consent: CONSENT };
    if (intent.room_slug !== room.slug || intent.package_revision !== room.packageRevision
        || intent.manifest_digest !== room.manifestDigest) throw new RequestError(409);
    if (!stored.intent) {
      // The random proof lives in memory until the server sets the scoped HttpOnly cookie.
      secret.current = { attemptId: intent.attempt_id, value: browserProof() };
      save({ ...stored, intent });
    }
    if (secret.current?.attemptId === intent.attempt_id) {
      await api("/sessions/intent", "POST", { ...intent, proof: secret.current.value });
      secret.current = null;
    }
    const session = sessionView(await api("/sessions", "POST", intent));
    secret.current = null;
    return save({ session, pending: [] });
  });

  const recordMany = (events: ProductInteraction[]) => {
    const visibleVisit = state.session?.room_visit;
    if (!matches(visibleVisit, room) || !visibleVisit || events.length === 0) return;
    const occurred = new Date().toISOString();
    const terminal = events.length === 1 && events[0].event_type === "session_end";
    return run(async (stored) => {
      const session = stored.session;
      if (!session || session.status !== "active" || !matches(session.room_visit, room)
          || visibleVisit.id !== session.room_visit?.id || stored.transition || stored.proofLost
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
      setState({ ...stored, pending: [...stored.pending] });
      await flush(stored);
      if (terminal && stored.pending.length === 0) {
        stored.session = sessionView(await api("/sessions/current"));
      }
      return save(stored);
    }, terminal);
  };

  const record = (eventType: EventType, fields: Omit<ProductInteraction, "event_type"> = {}) =>
    recordMany([{ event_type: eventType, ...fields }]);

  const finishWithUnrecorded = () => run(async (stored) => {
    const last = stored.pending.at(-1);
    if (!stored.session || stored.proofLost || last?.event_type !== "session_end"
        || stored.pending.length < 2 || !matches(stored.session.room_visit, room)) {
      throw new RequestError(409);
    }
    const retained = stored.pending.slice(0, -1);
    // Persist the visitor's explicit decision and the stable terminal ID together.
    stored = save({ ...stored, unrecorded: retained, pending: [last] });
    await flush(stored);
    stored.session = sessionView(await api("/sessions/current"));
    return save(stored);
  });

  const forget = () => run(async (stored) => {
    if (stored.session) {
      const result = await api(`/sessions/${stored.session.id}`, "DELETE") as { cleared?: boolean };
      if (result?.cleared !== true) throw new RequestError(422);
    }
    secret.current = null;
    return save({ session: null, pending: [] });
  });

  const clearLocal = () => run(async (stored) => {
    if (!stored.proofLost && stored.session) throw new RequestError(409);
    secret.current = null;
    return save({ session: null, pending: [] });
  }).then((cleared) => {
    if (cleared) setMessage("Đã xóa thông tin trên trình duyệt. Máy chủ chưa xác nhận xóa phiên.");
  });

  return { enabled, submissions, supported, session: state.session, pending: state.pending.length,
    busy, message, start, recover, record, recordMany, forget, clearLocal, finishWithUnrecorded,
    canFinishWithUnrecorded: state.pending.at(-1)?.event_type === "session_end" && state.pending.length > 1,
    unrecorded: state.unrecorded?.length ?? 0,
    proofLost: state.proofLost === true, hasPendingStart: state.intent !== undefined };
}
