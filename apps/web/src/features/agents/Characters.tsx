import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Group, Mesh, Vector3 } from "three";
import { guide, lecturer } from "./contract.ts";

type XYZ = [number,number,number];
const ivory="#f9f7ed", hair="#25212a", navy="#24334c";
function Oval({p,r,c,tilt=0}:{p:XYZ;r:XYZ;c:string;tilt?:number}) {
  return <mesh position={p} scale={r} rotation-x={tilt} castShadow>
    <sphereGeometry args={[1,16,12]}/><meshStandardMaterial color={c}/>
  </mesh>
}

function Person({seated=false}:{seated?:boolean}){
  const id=seated?lecturer:guide;
  const skin=seated?"#dea37e":"#efba95";
  const fabric=seated?"#526787":"#117c81";
  const word=useRef<number|null>(null);
  const phase=useRef("");
  const head=useRef<Group>(null), torso=useRef<Group>(null), hands=useRef<Group>(null);
  const mouth=useRef<Mesh>(null);
  const hip=seated?.575:.89;
  const origin=new Vector3();
  useEffect(()=>{
    const motion=(e:Event)=>{
      const detail=(e as CustomEvent).detail;
      if(detail.phase!=="Đang phát")word.current=null;
      phase.current=detail.id===id?detail.phase:"";
    };
    const boundary=(e:Event)=>{if((e as CustomEvent).detail===id)word.current=performance.now()};
    window.addEventListener("agent-word",boundary);
    window.addEventListener("agent-motion",motion);
    return ()=>{window.removeEventListener("agent-motion",motion);window.removeEventListener("agent-word",boundary)};
  },[id]);
  useFrame(({clock,camera},delta)=>{
    const h=head.current;
    if(!h||!torso.current||!mouth.current||!hands.current)return;
    h.getWorldPosition(origin);
    if(origin.distanceToSquared(camera.position)>49)return;
    const t=clock.elapsedTime;
    const speaking=phase.current==="Đang phát";
    const listening=phase.current==="Đang lắng nghe";
    const yaw=Math.atan2(camera.position.x-origin.x,camera.position.z-origin.z);
    const engaged=speaking||listening||phase.current==="Đang tra cứu";
    const target=engaged||!seated?Math.max(-1.1,Math.min(1.1,yaw)):0;
    h.rotation.y+=(target-h.rotation.y)*(1-Math.exp(-6*delta));
    h.rotation.x=listening?-.1:seated&&!engaged?.32:.035*Math.sin(t*2);
    torso.current.position.y=hip+.004*Math.sin(2.1*t);
    hands.current.rotation.x=seated&&!engaged?.038*Math.sin(11*t):0;
    const pulse=word.current===null ? .7+.45*Math.sin(t*18) :
      2*Math.exp(-(performance.now()-word.current)/115);
    mouth.current.scale.y+=(1+(speaking?pulse:0)-mouth.current.scale.y)*(1-Math.exp(-24*delta));
  });
  return <group name={id} userData={{agentId:id}} position={seated?[3.525,0,-9.282]:[1.05,0,-9.85]}>
    {[-1,1].map(s=><group key={s} position={[s*.095,0,0]}>
      <Oval p={seated?[0,.562,.17]:[0,.685,0]} r={seated?[.09,.08,.25]:[.09,.275,.10]} c={navy}/>
      <Oval p={[0,.284,seated?.348:.014]} r={[.069,.259,.078]} c={navy} tilt={-.08}/>
      <Oval p={[0,.066,seated?.405:.06]} r={[.078,.065,.146]} c={hair}/>
    </group>)}
    <group ref={torso} position={[0,hip,0]} rotation-x={seated?.125:0}>
      <Oval p={[0,.205,0]} r={[.19,.282,.128]} c={fabric}/>
      <Oval p={[0,.395,0]} r={[.211,.121,.123]} c={fabric}/>
      <Oval p={[0,.485,0]} r={[.067,.116,.068]} c={skin}/>
      <Oval p={[0,.457,.024]} r={[.111,.048,.101]} c={ivory}/>
      <mesh position={[-.085,.344,.123]}><boxGeometry args={[.084,.051,.008]}/><meshStandardMaterial color={ivory}/></mesh>
      <group ref={hands}>
        {[-1,1].map(s=><group key={s} position={[s*.209,.394,0]}>
          <Oval p={[0,-.111,seated?.088:.013]} r={[.069,.186,.072]} c={fabric} tilt={seated?-.65:-.1}/>
          <Oval p={[0,seated?-.154:-.364,seated?.288:.075]} r={[.054,.173,.057]} tilt={seated?1.21:-.32} c={fabric}/>
          <Oval p={[0,seated?-.083:-.544,seated?.45:.14]} r={[.047,.08,.042]} c={skin} tilt={seated?1.45:0}/>
        </group>)}
      </group>
      <group ref={head} position={[0,.651,0]}>
        <Oval p={[0,0,.012]} r={[.132,.162,.136]} c={skin}/>
        <Oval p={[0,.075,-.024]} r={[.144,.127,.146]} c={hair}/>
        <Oval p={[-.038,.118,.065]} r={[.109,.064,.078]} c={hair}/>
        {!seated && <Oval p={[0,.064,-.157]} r={[.089,.087,.086]} c={hair}/>}
        {[-1,1].map(s=><group key={s}>
          <Oval p={[s*.128,-.014,0]} r={[.021,.038,.023]} c={skin}/>
          <Oval p={[s*.052,.003,.137]} r={[.014,.018,.009]} c={hair}/>
          <Oval p={[s*.053,.033,.132]} r={[.029,.006,.008]} c={hair}/>
          {seated && <mesh position={[s*.054,.005,.148]}><torusGeometry args={[.044,.005,6,20]}/><meshStandardMaterial color={navy}/></mesh>}
        </group>)}
        <Oval p={[0,-.03,.141]} r={[.016,.018,.018]} c={skin}/>
        <mesh ref={mouth} position={[0,-.069,.135]}><sphereGeometry args={[.008,12,8]} />
          <meshStandardMaterial color="#7d343e"/></mesh>
        <Oval p={[0,-.069,.134]} r={[.032,.006,.006]} c="#7d343e"/>
      </group>
    </group>
  </group>
}
export default function Characters(){
  return <group name="P507-characters"><Person/><Person seated/></group>
}
