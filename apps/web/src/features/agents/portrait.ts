import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  LatheGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
const up = new Vector3(0, 1, 0);
const ink = "#242439", white = "#fbfcf4", hair = "#302732", navy = "#263951";

// Author in metres, baking the transforms and linear colours once per joint.
// All primitives here are indexed and carry position, normal and uv attributes.
function batch() {
  const parts: BufferGeometry[] = [];
  function add(shape: BufferGeometry, colour: string, at: Point) {
    const rgb = new Color(colour);
    const data = new Float32Array(shape.getAttribute("position").count * 3);
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i);
    shape.setAttribute("color", new Float32BufferAttribute(data, 3));
    parts.push(shape.translate(...at));
  }
  function oval(at: Point, radii: Point, c: string, tilt = 0) {
    add(new SphereGeometry(1, 16, 10).scale(...radii).rotateZ(tilt), c, at);
  }
  function link(a: Point, b: Point, start: number, end: number, c: string) {
    const axis = new Vector3(...b).sub(new Vector3(...a));
    const shape = new CylinderGeometry(end, start, axis.length(), 12);
    shape.applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.normalize()));
    add(shape, c, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2]);
  }
  function profile(at: Point, rings: [number, number][], depth: number, c: string) {
    const points = rings.map(([y, radius]) => new Vector2(radius, y));
    add(new LatheGeometry(points, 28).scale(1, 1, depth), c, at);
  }
  function finish() {
    const geometry = mergeGeometries(parts, false);
    for (const part of parts) part.dispose();
    if (!geometry) throw new Error("Invalid P507 character geometry");
    return geometry;
  }
  return {add, oval, link, profile, finish};
}

function portrait(seated: boolean, skin: string) {
  const {add, oval, link, profile, finish} = batch();
  profile([0,0,0], [
    [-.144,0],[-.139,.04],[-.114,.083],[-.051,.117],[.009,.126],
    [.077,.124],[.12,.096],[.145,.045],[.15,0],
  ], 1.03, skin);
  oval([0,.06,-.042],[.138,.117,.125],hair);
  oval([-.042,.115,.04],[.102,.055,.083],hair,.28);
  oval([.079,.099,.042],[.062,.052,.064],hair,-.46);
  if (!seated) {
    oval([0,.085,-.161],[.085,.081,.078],hair);
    oval([0,.092,-.129],[.086,.065,.034],"#d7aa62");
  }
  for (const s of [-1,1]) {
    oval([s*.122,-.008,0],[.021,.035,.022],skin);
    oval([s*.115,.049,-.004],[.022,.06,.061],hair);
    oval([s*.048,.003,.118],[.024,.014,.009],white);
    oval([s*.047,.003,.126],[.011,.013,.005],ink);
    oval([s*.047-.003,.008,.131],[.003,.003,.002],white);
    oval([s*.05,.032,.121],[.027,.005,.005],hair,-s*.1);
    if (seated) {
      add(new TorusGeometry(.041,.004,6,24).scale(1,.82,1),ink,[s*.052,.004,.139]);
      link([s*.093,.01,.139],[s*.131,.012,.002],.003,.004,ink);
    } else {
      oval([s*.131,-.032,.014],[.008,.009,.008],"#efbd69");
    }
  }
  if (seated) link([-.014,.009,.139],[.014,.009,.139],.004,.004,ink);
  oval([0,-.023,.126],[.014,.022,.017],skin);
  return finish();
}

export function createPortrait(seated: boolean) {
  const {add, oval, link, profile, finish} = batch();
  const skin = seated ? "#dca180" : "#efb590";
  const shirt = seated ? "#536f97" : "#137c7d";
  const hip = seated ? .575 : .89;
  const shoulder = hip + .397;
  const headHeight = hip + .659;
  profile([0,hip,0], [
    [-.056,0],[-.05,.18],[.023,.18],[.12,.156],[.28,.19],
    [.38,.202],[.425,.19],[.47,.097],[.471,0],
  ], .68, shirt);
  oval([0,hip-.043,0],[.185,.092,.116],navy);
  link([0,hip+.433,0],[0,headHeight-.082,0],.062,.055,skin);
  for (const s of [-1,1]) {
    const top: Point = [s*.186,shoulder,0];
    const elbow: Point = [s*.234,seated ? .817 : shoulder-.211,seated ? .09 : .052];
    const wrist: Point = seated ? [s*.147,.969,.319] : [s*.216,.825,.124];
    oval(top,[.068,.068,.073],shirt);
    link(top,elbow,.068,.052,shirt);
    oval(elbow,[.052,.052,.052],shirt);
    link(elbow,wrist,.052,.036,shirt);
    oval(wrist,[.041,.039,.041],white);
    const palm: Point = seated ? [s*.14,.928,.387] : [s*.213,.765,.136];
    oval(palm,seated ? [.047,.026,.077] : [.038,.073,.036],skin);
    oval([palm[0]-s*.032,palm[1]+.006,palm[2]],[.017,.032,.027],skin);

    const knee: Point = [s*.099,seated ? .527 : .459,seated ? .34 : .028];
    const ankle: Point = [s*.1,.086,seated ? .334 : .006];
    link([s*.091,hip-.04,0],knee,.091,.074,navy);
    oval(knee,[.075,.074,.074],navy);
    link(knee,ankle,.074,.056,navy);
    oval([ankle[0],.062,ankle[2]+.045],[.073,.061,.135],ink);
    oval([ankle[0],.019,ankle[2]+.048],[.074,.018,.137],seated ? ink : white);
    oval([s*.055,hip+.444,.074],[.058,.024,.039],white,s*.48);
    const strap = seated ? navy : "#f2c571";
    const chest: Point = [s*.058,hip+.381,.136];
    const collar: Point = [s*.077,hip+.425,.129];
    link([s*.084,hip+.449,.097],collar,.007,.007,strap);
    link(collar,chest,.007,.007,strap);
    link(chest,[0,hip+.257,.142],.007,.007,strap);
  }
  add(new BoxGeometry(.088,.062,.007),white,[0,hip+.23,.142]);
  add(new BoxGeometry(.073,.012,.003),shirt,[0,hip+.242,.147]);
  add(new BoxGeometry(.052,.005,.003),navy,[0,hip+.222,.147]);
  const lips = batch();
  lips.oval([0,0,0],[.026,.005,.006],"#813f47");
  return { body:finish(), head:portrait(seated,skin), mouth:lips.finish(), headHeight };
}
