import { useFrame, useThree } from "@react-three/fiber";
import { useXR } from "@react-three/xr";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box3, Group, Vector3 } from "three";
import { logicalId, type Point } from "../p507-e1/core.ts";
import { ChairRoom } from "../p507-r5/chairs.ts";
import { bindChairMeshes, loadR5 } from "../p507-r5/load.ts";
import type { Detail } from "./Immersive.tsx";
import { disposeRoom, rendererInfo } from "./runtime.ts";
import { interruptTiming, sampleTiming, startTiming, type TimingCapture, type TimingMode } from "./timing.ts";

export type LoadedP507Asset = Awaited<ReturnType<typeof loadR5>>;

export function useP507Asset(attempt: number) {
  const [result, setResult] = useState<{ attempt: number; asset?: LoadedP507Asset; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
    let ownedScene: Group | undefined;
    loadR5(signal).then((asset) => {
      if (signal.aborted) {
        disposeRoom(asset.gltf.scene);
        throw signal.reason;
      }
      ownedScene = asset.gltf.scene;
      setResult({ attempt, asset });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ attempt, error: classifyAssetError(error) });
    });
    return () => {
      controller.abort();
      if (ownedScene) disposeRoom(ownedScene);
    };
  }, [attempt]);
  return result?.attempt === attempt ? result : undefined;
}

export type P507Evidence = {
  record(event: string): void;
  startTiming(mode: TimingMode, durationMs?: number): void;
  renderer?: string;
  frames: Record<string, number[]>;
  events: string[];
  timing?: TimingCapture;
  webPose?: { x: number; z: number; yaw: number; eye: number };
  r5Bounds?(id: string): { min: number[]; max: number[]; center: number[] } | undefined;
  snapshotR5?(): { chairs: Record<string, unknown>; moving?: string; seated?: string };
};

declare global {
  interface Window {
    __P507_M5__?: P507Evidence;
  }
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
  ended: "Đã thoát XR và trở về Web 3D.",
  denied: "Quyền XR bị từ chối. Bạn vẫn có thể dùng Web 3D.",
  unsupported: "Runtime không hỗ trợ chế độ này. Bạn vẫn có thể dùng Web 3D.",
  aborted: "Phiên XR bị hủy. Bạn có thể thử lại hoặc dùng Web 3D.",
  failed: "Lỗi runtime XR. Bạn có thể thử lại hoặc dùng Web 3D.",
  "context-lost": "Mất ngữ cảnh WebGL. Bạn vẫn có thể dùng danh sách đối tượng.",
} as const;

export function classifyAssetError(error: unknown): string {
  const text = error instanceof Error ? error.message : "";
  if (text.includes("HTTP 404")) return "MISSING";
  if (/SHA-256|size budget/.test(text)) return "HASH_MISMATCH";
  if (error instanceof DOMException && error.name === "TimeoutError") return "TIMEOUT";
  if (!window.isSecureContext) return "INSECURE_CONTEXT";
  return "INVALID_ASSET";
}

export function buildDetailsMap(
  asset: LoadedP507Asset | undefined,
  ids: Set<string> | undefined,
): Map<string, Detail> {
  return new Map<string, Detail>(
    asset?.manifest.instances
      .filter((row) => ids?.has(row.id))
      .map((row) => [
        row.id,
        {
          id: row.id,
          kind:
            "logical_type" in row && typeof row.logical_type === "string"
              ? row.logical_type
              : asset.manifest.collision_proxies.find((proxy) => proxy.id === row.id)?.kind ??
                "UNKNOWN",
          status: row.status,
          source: String(row.survey_transform.source_kind ?? "UNKNOWN"),
          position: String(row.survey_transform.position_source ?? "UNKNOWN"),
        },
      ]),
  );
}

export function useEvidence() {
  const evidence = useRef<P507Evidence>(undefined);
  useEffect(() => {
    if ((!import.meta.env.DEV && import.meta.env.MODE !== "p507-local") ||
        new URLSearchParams(location.search).get("evidence") !== "1") return;
    const events: string[] = [];
    const report: P507Evidence = {
      events,
      frames: {},
      record(event) {
        if (events.length < 800) events.push(event);
      },
      startTiming(mode, durationMs) {
        report.timing = startTiming(mode, durationMs);
      },
    };
    evidence.current = report;
    window.__P507_M5__ = report;
    return () => {
      evidence.current = undefined;
      if (window.__P507_M5__ === report) delete window.__P507_M5__;
    };
  }, []);
  return useCallback((event: string) => evidence.current?.record(event), []);
}

