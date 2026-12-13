// Where everything is at film time t: the boat, the tackle (small and colossal), the lines, the water
// thrown into the air. Pure functions of t, so any frame renders the same whichever worker draws it.
import * as THREE from 'three';
import { BOAT } from './spec.js';
import { kf, ramp, smooth, lerp, clamp01, F, H, lineDir, MOON_H, waveH, worldState, boatMotion } from './timeline.js';

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// geometry facts filled in by main.js from the models: eye-to-bend distance, float centre-to-loops, the catch pose
export const GIANT = { eyeToBend: 2.95, floatToBottom: 2.6, floatToTop: 3.3, gapDescent: 4.0, gapTaut: 2.2, catchPose: null, stubLocal: null };

// ---------------------------------------------------------------- the boat
export const CATCH_T = 74.6;     // the hook takes the bow crossbeam
export const LIFT_T = 75.4;      // the bow starts to come up
// beam end stub in boat coordinates: middle of the part that stands out of the hull
export function beamEndLocal() {
  if (GIANT.stubLocal) return GIANT.stubLocal.clone();
  // half-width of the hull at the beam's height, then the 15 cm that stands out; the hook sits on its middle
  const hb = BOAT.halfBeam(BOAT.beamX);
  const sh = BOAT.sheer(BOAT.beamX), kl = BOAT.keel(BOAT.beamX);
  const f = clamp01((BOAT.beamY - kl) / (sh - kl));
  const w = hb * Math.sqrt(f);
  return V(BOAT.beamX, BOAT.beamY, w + BOAT.beamProtrude * 0.55);
}

function floatingMatrix(t) {
  const st = worldState(t);
  const m = boatMotion(t, st);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(m.roll, 0, m.pitch, 'XZY'));
  return new THREE.Matrix4().compose(V(0, m.y, 0), q, V(1, 1, 1));
}
const M_CATCH = floatingMatrix(CATCH_T);
let _pivot = null;
const pivotW = () => (_pivot || (_pivot = beamEndLocal().applyMatrix4(M_CATCH)));

export function liftDistance(t) {
  const tug = 0.18 * smooth((t - CATCH_T) / 0.5) - 0.05 * ramp(t, 75.0, 75.4);
  const tau = Math.max(0, t - 75.6);
  // reeled in: slow to start, then hauled toward the pupil faster and faster (about 220 m by the hard cut)
  return (t > CATCH_T ? tug : 0) + 2.6 * tau * tau + 0.5 * tau * tau * tau + 0.35 * tau * tau * tau * tau;
}
export function boatMatrix(t) {
  if (t <= CATCH_T) return floatingMatrix(t);
  const k = smooth((t - LIFT_T) / 2.3);
  const th = 1.15 * k + 0.05 * Math.sin((t - LIFT_T) * 2.1) * k * (1 - k) * 4;
  const ph = -0.22 * k;
  const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ph, 0, th, 'XZY'));
  const L = liftDistance(t);
  const PV = pivotW();
  const D = lineDir(t); // the taut line, into the pupil
  const T1 = new THREE.Matrix4().makeTranslation(PV.x + D.x * L, PV.y + D.y * L, PV.z + D.z * L);
  const T0 = new THREE.Matrix4().makeTranslation(-PV.x, -PV.y, -PV.z);
  return T1.multiply(R).multiply(T0).multiply(M_CATCH);
}
export function boatVisible(t) { return t < 80; }

