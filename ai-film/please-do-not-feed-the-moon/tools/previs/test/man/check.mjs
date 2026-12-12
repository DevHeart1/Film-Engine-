// Numeric check of man.js: for every pose, how far each hand and foot lands from the target the pose asked for,
// and where the head and the rod end up. Run from tools/previs: node test/man/check.mjs
import * as THREE from 'three';
import { makeMan, POSE_NAMES } from '../../man.js';
import { POSES } from '../../timeline.js';

const man = makeMan();
const boat = new THREE.Group(); boat.add(man.group);
const f = (v) => `(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;
const tOf = (n) => { const p = POSES.find(([, name]) => name === n); return p ? p[0] + 0.3 : 0; };
let worst = 0;
const missing = [...new Set(POSES.map((p) => p[1]))].filter((n) => !POSE_NAMES.includes(n));
if (missing.length) console.log('MISSING POSES:', missing);
for (const name of POSE_NAMES) {
  const t = tOf(name);
  man.setPose(name, name, 0, t);
  const T = man.target;
  const w = (o) => o.getWorldPosition(new THREE.Vector3());
  const hR = w(man.handR), hL = w(man.handL);
  const knifeAnchor = man.joints.sheath.getObjectByName('knifeInSheath').getWorldPosition(new THREE.Vector3());
  const tR = new THREE.Vector3(...T.hR).lerp(knifeAnchor, T.toKnife), tL = new THREE.Vector3(...T.hL);
  const J = man.joints;
  const aR = w(J.legs.R.ankle), aL = w(J.legs.L.ankle);
  const eR = hR.distanceTo(tR), eL = hL.distanceTo(tL);
  const fR = aR.distanceTo(new THREE.Vector3(...T.fR)), fL = aL.distanceTo(new THREE.Vector3(...T.fL));
  const kneeR = w(J.legs.R.knee), kneeL = w(J.legs.L.knee);
  const head = w(man.head);
  const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(man.head.getWorldQuaternion(new THREE.Quaternion()));
  const bad = [hR, hL, aR, aL, head].some((v) => !Number.isFinite(v.x + v.y + v.z));
  // the rod's clearance from the skull (the head joint's centre of the cranium): under ~9.5 cm it runs through the head
  const skull = man.head.localToWorld(new THREE.Vector3(-0.08, 0.035, 0));
  const rodSeg = new THREE.Line3(man.rod.butt.clone(), man.rod.tip.clone());
  const rodClear = rodSeg.closestPointToPoint(skull, true, new THREE.Vector3()).distanceTo(skull);
  worst = Math.max(worst, eR, eL);
  console.log(`${name.padEnd(12)} t=${t.toFixed(1).padStart(5)}  handR ${f(hR)} miss ${(eR * 100).toFixed(1)}cm${T.toKnife ? ' (knife)' : ''}  handL ${f(hL)} miss ${(eL * 100).toFixed(1)}cm  feet miss ${(fR * 100).toFixed(1)}/${(fL * 100).toFixed(1)}cm  knees y ${kneeR.y.toFixed(2)}/${kneeL.y.toFixed(2)}  eyes ${f(head)} look ${f(dir)}  rod butt ${f(man.rod.butt)} held ${man.rod.held}  rod-to-skull ${(rodClear * 100).toFixed(0)}cm${rodClear < 0.095 ? ' THROUGH HEAD?' : ''}${bad ? '  NaN!' : ''}`);
}
console.log('worst hand miss (cm):', (worst * 100).toFixed(1));
// blends and timing: sweep the film, catch NaNs and jumps of the right fist
let prev = null, jump = 0, at = 0;
const { poseAt } = await import('../../timeline.js');
for (let t = 0; t < 80; t += 1 / 24) {
  const { a, b, k } = poseAt(t); man.setPose(a, b, k, t);
  const p = man.handR.getWorldPosition(new THREE.Vector3());
  if (!Number.isFinite(p.x)) { console.log('NaN at', t); break; }
  if (prev) { const d = p.distanceTo(prev); if (d > jump) { jump = d; at = t; } }
  prev = p;
}
console.log(`largest right-fist move between frames: ${(jump * 100).toFixed(1)} cm at t=${at.toFixed(2)}`);
