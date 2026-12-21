import { Canvas } from "@react-three/fiber";
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mesh, type Object3D, type WebGLRenderer } from "three";
import { getJson } from "../api/catalog.ts";
import type { CatalogObject } from "../features/live/contracts.ts";
import {
  CatalogMappingError, type MappingResolution, type ReconciledCatalog,
} from "../features/p507/mappingAdapter.ts";
import type { RoomIdentity } from "../features/rooms/registry.ts";
import { RendererLifecycle } from "./RendererLifecycle.tsx";
import { disposeRoom, fetchVerifiedRoomAsset, parseVerifiedRoom, validateEmbeddedGlb, type RoomAssetIdentity } from "./roomAsset.ts";
import type { RoomViewerAdapter, ViewerCanvasProps, ViewerRuntime } from "./viewerAdapter.ts";
import { Desktop, type DeskCommand } from "./p507/Desktop.tsx";
import { logicalId, Navigation, type NavigationManifest, type Point } from "./p507/navigation.ts";

interface PackageDescriptor {
  schema_version: 1;
  room: { id: string; code: string; name: string };
  routing: { slug: string; catalog_code: string; profile: string };
  provenance: { verification: string };
  revision: string;
  asset_revision: string;
  catalog: Record<string, string>;
  manifest: RoomAssetIdentity;
  model: RoomAssetIdentity;
}

interface PackageManifest extends NavigationManifest {
  starting_pose: { feet_gltf: [number, number, number] };
  virtual_dimensions: { width_x: number; length_y: number; height_z: number };
  instances: { id: string; status: string; logical_type?: string }[];
}

interface PackageRuntime extends ViewerRuntime {
  scene?: Object3D;
  navigation: Navigation;
  start: Point;
  heading: number;
  loseContext: () => void;
  chairCommandRef: RefObject<null>;
}

function reconcilePackage(room: RoomIdentity, catalog: Record<string, string>, rows: CatalogObject[]): ReconciledCatalog {
  const expected = new Map(Object.entries(catalog).map(([logical, uuid]) => [uuid, logical]));
  const objectsByLogicalId = new Map<string, CatalogObject>();
  const uuidToLogicalId = new Map<string, string>();
  const resolutions = new Map<string, MappingResolution>();
  for (const object of rows) {
    const logicalId = expected.get(object.id);
    if (object.room_id !== room.roomId) throw new CatalogMappingError("wrong_room", object.id);
    if (object.source_kind !== "synthetic") throw new CatalogMappingError("wrong_provenance", object.id);
    if (!logicalId) throw new CatalogMappingError("unknown_uuid", object.id);
    objectsByLogicalId.set(logicalId, object);
    uuidToLogicalId.set(object.id, logicalId);
    resolutions.set(logicalId, {
      logicalId, status: "verified_mapped", revision: room.packageRevision,
      catalogUuid: object.id, catalogObject: object,
    });
  }
  if (objectsByLogicalId.size !== expected.size) {
    throw new CatalogMappingError("incomplete_catalog", `${objectsByLogicalId.size}/${expected.size} ID`);
  }
  return { revision: room.packageRevision, objectsByLogicalId, uuidToLogicalId, resolutions, verifiedCount: expected.size };
}

function PackageCanvas({ runtime, onSelect, onBlocked, onFirstRender, onAttachRenderer }: ViewerCanvasProps<PackageRuntime>) {
  const callbacks = useRef({ onSelect, onBlocked, onAttachRenderer });
  callbacks.current = { onSelect, onBlocked, onAttachRenderer };
  const select = useCallback((id: string | null) => callbacks.current.onSelect(id), []);
  const blocked = useCallback((id: string | null) => callbacks.current.onBlocked(id), []);
  const attach = useCallback((renderer: WebGLRenderer | undefined) => callbacks.current.onAttachRenderer?.(Boolean(renderer)), []);
  if (!runtime.scene) return null;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ fov: 78, near: 0.04, far: 60 }}>
      <ambientLight intensity={1.2} />
      <directionalLight position={[3, 5, 2]} intensity={2} />
      <primitive object={runtime.scene} dispose={null} />
      <RendererLifecycle attach={attach} contextLost={runtime.loseContext}
        contextRestored={runtime.xr.restoredContext} onFirstRender={onFirstRender} />
      <Desktop room={runtime.scene} ids={runtime.ids} nav={runtime.navigation}
        sceneLabel="Cảnh 3D tương tác" start={runtime.start} heading={runtime.heading} enabled={!runtime.xr.contextLost}
        pick={select} blocked={blocked} controls={runtime.controlsRef} chairCommand={runtime.chairCommandRef} />
    </Canvas>
  );
}