// ---------------------------------------------------------------- rod direction per pose (boat frame)
// [azimuth from the bow toward starboard, elevation], degrees
export const ROD_DIR = {
  REEL: [38, 24], REEL_STOP: [30, 42], PACK: [46, 14], HESITATE: [36, 30], CAST_BACK: [170, 62], CAST_FWD: [52, 12],
  HOLD: [52, 22], EXCITE: [52, 34], FIGHT: [52, 42], FIGHT_LOCK: [52, 30], TUG: [50, 52], HOLD_TAUT: [50, 6],
  LOOKUP_ROD: [8, 44], YANKED: [2, 52], BRACE: [6, 50], BRACE_KNIFE: [6, 52], CUT: [6, 52], FALLEN: [10, 30],
  SIT_UP: [30, 22], CHECK_LINE: [55, 18], LOOKUP: [45, 14], FLINCH: [40, 10], LOOK_TACKLE: [45, 14],
  REACH_OAR: [45, 10], HOLD_OAR: [45, 10], CLING: [45, 10],
};
export function rodDirLocal(a, b, k) {
  const A = ROD_DIR[a] || [45, 20], B = ROD_DIR[b] || A;
  const az = lerp(A[0], B[0], k) * DEG, el = lerp(A[1], B[1], k) * DEG;
  return V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
}
// after he drops it for the oar, the rod lies along the boat on the middle thwart
export const ROD_REST = { butt: V(-1.25, -0.06, 0.28), dir: V(Math.cos(6 * DEG), Math.sin(8 * DEG), -Math.sin(6 * DEG)).normalize() };
export const ROD_DROP_T = 69.4;

// a line runs this far toward the moon before it stops (inside the camera's far plane, past the sky dome,
// far enough that from anywhere in the film it ends inside the moon's disc)
const LINE_FAR = 12000;
// ---------------------------------------------------------------- the small float and its line (world)
const N_NEAR = V(2.25, 0, 1.15);       // where the reeled-in float leaves the water, under the rod tip
export const CUT_T = 44.0;
// the float rises out of the water and up the line until the line runs taut from his rod tip to the moon, about 14 m
// out, and hangs there where it can be seen, until the cut takes it away up the line
export const RISE_MAX = 14;
export function riseS(t) { const tau = Math.max(0, t - 25.6); const s = 0.25 * tau * tau + 0.02 * tau * tau * tau + 0.004 * Math.pow(tau, 4); return RISE_MAX * Math.tanh(s / RISE_MAX); }
// after the cut the free end, and the float on it, race away up the line into the moon
export const cutWhip = (t) => { const tau = Math.max(0, t - CUT_T); return 30 * tau * tau + 3 * tau; };
// the line's entry point while the fish fights (10.2 - 17.5)
function fightEntry(t) {
  const a = ramp(t, 10.2, 11) * (1 - ramp(t, 17.2, 17.6));
  return V(F.x + a * (0.7 * Math.sin(1.3 * t) + 0.3 * Math.sin(3.1 * t)), 0, F.z + a * (0.6 * Math.sin(0.9 * t + 1) + 0.2 * Math.sin(2.3 * t)));
}
// small float: {p, visible, inWater}; tipW is the rod tip (world), sw the swell
export function smallFloat(t, tipW, sw) {
  const out = { p: V(0, 0, 0), visible: true, swing: 0 };
  // reeled in, and lifted out of the water during the bucket insert, so the bare hook hangs still when its insert cuts in
  if (t < 3.1) {
    out.p.lerpVectors(F, N_NEAR, clamp01(t / 3.1));
    out.p.y = waveH(out.p.x, out.p.z, t, sw) + 0.008;
  } else if (t < 3.6) {
    const k = smooth((t - 3.1) / 0.5);
    const a = N_NEAR.clone(); a.y = waveH(a.x, a.z, t, sw);
    out.p.lerpVectors(a, tipW.clone().add(V(0, -0.42, 0)), k);
  } else if (t < 6.2) {
    const sway = 0.05 * Math.sin((t - 3.6) * 3.2) * Math.exp(-(t - 3.6) * 0.6);
    out.p.copy(tipW).add(V(sway, -0.42, sway * 0.6));
    if (t > 5.9) out.p.add(V(-0.5 * ramp(t, 5.9, 6.12), 0.15 * ramp(t, 5.9, 6.12), 0)); // swings behind on the back-cast
  } else if (t < 7.3) {
    const s = smooth01lin((t - 6.2) / 1.1);
    const p0 = tipW.clone();
    out.p.lerpVectors(p0, F, s);
    out.p.y = lerp(p0.y, 0, s) + 4 * 1.6 * s * (1 - s);
  } else if (t < 10.2) {
    out.p.copy(F);
    let y = waveH(F.x, F.z, t, sw) + 0.008;
    y -= 0.022 * Math.exp(-Math.pow((t - 9.02) / 0.07, 2)) + 0.03 * Math.exp(-Math.pow((t - 9.62) / 0.08, 2));
    y -= 0.12 * ramp(t, 10.15, 10.3);
    out.p.y = y;
  } else if (t < 25.6) {
    out.p.copy(fightEntry(t)); out.p.y = -0.35; out.visible = false;
  } else {
    // rising out of the water where it went under, then drawn into line between his rod tip and the moon,
    // and up that taut line toward the moon, into the moon
    const D = lineDir(t), sr = riseS(t);
    const onF = F.clone().addScaledVector(D, sr);
    const onTip = tipW.clone().addScaledVector(D, tipW.distanceTo(F) + sr);
    out.p.lerpVectors(onF, onTip, smooth((t - 26.6) / 2.4));
    out.p.y += -0.12 * (1 - ramp(t, 25.6, 25.75)); // pops out of the water at once, so the line is out of it too
    if (t > CUT_T) out.p.addScaledVector(D, cutWhip(t));
    out.visible = t < CUT_T + 1.5;
  }
  return out;
}
function smooth01lin(x) { x = clamp01(x); return x * (2 - x); } // fast out, slower in: a cast

