// Stand-ins used only when props.js or man.js are missing, so the scene can be tested on its own.
import * as THREE from 'three';
import { COL, BOAT, MAN } from './spec.js';

const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
export function makeBoat() {
  const group = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 1.4), mat(COL.hullWood)); hull.position.y = 0.05; group.add(hull);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.0), mat(COL.oak)); beam.position.set(BOAT.beamX, BOAT.beamY, 0); group.add(beam);
  const oar = new THREE.Group(); const o = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.9), mat(COL.gunwale)); o.rotation.z = Math.PI / 2; oar.add(o); oar.position.set(-0.2, 0.11, 0.53); group.add(oar);
  return { group, parts: { hull, crossbeam: beam, oar } };
}
export function makeRod() {
  const group = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.004, 0.012, 2.1); geo.translate(0, 1.05, 0);
  const m = new THREE.Mesh(geo, mat(COL.rodBlank)); group.add(m);
  const tip = new THREE.Vector3(), reelPos = new THREE.Vector3();
  return {
    group, tip, reelPos,
    update(butt, dir) { m.position.copy(butt); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); tip.copy(butt).addScaledVector(dir, 2.1); reelPos.copy(butt).addScaledVector(dir, 0.35); },
  };
}
export function makeSmallFloat() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 12), mat(COL.floatPaint))); return g; }
export function makeGiantFloat() {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 24), mat(COL.floatPaint)); m.scale.y = 1.9; g.add(m);
  const topEye = new THREE.Object3D(); topEye.position.y = 3.3; g.add(topEye);
  const bottomLoop = new THREE.Object3D(); bottomLoop.position.y = -2.7; g.add(bottomLoop);
  return Object.assign(g, { topEye, bottomLoop });
}
export function makeHook() {
  const g = new THREE.Group(); const m = mat(COL.iron);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4), m); shank.position.y = -1.2; g.add(shank);
  const bend = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24, Math.PI), m); bend.rotation.z = Math.PI; bend.position.set(-0.5, -2.4, 0); g.add(bend);
  const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 1.0), m); pt.position.set(-1.0, -1.9, 0); g.add(pt);
  const bendBottom = new THREE.Object3D(); bendBottom.position.set(-0.5, -2.84, 0); g.add(bendBottom);
  return Object.assign(g, { bendBottom });
}
function lineOf(material) {
  const object = new THREE.Line(new THREE.BufferGeometry(), material); object.frustumCulled = false;
  return { object, setPoints(pts) { object.geometry.dispose(); object.geometry = new THREE.BufferGeometry().setFromPoints(pts); } };
}
export const makeThinLine = () => lineOf(new THREE.LineBasicMaterial({ color: COL.line, transparent: true, opacity: 0.8 }));
export const makeBigLine = () => lineOf(new THREE.LineBasicMaterial({ color: COL.bigLine }));

export function makeMan() {
  const group = new THREE.Group();
  const root = new THREE.Group(); root.position.set(...MAN.seatedPelvis); group.add(root);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 4, 12), mat(COL.overalls)); body.position.y = 0.4; root.add(body);
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), mat(COL.skin)); headM.position.y = 0.9; root.add(headM);
  const head = new THREE.Object3D(); head.position.set(0.05, 0.92, 0); root.add(head);
  const handR = new THREE.Object3D(); handR.position.set(0.35, 0.45, 0.22); root.add(handR);
  const handL = new THREE.Object3D(); handL.position.set(0.4, 0.42, 0.0); root.add(handL);
  for (const h of [handR, handL]) h.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(COL.gloves)));
  return { group, head, handR, handL, setPose() {}, setKnifeInHand() {}, setWet() {}, setVisible(v) { group.visible = v; } };
}