export async function loadPackageViewer(slug: string, signal: AbortSignal): Promise<RoomViewerAdapter<PackageRuntime>> {
  const path = `/api/v1/room-contexts/${slug}`;
  const context = await getJson(path, signal) as {
    route_slug: string; room_id: string; catalog_code: string; package_code: string;
    package_revision: string; asset_revision: string; manifest_digest: string; provenance: string; mapping: string;
  };
  if (context.route_slug !== slug || context.provenance !== "synthetic" ||
      !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(context.package_revision)) {
    throw new Error("Room Context không hợp lệ");
  }
  const bundle = new URL(`${path}/bundle/${context.package_revision}/`, location.origin);
  const pkg = await getJson(new URL("room-package.json", bundle).pathname, signal) as PackageDescriptor;
  if (pkg.schema_version !== 1 || pkg.room.id !== context.room_id || pkg.room.code !== context.package_code ||
      pkg.routing.slug !== slug || pkg.routing.catalog_code !== context.catalog_code ||
      pkg.routing.profile !== "local-synthetic" || pkg.provenance.verification !== context.provenance ||
      pkg.revision !== context.package_revision || pkg.asset_revision !== context.asset_revision ||
      pkg.manifest.sha256 !== context.manifest_digest) {
    throw new Error("Room Package khác Room Context");
  }
  const room: RoomIdentity = {
    slug, roomId: context.room_id, catalogCode: context.catalog_code, packageCode: context.package_code,
    packageRevision: context.package_revision, assetRevision: context.asset_revision, manifestDigest: context.manifest_digest,
  };
  const manifestBytes = await fetchVerifiedRoomAsset(bundle, pkg.manifest, signal);
  const manifest = JSON.parse(new TextDecoder().decode(manifestBytes)) as PackageManifest;
  const ids = new Set(Object.keys(pkg.catalog));
  const unplaced = new Set(manifest.instances.filter(({ status }) => status === "UNPLACED").map(({ id }) => id));
  const inventory = new Map(manifest.instances.map((item) => [item.id, item]));
  const { width_x: width, length_y: length, height_z: height } = manifest.virtual_dimensions;
  const [x, , z] = manifest.starting_pose.feet_gltf;
  const start: Point = [x, z];
  const heading = Math.atan2(x - width / 2, z + length / 2);
  const navigation = new Navigation(manifest);
  if (navigation.blocked(start, start)) throw new Error("Điểm bắt đầu ngoài vùng đi bộ của phòng");

  return {
    room,
    name: pkg.room.code,
    heading: `${pkg.room.code} · ${pkg.asset_revision} (${ids.size} ID) · Synthetic`,
    assetLabel: pkg.asset_revision,
    geometryLabel: `${pkg.asset_revision} (${ids.size} ID bố trí)`,
    geometryEvidence: "SHA-256 đã xác minh",
    xrAvailable: false,
    unplaced,
    describe: (id) => id,
    categorize(id) {
      const type = inventory.get(id)?.logical_type;
      return type === "equipment" || type === "exhibit" || type === "furniture" ? type : "architecture";
    },
    catalog: {
      room, name: pkg.room.code, expectedCount: ids.size, unplaced,
      reconcile(rows) {
        if (context.mapping !== "ready") throw new CatalogMappingError("wrong_revision", room.packageRevision);
        return reconcilePackage(room, pkg.catalog, rows);
      },
    },
    useRuntime({ onClearSelection }) {
      const [scene, setScene] = useState<Object3D>();
      const [assetError, setAssetError] = useState("");
      const [attempt, setAttempt] = useState(0);
      const [contextLost, setContextLost] = useState(false);
      const controlsRef = useRef<((action: DeskCommand) => void) | null>(null);
      const chairCommandRef = useRef(null);
      const loseContext = useCallback(() => { setContextLost(true); onClearSelection(); }, [onClearSelection]);
      const details = useMemo(() => new Map(manifest.instances.map((item) => [item.id, {
        id: item.id, status: item.status, kind: item.logical_type ?? "—", source: "Room Package",
        position: pkg.asset_revision,
      }])), []);

      useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        let owned: Object3D | undefined;
        setScene(undefined);
        setAssetError("");
        void (async () => {
          const bytes = await fetchVerifiedRoomAsset(bundle, pkg.model, signal);
          validateEmbeddedGlb(bytes, pkg.asset_revision);
          owned = await parseVerifiedRoom(bytes, bundle, signal, ({ scene: model }) => {
            const drawn = new Set<string>();
            model.traverse((node) => {
              if (!(node instanceof Mesh)) return;
              const id = logicalId(node, ids);
              if (id) drawn.add(id);
            });
            if (drawn.size !== ids.size) throw new Error("GLB thiếu đối tượng trong Room Package");
            return model;
          });
          if (signal.aborted) disposeRoom(owned);
          else setScene(owned);
        })().catch((error: unknown) => {
          if (!signal.aborted) setAssetError(error instanceof Error ? error.message : "Room Package");
        });
        return () => {
          controller.abort();
          if (owned) disposeRoom(owned);
        };
      }, [attempt]);

      return {
        revision: pkg.asset_revision, assetError, retryAsset: () => setAttempt((n) => n + 1),
        asset: scene ? { hash: pkg.model.sha256, geometry: { placedIDs: ids.size } } : undefined,
        scene, canvasAvailable: Boolean(scene), ids, details, navigation, start, heading,
        dimensionsLabel: `${width} × ${length} × ${height}`,
        controlsRef, chairCommandRef, loseContext,
        xr: {
          active: undefined, contextLost, status: contextLost ? "context-lost" : "unsupported",
          support: ["unsupported", "unsupported"], enter: () => {}, exit: () => {},
          restoredContext: () => setContextLost(false),
        },
      };
    },
    Canvas: PackageCanvas,
  };
}