// thin monofilament: main line points (world). Returns {main:[], stub:[]}
export function smallLine(t, reelW, tipW, flt, sw) {
  const res = { main: [], stub: null };
  const sag = (a, b, amt, n = 10) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n; const p = new THREE.Vector3().lerpVectors(a, b, s);
      p.y -= amt * 4 * s * (1 - s); pts.push(p);
    }
    return pts;
  };
  // (reel to tip the line runs through the guides, drawn with the rod)
  if (t < 3.6) {
    res.main.push(...sag(tipW, flt.p.clone().add(V(0, 0.03, 0)), t < 3.1 ? 0.25 : 0.05));
  } else if (t < 6.2) {
    res.main.push(tipW.clone(), flt.p.clone().add(V(0, 0.03, 0)));
  } else if (t < 7.3) {
    res.main.push(...sag(tipW, flt.p, 0.15 * smooth((t - 6.2) / 1.1)));
  } else if (t < 10.2) {
    res.main.push(...sag(tipW, flt.p.clone().add(V(0, 0.03, 0)), 0.35));
  } else if (t < 25.6) {
    const e = fightEntry(t);
    const slack = t < 17.5 ? 0.03 : 0.0;
    res.main.push(...sag(tipW, e, slack));
    if (t > 17.5) res.main.push(e.clone().add(V(0, -0.6, 0)));
  } else if (t < CUT_T) {
    const A = flt.p.clone();
    res.main.push(tipW.clone(), A.clone().add(V(0, 0.03, 0)), A.clone().addScaledVector(lineDir(t), LINE_FAR));
  } else {
    // cut: the free end whips out through the rod and away into the sky
    const tau = t - CUT_T;
    if (tau < 2.0) {
      const D = lineDir(t);
      const lower = tipW.clone().addScaledVector(D, cutWhip(t));
      lower.x += 0.4 * Math.sin(tau * 30) * Math.exp(-tau * 4);
      res.main.push(lower, lower.clone().addScaledVector(D, LINE_FAR));
    }
    res.stub = [reelW.clone(), reelW.clone().add(V(0.03, -0.12, 0.02)), reelW.clone().add(V(0.05, -0.2, 0.06))];
  }
  return res;
}

