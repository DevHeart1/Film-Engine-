// The fisherman (CHAR_C01a, casting prompt v2): an invented white man of about 70, lean and wiry, 1.75 m,
// shoulders a little stooped; short grey hair thinning at the crown, a short trimmed grey beard, no hat.
// Faded charcoal bib-and-brace waterproofs over a dark brown fleece, long dull navy rubber gloves, short dark
// brown deck boots with tan soles, a brown leather belt with the knife sheath on his right hip.
//
// Built from primitives on a joint hierarchy (pelvis → spine → chest → neck → head; clavicles → shoulders →
// elbows → wrists; hips → knees → ankles). Every limb hangs along -Y from its joint, so a pose is a set of joint
// rotations: the torso and head are set directly, the arms and legs by two-bone IK on hand and foot targets
// given in the boat frame, so the hands land where the story puts them (the rod, the port gunwale, the oar).
//
//   const man = makeMan(); boat.add(man.group);
//   man.setPose(a, b, k, t);            // pose names from timeline.js POSES, blended a → b by k; t = film time
//   man.handR / man.handL               // the centre of each gloved fist. Local +X = the grip axis, from the little
//                                       // finger to the thumb (along the rod toward its tip when he holds it);
//                                       // local -Y = the knuckles.
//   man.head                            // eye level, between the eyes; local +X is where he looks
//   man.rod                             // where his rod is (boat frame): butt, tip, dir (butt → tip), held (0..1)
//   man.setKnifeInHand(on), man.setWet(k), man.setVisible(on)
//
// The group must sit in the boat group with no transform of its own: every target here is in boat coordinates
// (+Y up, bow +X, starboard +Z, waterline y = 0). He faces +X; his right side is +Z.
import * as THREE from 'three';
import { BOAT, MAN, COL } from './spec.js';

const D = Math.PI / 180;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------- measurements (metres)
// The pelvis joint is at hip-joint height (MAN.seatedPelvis is 0.10 above the thwart top).
const B = {
  spineY: 0.10, chestY: 0.20, neckY: 0.255, atlasY: 0.092,
  clavY: 0.185, clavZ: 0.025, shY: 0.012, shZ: 0.15,
  upper: 0.30, fore: 0.255, grip: 0.078,          // wrist → centre of the fist
  hipZ: 0.09, thigh: 0.43, shin: 0.415, ankleH: 0.088,
  stoop: 16,                                       // degrees the neck carries forward
};
const FOOT_Y = BOAT.floorY + B.ankleH;             // ankle height with the boot flat on the floorboards
const ROD_LEN = 2.1, ROD_GRIP = 0.20;              // his right fist is 20 cm up from the butt, at the reel seat
const REEL_AT = 0.25;                              // the reel stands just in front of the fist (P02)
// Same numbers as timeline.js (repeated so this module needs only spec.js).
// his eyes follow the line from the rod tip to the moon (ahead and 20 degrees to port, about 12 degrees up; timeline.js)
const LINE_UP = V(Math.cos(12 * D) * Math.cos(-20 * D), Math.sin(12 * D), Math.cos(12 * D) * Math.sin(-20 * D)).normalize();
const FLOAT = V(2.8, 0, 6.0), HOOK = V(3.6, 0, 2.8);
// The rod's direction in each pose, [azimuth from the bow toward starboard, elevation] in degrees:
// the same table as world.js ROD_DIR, so the hands sit on the rod the scene draws.
const ROD_DIR = {
  REEL: [38, 24], REEL_STOP: [30, 42], PACK: [46, 14], HESITATE: [36, 30], CAST_BACK: [170, 62], CAST_FWD: [52, 12],
  HOLD: [52, 22], EXCITE: [52, 34], FIGHT: [52, 42], FIGHT_LOCK: [52, 30], TUG: [50, 52], HOLD_TAUT: [50, 6],
  LOOKUP_ROD: [8, 44], YANKED: [2, 52], BRACE: [6, 50], BRACE_KNIFE: [6, 52], CUT: [6, 52], FALLEN: [10, 30],
  SIT_UP: [30, 22], CHECK_LINE: [55, 18], LOOKUP: [45, 14], FLINCH: [40, 10], LOOK_TACKLE: [45, 14],
  REACH_OAR: [45, 10], HOLD_OAR: [45, 10], CLING: [45, 10],
};
// Where the rod lies once he lets go of it for the oar (world.js ROD_REST): along the boat on the middle thwart.
const ROD_REST = { butt: [-1.25, -0.06, 0.28], dir: V(Math.cos(6 * D), Math.sin(8 * D), -Math.sin(6 * D)).normalize().toArray() };

const dirAE = (az, el) => V(Math.cos(el * D) * Math.cos(az * D), Math.sin(el * D), Math.cos(el * D) * Math.sin(az * D));
// [yaw (+ = turn to his left), lean (+ = forward/down), side (+ = bend to his right)], degrees → quaternion
const _e = new THREE.Euler();
function qYLS(a, out = new THREE.Quaternion()) { _e.set(a[2] * D, a[0] * D, -a[1] * D, 'YZX'); return out.setFromEuler(_e); }

// ---------------------------------------------------------------- materials
function makeMaterials() {
  const M = {};
  const def = (key, hex, rough, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
    m.userData = { base: new THREE.Color(hex), rough, wetDark: o.wetDark ?? 1, wetRough: o.wetRough ?? rough };
    M[key] = m;
  };
  const scale = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
  def('overalls', COL.overalls, 0.8, { wetDark: 0.66, wetRough: 0.52 });
  def('overallsShell', COL.overalls, 0.8, { wetDark: 0.66, wetRough: 0.52, side: THREE.DoubleSide });
  def('scuff', scale(COL.overalls, 1.32), 0.86, { wetDark: 0.66, wetRough: 0.5 });
  def('braces', COL.braces, 0.85, { wetDark: 0.68, wetRough: 0.6, side: THREE.DoubleSide });
  def('fleece', COL.fleece, 0.97, { wetDark: 0.55, wetRough: 0.86 });
  def('gloves', COL.gloves, 0.6, { wetDark: 0.82, wetRough: 0.3 });
  def('boots', COL.boots, 0.6, { wetDark: 0.8, wetRough: 0.34 });
  def('soles', COL.soles, 0.85, { wetDark: 0.8, wetRough: 0.6 });
  def('belt', COL.belt, 0.72, { wetDark: 0.7, wetRough: 0.45 });
  def('sheath', scale(COL.sheath, 0.9), 0.78, { wetDark: 0.7, wetRough: 0.5 });
  def('buckle', 0x55534c, 0.5, { metal: 0.6 });
  def('handle', COL.knifeHandle, 0.72, { wetDark: 0.75, wetRough: 0.5 });
  def('rivet', 0x8a6f3a, 0.4, { metal: 0.8 });
  def('blade', 0x2a2c2f, 0.42, { metal: 0.65 });
  def('edge', 0xb9c2c8, 0.25, { metal: 0.9 });
  def('skin', COL.skin, 0.66, { wetDark: 0.93, wetRough: 0.36 });
  def('ruddy', 0xc4887a, 0.64, { wetDark: 0.93, wetRough: 0.36 });
  def('socket', 0x7d574a, 0.8, { wetDark: 0.95, wetRough: 0.5 });
  def('lip', 0x8e6157, 0.55, { wetDark: 0.95, wetRough: 0.35 });
  def('eye', 0x24292e, 0.22);
  def('hair', COL.hair, 0.92, { wetDark: 0.6, wetRough: 0.5, side: THREE.DoubleSide });
  def('beard', COL.beard, 0.95, { wetDark: 0.62, wetRough: 0.55, side: THREE.DoubleSide });
  return M;
}

