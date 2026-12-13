import {
  adminErrorMessage,
  adminFetchSnapshot,
  adminGetSession,
  AdminRequestError,
  type AdminSnapshot,
} from "../../api/admin.ts";

export type AdminSyncConnection = "CONNECTING" | "CONNECTED" | "STALE" | "UNAVAILABLE";
export type AdminSnapshotStatus = "loading" | "ready" | "error";

export interface AdminP507SyncState {
  snapshot: AdminSnapshot;
  snapshotStatus: AdminSnapshotStatus;
  snapshotError: string;
  lastSyncedAt: string | null;
  lastSequence: number | null;
  sync: AdminSyncConnection;
}

export const EMPTY_ADMIN_SNAPSHOT: AdminSnapshot = { objects: [], states: [] };

export interface AdminP507SyncOptions {
  url?: string;
  reconnectDelayMs?: number;
  fetchSnapshot?: (signal: AbortSignal) => Promise<AdminSnapshot>;
  checkSession?: (signal: AbortSignal) => Promise<unknown>;
  createSocket?: (url: string) => WebSocket;
  nowIso?: () => string;
  onState: (state: AdminP507SyncState) => void;
  onAuthExpired: () => void;
}

export interface AdminP507SyncController {
  refresh: () => void;
  stop: () => void;
}

function defaultSocketUrl(): string {
  const url = new URL("/ws/v1/admin/p507", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  return url.href;
}

function parseInvalidateSequence(rawData: unknown): number | null {
  if (typeof rawData !== "string") return null;
  try {
    const parsed = JSON.parse(rawData) as { type?: unknown; sequence?: unknown };
    if (parsed?.type !== "admin.invalidate") return null;
    if (parsed.sequence === undefined) return 0;
    if (typeof parsed.sequence === "number" && Number.isSafeInteger(parsed.sequence) && parsed.sequence >= 0) {
      return parsed.sequence;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Coordinates `/ws/v1/admin/p507` invalidation signals with `GET /api/v1/admin/p507`
 * snapshot reads, discarding late responses, recovering on reconnect, and clearing
 * private data on stop or session expiry.
 */
export function startAdminP507Sync(options: AdminP507SyncOptions): AdminP507SyncController {
  const fetchSnapshot = options.fetchSnapshot ?? adminFetchSnapshot;
  const checkSession = options.checkSession ?? adminGetSession;
  const createSocket = options.createSocket ?? ((url: string) => new WebSocket(url));
  const reconnectDelayMs = options.reconnectDelayMs ?? 1000;
  const nowIso = options.nowIso ?? (() => new Date().toISOString());

  let active = true;
  let requestGen = 0;
  let sessionProbeGen = 0;
  let socket: WebSocket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let fetchController: AbortController | null = null;
  const sessionController = new AbortController();

  let state: AdminP507SyncState = {
    snapshot: EMPTY_ADMIN_SNAPSHOT,
    snapshotStatus: "loading",
    snapshotError: "",
    lastSyncedAt: null,
    lastSequence: null,
    sync: "CONNECTING",
  };

  function emit(next: Partial<AdminP507SyncState>) {
    if (!active) return;
    state = { ...state, ...next };
    options.onState(state);
  }

  function clearPrivateAndExpire() {
    if (!active) return;
    active = false;
    requestGen += 1;
    clearTimeout(retryTimer);
    fetchController?.abort();
    sessionController.abort();
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.close();
      socket = null;
    }
    state = {
      snapshot: EMPTY_ADMIN_SNAPSHOT,
      snapshotStatus: "loading",
      snapshotError: "",
      lastSyncedAt: null,
      lastSequence: null,
      sync: "UNAVAILABLE",
    };
    options.onState(state);
    options.onAuthExpired();
  }

  function loadSnapshot(sequence: number | null) {
    if (!active) return;
    const attempt = ++requestGen;
    fetchController?.abort();
    const controller = new AbortController();
    fetchController = controller;

    fetchSnapshot(controller.signal)
      .then((rows) => {
        if (!active || attempt !== requestGen) return;
        // An authenticated read supersedes probes from older connections.
        sessionProbeGen += 1;
        emit({
          snapshot: rows,
          snapshotStatus: "ready",
          snapshotError: "",
          lastSyncedAt: nowIso(),
          lastSequence: sequence ?? state.lastSequence,
          sync: "CONNECTED",
        });
      })
      .catch((error) => {
        if (!active || attempt !== requestGen || controller.signal.aborted) return;
        if (error instanceof AdminRequestError && error.status === 401) {
          clearPrivateAndExpire();
          return;
        }
        emit({
          snapshotStatus: "error",
          snapshotError: adminErrorMessage(error),
          sync: "UNAVAILABLE",
        });
        socket?.close();
      });
  }

  function connect() {
    if (!active) return;
    clearTimeout(retryTimer);
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.close();
      socket = null;
    }

    try {
      socket = createSocket(options.url ?? defaultSocketUrl());
    } catch {
      emit({ sync: "STALE" });
      retryTimer = setTimeout(connect, reconnectDelayMs);
      return;
    }

    const currentSocket = socket;
    currentSocket.onmessage = (event) => {
      if (!active || currentSocket !== socket) return;
      const sequence = parseInvalidateSequence(event.data);
      if (sequence === null) return;
      loadSnapshot(sequence);
    };
    currentSocket.onclose = () => {
      if (!active || currentSocket !== socket) return;
      socket = null;
      requestGen += 1;
      fetchController?.abort();
      emit({ sync: "STALE" });
      const probe = ++sessionProbeGen;
      checkSession(sessionController.signal).catch((error) => {
        if (active && probe === sessionProbeGen && error instanceof AdminRequestError && error.status === 401) {
          clearPrivateAndExpire();
        }
      });
      if (active) {
        retryTimer = setTimeout(connect, reconnectDelayMs);
      }
    };
  }

  options.onState(state);
  connect();

  return {
    refresh() {
      if (!active) return;
      if (socket && socket.readyState === 1) {
        loadSnapshot(state.lastSequence);
      } else {
        emit({ sync: "CONNECTING" });
        connect();
      }
    },
    stop() {
      if (!active) return;
      active = false;
      requestGen += 1;
      clearTimeout(retryTimer);
      fetchController?.abort();
      sessionController.abort();
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.close();
        socket = null;
      }
      state = {
        snapshot: EMPTY_ADMIN_SNAPSHOT,
        snapshotStatus: "loading",
        snapshotError: "",
        lastSyncedAt: null,
        lastSequence: null,
        sync: "UNAVAILABLE",
      };
      options.onState(state);
    },
  };
}