// ---------------------------------------------------------------- the colossal tackle (world)
// geometry facts filled in by main.js from the models: eye-to-bend distance, float centre-to-loops
const HOOK_HIT = 63.2, FLOAT_SET = 64.4;
// The moon casts it, and it comes in on a cast's arc. Far out the arc runs along the line's own direction, so from
// anywhere in the film it, and the line behind it, vanish into the moon at the lock point; close in it drops at
// ARC_S onto the sea beside the boat, so the hook goes in first. Heights y above a base point; h(y) is the distance
// toward the moon. bend 1 is the cast's curve, bend 0 the taut straight line.
const ARC_S = 72 * DEG, ARC_Y0 = 9;
function arcAt(t, bend = 1) {
  const D = lineDir(t);
  const hz = Math.hypot(D.x, D.z), tanE = D.y / hz;
  const dirH = V(D.x / hz, 0, D.z / hz);
  const K = (1 / tanE - 1 / Math.tan(ARC_S)) * ARC_Y0 * bend;
  const h = (y) => y / tanE - K * (1 - Math.exp(-y / ARC_Y0));
  const dh = (y) => 1 / tanE - (K / ARC_Y0) * Math.exp(-y / ARC_Y0);
  const at = (base, y) => base.clone().addScaledVector(dirH, h(y)).add(V(0, y, 0));
  const tangent = (y) => { const d = dh(y); return V(dirH.x * d, 1, dirH.z * d).normalize(); };
  // the height reached after s metres along the arc from its base
  const yAtS = (s) => {
    let y = 0, acc = 0; const dy = 0.25;
    while (y < 4000) { const g = Math.hypot(1, dh(y + dy / 2)) * dy; if (acc + g >= s) return y + dy * (s - acc) / g; acc += g; y += dy; }
    return y;
  };
  return { D, at, tangent, yAtS };
}
// arc distance of the hook's bend from where it will hit, while it comes in (it whistles in at about 30 m/s)
const hookArcS = (t) => { const tau = Math.max(0, HOOK_HIT - t); return 30 * tau + 3 * tau * tau; };
// height of the hook's bend after the hit: sinks, decelerating (Hermite from v = -14 m/s to rest at -7.5 m)
function hookSinkY(t) { return herm(0, -7.5, -14 * 1.9, 0, clamp01((t - HOOK_HIT) / 1.9)); }
function herm(p0, p1, m0, m1, s) {
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1;
}
const FLOAT_REST = V(H.x + 0.6, 0.85, H.z + 0.7);
// the float's height after the hook has stopped: it comes on down its arc to the surface and bobs
function floatCentreY(t, p0) {
  if (t < FLOAT_SET) return herm(p0, FLOAT_REST.y, -14 * (FLOAT_SET - HOOK_HIT), 0, clamp01((t - HOOK_HIT) / (FLOAT_SET - HOOK_HIT)));
  const tau = t - FLOAT_SET;
  return FLOAT_REST.y + 0.35 * Math.exp(-tau * 0.9) * Math.sin(tau * 2.4) + 0.05 * Math.sin(t * 0.9);
}
const qFromTo = (a, b) => new THREE.Quaternion().setFromUnitVectors(a, b);
// the line's curve: the cast's arc until the hook bites, straightening as it takes the boat's weight
// once the float has settled the line takes up its slack and hangs straight from the moon down to the sea (by 69.4)
const lineBend = (t) => 1 - smooth((t - 66.8) / 2.6);

