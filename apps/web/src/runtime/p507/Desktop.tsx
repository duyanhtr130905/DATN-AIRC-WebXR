import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { Box3, Mesh, Raycaster, Vector3, type Object3D } from "three";
import { displacement, InputState, logicalId, type Navigation, PLAYER, SPAWN, type Point } from "./navigation.ts";
import type { Action, ChairRoom } from "./chairs.ts";
import { visibleRoomHit, intersectLogical, pointerRay } from "./runtime.ts";

declare global {
    interface Window {
        __P507_R5_TEST__?: {
            place(point: Point, yaw: number): void;
            occupyAll(): void;
            useManualKeyboardFrames(): { x: number; z: number; yaw: number };
            advanceKeyboardFrame(seconds: number): { x: number; z: number; yaw: number };
            blocked(a: Point, b: Point): string | null;
        };
    }
}

export type DeskAction = "forward" | "back" | "left" | "right" | "turn-left" | "turn-right" | "reset" | "focus";
export type DeskCommand = DeskAction | { lookAtObject: string };
const walkKeys = ["KeyW", "KeyS", "KeyA", "KeyD"];
const directions: Partial<Record<DeskAction, Point>> = {
    forward: [1, 0], back: [-1, 0], left: [0, -1], right: [0, 1],
};

