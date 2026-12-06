import { createXRStore } from "@react-three/xr";
import type { WebGLRenderer } from "three";
import { useCallback, useEffect, useRef, useState } from "react";

export const modes = ["immersive-vr", "immersive-ar"] as const;
export type Mode = typeof modes[number];
type Support = "checking" | "supported" | "unsupported" | "denied" | "unavailable" | "insecure";
type Status = "idle" | "requesting" | "active" | "ending" | "ended" | "denied" | "unsupported" | "aborted" | "failed" | "context-lost";

export function sessionError(error: unknown): Status {
    const name = (error as { name?: string } | null)?.name;
    if (name === "NotAllowedError" || name === "SecurityError") return "denied";
    if (name === "NotSupportedError") return "unsupported";
    if (name === "AbortError" || name === "InvalidStateError") return "aborted";
    return "failed";
}

function createStore() {
    return createXRStore({
        offerSession: false, enterGrantedSession: false, emulate: false,
        controller: false, hand: false, gaze: false, screenInput: false, transientPointer: false,
        anchors: false, handTracking: false, layers: false, meshDetection: false,
        planeDetection: false, depthSensing: false, hitTest: true, domOverlay: false,
    });
}
export type P507XRStore = ReturnType<typeof createStore>;

// A permission prompt can outlive a route. Keep the claim until that request settles
// or the granted native session ends.
let pageClaim: symbol | undefined;

const closing = new WeakMap<XRSession, Promise<void>>();

function endSession(session: XRSession): Promise<void> {
    const existing = closing.get(session);
    if (existing) return existing;
    const request = session.end().catch(error => {
        if ((error as DOMException | null)?.name !== "InvalidStateError") {
            closing.delete(session);
            throw error;
        }
    });
    closing.set(session, request);
    return request;
}

