import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Group, Mesh, Vector3 } from "three";
import { guide, lecturer } from "./contract.ts";
import { canAnimate, headPose, restPose } from "./motion.ts";
import { createPortrait } from "./portrait.ts";

function Person({seated = false}: {seated?: boolean}) {
  const id = seated ? lecturer : guide;
  const rig = useMemo(() => createPortrait(seated), [seated]);
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const mouth = useRef<Mesh>(null);
  const eye = useMemo(() => new Vector3(), []);
  const phase = useRef("");
  const word = useRef<number | null>(null);
  const reduced = useRef(false);
  const next = useRef(0);
  const resting = useRef(true);
  const gl = useThree(state => state.gl);
  const restYaw = seated ? -.24 : .16;
  const restPitch = seated ? .19 : 0;

  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    return () => {
      rig.body.dispose();
      rig.head.dispose();
      rig.mouth.dispose();
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, rig]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => { reduced.current = media.matches; next.current = 0; };
    const motion = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      word.current = null;
      phase.current = detail.id === id ? detail.phase : "";
      next.current = 0;
    };
    const boundary = (event: Event) => {
      if (phase.current === "Đang phát" && (event as CustomEvent).detail === id) {
        word.current = performance.now();
      }
    };
    preference();
    media.addEventListener("change", preference);
    window.addEventListener("agent-word", boundary);
    window.addEventListener("agent-motion", motion);
    return () => {
      media.removeEventListener("change", preference);
      window.removeEventListener("agent-word", boundary);
      window.removeEventListener("agent-motion", motion);
    };
  }, [id]);

  useFrame(({camera},delta) => {
    const node = root.current, face = head.current, lips = mouth.current;
    if (!node || !face || !lips) return;
    const active = canAnimate(phase.current, 0, reduced.current, document.hidden);
    if (!active && resting.current) return;
    const now = performance.now();
    if (active && now < next.current) return;
    next.current = now + 1000 / 24;
    if (active) {
      // Also correct when the room is mounted at a different scale in AR.
      node.worldToLocal(camera.getWorldPosition(eye));
      eye.y -= rig.headHeight;
    }
    if (!active || eye.lengthSq() > 49) {
      if (!resting.current) {
        const pose=restPose(face.rotation.y,face.rotation.x,restYaw,restPitch,delta);
        const snap=reduced.current || document.hidden || eye.lengthSq()>49;
        face.rotation.set(snap?restPitch:pose.pitch,snap?restYaw:pose.yaw,0);
        lips.scale.y = 1;
        resting.current = snap || pose.done;
      }
      return;
    }
    const pose = headPose(seated, phase.current, eye.x, eye.z, now, word.current);
    face.rotation.x += (pose.pitch - face.rotation.x) * .31;
    face.rotation.y += (pose.yaw - face.rotation.y) * .31;
    lips.scale.y = pose.mouth;
    resting.current = false;
  });

  return <group ref={root} name={id} userData={{agentId:id}}
    position={seated ? [3.525,0,-9.282] : [1.05,0,-9.85]}>
    <mesh geometry={rig.body} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={.84}/>
    </mesh>
    <group ref={head} position={[0,rig.headHeight,0]} rotation={[restPitch,restYaw,0]}>
      <mesh geometry={rig.head} castShadow>
        <meshStandardMaterial vertexColors roughness={.72}/>
      </mesh>
      <mesh ref={mouth} position={[0,-.074,.111]} geometry={rig.mouth}>
        <meshStandardMaterial vertexColors roughness={.78}/>
      </mesh>
    </group>
  </group>;
}

export default function Characters() {
  return <group name="P507-characters"><Person/><Person seated/></group>;
}