export function FrameEvidence() {
  const gl = useThree((state) => state.gl);
  const activeSession = useXR((state) => state.session);
  const previous = useRef<{ mode: string; timestamp: number }>(undefined);

  useEffect(() => {
    if (!activeSession) return;
    const interrupt = () => interruptTiming(window.__P507_M5__?.timing);
    const handleVisibility = () => {
      if (activeSession.visibilityState !== "visible") interrupt();
    };
    activeSession.addEventListener("visibilitychange", handleVisibility);
    activeSession.addEventListener("end", interrupt);
    return () => {
      activeSession.removeEventListener("visibilitychange", handleVisibility);
      activeSession.removeEventListener("end", interrupt);
    };
  }, [activeSession]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !gl.xr.getSession()) interruptTiming(window.__P507_M5__?.timing);
    };
    const handleLoss = () => interruptTiming(window.__P507_M5__?.timing);
    document.addEventListener("visibilitychange", handleVisibility);
    gl.domElement.addEventListener("webglcontextlost", handleLoss);
    return () => {
      interruptTiming(window.__P507_M5__?.timing);
      document.removeEventListener("visibilitychange", handleVisibility);
      gl.domElement.removeEventListener("webglcontextlost", handleLoss);
    };
  }, [gl]);

  useFrame((state, _, frame) => {
    const report = window.__P507_M5__;
    if (!report) return;
    const session = gl.xr.getSession();
    if (!session && report.snapshotR5) {
      const { position, rotation } = state.camera;
      report.webPose = { x: position.x, z: position.z, yaw: rotation.y, eye: position.y };
    }
    const mode = frame ? (session?.environmentBlendMode === "opaque" ? "vr" : "ar") : "web";
    const visible = session ? session.visibilityState === "visible" : !document.hidden;
    const timing = report.timing;
    if (timing) {
      if (timing.status === "waiting" && visible && mode === timing.mode) {
        const layer = session?.renderState.baseLayer;
        timing.framebuffer = layer
          ? [layer.framebufferWidth, layer.framebufferHeight]
          : [gl.domElement.width, gl.domElement.height];
        timing.nominalHz = (session as (XRSession & { frameRate?: number }) | null)?.frameRate;
      }
      sampleTiming(timing, mode, visible, performance.now());
    }
    if (!visible) {
      previous.current = undefined;
      return;
    }
    report.renderer ??= rendererInfo(gl);
    const timestamp = frame?.predictedDisplayTime ?? state.clock.elapsedTime * 1000;
    const samples = (report.frames[mode] ??= []);
    const last = previous.current;
    if (last?.mode === mode && samples.length < 360 && timestamp > last.timestamp) {
      samples.push(timestamp - last.timestamp);
    }
    previous.current = { mode, timestamp };
  });
  return null;
}

export function ShadowSync({ chairRoom }: { chairRoom?: ChairRoom }) {
  const gl = useThree((state) => state.gl);
  const moving = chairRoom?.moving;
  const seatId = chairRoom?.seat?.id;
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl, moving, seatId]);
  useFrame(() => {
    if (chairRoom?.moving) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

export function ChairFrames({ model, room }: { model: Group; room: ChairRoom }) {
  const syncMesh = useMemo(() => bindChairMeshes(model, room), [model, room]);
  useEffect(() => {
    const evidence = window.__P507_M5__;
    if (!evidence) return;
    const known = new Set(room.chairIDs);
    evidence.r5Bounds = (id) => {
      if (!known.has(id)) return undefined;
      const bounds = new Box3();
      model.updateWorldMatrix(true, true);
      model.traverse((node) => {
        if (node.userData.survey_instance_id !== id || logicalId(node.parent, known)) return;
        bounds.union(new Box3().setFromObject(node, true));
      });
      return bounds.isEmpty()
        ? undefined
        : {
            min: bounds.min.toArray(),
            max: bounds.max.toArray(),
            center: bounds.getCenter(new Vector3()).toArray(),
          };
    };
    return () => {
      delete evidence.r5Bounds;
    };
  }, [model, room]);
  useFrame((_, dt) => {
    room.tick(dt);
    syncMesh();
  });
  return null;
}

export function P507Lighting({
  footprint,
  chairRoom,
}: {
  footprint?: Point;
  chairRoom?: ChairRoom;
}) {
  return (
    <>
      <hemisphereLight args={[0xf5f8ff, 0xede6da, 1.35]} />
      <directionalLight
        position={[(footprint?.[0] ?? 7.26) + 3.0, 5.0, -(footprint?.[1] ?? 10.76) * 0.48]}
        intensity={1.65}
        color={0xfff6e8}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0001}
        shadow-normalBias={0.03}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
      />
      <directionalLight
        position={[-2.5, 1.1, -(footprint?.[1] ?? 10.76) * 0.25]}
        intensity={0.68}
        color={0xf3f6ff}
      />
      <directionalLight
        position={[(footprint?.[0] ?? 7.26) * 0.5, 1.2, -(footprint?.[1] ?? 10.76) - 2.0]}
        intensity={0.48}
        color={0xfff9f0}
      />
      <ShadowSync chairRoom={chairRoom} />
    </>
  );
}
