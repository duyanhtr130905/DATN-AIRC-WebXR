import { observationAge } from "../features/live/observationAge.ts";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { Object3D } from "three";
import { readObjects, readRooms } from "../api/catalog.ts";
import { ErrorBoundary } from "../components/ErrorBoundary.tsx";
import type { CatalogObject, TwinState } from "../features/live/contracts.ts";
import { diagnostic } from "../features/live/diagnostics.ts";
import { subscribe } from "../features/realtime/client.ts";
import type { Replica } from "../features/realtime/reducer.ts";
import { logicalId, PLAYER } from "../p507-e1/core.ts";
import { loadR5, type R5Manifest } from "../p507-r5/load.ts";
import { p507Ids as ids, p507Package } from "./p507Package.ts";
import { disposeRoom } from "./roomAsset.ts";
import mapping from "./p507-mapping.json";
import r5Mapping from "./p507-r5-mapping.json";

const known = new Set(ids);
const roomId = p507Package.room.id;

export function bindCatalog(rows: CatalogObject[]) {
    const objects = new Map<string, CatalogObject>();
    const additions: Record<string, { type: string }> = r5Mapping.additions;
    const expected = new Map(Object.entries(p507Package.catalog).map(([logical, uuid]) => [
        uuid, { logical, type: additions[logical]?.type },
    ]));
    for (const object of rows) {
        const match = expected.get(object.id);
        if (!match || objects.has(match.logical) || object.room_id !== roomId ||
            object.source_kind !== "synthetic" || object.metadata.description !== (match.type ? r5Mapping.evidence_ref : mapping.evidence_ref) ||
            (match.type !== undefined && object.type !== match.type))
            throw new Error("P507 Catalog mapping conflict");
        objects.set(match.logical, object);
    }
    if (objects.size !== expected.size)
        throw new Error("P507 Catalog mapping incomplete");
    return objects;
}

function Controls({ manifest }: { manifest: R5Manifest }) {
    const { camera, gl, invalidate } = useThree();
    useEffect(() => {
        const controls = new OrbitControls(camera, gl.domElement);
        const { width_x, length_y } = manifest.virtual_dimensions;
        controls.target.set(width_x / 2, 1.2, -length_y / 2);
        controls.minDistance = 1;
        controls.maxDistance = 14;
        const requestFrame = () => invalidate();
        controls.addEventListener("change", requestFrame);
        controls.update();
        invalidate();
        return () => {
            controls.removeEventListener("change", requestFrame);
            controls.dispose();
        };
    }, [camera, gl, invalidate, manifest]);
    return null;
}

function StateCard({ state, stale }: { state: TwinState; stale: boolean }) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const observed = state.source_observed_at;
    return <div className="state-card" data-state-type={state.state_type} data-version={state.version}>
        <strong>{state.state_type}</strong>
        <p>{Object.entries(state.value).map(([key, value]) => `${key}: ${value}`).join(" · ")}</p>
        <dl>
            <dt>Nguồn</dt><dd>{state.source_kind} · fixture {p507Package.revision}</dd>
            <dt>Phiên bản</dt><dd>{state.version}</dd>
            <dt>Thời điểm quan sát</dt><dd>{observed ?? "UNKNOWN"}</dd>
            <dt>Tuổi theo đồng hồ trình duyệt</dt><dd>{observationAge(observed, now, state.committed_at)} · cadence chưa xác minh</dd>
            <dt>Thời điểm ghi trong DB</dt><dd>{state.committed_at}</dd>
        </dl>
        {stale && <p>STALE — mất đồng bộ</p>}
    </div>;
}