export function useP507Session(clearSelection: () => void) {
    const [store, setStore] = useState<P507XRStore>();
    const [support, setSupport] = useState<Support[]>(["checking", "checking"]);
    const [requested, setRequested] = useState<Mode>();
    const [active, setActive] = useState<Mode>();
    const [status, setStatus] = useState<Status>("idle");
    const [contextLost, setContextLost] = useState(false);
    const renderer = useRef<WebGLRenderer>(undefined);
    const owner = useRef<P507XRStore>(undefined);
    const pending = useRef<symbol>(undefined);
    const awaitingPermission = useRef(false);
    const ending = useRef(false);
    const lost = useRef(false);
    const pageOpen = useRef(true);
    const pageGeneration = useRef(0);

    const exit = useCallback(() => {
        const current = owner.current;
        const session = current?.getState().session;
        if (!session || ending.current) return;
        ending.current = true;
        if (!lost.current) setStatus("ending");
        void endSession(session).catch(() => {
            if (owner.current !== current || current?.getState().session !== session) return;
            ending.current = false;
            if (!lost.current) setStatus("failed");
        });
    }, []);

    const attachRenderer = useCallback((next: WebGLRenderer | undefined) => {
        if (renderer.current === next) return;
        renderer.current = next;
        pageGeneration.current++;
        exit();
    }, [exit]);

    useEffect(() => {
        const current = createStore();
        owner.current = current;
        setStore(current);
        const unsubscribe = current.subscribe((state, previous) => {
            if (previous.session && !state.session) {
                ending.current = false;
                setActive(undefined);
                setStatus(lost.current ? "context-lost" : "ended");
                clearSelection();
            }
        });
        const xr = navigator.xr;
        let probe = 0;
        const refresh = async () => {
            const run = ++probe;
            const results = await Promise.all(modes.map(async (mode): Promise<Support> => {
                if (!window.isSecureContext) return "insecure";
                if (!xr) return "unsupported";
                try {
                    return await xr.isSessionSupported(mode) ? "supported" : "unsupported";
                } catch (error) {
                    return sessionError(error) === "denied" ? "denied" : "unavailable";
                }
            }));
            if (run === probe) setSupport(results);
        };
        pageOpen.current = true;
        const pageHidden = () => {
            pageOpen.current = false;
            pageGeneration.current++;
            exit();
        };
        const visibilityChanged = () => {
            // XRSession owns visibility once granted. System overlays can hide the DOM.
            if (document.hidden && awaitingPermission.current) pageGeneration.current++;
        };
        const pageShown = () => { pageOpen.current = true; void refresh(); };
        void refresh();
        xr?.addEventListener("devicechange", refresh);
        window.addEventListener("focus", refresh);
        document.addEventListener("visibilitychange", visibilityChanged);
        window.addEventListener("pagehide", pageHidden);
        window.addEventListener("pageshow", pageShown);
        return () => {
            ++probe;
            owner.current = undefined;
            unsubscribe();
            xr?.removeEventListener("devicechange", refresh);
            window.removeEventListener("focus", refresh);
            document.removeEventListener("visibilitychange", visibilityChanged);
            window.removeEventListener("pagehide", pageHidden);
            window.removeEventListener("pageshow", pageShown);
            const session = current.getState().session;
            if (session && !ending.current) void endSession(session).catch(() => {});
            ending.current = false;
            current.destroy();
        };
    }, [clearSelection, exit]);

    async function enter(mode: Mode) {
        const current = owner.current;
        const manager = renderer.current?.xr;
        const runtime = navigator.xr;
        if (!current || !manager || !runtime || lost.current || pageClaim || current.getState().session || !pageOpen.current || document.hidden ||
            !window.isSecureContext || support[modes.indexOf(mode)] !== "supported") return;
        const claim = Symbol(mode);
        pageClaim = claim;
        pending.current = claim;
        awaitingPermission.current = true;
        const release = () => { if (pageClaim === claim) pageClaim = undefined; };
        const generation = pageGeneration.current;
        const stale = () => owner.current !== current || renderer.current?.xr !== manager ||
            lost.current || pageGeneration.current !== generation;
        setRequested(mode);
        clearSelection();
        setStatus("requesting");
        // This invocation stays on the trusted click stack. Capability probing happens earlier.
        const space = mode === "immersive-ar" ? "local" : "local-floor";
        let opened: XRSession | undefined;
        try {
            manager.setReferenceSpaceType(space);
            opened = await runtime.requestSession(mode, {
                requiredFeatures: [space],
                optionalFeatures: mode === "immersive-ar" ? ["hit-test"] : [],
            });
            awaitingPermission.current = false;
            opened.addEventListener("end", release, { once: true });
            if (!stale()) await manager.setSession(opened);
            if (stale() || current.getState().session !== opened) {
                await endSession(opened);
                release();
                if (owner.current === current && !lost.current) setStatus("aborted");
                return;
            }
            setActive(mode);
            setStatus("active");
        } catch (error) {
            let result = stale() ? "aborted" : sessionError(error);
            if (opened) {
                try {
                    await endSession(opened);
                    release();
                } catch {
                    // Keep the claim until the runtime reports end; opening again could overlap.
                    result = "failed";
                }
            } else release();
            if (owner.current === current && !lost.current) setStatus(result);
        } finally {
            if (pending.current === claim) {
                pending.current = undefined;
                awaitingPermission.current = false;
            }
        }
    }

    function lostContext() {
        lost.current = true;
        pageGeneration.current++;
        setContextLost(true);
        setStatus("context-lost");
        clearSelection();
        exit();
    }

    function restoredContext() {
        lost.current = false;
        setContextLost(false);
        setStatus("idle");
    }

    return { store, attachRenderer, support, requested, active, status, contextLost, enter, exit, lostContext, restoredContext };
}

export const XR_SUPPORT_LABELS = {
  checking: "Đang kiểm tra",
  supported: "Có hỗ trợ",
  unsupported: "Thiết bị không hỗ trợ",
  denied: "Bị chặn bởi quyền hoặc chính sách",
  unavailable: "Không kiểm tra được runtime",
  insecure: "Cần ngữ cảnh bảo mật (HTTPS / loopback)",
} as const;

export const XR_STATUS_LABELS = {
  idle: "Bạn đang ở chế độ Web 3D.",
  requesting: "Đang yêu cầu phiên XR…",
  active: "Phiên XR đang hoạt động.",
  ending: "Đang đóng phiên XR…",
  ended: "Đã thoát XR và trở về Web 3D.",
  denied: "Quyền XR bị từ chối. Bạn vẫn có thể dùng Web 3D.",
  unsupported: "Runtime không hỗ trợ chế độ này. Bạn vẫn có thể dùng Web 3D.",
  aborted: "Phiên XR bị hủy. Bạn có thể thử lại hoặc dùng Web 3D.",
  failed: "Lỗi runtime XR. Bạn có thể thử lại hoặc dùng Web 3D.",
  "context-lost": "Mất ngữ cảnh WebGL. Bạn vẫn có thể dùng danh sách đối tượng.",
} as const;
