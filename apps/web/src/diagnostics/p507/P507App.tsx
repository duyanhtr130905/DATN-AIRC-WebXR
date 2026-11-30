import { observationAge } from "../../features/live/observationAge.ts";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { Object3D } from "three";
import { ErrorBoundary } from "../../components/ErrorBoundary.tsx";
import type { TwinState } from "../../features/live/contracts.ts";
import { diagnostic } from "../../features/live/diagnostics.ts";
import { useP507DigitalTwin } from "../../features/p507/useP507DigitalTwin.ts";
import { logicalId, PLAYER } from "../../runtime/p507/navigation.ts";
import type { R5Manifest } from "../../runtime/p507/load.ts";
import { useP507Asset } from "../../runtime/p507/stageShared.tsx";
import { p507Ids as ids, p507Package } from "../../runtime/p507Package.ts";

const known = new Set(ids);
const roomId = p507Package.room.id;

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
    const [revision, retryAsset] = useState(0);
    const { phase, replica, objectsByLogicalId, statesByLogicalId, roomSchedule, reload } = useP507DigitalTwin();
    const [selected, select] = useState("");
    useLayoutEffect(() => {
        if (replica?.status === "connected") diagnostic("react.applied", { roomId, sequence: replica.sequence });
    }, [replica]);
    const backendError = phase !== "loading" && phase !== "ready";
    const object = objectsByLogicalId.get(selected);
    const objectStates = statesByLogicalId.get(selected) ?? [];
    const stale = replica?.status !== "connected";
    return <main>
        <h1>Digital Twin P507</h1><a href="/visit/p507">Mở chế độ tham quan Web 3D / XR</a>
        <p className="notice">PROVISIONAL / SYNTHETIC · R5 · Quyền dữ liệu AIRC chưa xác nhận</p>
        <p role="status" data-testid="realtime" data-status={replica?.status ?? (backendError ? "error" : "connecting")}>
            {backendError ? "UNAVAILABLE — backend hoặc mapping không khả dụng" : replica?.status ?? "Đang kết nối"}
            {replica && stale && " · STALE"}
        </p>
        <button onClick={() => { reload(); retryAsset(value => value + 1); }}>Tải lại P507</button>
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
                    {roomSchedule ? <StateCard state={roomSchedule} stale={stale} /> : <p>UNKNOWN — chưa có lịch phòng</p>}
                </section>
            </aside>
        </div>
    </main>;
}

export function P507Scene({ pick }: { pick(id: string): void }) {
    const { asset, error: assetError } = useP507Asset(0) ?? {};
    const pickMesh = useCallback((event: { object: Object3D; stopPropagation(): void }) => {
        event.stopPropagation();
        const id = logicalId(event.object, known);
        if (id) pick(id);
    }, [pick]);
    const feet = asset?.manifest.starting_pose.feet_survey;
    return <section className="scene" aria-label="Cảnh P507">
                {assetError ? <p role="alert">UNAVAILABLE — không tải được asset R5 đã kiểm hash.</p> : asset && feet ?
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