export default function P507App() {
    const [revision, retry] = useState(0);
    const [backendError, setBackendError] = useState(false);
    const [objects, setObjects] = useState<Map<string, CatalogObject>>();
    const [replica, setReplica] = useState<Replica>();
    const [selected, select] = useState("");
    useEffect(() => {
        const controller = new AbortController();
        readRooms(controller.signal).then(rooms => {
            if (!rooms.some(room => room.id === roomId && room.code === "DEMO-P507"))
                throw new Error("P507 fixture unavailable");
            return readObjects(roomId, controller.signal);
        }).then(rows => {
            if (!controller.signal.aborted) setObjects(bindCatalog(rows));
        }).catch(() => {
            if (!controller.signal.aborted) setBackendError(true);
        });
        return () => controller.abort();
    }, [revision]);
    useEffect(() => {
        if (objects) return subscribe(roomId, new Set([...objects.values()].map(object => object.id)), setReplica);
    }, [objects]);
    useLayoutEffect(() => {
        if (replica?.status === "connected") diagnostic("react.applied", { roomId, sequence: replica.sequence });
    }, [replica]);
    const scoped = replica?.roomId === roomId ? replica : undefined;
    const states = Object.values(scoped?.states ?? {});
    const object = objects?.get(selected);
    const objectStates = states.filter(state => state.target_kind === "object" && state.target_id === object?.id);
    const schedule = states.find(state => state.target_kind === "room" && state.target_id === roomId && state.state_type === "room_schedule");
    const stale = scoped?.status !== "connected";
    return <main>
        <h1>Digital Twin P507</h1><a href="/?mode=p507-visit">Mở chế độ tham quan Web 3D / XR</a>
        <p className="notice">PROVISIONAL / SYNTHETIC · R5 · Quyền dữ liệu AIRC chưa xác nhận</p>
        <p role="status" data-testid="realtime" data-status={scoped?.status ?? (backendError ? "error" : "connecting")}>
            {backendError ? "UNAVAILABLE — backend hoặc mapping không khả dụng" : scoped?.status ?? "Đang kết nối"}
            {scoped && stale && " · STALE"}
        </p>
        <button onClick={() => { setObjects(undefined); setReplica(undefined); setBackendError(false); retry(value => value + 1); }}>Tải lại P507</button>
        <div className="workspace">
            <P507Scene key={revision} pick={select} />
            <aside>
                <label>Đối tượng P507 <select aria-label="Đối tượng P507" value={selected} onChange={event => select(event.target.value)}>
                    <option value="">Chọn đối tượng</option>
                    {ids.map(id => <option key={id} value={id}>{id}</option>)}
                </select></label>
                <section className="details" aria-live="polite" data-testid="object-panel">
                    <h2>{selected || "Thông tin đối tượng"}</h2>
                    {object && <p>Catalog UUID {object.id} · {p507Package.revision} · {object.type}</p>}
                    {objectStates.length === 0 && <p>UNKNOWN — chưa có trạng thái đối tượng</p>}
                    {objectStates.map(state => <StateCard key={state.id} state={state} stale={stale} />)}
                </section>
                <section className="details" data-testid="schedule-panel">
                    <h2>Lịch phòng P507</h2>
                    {schedule ? <StateCard state={schedule} stale={stale} /> : <p>UNKNOWN — chưa có lịch phòng</p>}
                </section>
            </aside>
        </div>
    </main>;
}

export function P507Scene({ pick }: { pick(id: string): void }) {
    const [asset, setAsset] = useState<Awaited<ReturnType<typeof loadR5>>>();
    const [assetError, setAssetError] = useState("");
    const pickMesh = useCallback((event: { object: Object3D; stopPropagation(): void }) => {
        event.stopPropagation();
        const id = logicalId(event.object, known);
        if (id) pick(id);
    }, [pick]);
    useEffect(() => {
        const controller = new AbortController();
        let ownedScene: Object3D | undefined;
        loadR5(AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])).then(loaded => {
            const { gltf } = loaded;
            if (controller.signal.aborted) {
                disposeRoom(gltf.scene);
                return;
            }
            ownedScene = gltf.scene;
            setAsset(loaded);
        }).catch(() => {
            if (!controller.signal.aborted) setAssetError("UNAVAILABLE — không tải được asset R5 đã kiểm hash.");
        });
        return () => {
            controller.abort();
            if (ownedScene) disposeRoom(ownedScene);
        };
    }, []);
    const feet = asset?.manifest.starting_pose.feet_survey;
    return <section className="scene" aria-label="Cảnh P507">
                {assetError ? <p role="alert">{assetError}</p> : asset && feet ?
                    <ErrorBoundary>
                        <Canvas frameloop="demand" camera={{ position: [feet[0], feet[2] + PLAYER.eye, -feet[1]], fov: 48 }} fallback={<p role="alert">WebGL không khả dụng</p>}>
                            <ambientLight intensity={0.75} />
                            <directionalLight position={[2, 8, -2]} intensity={2} />
                            <Controls manifest={asset.manifest} />
                            <primitive object={asset.gltf.scene} onClick={pickMesh} />
                        </Canvas>
                    </ErrorBoundary> : <p role="status">Đang kiểm tra asset R5…</p>}
            </section>;
}
