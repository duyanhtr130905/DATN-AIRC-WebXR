import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { XR } from "@react-three/xr";
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { ACESFilmicToneMapping, Group, PCFSoftShadowMap, type WebGLRenderer } from "three";
import { ErrorBoundary } from "../components/ErrorBoundary.tsx";
import { Navigation, type Point } from "../p507-e1/core.ts";
import { loadFrozenP507 } from "../p507-e1/load.ts";
import { reference } from "../p507-e1/scene-contract.ts";
import { ChairRoom, type Action } from "../p507-r5/chairs.ts";
import { loadR5 } from "../p507-r5/load.ts";
import { Desktop, type DeskAction } from "./Desktop.tsx";
import { Immersive, type Detail } from "./Immersive.tsx";
import { disposeRoom } from "./runtime.ts";
import { useP507Session, type Mode } from "./session.ts";
import {
  buildDetailsMap,
  ChairFrames,
  classifyAssetError,
  FrameEvidence,
  P507Lighting,
  useEvidence,
  XR_STATUS_LABELS,
  XR_SUPPORT_LABELS,
  type LoadedP507Asset,
} from "./stageShared.tsx";

export { classifyAssetError, XR_STATUS_LABELS, XR_SUPPORT_LABELS, type LoadedP507Asset };
export const frozenR4Ids = new Set(reference.records.map((record) => record.id));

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
  setReady: (ready: boolean) => void;
  ids: Set<string> | undefined;
  details: Map<string, Detail>;
  chairRoom: ChairRoom | undefined;
  footprint: Point | undefined;
  dimensionsLabel: string;
  xr: ReturnType<typeof useP507Session>;
  controlsRef: MutableRefObject<((action: DeskAction) => void) | null>;
  chairCommandRef: MutableRefObject<((id: string, action: Action) => string | null) | null>;
  triggerLostContext: () => void;
  recordEvidence: (event: string) => void;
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
  const recordEvidence = useEvidence();

  const retryAsset = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let room: Group | undefined;
    setAssetError("");
    setAsset(undefined);
    setReady(false);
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

  const activeAsset = asset?.revision === revision ? asset : undefined;

  const chairRoom = useMemo(
    () =>
      activeAsset?.revision === "R5"
        ? new ChairRoom(activeAsset.manifest.layout, activeAsset.manifest.starting_pose.feet_survey, () =>
            setChairTick((n) => n + 1),
          )
        : undefined,
    [activeAsset],
  );

  useEffect(() => {
    if (!chairRoom) return;
    const handleVisibility = () => {
      if (document.hidden) chairRoom.interrupt();
    };
    const hide = () => chairRoom.reset();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", hide);
    const evidence = window.__P507_M5__;
    if (evidence) {
      evidence.snapshotR5 = () => ({
        moving: chairRoom.moving,
        seated: chairRoom.seat?.id,
        chairs: Object.fromEntries(
          [...chairRoom.chairIDs].map((id) => [
            id,
            { pose: chairRoom.pose(id), state: chairRoom.state(id) },
          ]),
        ),
      });
    }
    return () => {
      chairRoom.reset();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", hide);
      if (evidence) delete evidence.snapshotR5;
    };
  }, [chairRoom]);

  useEffect(() => {
    recordEvidence("session:" + xr.status + ":" + (xr.requested ?? "none"));
  }, [recordEvidence, xr.status, xr.requested]);

  const footprint = useMemo<Point | undefined>(
    () =>
      activeAsset?.revision === "R5"
        ? [activeAsset.manifest.virtual_dimensions.width_x, activeAsset.manifest.virtual_dimensions.length_y]
        : undefined,
    [activeAsset],
  );

  const ids = activeAsset?.revision === "R5" ? activeAsset.ids : isR5 ? undefined : frozenR4Ids;

  const details = useMemo(() => buildDetailsMap(activeAsset, ids), [activeAsset, ids]);

  const dimensionsLabel = footprint ? `${footprint[0]} × ${footprint[1]} × 3,50` : "6,90 × 9,315 × 3,50";

  const triggerLostContext = useCallback(() => {
    chairRoom?.reset();
    xr.lostContext();
  }, [chairRoom, xr]);

  return useMemo(
    () => ({
      revision,
      isR5,
      asset: activeAsset,
      assetError,
      retryAsset,
      ready,
      setReady,
      ids,
      details,
      chairRoom,
      footprint,
      dimensionsLabel,
      xr,
      controlsRef,
      chairCommandRef,
      triggerLostContext,
      recordEvidence,
    }),
    [
      revision,
      isR5,
      activeAsset,
      assetError,
      retryAsset,
      ready,
      ids,
      details,
      chairRoom,
      footprint,
      dimensionsLabel,
      xr,
      triggerLostContext,
      recordEvidence,
    ],
  );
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
  const { asset, chairRoom, footprint, ids, details, xr, controlsRef, chairCommandRef, isR5, setReady } =
    runtime;

  const callbacksRef = useRef({ onSelect, onBlocked, onFirstRender, onAttachRenderer });
  callbacksRef.current = { onSelect, onBlocked, onFirstRender, onAttachRenderer };

  const stableSelect = useCallback((id: string | null) => callbacksRef.current.onSelect(id), []);
  const stableBlocked = useCallback((reason: string | null) => callbacksRef.current.onBlocked(reason), []);
  const stableFirstRender = useCallback((calls: number) => callbacksRef.current.onFirstRender?.(calls), []);

  const nav = useMemo(
    () => chairRoom ?? (asset ? new Navigation(asset.manifest) : undefined),
    [asset, chairRoom],
  );

  const attach = useCallback(
    (renderer: WebGLRenderer | undefined) => {
      xr.renderer.current = renderer;
      setReady(Boolean(renderer));
      callbacksRef.current.onAttachRenderer?.(Boolean(renderer));
    },
    [xr.renderer, setReady],
  );

  const detail = selectedId ? details.get(selectedId) : undefined;
  const captureEvidence =
    import.meta.env.DEV && new URLSearchParams(location.search).get("evidence") === "1";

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
          <P507Lighting isR5={isR5} footprint={footprint} chairRoom={chairRoom} />
          <group ref={mount}>
            <primitive object={asset.gltf.scene} />
          </group>
          <RendererLifecycle
            attach={attach}
            contextLost={runtime.triggerLostContext}
            contextRestored={xr.restoredContext}
            onFirstRender={stableFirstRender}
          />
          {chairRoom && <ChairFrames model={asset.gltf.scene} room={chairRoom} />}
          <Desktop
            room={asset.gltf.scene}
            ids={ids}
            nav={nav}
            chairRoom={chairRoom}
            chairCommand={chairCommandRef}
            enabled={!xr.active && !xr.contextLost && xr.status !== "requesting"}
            pick={stableSelect}
            blocked={stableBlocked}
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
            pick={stableSelect}
            exit={xr.exit}
            record={runtime.recordEvidence}
          />
          {captureEvidence && <FrameEvidence />}
        </XR>
      </Canvas>
    </ErrorBoundary>
  );
}