// boatM: the boat's world matrix at t; returns transforms for hook and giant float, and the big line points
export function giantTackle(t, boatM) {
  const r = { visible: t >= 54 && t < 80, hook: { pos: V(), quat: new THREE.Quaternion() }, float: { pos: V(), quat: new THREE.Quaternion() }, line: [] };
  if (!r.visible) return r;
  const arc = arcAt(t, 1);
  const D = arc.D;
  const dHF = GIANT.eyeToBend + GIANT.gapDescent + GIANT.floatToBottom; // hook bend to float centre, along the arc
  const p0 = arc.yAtS(dHF);                                            // the float's height when the hook hits
  // --- hook
  const boatZ = V(0, 0, 1).transformDirection(boatM);
  const catchQuat = (() => { // shank along the line, hook plane square to the stub
    const y = D.clone();
    const z = boatZ.clone().addScaledVector(y, -boatZ.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  })();
  // bendBottom relative to the eye, in hook coordinates (filled from the model)
  const bendRel = GIANT.bendRel || V(-0.5, -GIANT.eyeToBend, 0);
  const eyeForBendAt = (bendW, q) => bendW.clone().sub(bendRel.clone().applyQuaternion(q));
  const spin = new THREE.Quaternion().setFromAxisAngle(UP, 0.4 + 0.25 * Math.sin(t * 0.31));
  if (t < 73.0) {
    let p, along;
    if (t < HOOK_HIT) { // coming in on the arc, shank first along it
      const y = arc.yAtS(hookArcS(t));
      p = arc.at(H, y); along = qFromTo(UP, arc.tangent(y)).multiply(spin);
    } else {           // in the sea: it sinks straight down under where it went in
      p = V(H.x, hookSinkY(t), H.z); along = qFromTo(UP, arc.tangent(0)).multiply(spin);
    }
    const hang = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * Math.sin(t * 0.7), 0.4 + 0.25 * Math.sin(t * 0.31), 0.04 * Math.sin(t * 0.9)));
    r.hook.quat.copy(along).slerp(hang, smooth((t - 63.2) / 0.8));
    if (t > 64.4) {
      const fy = floatCentreY(t, p0);
      const under = V(FLOAT_REST.x, fy - GIANT.floatToBottom - GIANT.gapDescent - GIANT.eyeToBend, FLOAT_REST.z);
      p.lerp(under, smooth((t - 64.4) / 1.5));
    }
    r.hook.pos.copy(eyeForBendAt(p, r.hook.quat));
  } else {
    const cp = GIANT.catchPose;
    const poseW = (M) => {
      if (!cp) { const stub = beamEndLocal().applyMatrix4(M); return { pos: eyeForBendAt(stub.add(V(0, -BOAT.beamSize * 0.5 - 0.06, 0)), catchQuat), quat: catchQuat.clone() }; }
      const m = new THREE.Matrix4().compose(cp.position, cp.quaternion, V(1, 1, 1)).premultiply(M);
      const pos = V(), quat = new THREE.Quaternion(); m.decompose(pos, quat, V()); return { pos, quat };
    };
    if (t < CATCH_T) {
      // rising from the dark, forward and outboard of the bow, straight up into the beam's end
      const at = poseW(boatMatrix(CATCH_T));
      const k = smooth((t - 73.0) / (CATCH_T - 73.0));
      const from = at.pos.clone().add(V(1.5, -5.2, 0.45));
      r.hook.pos.lerpVectors(from, at.pos, k);
      r.hook.pos.x += 0.35 * (1 - k) * Math.sin(t * 2.0);
      const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.6, 0.08));
      r.hook.quat.copy(q0).slerp(at.quat, smooth((t - 73.0) / 1.1));
    } else {
      const at = poseW(boatM);
      r.hook.pos.copy(at.pos); r.hook.quat.copy(at.quat);
    }
  }
  // --- float
  if (t < CATCH_T) {
    if (t < 63.75) {
      let y;
      if (t < HOOK_HIT) y = arc.yAtS(hookArcS(t) + dHF);        // trailing the hook on the arc
      else y = Math.max(floatCentreY(t, p0), 0);               // the hook has stopped; it comes on down to the surface
      r.float.pos.copy(arc.at(H, y));
      r.float.quat.copy(qFromTo(UP, arc.tangent(y)));
      if (t >= HOOK_HIT) r.float.pos.y = floatCentreY(t, p0);
    } else {
      const k = smooth((t - 63.75) / 1.6);
      const y0 = Math.max(floatCentreY(63.75, p0), 0);
      const from = arc.at(H, y0);
      r.float.pos.set(lerp(from.x, FLOAT_REST.x, k), floatCentreY(t, p0), lerp(from.z, FLOAT_REST.z, k));
      const wob = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06 * Math.sin(t * 0.8), 0.2, 0.05 * Math.sin(t * 1.1 + 1)));
      r.float.quat.copy(qFromTo(UP, arc.tangent(y0))).slerp(wob, smooth((t - 63.75) / 0.6));
    }
  } else {
    // the bible's order: the hook takes the bow under the water, THEN the line tightens and the float rises off the
    // sea, drawn into line between hook and pupil, as the bow starts up
    const taut = r.hook.pos.clone().addScaledVector(D, GIANT.gapTaut + GIANT.floatToBottom);
    const k = smooth((t - CATCH_T) / 1.1);
    const rest = V(FLOAT_REST.x, floatCentreY(CATCH_T, p0), FLOAT_REST.z);
    r.float.pos.lerpVectors(rest, taut, k);
    r.float.quat.copy(qFromTo(UP, D)).slerp(new THREE.Quaternion(), 1 - k);
  }
  // --- the immense line: float top -> along the arc -> into the moon; float bottom -> hook eye
  const top = V(0, GIANT.floatToTop, 0).applyQuaternion(r.float.quat).add(r.float.pos);
  const bot = V(0, -GIANT.floatToBottom, 0).applyQuaternion(r.float.quat).add(r.float.pos);
  const la = arcAt(t, lineBend(t));
  const yTop = Math.max(top.y, 0);
  const shift = top.clone().sub(la.at(H, yTop));
  const upper = [top];
  for (const dy of [0.6, 1.5, 3, 5, 8, 12, 17, 24, 33, 45, 62, 85, 120, 170, 240, 340]) upper.push(la.at(H, yTop + dy).add(shift));
  upper.push(upper[upper.length - 1].clone().addScaledVector(D, LINE_FAR));
  upper.reverse(); // sky first, as before
  const eye = r.hook.pos.clone();
  const slack = t > 64.4 && t < CATCH_T ? 1.2 * (1 - smooth((t - 73.4) / 1.2)) : 0.0;
  const lower = [];
  for (let i = 0; i <= 6; i++) {
    const s = i / 6; const p = new THREE.Vector3().lerpVectors(bot, eye, s);
    p.x += slack * 0.6 * Math.sin(s * Math.PI); p.z += slack * 0.4 * Math.sin(s * Math.PI);
    lower.push(p);
  }
  r.line = { upper, lower };
  return r;
}