// ---------------------------------------------------------------- geometry helpers
const SPH = new THREE.SphereGeometry(1, 36, 24);
function add(parent, geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], order = 'XYZ') {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(p[0], p[1], p[2]);
  o.scale.set(s[0], s[1], s[2]);
  o.rotation.set(r[0] * D, r[1] * D, r[2] * D, order);
  o.castShadow = true; o.receiveShadow = true;
  parent.add(o);
  return o;
}
const ell = (parent, mat, p, s, r, order) => add(parent, SPH, mat, p, s, r, order);
function capsule(parent, mat, r, a, b, s) {
  const A = V(...a), Bv = V(...b);
  const o = add(parent, new THREE.CapsuleGeometry(r, Math.max(1e-4, A.distanceTo(Bv)), 6, 18), mat,
    A.clone().add(Bv).multiplyScalar(0.5).toArray(), s || [1, 1, 1]);
  o.quaternion.setFromUnitVectors(UP, Bv.clone().sub(A).normalize());
  return o;
}
function joint(parent, p = [0, 0, 0], name = '') {
  const j = new THREE.Object3D(); j.name = name; j.position.set(p[0], p[1], p[2]); parent.add(j); return j;
}
// a flat strap following a path (the braces); n = the outward normal at each point
function ribbon(pts, nrm, w) {
  const pos = [], nor = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], n = nrm[i].clone().normalize();
    const tg = (i < pts.length - 1 ? pts[i + 1].clone().sub(p) : p.clone().sub(pts[i - 1])).normalize();
    const sd = V().crossVectors(tg, n).normalize().multiplyScalar(w / 2);
    pos.push(...p.clone().add(sd).toArray(), ...p.clone().sub(sd).toArray());
    nor.push(...n.toArray(), ...n.toArray());
    if (i) { const a = 2 * (i - 1); idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// ---------------------------------------------------------------- the head (origin at the top of the neck)
function buildHead(h, M) {
  const S = [1, -1]; // right (+Z), left (-Z)
  // skull: one cranium, a flat sloping brow, a real brow ridge
  ell(h, M.skin, [-0.006, 0.088, 0], [0.1, 0.088, 0.078]);
  for (const s of S) ell(h, M.skin, [0.084, 0.074, s * 0.027], [0.015, 0.012, 0.03], [0, -s * 16, 0]);
  ell(h, M.skin, [0.088, 0.067, 0], [0.012, 0.012, 0.014]);                                     // glabella
  for (const s of S) capsule(h, M.beard, 0.004, [0.096, 0.082, s * 0.011], [0.087, 0.08, s * 0.046]);   // grey brows
  // deep-set eyes under heavy lids
  for (const s of S) {
    ell(h, M.socket, [0.06, 0.054, s * 0.033], [0.017, 0.0135, 0.019]);
    ell(h, M.eye, [0.07, 0.0535, s * 0.033], [0.0115, 0.0115, 0.0115]);
    ell(h, M.skin, [0.0715, 0.0612, s * 0.033], [0.0112, 0.0055, 0.014]);    // heavy upper lid
    ell(h, M.skin, [0.0705, 0.0452, s * 0.034], [0.0098, 0.0042, 0.0145]);   // the bag under it
  }
  // high bony cheekbones (wind-burnt), the arch back to the ear, the flat lean cheek
  for (const s of S) {
    ell(h, M.ruddy, [0.05, 0.034, s * 0.053], [0.016, 0.0105, 0.017]);
    ell(h, M.skin, [0.008, 0.036, s * 0.061], [0.026, 0.009, 0.009]);
    ell(h, M.skin, [0.03, 0.012, s * 0.052], [0.036, 0.03, 0.019]);
  }
  ell(h, M.skin, [0.06, -0.01, 0], [0.048, 0.03, 0.04]);                                        // muzzle, upper lip
  // a long straight nose: bridge, the wider lower nose, tip and wings
  ell(h, M.skin, [0.097, 0.044, 0], [0.0095, 0.026, 0.0078], [0, 0, 20]);
  ell(h, M.skin, [0.106, 0.019, 0], [0.0125, 0.019, 0.011], [0, 0, 20]);
  ell(h, M.ruddy, [0.1175, 0.0065, 0], [0.0102, 0.0094, 0.0102]);
  for (const s of S) ell(h, M.ruddy, [0.104, 0.0045, s * 0.0118], [0.0075, 0.0072, 0.0072]);
  // ears, red at the tops
  for (const s of S) {
    ell(h, M.ruddy, [-0.016, 0.047, s * 0.076], [0.016, 0.03, 0.0085], [0, 0, 12]);
    ell(h, M.skin, [-0.01, 0.021, s * 0.075], [0.009, 0.01, 0.006]);
  }
  // thin lips under a short moustache
  capsule(h, M.lip, 0.0038, [0.104, -0.027, -0.015], [0.104, -0.027, 0.015]);
  capsule(h, M.lip, 0.0044, [0.1, -0.0325, -0.012], [0.1, -0.0325, 0.012]);
  for (const s of S) {
    capsule(h, M.beard, 0.0068, [0.109, -0.0135, s * 0.002], [0.101, -0.022, s * 0.023]);
    capsule(h, M.beard, 0.005, [0.101, -0.022, s * 0.023], [0.095, -0.033, s * 0.027]);
  }
  // the beard, short and close: a solid grey jaw and chin; the face's skin forms overlap its top, so its edge
  // follows the cheeks, low at the lip and high toward the ears
  ell(h, M.beard, [0.034, -0.032, 0], [0.068, 0.044, 0.062], [0, 0, -22]);
  ell(h, M.beard, [0.077, -0.056, 0], [0.024, 0.022, 0.03]);
  for (const s of S) ell(h, M.beard, [0.01, 0.025, s * 0.06], [0.022, 0.045, 0.014]);           // sideburns, against the cheek
  // short grey hair: a close cap tipped back, bare at the crown, the hairline receding
  // (tipped back 37.5 deg with its edge 92.5 deg from the pole: the edge is 35 deg up the brow, 40 deg down the nape)
  const hair = new THREE.Group(); hair.position.set(-0.006, 0.088, 0); hair.scale.set(0.1018, 0.0898, 0.0798); h.add(hair);
  add(hair, new THREE.SphereGeometry(1, 40, 20, 0, 2 * Math.PI, 0.5, 1.115), M.hair, [0, 0, 0], [1, 1, 1], [0, 0, 37.5]);
}

// ---------------------------------------------------------------- the knife (origin: middle of the handle; +X toward the point; -Y = the edge)
function buildKnife(M) {
  const k = new THREE.Group(); k.name = 'knife';
  add(k, new THREE.CapsuleGeometry(0.0105, 0.09, 4, 12), M.handle, [0, 0, 0], [1.15, 1, 0.85], [0, 0, -90]);
  for (const x of [-0.025, 0.025]) add(k, new THREE.CylinderGeometry(0.003, 0.003, 0.02, 8), M.rivet, [x, 0, 0], [1, 1, 1], [90, 0, 0]);
  add(k, new THREE.BoxGeometry(0.075, 0.022, 0.0026), M.blade, [0.0925, -0.001, 0]);
  add(k, new THREE.BoxGeometry(0.04, 0.016, 0.0024), M.blade, [0.142, -0.003, 0], [1, 1, 1], [0, 0, 12]);
  add(k, new THREE.BoxGeometry(0.105, 0.0028, 0.0028), M.edge, [0.11, -0.0118, 0]);
  return k;
}

// ---------------------------------------------------------------- the poses
const P = {};
function seat() {
  return {
    pel: [...MAN.seatedPelvis], pelR: [0, -6, 0], spine: [0, 6, 0], chest: [0, 8, 0],
    clavR: [0, 0], clavL: [0, 0],
    lookAt: null, look: [1, -0.15, 0.1], roll: 0,
    hR: [-1.12, 0.44, 0.17], gR: [1, 0.3, 0], eR: [-0.3, -0.8, 0.6],
    hL: [-1.12, 0.44, -0.15], gL: [1, 0.3, 0], eL: [-0.3, -0.8, -0.6],
    fR: [-0.98, FOOT_Y, 0.15], fL: [-0.98, FOOT_Y, -0.1], tR: [1, 0, 0.15], tL: [1, 0, -0.04], uR: [0, 1, 0], uL: [0, 1, 0],
    kR: [0.4, 1, 0.35], kL: [0.4, 1, -0.35],
    rodB: [-1.3, 0.3, 0.1], rodD: [1, 0, 0], rodA: ROD_GRIP, held: 1,
    toKnife: 0, br: [0.22, 1],
  };
}
// right fist on the rod at `grip`, the rod along ROD_DIR[name]; tremor shakes fist and rod
function holdRod(s, name, grip, t = 0, tremor = 0) {
  let [az, el] = ROD_DIR[name];
  const g = V(...grip);
  if (tremor) {
    az += tremor * 0.7 * Math.sin(t * 37.7) + tremor * 0.4 * Math.sin(t * 59.3 + 2);
    el += tremor * 0.8 * Math.sin(t * 43.1 + 1) + tremor * 0.4 * Math.sin(t * 67.9);
    g.x += tremor * 0.004 * Math.sin(t * 47.1); g.y += tremor * 0.005 * Math.sin(t * 53.7 + 0.4); g.z += tremor * 0.004 * Math.sin(t * 61.3 + 2.1);
  }
  const d = dirAE(az, el);
  s.hR = g.toArray(); s.gR = d.toArray(); s.rodD = d.toArray(); s.rodA = ROD_GRIP; s.held = 1;
  s.rodB = g.clone().addScaledVector(d, -ROD_GRIP).toArray();
}
function rodFree(s, butt, dir) { s.rodB = [...butt]; s.rodD = V(...dir).normalize().toArray(); s.held = 0; }
const rodPoint = (s, along) => V(...s.rodB).addScaledVector(V(...s.rodD), along);
const rodTip = (s) => rodPoint(s, ROD_LEN);
function leftOnRod(s, extra = 0.2) { s.hL = rodPoint(s, s.rodA + extra).toArray(); s.gL = [...s.rodD]; s.eL = [-0.15, -0.8, -0.6]; s.clavL = [0, 12]; }
// left fist turning the reel's handle: a 4.5 cm circle beside the reel, in the plane of the rod and "down"
function crank(s, t, rps, phase = 0) {
  const d = V(...s.rodD);
  const down = V(0, -1, 0).addScaledVector(d, d.y).normalize();
  const left = V().crossVectors(d, down).normalize();
  const c = rodPoint(s, REEL_AT).addScaledVector(down, 0.085).addScaledVector(left, 0.1);
  const a = 2 * Math.PI * rps * t + phase;
  s.hL = c.addScaledVector(d, 0.045 * Math.cos(a)).addScaledVector(down, 0.045 * Math.sin(a)).toArray();
  s.gL = down.clone().negate().addScaledVector(left, -0.35).normalize().toArray();
  s.eL = [-0.1, -0.8, -0.6]; s.clavL = [0, 12];
}
const onLeftKnee = (s) => { s.hL = [-1.13, 0.47, -0.12]; s.gL = [1, 0.1, 0.15]; s.eL = [-0.5, -0.5, -0.7]; };

P.REEL = (t) => {
  const s = seat();
  s.pelR = [-4, -10, 0]; s.spine = [-6, 16, 0]; s.chest = [-6, 16, 0];
  holdRod(s, 'REEL', [-1.06, 0.4, 0.17]);
  crank(s, t, 1.5);
  s.eR = [-0.3, -0.8, 0.6];
  s.lookAt = [0.3, -0.1, 1.5]; s.roll = 5; s.br = [0.2, 1.2];
  return s;
};
P.REEL_STOP = (t) => {
  const s = P.REEL(t);
  holdRod(s, 'REEL_STOP', [-1.08, 0.44, 0.15]);
  crank(s, 0, 0, 1.2);
  s.lookAt = rodTip(s).toArray(); s.roll = 0; s.br = [0.2, 0.7];
  return s;
};
P.PACK = (t) => {
  const s = seat();
  s.pel = [-1.5, 0.17, 0]; s.pelR = [-4, 8, -6]; s.spine = [-4, 28, -10]; s.chest = [-2, 22, -8];
  holdRod(s, 'PACK', [-1.12, 0.44, 0.2]);
  s.eR = [-0.4, -0.6, 0.7];
  s.hL = [-0.8, 0.04, -0.23]; s.gL = dirAE(0, -40).toArray(); s.eL = [-0.2, 0.4, -0.9]; s.clavL = [0, 14];
  s.lookAt = [-0.3, -0.13, -0.1]; s.br = [0.25, 1];
  return s;
};
P.HESITATE = (t) => {
  const s = seat();
  s.pelR = [0, -2, 0]; s.spine = [0, 3, 0]; s.chest = [0, 3, 0];
  holdRod(s, 'HESITATE', [-1.1, 0.45, 0.24]);
  onLeftKnee(s);
  s.lookAt = FLOAT.toArray(); s.br = [0.28, 1.8];
  return s;
};
P.CAST_BACK = (t) => {
  const s = seat();
  s.pel = [-1.57, 0.17, 0]; s.pelR = [-6, -6, 0]; s.spine = [-8, -2, 4]; s.chest = [-8, -4, 4];
  holdRod(s, 'CAST_BACK', [-1.56, 1.0, 0.3]);
  s.eR = [0.6, 0.2, 0.8];
  s.hL = [-1.1, 0.5, -0.2]; s.gL = [1, 0, 0]; s.eL = [-0.4, -0.7, -0.6];
  s.lookAt = FLOAT.toArray(); s.br = [0.3, 1];
  return s;
};
P.CAST_FWD = (t) => {
  const s = seat();
  s.pel = [-1.52, 0.17, 0]; s.pelR = [8, 4, 0]; s.spine = [6, 10, 0]; s.chest = [4, 8, 0];
  holdRod(s, 'CAST_FWD', [-0.9, 0.7, 0.27]);
  s.eR = [0, -0.7, 0.7];
  s.hL = [-1.38, 0.4, -0.26]; s.gL = [1, 0, 0]; s.eL = [-0.5, -0.5, -0.7];
  s.lookAt = FLOAT.toArray(); s.br = [0.3, 1];
  return s;
};
P.HOLD = (t) => {
  const s = seat();
  s.pelR = [0, -2, 0]; s.spine = [-2, 10, 0]; s.chest = [-4, 8, 0];
  holdRod(s, 'HOLD', [-1.02, 0.47, 0.24]);
  onLeftKnee(s);
  s.lookAt = FLOAT.toArray(); s.br = [0.22, 1];
  return s;
};
P.EXCITE = (t) => {
  const s = seat();
  s.pelR = [-8, 0, 0]; s.spine = [-8, -2, 0]; s.chest = [-8, -4, 0];
  holdRod(s, 'EXCITE', [-1.14, 0.54, 0.12]);
  leftOnRod(s);
  s.lookAt = [FLOAT.x, 0.4, FLOAT.z]; s.br = [0.45, 1.8];
  return s;
};
function fightBase(s) {
  s.pel = [-1.52, 0.16, 0]; s.pelR = [-6, -16, 0]; s.spine = [-6, -6, 0]; s.chest = [-6, -4, 0];
  s.fR = [-0.76, 0.0, 0.24]; s.fL = [-0.72, 0.0, -0.12]; s.tR = dirAE(15, 30).toArray(); s.tL = dirAE(-5, 30).toArray();
  s.kR = [0.3, 1, 0.3]; s.kL = [0.3, 1, -0.3];
  s.lookAt = FLOAT.toArray(); s.br = [0.55, 2];
}
P.FIGHT = (t) => {
  const s = seat(); fightBase(s);
  holdRod(s, 'FIGHT', [-1.3, 0.52, 0.11], t, 1);
  crank(s, t, 3);
  return s;
};
P.FIGHT_LOCK = (t) => {
  const s = seat(); fightBase(s);
  holdRod(s, 'FIGHT_LOCK', [-1.3, 0.52, 0.11], t, 0.6);
  leftOnRod(s);
  return s;
};
P.TUG = (t) => {
  const s = seat(); fightBase(s);
  s.pelR = [-6, -22, 0]; s.spine = [-6, -10, 0]; s.chest = [-6, -6, 0];
  holdRod(s, 'TUG', [-1.42, 0.62, 0.1], t, 0.8);
  leftOnRod(s);
  return s;
};
P.HOLD_TAUT = (t) => {
  const s = seat();
  s.pelR = [-6, 0, 0]; s.spine = [-6, 14, 0]; s.chest = [-6, 12, 0];
  holdRod(s, 'HOLD_TAUT', [-1.1, 0.46, 0.12], t, 0.25);
  leftOnRod(s);
  const tip = rodTip(s); s.lookAt = [tip.x + 0.25, 0, tip.z + 0.25]; s.br = [0.15, 0.6];
  return s;
};
P.LOOKUP_ROD = (t) => {
  const s = seat();
  s.pelR = [-6, -6, 0]; s.spine = [-6, -2, 0]; s.chest = [-4, -4, 0];
  holdRod(s, 'LOOKUP_ROD', [-1.2, 0.55, 0.1]);
  leftOnRod(s);
  // his eyes follow the float up the line as it rises (25.6 s on)
  const climb = 1 + 14 * clamp((t - 25.5) / 5.5, 0, 1);
  s.lookAt = rodTip(s).addScaledVector(LINE_UP, climb).toArray(); s.br = [0.2, 0.8];
  return s;
};
P.YANKED = (t) => {
  const s = seat();
  const bob = 0.015 * Math.sin(t * 7.3);
  s.pel = [-1.4, 0.42 + bob, 0]; s.pelR = [0, 26, 0]; s.spine = [0, 6, 0]; s.chest = [0, 0, 0];
  // the boots slip on the wet boards: each skids forward and is planted again
  const slip = (ph) => { const c = Math.sin(t * 5.3 + ph); return [0.07 * c * Math.max(0, Math.sin(t * 1.9 + ph)), 0.015 * Math.max(0, Math.cos(t * 5.3 + ph))]; };
  const [sxR, syR] = slip(0), [sxL, syL] = slip(2.1);
  s.fR = [-1.02 + sxR, FOOT_Y + syR, 0.15]; s.fL = [-1.0 + sxL, FOOT_Y + syL, -0.12];
  s.kR = [0.6, 0.6, 0.3]; s.kL = [0.6, 0.6, -0.3];
  holdRod(s, 'YANKED', [-0.95, 1.0, 0.12], t, 1.5);
  leftOnRod(s);
  s.eR = [-0.2, -0.6, 0.8]; s.eL = [-0.2, -0.6, -0.8];
  s.lookAt = rodTip(s).addScaledVector(LINE_UP, 10).toArray(); s.br = [0.6, 2];
  return s;
};
// the rod jammed against the thwart between his knees; it is not in his hands
function braceBase(s, name) {
  s.pel = [-1.56, 0.16, 0]; s.pelR = [-2, -8, -10]; s.spine = [-4, 0, -10]; s.chest = [-4, 0, -8];
  s.fR = [-1.0, FOOT_Y, 0.21]; s.fL = [-1.0, FOOT_Y, -0.14]; s.kR = [0.4, 0.8, 0.6]; s.kL = [0.4, 0.8, -0.6];
  rodFree(s, [-1.4, 0.1, -0.01], dirAE(...ROD_DIR[name]).toArray());
  s.hL = [-1.2, 0.47, -0.66]; s.gL = [1, 0, 0]; s.eL = [-0.2, 0.4, -0.9]; s.clavL = [0, 14];   // the port gunwale
  s.br = [0.6, 2];
}
// the line between the reel and the first guide, on his side of the rod
function cutPoint(s) {
  const d = V(...s.rodD);
  const toward = V(-1, -0.3, 0).addScaledVector(d, -V(-1, -0.3, 0).dot(d)).normalize();
  return rodPoint(s, 0.42).addScaledVector(toward, 0.045);
}
P.BRACE = (t) => {
  const s = seat(); braceBase(s, 'BRACE');
  s.toKnife = 1; s.hR = [-1.45, 0.24, 0.22]; s.gR = [0, 1, 0]; s.eR = [-0.7, 0.1, 0.7];
  s.lookAt = rodTip(s).addScaledVector(LINE_UP, 6).toArray();
  return s;
};
P.BRACE_KNIFE = (t) => {
  const s = seat(); braceBase(s, 'BRACE_KNIFE');
  s.chest = [0, 6, -6];
  const c = cutPoint(s), kd = dirAE(-55, 28);
  s.hR = c.clone().addScaledVector(kd, -0.1).toArray(); s.gR = kd.toArray(); s.eR = [0, -0.6, 0.8];
  s.lookAt = c.toArray();
  return s;
};
P.CUT = (t) => {
  const s = seat(); braceBase(s, 'CUT');
  s.spine = [0, 2, -10]; s.chest = [4, 6, -6];
  const c = cutPoint(s), kd = dirAE(-85, 12);
  s.hR = c.clone().addScaledVector(V(0, 0, -1), 0.12).addScaledVector(kd, -0.06).toArray(); s.gR = kd.toArray(); s.eR = [0.2, -0.6, 0.8];
  s.lookAt = c.toArray();
  return s;
};
P.FALLEN = (t) => {
  const s = seat();
  s.pel = [-1.8, -0.03, 0]; s.pelR = [0, -24, 0]; s.spine = [0, -4, 0]; s.chest = [0, -2, 0];
  s.fR = [-1.08, 0.16, 0.17]; s.fL = [-1.06, 0.12, -0.14]; s.tR = dirAE(12, 40).toArray(); s.tL = dirAE(-10, 30).toArray();
  s.kR = [0.3, 1, 0.3]; s.kL = [0.3, 1, -0.3];
  holdRod(s, 'FALLEN', [-1.8, 0.52, 0.56]);
  s.eR = [-0.6, -0.3, 0.6];
  s.hL = [-1.82, 0.49, -0.57]; s.gL = [1, 0, 0]; s.eL = [-0.6, -0.3, -0.6];
  s.look = dirAE(0, 62).toArray(); s.roll = 10; s.br = [0.8, 3];
  return s;
};
P.SIT_UP = (t) => {
  const s = seat();
  s.pel = [-1.62, 0.17, 0]; s.pelR = [0, 6, 0]; s.spine = [0, 16, 0]; s.chest = [0, 12, 0];
  holdRod(s, 'SIT_UP', [-1.22, 0.42, 0.26]);
  s.hL = [-1.6, 0.49, -0.6]; s.gL = [1, 0, 0]; s.eL = [-0.6, 0.2, -0.8];       // pushing up on the port gunwale
  s.lookAt = [-0.7, -0.13, 0.1]; s.br = [0.75, 4];
  return s;
};
// both hands near the rod's tip, the butt resting on the floorboards forward; he looks at the cut end
P.CHECK_LINE = (t) => {
  const s = seat();
  s.pelR = [0, -4, 0]; s.spine = [0, 18, 0]; s.chest = [0, 14, 0];
  const butt = V(0.7, BOAT.floorY + 0.02, 0.3), tipAim = V(-1.15, 0.6, 0.04);
  const d = tipAim.clone().sub(butt).normalize();
  rodFree(s, butt.toArray(), d.toArray());
  s.rodA = 1.84; s.held = 1;
  s.hR = rodPoint(s, 1.84).toArray(); s.gR = d.toArray(); s.eR = [-0.3, -0.3, 0.9];
  s.hL = rodPoint(s, 1.96).toArray(); s.gL = d.toArray(); s.eL = [-0.3, -0.3, -0.9];
  s.lookAt = rodTip(s).toArray(); s.br = [0.35, 1.6];
  return s;
};
// the rod across his lap: right fist at the reel, left hand resting on the handle behind it
function lapRod(s, name) { holdRod(s, name, [-1.2, 0.4, 0.1]); leftOnRod(s, -0.13); s.clavL = [0, 6]; }
P.LOOKUP = (t) => {
  const s = seat();
  s.pelR = [0, -10, 0]; s.spine = [0, -4, 0]; s.chest = [0, -4, 0];
  lapRod(s, 'LOOKUP');
  s.look = dirAE(10, 72).toArray(); s.br = [0.12, 0.4];
  return s;
};
P.FLINCH = (t) => {
  const s = seat();
  s.pel = [-1.58, 0.16, 0]; s.pelR = [12, 6, -4]; s.spine = [10, 14, -6]; s.chest = [8, 12, -6];
  s.clavR = [16, 8]; s.clavL = [16, 12];
  holdRod(s, 'FLINCH', [-1.32, 0.48, 0.02]);
  leftOnRod(s, 0.16); s.clavL = [16, 12];
  s.eR = [0, -1, 0.3]; s.eL = [0, -1, -0.3];
  s.look = dirAE(-95, -20).toArray(); s.roll = -12; s.br = [0.5, 2];
  return s;
};
P.LOOK_TACKLE = (t) => {
  const s = seat();
  s.pelR = [-6, -4, 0]; s.spine = [-8, 4, 0]; s.chest = [-10, 2, 0];
  lapRod(s, 'LOOK_TACKLE');
  s.lookAt = [HOOK.x, 1.5, HOOK.z]; s.br = [0.3, 1.5];
  return s;
};
// off the seat's front edge, lunging forward and down to starboard for the oar
P.REACH_OAR = (t) => {
  const s = seat();
  s.pel = [-1.38, 0.17, 0.06]; s.pelR = [6, 20, 10]; s.spine = [6, 22, 10]; s.chest = [2, 14, 6];
  s.clavR = [0, 16];
  s.hR = [-0.6, 0.11, 0.55]; s.gR = [1, 0, -0.02]; s.eR = [-0.2, 0.6, 0.8];
  s.hL = [-1.1, 0.45, -0.1]; s.gL = [1, 0, 0]; s.eL = [-0.5, -0.5, -0.7];
  rodFree(s, ROD_REST.butt, ROD_REST.dir);
  s.lookAt = [-0.6, 0.11, 0.55]; s.br = [0.4, 1.5];
  return s;
};
P.HOLD_OAR = (t) => {
  const s = seat();
  s.pelR = [0, -6, 0]; s.spine = [-6, 2, 0]; s.chest = [-6, 0, 0];
  s.hR = [-1.33, 0.4, 0.24]; s.hL = [-1.0, 0.7, 0.04];
  const od = V(...s.hL).sub(V(...s.hR)).normalize().toArray();
  s.gR = od; s.gL = [...od]; s.eR = [-0.4, -0.7, 0.6]; s.eL = [0, -0.8, -0.6];
  rodFree(s, ROD_REST.butt, ROD_REST.dir);
  s.look = dirAE(-12, 38).toArray(); s.br = [0.5, 2];
  return s;
};
// kneeling on the floorboards behind the middle thwart, bent over it, both fists locked on its back edge,
// elbows out, head lifted to the sky
P.CLING = (t) => {
  const s = seat();
  s.pel = [-0.62, 0.31, 0]; s.pelR = [0, 30, 0]; s.spine = [0, 18, 0]; s.chest = [0, 12, 0];
  s.clavR = [10, 10]; s.clavL = [10, 10];
  s.fR = [-0.86, -0.06, 0.13]; s.fL = [-0.86, -0.06, -0.13];
  s.tR = dirAE(180, -15).toArray(); s.tL = dirAE(180, -15).toArray(); s.uR = [0, -1, 0]; s.uL = [0, -1, 0];
  s.kR = [1, -0.3, 0.2]; s.kL = [1, -0.3, -0.2];
  s.hR = [-0.15, 0.095, 0.2]; s.gR = [0, 0, -1]; s.eR = [-0.3, 0.5, 0.8];
  s.hL = [-0.15, 0.095, -0.2]; s.gL = [0, 0, 1]; s.eL = [-0.3, 0.5, -0.8];
  rodFree(s, ROD_REST.butt, ROD_REST.dir);
  s.look = dirAE(0, 40).toArray(); s.br = [0.6, 2.5];
  return s;
};

export const POSE_NAMES = Object.keys(P);

function approxEye(s) {
  const qP = qYLS(s.pelR), qS = qP.clone().multiply(qYLS(s.spine)), qC = qS.clone().multiply(qYLS(s.chest));
  return V(...s.pel).add(V(0, B.spineY, 0).applyQuaternion(qP)).add(V(0, B.chestY, 0).applyQuaternion(qS))
    .add(V(0.08, 0.4, 0).applyQuaternion(qC));
}
// one pose at film time t, with its breathing
function resolve(name, t) {
  const s = (P[name] || P.REEL)(t);
  const b = Math.sin(2 * Math.PI * s.br[0] * t) * s.br[1];
  s.chest[1] += 0.9 * b; s.spine[1] += 0.3 * b; s.clavR[0] += 0.7 * b; s.clavL[0] += 0.7 * b;
  if (s.lookAt) s.look = V(...s.lookAt).sub(approxEye(s)).normalize().toArray();
  delete s.lookAt;
  return s;
}
function blend(A, Bs, k) {
  const o = {};
  for (const key in A) {
    const a = A[key], b = Bs[key];
    o[key] = Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
  }
  return o;
}

// ---------------------------------------------------------------- the man
export function makeMan() {
  const M = makeMaterials();
  const group = new THREE.Group(); group.name = 'man';

  // torso
  const pelvis = joint(group, MAN.seatedPelvis, 'pelvis');
  ell(pelvis, M.overalls, [-0.02, 0.02, 0], [0.128, 0.12, 0.172]);
  const spine = joint(pelvis, [0, B.spineY, 0], 'spine');
  ell(spine, M.overalls, [0, 0.07, 0], [0.118, 0.16, 0.158]);
  add(spine, new THREE.CylinderGeometry(1, 1, 0.045, 40, 1, true), M.belt, [0, 0, 0], [0.114, 1, 0.153]);
  add(spine, new THREE.BoxGeometry(0.012, 0.05, 0.055), M.buckle, [0.112, 0, 0]);
  const chest = joint(spine, [0, B.chestY, 0], 'chest');
  ell(chest, M.fleece, [-0.005, 0.09, 0], [0.118, 0.16, 0.165]);
  capsule(chest, M.fleece, 0.066, [-0.012, 0.2, -0.16], [-0.012, 0.2, 0.16]);
  const shell = (phi0, phiL, th0) => new THREE.SphereGeometry(1, 30, 14, phi0, phiL, th0, Math.PI - th0);
  add(chest, shell(Math.PI - 0.74, 1.48, 1.06), M.overallsShell, [-0.005, 0.09, 0], [0.122, 0.166, 0.171]);  // the bib, high on the chest
  add(chest, shell(-0.95, 1.9, 1.72), M.overallsShell, [-0.005, 0.09, 0], [0.122, 0.166, 0.171]);           // the back of the overalls
  for (const s of [1, -1]) {                                                                                  // the braces
    const pts = [[0.083, 0.145, 0.086], [0.077, 0.2, 0.094], [0.046, 0.25, 0.1], [-0.012, 0.273, 0.1], [-0.068, 0.25, 0.096],
      [-0.096, 0.19, 0.086], [-0.12, 0.1, 0.07], [-0.126, 0.03, 0.055]].map(([x, y, z]) => V(x, y, s * z));
    const nrm = [[1, 0, 0], [0.95, 0.3, 0], [0.6, 0.8, 0], [0, 1, 0], [-0.6, 0.8, 0], [-0.95, 0.3, 0], [-1, 0, 0], [-1, 0, 0]].map((a) => V(...a));
    const m = add(chest, ribbon(pts, nrm, 0.042), M.braces);
    m.castShadow = true;
    ell(chest, M.buckle, [0.084, 0.142, s * 0.086], [0.006, 0.012, 0.016]);
  }
  add(chest, lathe([[0.049, 0.228], [0.07, 0.232], [0.072, 0.262], [0.061, 0.288], [0.05, 0.283]]), M.fleece, [-0.006, 0, 0]); // collar
  ell(chest, M.fleece, [-0.085, 0.238, 0], [0.045, 0.05, 0.088]);                                                               // the hood, down

  // neck and head
  const neck = joint(chest, [-0.006, B.neckY, 0], 'neck');
  capsule(neck, M.skin, 0.046, [0, -0.01, 0], [0.006, 0.085, 0]);
  const headJ = joint(neck, [0.006, B.atlasY, 0], 'headJoint');
  buildHead(headJ, M);
  const head = joint(headJ, [0.078, 0.054, 0], 'eyes');

  // arms
  const arms = {};
  for (const [key, s] of [['R', 1], ['L', -1]]) {
    const clav = joint(chest, [0, B.clavY, s * B.clavZ], 'clav' + key);
    const sh = joint(clav, [0, B.shY, s * B.shZ], 'shoulder' + key);
    ell(sh, M.fleece, [0, 0, 0], [0.058, 0.06, 0.058]);
    capsule(sh, M.fleece, 0.05, [0, -0.005, 0], [0, -B.upper + 0.01, 0]);
    const el = joint(sh, [0, -B.upper, 0], 'elbow' + key);
    ell(el, M.fleece, [0, 0, 0], [0.046, 0.046, 0.046]);
    capsule(el, M.fleece, 0.043, [0, 0, 0], [0, -0.165, 0]);
    add(el, lathe([[0.036, -0.262], [0.037, -0.235], [0.041, -0.19], [0.047, -0.145], [0.053, -0.113], [0.056, -0.104], [0.05, -0.1]], 20), M.gloves);
    const wr = joint(el, [0, -B.fore, 0], 'wrist' + key);
    // the gloved fist: palm toward -Z on the right hand, +Z on the left; thumb toward +X
    ell(wr, M.gloves, [0, -0.042, s * 0.006], [0.044, 0.047, 0.023]);
    capsule(wr, M.gloves, 0.027, [-0.038, -0.082, -s * 0.012], [0.03, -0.084, -s * 0.012]);
    capsule(wr, M.gloves, 0.019, [-0.036, -0.074, s * 0.008], [0.032, -0.074, s * 0.008]);
    capsule(wr, M.gloves, 0.013, [0.036, -0.03, -s * 0.02], [0.03, -0.069, -s * 0.04]);
    const hand = joint(wr, [0, -B.grip, -s * 0.012], 'hand' + key);
    arms[key] = { clav, sh, el, wr, hand, side: s, gripOff: V(0, -B.grip, -s * 0.012) };
  }

  // legs
  const legs = {};
  for (const [key, s] of [['R', 1], ['L', -1]]) {
    const hip = joint(pelvis, [0, 0, s * B.hipZ], 'hip' + key);
    capsule(hip, M.overalls, 0.08, [0, 0, 0], [0, -B.thigh, 0]);
    const knee = joint(hip, [0, -B.thigh, 0], 'knee' + key);
    ell(knee, M.overalls, [0, 0, 0], [0.079, 0.079, 0.079]);
    ell(knee, M.scuff, [0.032, -0.01, 0], [0.056, 0.072, 0.066]);                      // the double knee patch, scuffed paler
    add(knee, new THREE.CylinderGeometry(0.074, 0.086, 0.36, 24), M.overalls, [0, -0.18, 0]); // the wide leg over the boot
    const ankle = joint(knee, [0, -B.shin, 0], 'ankle' + key);
    add(ankle, new THREE.CylinderGeometry(0.057, 0.06, 0.17, 18), M.boots, [0.008, 0.065, 0]);
    add(ankle, new THREE.CapsuleGeometry(0.044, 0.185, 6, 16), M.boots, [0.042, -0.04, 0], [1, 1, 1.15], [0, 0, -90]);
    add(ankle, new THREE.CylinderGeometry(1, 1, 0.022, 28), M.soles, [0.042, -0.077, 0], [0.148, 1, 0.06]);
    legs[key] = { hip, knee, ankle, side: s };
  }

  // belt knife: sheath on the right hip, canted forward, handle up and forward
  const sheath = joint(pelvis, [0.02, 0.078, 0.172], 'sheath');
  sheath.rotation.z = -20 * D;
  add(sheath, new THREE.CylinderGeometry(0.021, 0.013, 0.14, 14), M.sheath, [0, -0.07, 0], [1, 1, 0.45]);
  ell(sheath, M.sheath, [0, -0.14, 0], [0.013, 0.012, 0.006]);
  add(sheath, new THREE.BoxGeometry(0.03, 0.05, 0.006), M.sheath, [0, 0.0, -0.009]);
  const inSheath = joint(sheath, [0, 0.04, 0], 'knifeInSheath');
  inSheath.rotation.z = -90 * D;                                   // knife +X (toward the point) down into the sheath
  const knife = buildKnife(M);
  inSheath.add(knife);
  const knifeHand = joint(arms.R.hand, [0, 0, 0], 'knifeInHand');  // blade out of the thumb side: blade up

  const rod = { butt: V(), tip: V(), dir: V(1, 0, 0), held: 1 };

  // ---------------------------------------------------------------- solving
  const gInv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _p = V(), _s = V();
  const gPos = (node, out = V()) => { node.updateWorldMatrix(true, false); _m.multiplyMatrices(gInv, node.matrixWorld); return out.setFromMatrixPosition(_m); };
  const gQuat = (node, out = new THREE.Quaternion()) => { node.updateWorldMatrix(true, false); _m.multiplyMatrices(gInv, node.matrixWorld); _m.decompose(_p, out, _s); return out; };
  const setGQuat = (node, q) => { node.quaternion.copy(gQuat(node.parent).invert().multiply(q)); };
  const basisQ = (X, Y) => { const Z = V().crossVectors(X, Y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
  const ortho = (v, axis, fallback) => {
    const o = v.clone().addScaledVector(axis, -v.dot(axis));
    if (o.lengthSq() < 0.03) o.copy(fallback).addScaledVector(axis, -fallback.dot(axis));
    if (o.lengthSq() < 1e-6) { o.set(-axis.y, axis.x, 0); if (o.lengthSq() < 1e-6) o.set(0, -axis.z, axis.y); }
    return o.normalize();
  };
  // Y along the bone (the child hangs along -Y), X toward `front`
  const boneQ = (A, Bp, front) => { const Y = V().subVectors(A, Bp).normalize(); return basisQ(ortho(front, Y, V(1, 0, 0)), Y); };
  function twoBone(root, mid, S, T, la, lb, pole, frontSign) {
    const u = V().subVectors(T, S); let dist = u.length();
    if (dist < 1e-6) u.set(0, -1, 0); else u.multiplyScalar(1 / dist);
    dist = clamp(dist, Math.abs(la - lb) + 1e-3, la + lb - 1e-4);
    const p = ortho(pole, u, Math.abs(u.x) < 0.9 ? V(1, 0, 0) : V(0, 0, 1));
    const x = (la * la - lb * lb + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, la * la - x * x));
    const E = S.clone().addScaledVector(u, x).addScaledVector(p, h);
    const T2 = S.clone().addScaledVector(u, dist);
    const front = p.clone().multiplyScalar(frontSign);
    setGQuat(root, boneQ(S, E, front));
    setGQuat(mid, boneQ(E, T2, front));
    return { E, T: T2 };
  }
  // the hand: X = grip axis, Y back up the forearm (the wrist bends as little as it can)
  function armIK(L, target, grip, pole) {
    const S = gPos(L.sh);
    const X = grip.clone().normalize();
    const f = target.clone().sub(S).normalize();
    let qH = null; const wt = V();
    for (let i = 0; i < 3; i++) {
      qH = basisQ(X, ortho(f.clone().negate(), X, pole));
      wt.copy(L.gripOff).applyQuaternion(qH).negate().add(target);
      const r = twoBone(L.sh, L.el, S, wt, B.upper, B.fore, pole, -1);
      f.subVectors(r.T, r.E).normalize();
    }
    setGQuat(L.wr, qH);
  }
  function legIK(Lg, target, toe, up, pole) {
    twoBone(Lg.hip, Lg.knee, gPos(Lg.hip), target, B.thigh, B.shin, pole, 1);
    const X = toe.clone().normalize();
    setGQuat(Lg.ankle, basisQ(X, ortho(up, X, V(-X.y, X.x, 0))));
  }
  function lookIK(dir, roll) {
    const qC = gQuat(chest);
    const dc = dir.clone().normalize().applyQuaternion(qC.clone().invert());
    const yaw = clamp(Math.atan2(-dc.z, dc.x), -88 * D, 88 * D);
    const pitch = clamp(Math.atan2(dc.y, Math.hypot(dc.x, dc.z)), -70 * D, 80 * D);
    _e.set(roll * D * 0.3, yaw * 0.35, pitch * 0.35 - B.stoop * D, 'YZX'); neck.quaternion.setFromEuler(_e);
    _e.set(roll * D, yaw, pitch, 'YZX');
    setGQuat(headJ, qC.clone().multiply(new THREE.Quaternion().setFromEuler(_e)));
  }

  function apply(st) {
    pelvis.position.fromArray(st.pel);
    qYLS(st.pelR, pelvis.quaternion); qYLS(st.spine, spine.quaternion); qYLS(st.chest, chest.quaternion);
    arms.R.clav.rotation.set(-st.clavR[0] * D, st.clavR[1] * D, 0);
    arms.L.clav.rotation.set(st.clavL[0] * D, -st.clavL[1] * D, 0);
    group.updateWorldMatrix(true, false);
    gInv.copy(group.matrixWorld).invert();

    lookIK(V(...st.look), st.roll);

    let hR = V(...st.hR), gR = V(...st.gR).normalize();
    if (st.toKnife > 0) {   // the right fist on the knife's handle in its sheath, thumb up the handle
      hR.lerp(gPos(inSheath), st.toKnife);
      gR.lerp(V(-1, 0, 0).applyQuaternion(gQuat(inSheath)), st.toKnife).normalize();
    }
    armIK(arms.R, hR, gR, V(...st.eR));
    armIK(arms.L, V(...st.hL), V(...st.gL), V(...st.eL));
    legIK(legs.R, V(...st.fR), V(...st.tR), V(...st.uR), V(...st.kR));
    legIK(legs.L, V(...st.fL), V(...st.tL), V(...st.uL), V(...st.kL));

    // the rod: in his right fist (held), or where the pose leaves it
    rod.dir.fromArray(st.rodD).normalize();
    const fromHand = gPos(arms.R.hand).addScaledVector(rod.dir, -st.rodA);
    rod.butt.fromArray(st.rodB).lerp(fromHand, clamp(st.held, 0, 1));
    rod.tip.copy(rod.butt).addScaledVector(rod.dir, ROD_LEN);
    rod.held = st.held;
    group.updateMatrixWorld(true);
  }

  let last = null;
  function setPose(a, b = a, k = 0, t = 0) {
    const A = resolve(a, t);
    last = (b && b !== a && k > 0) ? blend(A, resolve(b, t), clamp(k, 0, 1)) : A;
    apply(last);
  }
  function setKnifeInHand(on) {
    const parent = on ? knifeHand : inSheath;
    if (knife.parent !== parent) parent.add(knife);
    knife.position.set(0, 0, 0); knife.quaternion.identity();
  }
  function setWet(k) {
    k = clamp(k, 0, 1);
    for (const m of Object.values(M)) {
      const u = m.userData;
      m.color.copy(u.base).multiplyScalar(1 + (u.wetDark - 1) * k);
      m.roughness = u.rough + (u.wetRough - u.rough) * k;
    }
  }
  function setVisible(on) { group.visible = !!on; }

  setPose('REEL', 'REEL', 0, 0);
  return {
    group, head, handR: arms.R.hand, handL: arms.L.hand, knife, rod,
    setPose, setKnifeInHand, setWet, setVisible,
    POSES: POSE_NAMES,
    // for tests: the targets the last setPose asked for
    get target() { return last; },
    joints: { pelvis, spine, chest, neck, headJ, arms, legs, sheath },
  };
}
