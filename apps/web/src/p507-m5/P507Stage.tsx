import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { XR } from "@react-three/xr";
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { ACESFilmicToneMapping, Group, PCFSoftShadowMap, type WebGLRenderer } from "three";
import { ErrorBoundary } from "../components/ErrorBoundary.tsx";
import { Navigation, type Point } from "../p507-e1/core.ts";
import { loadFrozenP507 } from "../p507-e1/load.ts";
import { reference } from "../p507-e1/scene-contract.ts";
import { ChairRoom, type Action } from "../p507-r5/chairs.ts";
import { bindChairMeshes, loadR5 } from "../p507-r5/load.ts";
import { Desktop, type DeskAction } from "./Desktop.tsx";
import { Immersive, type Detail } from "./Immersive.tsx";
import { disposeRoom } from "./runtime.ts";
import { useP507Session, type Mode } from "./session.ts";

export const frozenR4Ids = new Set(reference.records.map((record) => record.id));

export type LoadedP507Asset =
  | (Awaited<ReturnType<typeof loadFrozenP507>> & { revision: "R4" })
  | Awaited<ReturnType<typeof loadR5>>;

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

function ShadowSync({ chairRoom }: { chairRoom?: ChairRoom }) {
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

function ChairFrames({ model, room }: { model: Group; room: ChairRoom }) {
  const syncMesh = useMemo(() => bindChairMeshes(model, room), [model, room]);
  useFrame((_, dt) => {
    room.tick(dt);
    syncMesh();
  });
  return null;
}

function RendererLifecycle({
  attach,
  contextLost,
  contextRestored,
  onFirstRender,
}: {
  attach(renderer: WebGLRenderer | undefined): void;
  contextLost(): void;
  contextRestored(): void;
  onFirstRender?: (calls: number) => void;
}) {
  const gl = useThree((state) => state.gl);
  const callbacks = useRef({ contextLost, contextRestored, onFirstRender });
  callbacks.current = { contextLost, contextRestored, onFirstRender };
  const reported = useRef(false);

  useEffect(() => {
    const element = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      callbacks.current.contextLost();
    };
    const restored = () => callbacks.current.contextRestored();
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", restored);
    attach(gl);
    return () => {
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", restored);
      attach(undefined);
    };
  }, [gl, attach]);

  useFrame(() => {
    if (!reported.current && gl.info.render.calls > 0) {
      reported.current = true;
      callbacks.current.onFirstRender?.(gl.info.render.calls);
    }
  });

  return null;
}

export function isWebGL2Supported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export interface P507RuntimeController {
  revision: "R4" | "R5";
  isR5: boolean;
  asset: LoadedP507Asset | undefined;
  assetError: string;
  retryAsset: () => void;
  ready: boolean;
  ids: Set<string> | undefined;
  details: Map<string, Detail>;
  chairRoom: ChairRoom | undefined;
  footprint: Point | undefined;
  dimensionsLabel: string;
  xr: ReturnType<typeof useP507Session>;
  controlsRef: MutableRefObject<((action: DeskAction) => void) | null>;
  chairCommandRef: MutableRefObject<((id: string, action: Action) => string | null) | null>;
  triggerLostContext: () => void;
}

export function useP507Runtime({
  isR5,
  onClearSelection,
}: {
  isR5: boolean;
  onClearSelection: () => void;
}): P507RuntimeController {
  const revision = isR5 ? "R5" : "R4";
  const [asset, setAsset] = useState<LoadedP507Asset>();
  const [assetError, setAssetError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [, setChairTick] = useState(0);

  const controlsRef = useRef<((action: DeskAction) => void) | null>(null);
  const chairCommandRef = useRef<((id: string, action: Action) => string | null) | null>(null);

  const xr = useP507Session(onClearSelection);

  const retryAsset = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let room: Group | undefined;
    setAssetError("");
    setAsset(undefined);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
    const pending = isR5
      ? loadR5(signal)
      : loadFrozenP507(signal).then((loaded) => ({ ...loaded, revision: "R4" as const }));
    pending
      .then((loaded) => {
        room = loaded.gltf.scene;
        if (signal.aborted) {
          disposeRoom(room);
          room = undefined;
          if (!controller.signal.aborted) setAssetError(classifyAssetError(signal.reason));
        } else {
          setAsset(loaded);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setAssetError(classifyAssetError(error));
      });
    return () => {
      controller.abort();
      if (room) disposeRoom(room);
    };
  }, [attempt, isR5]);

  const chairRoom = useMemo(
    () =>
      asset?.revision === "R5"
        ? new ChairRoom(asset.manifest.layout, asset.manifest.starting_pose.feet_survey, () =>
            setChairTick((n) => n + 1),
          )
        : undefined,
    [asset],
  );

  useEffect(() => {
    if (!chairRoom) return;
    const handleVisibility = () => {
      if (document.hidden) chairRoom.interrupt();
    };
    const hide = () => chairRoom.reset();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", hide);
    };
  }, [chairRoom]);

  const footprint = useMemo<Point | undefined>(
    () =>
      asset?.revision === "R5"
        ? [asset.manifest.virtual_dimensions.width_x, asset.manifest.virtual_dimensions.length_y]
        : undefined,
    [asset],
  );

  const ids = asset?.revision === "R5" ? asset.ids : isR5 ? undefined : frozenR4Ids;

  const details = useMemo(
    () =>
      new Map<string, Detail>(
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
      ),
    [asset, ids],
  );

  const dimensionsLabel = footprint ? `${footprint[0]} × ${footprint[1]} × 3,50` : "6,90 × 9,315 × 3,50";

  const triggerLostContext = useCallback(() => {
    chairRoom?.reset();
    xr.lostContext();
  }, [chairRoom, xr]);

  return {
    revision,
    isR5,
    asset,
    assetError,
    retryAsset,
    ready,
    ids,
    details,
    chairRoom,
    footprint,
    dimensionsLabel,
    xr,
    controlsRef,
    chairCommandRef,
    triggerLostContext,
  };
}