// ---------------------------------------------------------------- water in the air (particles)
// Every droplet is a closed-form path from a seeded table, so frames do not depend on each other.
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const G = 9.81;
function burst(seed, n, t0, at, o) {
  const R = rng(seed), list = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * (o.r || 0.1);
    const up = lerp(o.up[0], o.up[1], Math.pow(R(), o.upPow || 1));
    const out = lerp(o.out[0], o.out[1], R());
    list.push({ t0: t0 + R() * (o.spread || 0.05), p: V(at.x + Math.cos(a) * rr, 0.02, at.z + Math.sin(a) * rr), v: V(Math.cos(a) * out, up, Math.sin(a) * out), size: lerp(o.size[0], o.size[1], Math.pow(R(), 2)), b: lerp(0.5, 1, R()) });
  }
  return list;
}
const BURSTS = [
  ...burst(11, 70, 7.3, F, { up: [0.4, 1.6], out: [0.1, 0.7], size: [0.006, 0.016], r: 0.03 }),
  ...burst(12, 40, 10.22, F, { up: [0.3, 1.2], out: [0.1, 0.5], size: [0.006, 0.014], r: 0.03 }),
  ...burst(13, 140, 13.5, V(F.x + 0.4, 0, F.z - 0.3), { up: [0.6, 2.8], out: [0.2, 1.2], size: [0.006, 0.02], r: 0.15 }),
  ...burst(14, 140, 15.2, V(F.x - 0.3, 0, F.z + 0.4), { up: [0.6, 2.8], out: [0.2, 1.2], size: [0.006, 0.02], r: 0.15 }),
  // the colossal hook hits: a column and a crown
  ...burst(21, 3200, 63.2, H, { up: [2, 13], upPow: 2.2, out: [0.2, 2.6], size: [0.03, 0.2], r: 0.9, spread: 0.3 }),
  ...burst(22, 1800, 63.25, H, { up: [1.5, 5.5], out: [3, 7.5], size: [0.03, 0.14], r: 1.4, spread: 0.2 }),
  ...burst(24, 380, 63.22, H, { up: [1.0, 7.5], upPow: 1.5, out: [0.3, 2.2], size: [0.5, 1.5], r: 1.0, spread: 0.4 }),
  // the float lands
  ...burst(23, 1800, 63.9, FLOAT_REST, { up: [1, 6], upPow: 1.8, out: [2, 6], size: [0.03, 0.14], r: 1.7, spread: 0.3 }),
  ...burst(25, 220, 63.92, FLOAT_REST, { up: [0.8, 4], out: [1, 3.5], size: [0.5, 1.3], r: 1.8, spread: 0.3 }),
];
// droplets lifting off the still sea toward the moon (34-40), falling back after the cut (44.2-47.5)
const RISERS = (() => {
  const R = rng(31), list = [];
  for (let i = 0; i < 2600; i++) {
    const a = R() * Math.PI * 2, rr = 2.5 + Math.pow(R(), 1.6) * 34;
    list.push({ p: V(Math.cos(a) * rr + 1.0, 0, Math.sin(a) * rr + 1.5), t0: lerp(34.3, 40.0, Math.pow(R(), 0.8)), v: lerp(0.25, 1.6, R()), acc: lerp(0.05, 0.5, R()), size: lerp(0.008, 0.05, Math.pow(R(), 3)), drop: R() * 0.5, b: lerp(0.4, 1, R()) });
  }
  return list;
})();
// water pouring off the hull as it is lifted (76.2-79.6), emitted along the gunwales and the keel
const POURS = (() => {
  const R = rng(41), list = [];
  for (let i = 0; i < 1800; i++) {
    const x = lerp(-2.0, 1.4, R()), side = R() < 0.5 ? -1 : 1, kind = R();
    const y = kind < 0.6 ? BOAT.keel(x) * 0.8 : BOAT.sheer(x);
    const z = kind < 0.6 ? side * 0.15 * R() : side * BOAT.halfBeam(x);
    list.push({ local: V(x, y, z), te: lerp(76.2, 79.6, Math.pow(R(), 0.7)), size: lerp(0.02, 0.09, Math.pow(R(), 2)), v: V((R() - 0.5) * 0.8, -R() * 1.5, (R() - 0.5) * 0.8), b: lerp(0.5, 1, R()) });
  }
  return list;
})();
const DRIPS = (() => {
  const R = rng(51), list = [];
  for (let i = 0; i < 90; i++) list.push({ te: lerp(25.75, 26.9, Math.pow(R(), 1.4)), dx: (R() - 0.5) * 0.02, dz: (R() - 0.5) * 0.02, size: lerp(0.003, 0.008, R()), b: lerp(0.6, 1, R()) });
  return list;
})();
// the hook breaking the surface under the beam's end (74.4): made on first use, once the beam's place is known
let CATCH_SPLASH = null;
const catchSplash = () => CATCH_SPLASH || (CATCH_SPLASH = [
  ...burst(26, 520, 74.38, V(pivotW().x + 0.2, 0, pivotW().z + 0.15), { up: [1.2, 4.5], upPow: 1.6, out: [0.2, 1.6], size: [0.012, 0.06], r: 0.35, spread: 0.12 }),
  ...burst(27, 60, 74.40, V(pivotW().x + 0.2, 0, pivotW().z + 0.15), { up: [0.8, 3.0], out: [0.2, 1.0], size: [0.04, 0.1], r: 0.3, spread: 0.15 }),
]);
export const MAX_PARTICLES = BURSTS.length + RISERS.length + POURS.length + DRIPS.length + 580;