export function Desktop({ room, ids, nav, chairRoom, enabled, pick, blocked, controls, chairCommand, start = SPAWN, heading = -Math.PI / 2, sceneLabel = "Cảnh P507 tương tác" }: {
    room: Object3D; ids: Set<string>; nav: Pick<Navigation, "blocked" | "move">; chairRoom?: ChairRoom; enabled: boolean;
    pick(id: string | null): void; blocked(id: string | null): void;
    controls: RefObject<((action: DeskCommand) => void) | null>;
    start?: Point; heading?: number; sceneLabel?: string;
    chairCommand: RefObject<((id: string, action: Action) => string | null) | null>;
}) {
    const { gl, get } = useThree();
    const step = useRef<(dt: number) => void>(null);
    useEffect(() => {
        if (!enabled) return;
        const canvas = gl.domElement;
        const camera = get().camera;
        const input = new InputState();
        const ray = new Raycaster();
        const spawn = chairRoom?.spawn ?? start;
        let position: Point = [...spawn];
        let eye = PLAYER.eye;
        let yaw = heading;
        let pitch = 0;
        let drag: { id: number; x: number; y: number; moved: boolean } | null = null;
        const sync = () => {
            camera.position.set(position[0], eye, position[1]);
            camera.rotation.set(pitch, yaw, 0, "YXZ");
            camera.updateMatrixWorld();
        };
        const look = (x: number, y: number) => {
            yaw -= x;
            pitch = Math.max(-1.45, Math.min(1.45, pitch - y));
            sync();
        };
        const move = (delta: Point) => {
            if (!delta[0] && !delta[1]) return;
            const next = nav.move(position, delta);
            position = next.position;
            blocked(next.reason);
            sync();
        };
        const clear = () => {
            input.clear();
            drag = null;
            if (document.pointerLockElement === canvas) document.exitPointerLock();
        };
        const select = (x: number, y: number) => {
            pointerRay(ray, camera, canvas, x, y);
            const cast = room.parent?.getObjectByName("P507-characters");
            const hit = cast && visibleRoomHit(ray, cast);
            if (hit && hit.distance < (visibleRoomHit(ray, room)?.distance ?? Infinity)) {
                let node: Object3D | null = hit.object;
                while (node && !node.userData.agentId) node = node.parent;
                if (node) {
                    clear();
                    window.dispatchEvent(new CustomEvent("agent-select", { detail: node.userData.agentId }));
                    return;
                }
            }
            pick(intersectLogical(ray, room, ids));
        };
        const lookAtObject = (id: string) => {
            const bounds = new Box3();
            const meshBounds = new Box3();
            room.updateWorldMatrix(true, true);
            room.traverseVisible(node => {
                if (!(node instanceof Mesh) || logicalId(node, ids) !== id) return;
                node.geometry.computeBoundingBox();
                if (node.geometry.boundingBox) {
                    bounds.union(meshBounds.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld));
                }
            });
            const actor = room.parent?.getObjectByName("P507-characters")?.getObjectByName(id);
            if (actor) {
                bounds.setFromObject(actor);
                // At the entrance the guide is only one metre away. Aim higher
                // to keep the head inside the viewport without moving the visitor.
                if (id === "P507-GUIDE") bounds.min.y += 0.5;
            }
            if (bounds.isEmpty()) return;
            const target = bounds.getCenter(new Vector3()).sub(camera.position);
            if (target.lengthSq() < 1e-8 || !Number.isFinite(target.lengthSq())) return;
            const horizontal = Math.hypot(target.x, target.z);
            if (horizontal > 1e-4) yaw = Math.atan2(-target.x, -target.z);
            pitch = Math.max(-1.45, Math.min(1.45, Math.atan2(target.y, horizontal)));
            sync();
        };
        controls.current = action => {
            if (typeof action !== "string") {
                lookAtObject(action.lookAtObject);
                return;
            }
            const direction = directions[action];
            if (direction) move(displacement(...direction, yaw, PLAYER.maxDelta));
            if (action === "turn-left") look(-0.16, 0);
            if (action === "turn-right") look(0.16, 0);
            if (action === "reset") {
                clear();
                chairRoom?.reset();
                position = [...spawn];
                eye = PLAYER.eye;
                yaw = heading;
                pitch = 0;
                pick(null);
                blocked(null);
                sync();
            }
            if (action === "focus") {
                canvas.focus();
                try { void canvas.requestPointerLock?.()?.catch(() => {}); } catch { /* keyboard still usable */ }
            }
        };
        chairCommand.current = (id, action) => {
            if (!chairRoom) return "Thao tác ghế chưa khả dụng";
            const chair = chairRoom.entries.get(id)?.chair;
            const failure = chairRoom.action(id, action, { mode: "web", position });
            if (failure || !chair) return failure;
            if (action === "sit" || action === "stand") {
                const [x, y, z] = action === "sit" ? chair.seat_eye : chair.stand;
                position = [x, -y];
                eye = action === "sit" ? z : PLAYER.eye;
                if (action === "sit") {
                    yaw = chair.orientation_deg * Math.PI / 180;
                    pitch = 0;
                }
                clear();
                sync();
            }
            return null;
        };
        let manualKeyboardFrames = false;
        const stepInput = (dt: number) => {
            if (chairRoom && !chairRoom.seat && eye !== PLAYER.eye) {
                position = [...spawn];
                eye = PLAYER.eye;
                yaw = heading;
                pitch = 0;
                sync();
            }
            const [forward, strafe] = input.axes();
            move(displacement(forward, strafe, yaw, dt));
        };
        step.current = dt => {
            if (!manualKeyboardFrames) stepInput(dt);
        };
        const down = (event: KeyboardEvent) => {
            if (document.activeElement !== canvas && document.pointerLockElement !== canvas) return;
            if (event.code === "Escape") clear();
            if (event.code === "Enter" && event.target === canvas) {
                event.preventDefault();
                const box = canvas.getBoundingClientRect();
                select(box.left + box.width / 2, box.top + box.height / 2);
            }
            if (walkKeys.includes(event.code)) {
                event.preventDefault();
                input.active = true;
                input.key(event.code, true);
            }
            if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
                event.preventDefault();
                look(event.code === "ArrowLeft" ? -0.055 : 0.055, 0);
            }
        };
        const keyUp = (event: KeyboardEvent) => input.key(event.code, false);
        const lock = () => input.lock(document.pointerLockElement === canvas);
        const pointerDown = (event: PointerEvent) => {
            if (!event.isPrimary || event.button !== 0) return;
            canvas.focus({ preventScroll: true });
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
            if (document.pointerLockElement !== canvas) canvas.setPointerCapture(event.pointerId);
        };
        const pointerMove = (event: PointerEvent) => {
            if (document.pointerLockElement === canvas) {
                look(event.movementX * 0.002, event.movementY * 0.002);
            } else if (drag?.id === event.pointerId) {
                const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
                if (!drag.moved && Math.hypot(dx, dy) < 5) return;
                drag = { id: drag.id, x: event.clientX, y: event.clientY, moved: true };
                look(dx * 0.004, dy * 0.004);
            }
        };
        const pointerUp = (event: PointerEvent) => {
            if (drag?.id === event.pointerId && !drag.moved) select(event.clientX, event.clientY);
            drag = null;
        };
        const cancel = () => { drag = null; };
        const hide = () => { if (document.hidden) clear(); };
        const listeners = new AbortController();
        const options = { signal: listeners.signal };
        if (import.meta.env.DEV && chairRoom && location.pathname === "/tests/r5-walk.html") {
            window.__P507_R5_TEST__ = {
                place(point, view) {
                    if (chairRoom.seat || chairRoom.blocked(point, point) || !Number.isFinite(view)) {
                        throw new Error("Invalid walk fixture placement");
                    }
                    clear();
                    position = [...point];
                    eye = PLAYER.eye;
                    yaw = view;
                    pitch = 0;
                    sync();
                },
                useManualKeyboardFrames() {
                    manualKeyboardFrames = true;
                    return { x: position[0], z: position[1], yaw };
                },
                advanceKeyboardFrame(seconds) {
                    if (!manualKeyboardFrames || !Number.isFinite(seconds) || seconds < 0 || seconds > PLAYER.maxDelta) {
                        throw new Error("Invalid keyboard fixture frame");
                    }
                    stepInput(seconds);
                    return { x: position[0], z: position[1], yaw };
                },
                occupyAll() {
                    chairRoom.reset();
                    for (const entry of chairRoom.entries.values()) {
                        entry.state = "occupied";
                        entry.offset = 1;
                    }
                },
                blocked: (a, b) => chairRoom.blocked(a, b),
            };
            listeners.signal.addEventListener("abort", () => { delete window.__P507_R5_TEST__; });
        }
        canvas.tabIndex = 0;
        canvas.setAttribute("aria-label", sceneLabel);
        canvas.addEventListener("pointerdown", pointerDown, options);
        canvas.addEventListener("pointermove", pointerMove, options);
        canvas.addEventListener("pointerup", pointerUp, options);
        canvas.addEventListener("pointercancel", cancel, options);
        canvas.addEventListener("lostpointercapture", cancel, options);
        canvas.addEventListener("blur", clear, options);
        document.addEventListener("pointerlockchange", lock, options);
        document.addEventListener("pointerlockerror", clear, options);
        document.addEventListener("keydown", down, options);
        document.addEventListener("keyup", keyUp, options);
        document.addEventListener("visibilitychange", hide, options);
        window.addEventListener("blur", clear, options);
        window.addEventListener("pagehide", clear, options);
        blocked(null);
        sync();
        return () => {
            listeners.abort();
            clear();
            controls.current = null;
            chairCommand.current = null;
            step.current = null;
        };
    }, [start, heading, sceneLabel, enabled, gl, get, room, ids, nav, chairRoom, pick, blocked, controls, chairCommand]);
    useFrame((_, dt) => step.current?.(dt));
    return null;
}