export function P507Canvas({
  runtime,
  selectedId,
  onSelect,
  onBlocked,
  onFirstRender,
  onAttachRenderer,
}: {
  runtime: P507RuntimeController;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onBlocked: (reason: string | null) => void;
  onFirstRender?: (calls: number) => void;
  onAttachRenderer?: (ready: boolean) => void;
}) {
  const mount = useRef<Group>(null);
  const { asset, chairRoom, footprint, ids, details, xr, controlsRef, chairCommandRef, isR5 } =
    runtime;

  const nav = useMemo(
    () => chairRoom ?? (asset ? new Navigation(asset.manifest) : undefined),
    [asset, chairRoom],
  );

  const attach = useCallback(
    (renderer: WebGLRenderer | undefined) => {
      xr.renderer.current = renderer;
      onAttachRenderer?.(Boolean(renderer));
    },
    [xr.renderer, onAttachRenderer],
  );

  const noopRecord = useCallback(() => {}, []);
  const detail = selectedId ? details.get(selectedId) : undefined;

  if (!asset || !nav || !ids || !xr.store) {
    return null;
  }

  return (
    <ErrorBoundary
      fallback={
        <div role="alert" style={{ padding: "24px", color: "#f1f5f3" }}>
          Lỗi khởi tạo trình dựng 3D. Bạn vẫn có thể sử dụng danh sách đối tượng bên cạnh.
        </div>
      }
    >
      <Canvas
        shadows={isR5 ? { type: PCFSoftShadowMap } : false}
        gl={
          isR5
            ? {
                alpha: true,
                antialias: true,
                toneMapping: ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
              }
            : { alpha: true }
        }
        dpr={[1, 1.5]}
        camera={{ fov: 78, near: 0.04, far: 60 }}
        fallback={
          <div role="alert" data-testid="webgl-fallback" style={{ padding: "24px", color: "#f1f5f3" }}>
            WebGL không khả dụng. Hãy dùng danh sách đối tượng bên cạnh.
          </div>
        }
      >
        <XR store={xr.store}>
          {isR5 ? (
            <>
              <hemisphereLight args={[0xf5f8ff, 0xede6da, 1.35]} />
              <directionalLight
                position={[
                  (footprint?.[0] ?? 7.26) + 3.0,
                  5.0,
                  -(footprint?.[1] ?? 10.76) * 0.48,
                ]}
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
                position={[
                  (footprint?.[0] ?? 7.26) * 0.5,
                  1.2,
                  -(footprint?.[1] ?? 10.76) - 2.0,
                ]}
                intensity={0.48}
                color={0xfff9f0}
              />
              <ShadowSync chairRoom={chairRoom} />
            </>
          ) : (
            <>
              <ambientLight intensity={0.75} />
              <directionalLight position={[2, 8, -2]} intensity={2} />
            </>
          )}
          <group ref={mount}>
            <primitive object={asset.gltf.scene} />
          </group>
          <RendererLifecycle
            attach={attach}
            contextLost={runtime.triggerLostContext}
            contextRestored={xr.restoredContext}
            onFirstRender={onFirstRender}
          />
          {chairRoom && <ChairFrames model={asset.gltf.scene} room={chairRoom} />}
          <Desktop
            room={asset.gltf.scene}
            ids={ids}
            nav={nav}
            chairRoom={chairRoom}
            chairCommand={chairCommandRef}
            enabled={!xr.active && !xr.contextLost && xr.status !== "requesting"}
            pick={onSelect}
            blocked={onBlocked}
            controls={controlsRef}
          />
          <Immersive
            nav={nav}
            chairRoom={chairRoom}
            footprint={footprint}
            ids={ids}
            model={asset.gltf.scene}
            mount={mount}
            detail={detail}
            ar={xr.requested === ("immersive-ar" satisfies Mode)}
            pick={onSelect}
            exit={xr.exit}
            record={noopRecord}
          />
        </XR>
      </Canvas>
    </ErrorBoundary>
  );
}