// fills arrays (positions xyz, size, brightness); returns the count
export function particles(t, pos, size, bright) {
  let n = 0;
  const put = (x, y, z, s, b) => { pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; size[n] = s; bright[n] = b; n++; };
  for (const d of (t > 74.3 && t < 77 ? BURSTS.concat(catchSplash()) : BURSTS)) {
    const tau = t - d.t0; if (tau < 0 || tau > 4) continue;
    const y = d.p.y + d.v.y * tau - 0.5 * G * tau * tau;
    if (y < -0.02) continue;
    put(d.p.x + d.v.x * tau, y, d.p.z + d.v.z * tau, d.size, d.b);
  }
  if (t > 34.3 && t < 48.5) {
    for (const d of RISERS) {
      const tr = Math.min(t, 44.2) - d.t0; if (tr < 0) continue;
      let y = d.v * tr + 0.5 * d.acc * tr * tr;
      let x = d.p.x + MOON_H.x * y * 0.25, z = d.p.z + MOON_H.z * y * 0.25; // drawn toward the moon
      if (t > 44.2) { const tf = Math.max(0, t - 44.2 - d.drop); y -= 0.5 * G * tf * tf; }
      if (y < 0) continue;
      put(x, y, z, d.size * (t > 44.2 ? 1.4 : 1), d.b);
    }
  }
  if (t > 25.7 && t < 30) {
    for (const d of DRIPS) {
      const tau = t - d.te; if (tau < 0) continue;
      const p0 = F.clone().addScaledVector(lineDir(d.te), riseS(d.te)); p0.y += -0.35 + 0.35 * ramp(d.te, 25.6, 25.95) - 0.032;
      const y = p0.y - 0.5 * G * tau * tau; if (y < 0) continue;
      put(p0.x + d.dx, y, p0.z + d.dz, d.size, d.b);
    }
  }
  if (t > 76.2 && t < 80) {
    for (const d of POURS) {
      const tau = t - d.te; if (tau < 0) continue;
      const M = boatMatrix(d.te);
      const p0 = d.local.clone().applyMatrix4(M);
      // the boat's own velocity at emission
      const p1 = d.local.clone().applyMatrix4(boatMatrix(d.te + 0.05));
      const vb = p1.sub(p0).multiplyScalar(20);
      const y = p0.y + (vb.y + d.v.y) * tau - 0.5 * G * tau * tau;
      if (y < 0) continue;
      put(p0.x + (vb.x + d.v.x) * tau, y, p0.z + (vb.z + d.v.z) * tau, d.size, d.b);
    }
  }
  return n;
}

// churned water on the sea surface: [x, z, radius, amount]
export function churn(t) {
  const c = [[7.3, F, 0.25, 0.6, 1.2], [10.2, F, 0.3, 0.8, 1.4], [13.5, F, 0.6, 0.8, 1.6], [15.2, F, 0.6, 0.8, 1.6], [44.8, V(1, 0, 1.5), 30, 0.7, 4.0], [63.2, H, 6.0, 1.0, 4.5], [63.9, FLOAT_REST, 5.0, 0.9, 4.0], [76.0, V(0.5, 0, 0.5), 4.0, 0.8, 3.5]];
  let best = [0, 0, 1, 0];
  for (const [t0, p, r, a, life] of c) {
    const k = t < t0 ? 0 : Math.exp(-(t - t0) / (life * 0.45)) * (t - t0 < life * 1.5 ? 1 : 0) * smooth((t - t0) / 0.15);
    const amt = a * k;
    if (amt > best[3]) best = [p.x, p.z, r * (1 + 0.6 * clamp01((t - t0) / life)), amt];
  }
  return best;
}
export { FLOAT_REST };
