// The cut: every shot of the author's timed shot map, with its camera as a function of film time.
// Lenses are Zeiss Master Primes on a Super 35 16:9 gate (24.9 x 14.0 mm): vertical FOV = 2 atan(7 / f).
import * as THREE from 'three';
import { MOON_DIR, F, H, LINE_DIR, waveH, moundH, MOUND_R, kf, ramp, smooth, lerp } from './timeline.js';
import { boatMatrix, liftDistance, FLOAT_REST, beamEndLocal } from './world.js';

const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mmToVfov = (mm) => 2 * Math.atan(7.0 / mm) / DEG;
const MOON_H = V(MOON_DIR.x, 0, MOON_DIR.z).normalize();
// a direction from azimuth (0 = +X, +90 = +Z) and elevation, degrees
const dirAE = (az, el) => V(Math.cos(el * DEG) * Math.cos(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.sin(az * DEG));
// slow, small, seeded operator drift
function drift(t, amp, seed) {
  return V(amp * (Math.sin(t * 0.73 + seed) + 0.5 * Math.sin(t * 1.91 + seed * 2.3)),
    amp * 0.7 * (Math.sin(t * 0.61 + seed * 1.7) + 0.4 * Math.sin(t * 2.37 + seed)),
    amp * (Math.sin(t * 0.83 + seed * 0.4) + 0.5 * Math.sin(t * 1.53 + seed * 3.1)));
}
// a camera on the water rides the swell a little
// a camera on the water: k of the swell, and all of the hill of water if it stands on it
const ride = (p, t, sw, k = 0.6) => { const m = moundH(t) * Math.exp(-(p.x * p.x + p.z * p.z) / (MOUND_R * MOUND_R)); p.y += k * (waveH(p.x, p.z, t, sw) - m) + m; return p; };
const look = (pos, target, mm, extra = {}) => ({ pos, target, vfov: typeof mm === 'number' ? mmToVfov(mm) : mm.vfov, ...extra });

// ---------------------------------------------------------------- cameras
const E01 = (c) => {
  const p = ride(V(-16.9, 1.5, 14.1), c.t, c.st.swell, 0.55);
  const d = dirAE(-28.85, 4.2 + 0.15 * Math.sin(c.t * 0.5));
  return look(p, p.clone().add(d.multiplyScalar(20)), 32);
};
const bucket = (c) => {
  // port bow quarter, high: clear of his knees and the rail, the moon behind the lens
  const p = c.toW(V(2.04, 1.70, -1.16)).add(drift(c.t, 0.006, 1)); // from the bow, 28 deg down, the moon over the lens
  return look(p, c.toW(V(-1.05, 0.02, -0.33)), 100, { fill: 3.5, exposure: 1.7 });
};
const bareHook = (c) => {
  const h = c.smallHook.clone();
  const p = h.clone().addScaledVector(MOON_H, -0.75).add(V(0, 0.06, 0)).add(drift(c.t, 0.004, 2));
  return look(p, h.clone().add(V(0, 0.03, 0)), 100);
};
const faceFrontRight = (dist, mm, seed) => (c) => {
  const p = c.head.clone().add(V(0.86, 0.02, 0.5).normalize().multiplyScalar(dist)).add(drift(c.t, 0.006, seed));
  return look(p, c.head.clone().add(V(0, -0.02, 0)), mm);
};
// his profile, bowed over the line, while the shadow crosses; as he tips his head back the camera cranes up so his face stays in it
const face14 = (dist, mm, seed) => (c) => {
  const k = smooth((c.t - 57.1) / 1.3);
  const dir = V(0.25, 0.05, 1.0).normalize().lerp(V(0.7, 1.5, 0.45).normalize(), k).normalize(); // starts on his profile, bowed over the line
  const p = c.head.clone().add(dir.multiplyScalar(dist)).add(drift(c.t, 0.006, seed));
  return look(p, c.head.clone().add(V(0, 0.02 * k - 0.02 * (1 - k), 0)), mm);
};
const castMS = (c) => {
  const p = ride(V(1.25, 1.3, -2.9), c.t, c.st.swell, 0.5).add(drift(c.t, 0.01, 3));
  return look(p, c.toW(V(-1.4, 0.72, 0.1)), 40);
};
const waterLevel = (c) => {
  const p = ride(F.clone().addScaledVector(MOON_H, -4.0).add(V(0, 0.24, 0)), c.t, c.st.swell, 0.9);
  return look(p, p.clone().add(dirAE(-20, 3).multiplyScalar(10)), 27);
};
const floatMacro = (c) => {
  // side-lit: the moon off frame left, so the emerald reads
  const p = ride(F.clone().addScaledVector(dirAE(70, 0), -1.4).add(V(0, 0.07, 0)), c.t, c.st.swell, 0.9);
  const tg = F.clone(); tg.y = waveH(F.x, F.z, c.t, c.st.swell) * 0.7 + 0.015;
  return look(p, tg, 100, { exposure: 1.6, fill: 2.2, bounce: 1.0 });
};
const struggle = (c) => {
  // from the port side, far enough back to hold him braced in profile AND the line going into the water
  const p = ride(V(-0.6, 1.4, -6.5), c.t, c.st.swell, 0.5).add(drift(c.t, 0.02, 5));
  return look(p, ride(V(-0.35, 1.31, 2.0), c.t, c.st.swell, 0.3), 40);
};
const reelCU = (c) => {
  const p = c.reelW.clone().add(V(0.5, 0.36, 0.62).normalize().multiplyScalar(0.92)).add(drift(c.t, 0.004, 6));
  return look(p, c.reelW.clone(), 100, { exposure: 1.8, fill: 3, bounce: 1.2 });
};
const overhead = () => look(V(1.4, 18, 3.0), V(1.4, 0, 3.0001), 32, { up: V(0.91, 0, -0.42) });
const lowTilt = (c) => {
  // low at the water, the moon path behind the float: it lifts out of the silver as a silhouette,
  // the camera tilts after it, ending nearly along the line as the float shrinks into the sky
  const p = ride(F.clone().addScaledVector(MOON_H, -1.8).add(V(0, 0.16, 0)), c.t, c.st.swell, 0.8);
  const lag = c.riseAt(Math.max(25.6, c.t - 0.12));
  const tg = F.clone().addScaledVector(LINE_DIR, lag); tg.y = Math.max(tg.y - 0.22 + 0.22 * ramp(c.t - 0.12, 25.6, 25.9), 0.03);
  const d = tg.clone().sub(p); const hz = Math.hypot(d.x, d.z);
  // follow until the moon would leave the bottom of frame, then a slow creep: the float flies out of the top
  const el = THREE.MathUtils.clamp(Math.atan2(d.y, hz), 2 * DEG, (22 + 6 * ramp(c.t, 27.8, 30)) * DEG);
  const aim = p.clone().add(V(d.x / hz * Math.cos(el), Math.sin(el), d.z / hz * Math.cos(el)).multiplyScalar(5));
  return look(p, aim, 27);
};
const wsNear = (c) => {
  const p = ride(V(-10.5, 1.4, 8.9), c.t, c.st.swell, 0.4);
  return look(p, p.clone().add(dirAE(-30, 7).multiplyScalar(20)), 32);
};
const ewsPull = (c) => {
  const p = V(-28, 0.75, 20);
  return look(p, p.clone().add(dirAE(-28, lerp(8, 10.5, smooth((c.t - 34) / 6))).multiplyScalar(30)), 25);
};
const braceMS = (c) => {
  const p = ride(V(0.65, 1.32, -2.35), c.t, c.st.swell, 0.5).add(drift(c.t, 0.015, 8));
  return look(p, c.toW(V(-1.4, 0.82, -0.05)), 40);
};
const cutCU = (c) => {
  // the blade on the line: from the starboard bow side, his dark body behind it
  const tg = c.toW(V(-1.19, 0.46, 0.03)); // between the reel and the blade on the line (boat frame), locked off
  const p = tg.clone().add(V(0.55, 0.28, 0.8).normalize().multiplyScalar(1.9)).add(drift(c.t, 0.003, 9));
  return look(p, tg, 100, { exposure: 1.6, fill: 2.2, bounce: 1.0 });
};
const fallenMS = (c) => {
  const p = ride(V(1.7, 1.45, -0.75), c.t, c.st.swell, 0.4).add(drift(c.t, 0.02, 10));
  return look(p, c.toW(V(-1.65, 0.38, 0.0)), 40);
};
const wsFall = (c) => {
  const p = ride(V(-12, 1.5, 10), c.t, c.st.swell, 0.4);
  return look(p, p.clone().add(dirAE(-30, 6).multiplyScalar(20)), 32);
};
// the moon, framed on its fold / eye. Disc coordinates: +x along rr, +y along uu (glsl.js skyColor)
const RR = new THREE.Vector3().crossVectors(MOON_DIR, V(0, 1, 0)).normalize();
const UU = new THREE.Vector3().crossVectors(RR, MOON_DIR).normalize();
const moonFrame = (c, qy, vfovDeg) => {
  const r = c.st.moonRadDeg * DEG;
  const d = MOON_DIR.clone().addScaledVector(UU, qy * Math.sin(r)).normalize();
  const p = V(0, 1.2, 0);
  return { pos: p, target: p.clone().add(d.multiplyScalar(100)), vfov: vfovDeg, up: UU.clone(), moonExp: 0.42, bloom: 0.12 };
};
// the whole moon in frame: the seam runs across its middle, and the eye can be seen rolling under the skin
const moonFold = (c) => ({ ...moonFrame(c, 0.0, 2.3 * 1.58), moonExp: 0.33 });
const reliefMS = (c) => {
  const p = ride(V(0.5, 1.05, -2.25), c.t, c.st.swell, 0.5).add(drift(c.t, 0.012, 12));
  const tg = c.head.clone().lerp(c.toW(V(-1.5, 0.45, 0)), 0.45);
  return look(p, tg, 50);
};
const povUp = (c) => {
  const p = c.head.clone().add(V(0.05, 0.05, 0)).add(drift(c.t, 0.01, 15));
  const aim = c.aimTackle(c.t - 0.25);
  // never quite vertical
  const d = aim.clone().sub(p); const hz = Math.hypot(d.x, d.z); const minH = d.y * Math.tan(4 * DEG);
  if (hz < minH) { const s = minH / Math.max(hz, 1e-4); d.x *= s; d.z *= s; if (hz < 1e-3) d.x = minH; }
  return look(p, p.clone().add(d), 32, { bounce: 3, exposure: 2.4 });
};
const wsHit = (c) => {
  const p = ride(V(-19, 2.5, 18), c.t, c.st.swell, 0.4);
  return look(p, V(2.4, 4.5, 1.6), 32);
};
const lineTilt = (c) => {
  const p = c.toW(V(-2.75, 0.6, -0.95));
  const k = smooth((c.t - 68.75) / 1.25);
  const base = FLOAT_REST.clone().add(V(0, 0.3, 0));
  const up = FLOAT_REST.clone().add(V(0, 3.3, 0)).addScaledVector(LINE_DIR, 1.5); // ends with the float's top low in frame and the line going on up
  return look(p, base.lerp(up, k), 27, { exposure: 1.5, bounce: 1.5 });
};
// the whole moon fills the frame as the lids peel back; then a slow push toward the pupil as it fixes on him
const moonEye = (c) => {
  const k = smooth((c.t - 70.6) / 1.4);
  return { ...moonFrame(c, lerp(0.0, -0.07, k), c.st.moonRadDeg * lerp(2.3, 1.3, k)), moonExp: 0.33 };
};
const wsEye = (c) => {
  const p = ride(V(-16, 1.6, 17), c.t, c.st.swell, 0.4);
  return look(p, p.clone().add(dirAE(-28, 8).multiplyScalar(20)), 32, { moonExp: 0.62, bloom: 0.2 });
};
const underwater = (c) => {
  // below the starboard bow, looking forward and up: the hull dark against Snell's window, the hook rising
  const stub = beamEndLocal().applyMatrix4(boatMatrix(74.6));
  // steep enough (about 50 deg up) that Snell's window and the moon in it sit behind the hull and the hook
  const p = stub.clone().add(V(-1.8, -3.55, 1.35)).add(drift(c.t, 0.02, 19));
  const tg = stub.clone().add(V(0.2, -0.3, -0.15));
  return look(p, tg, 32);
};
const ewsLift = (c) => {
  const piv = beamEndLocal().applyMatrix4(boatMatrix(74.6));
  const p = piv.clone().addScaledVector(MOON_H, -60); p.y = 1.5;
  // locked off on the moon: the boat rises out of the water, crosses the moon's face and leaves the top of frame
  const el = 11 + 1.2 * ramp(c.t, 76, 80);
  const az = Math.atan2(piv.z - p.z, piv.x - p.x) / DEG;
  return look(p, p.clone().add(dirAE(az, el).multiplyScalar(30)), 25, { moonExp: 0.62, bloom: 0.2 });
};
const black = (c) => ({ ...E01(c), black: true });

// ---------------------------------------------------------------- the cut list
export const CUTS = [
  { shot: '01', t0: 0, t1: 3, frame: 'WS', lens: '32 mm, eye level', action: 'Ocean, the boat, an ordinary moon', cam: E01 },
  { shot: '02', t0: 3, t1: 3.8, frame: 'CU', lens: '100 mm insert', action: 'The empty bucket', cam: bucket },
  { shot: '02', t0: 3.8, t1: 4.4, frame: 'CU', lens: '100 mm insert', action: 'The bare hook', cam: bareHook },
  { shot: '02', t0: 4.4, t1: 5, frame: 'CU', lens: '75 mm', action: 'Tired eyes', cam: faceFrontRight(0.95, 75, 4) },
  { shot: '03', t0: 5, t1: 6.9, frame: 'MS', lens: '40 mm', action: 'The last cast', cam: castMS },
  { shot: '03', t0: 6.9, t1: 8, frame: 'LOW', lens: '27 mm, water level', action: 'The small float lands in the moon path', cam: waterLevel },
  { shot: '04', t0: 8, t1: 10.4, frame: 'CU', lens: '100 mm macro', action: 'The float twitches twice and goes under', cam: floatMacro },
  { shot: '04', t0: 10.4, t1: 12, frame: 'CU', lens: '75 mm', action: 'Excitement', cam: faceFrontRight(1.25, 75, 7) },
  { shot: '05', t0: 12, t1: 17, frame: 'MS', lens: '40 mm side profile', action: 'The struggle; the line pulls down', cam: struggle },
  { shot: '06', t0: 17, t1: 20, frame: 'CU', lens: '100 mm', action: 'The reel stops; the line locks', cam: reelCU },
  { shot: '07', t0: 20, t1: 25, frame: 'TOP', lens: '32 mm overhead, locked', action: 'The reflection slides sideways on its own', cam: overhead },
  { shot: '08', t0: 25, t1: 30, frame: 'LOW', lens: '27 mm, tilting up', action: 'The line and the float rise into the sky', cam: lowTilt },
  { shot: '09', t0: 30, t1: 34, frame: 'WS', lens: '32 mm', action: 'The moon is closer; the rod bends upward', cam: wsNear },
  { shot: '10', t0: 34, t1: 40, frame: 'EWS', lens: '25 mm, low and far', action: 'Water rises; clouds draw in; he is pulled up', cam: ewsPull },
  { shot: '11', t0: 40, t1: 43.4, frame: 'MS', lens: '40 mm', action: 'He slips, braces, draws the knife', cam: braceMS },
  { shot: '11', t0: 43.4, t1: 44.05, frame: 'CU', lens: '100 mm insert', action: 'The cut', cam: cutCU },
  { shot: '11', t0: 44.05, t1: 46, frame: 'MS', lens: '40 mm', action: 'Thrown back; the float is lost', cam: fallenMS },
  { shot: '12', t0: 46, t1: 47.2, frame: 'WS', lens: '32 mm', action: 'The water falls back', cam: wsFall },
  { shot: '12', t0: 47.2, t1: 48.2, frame: 'ECU', lens: 'moon insert', action: 'Something moves under the moon\'s skin', cam: moonFold },
  { shot: '12', t0: 48.2, t1: 49, frame: 'WS', lens: '32 mm', action: 'The moon recedes', cam: wsFall },
  { shot: '13', t0: 49, t1: 55, frame: 'MS', lens: '50 mm', action: 'False relief; breathing', cam: reliefMS },
  { shot: '14', t0: 55, t1: 59, frame: 'CU', lens: '75 mm', action: 'A shadow crosses his face; he looks up', cam: face14(1.15, 75, 14) },
  { shot: '15', t0: 59, t1: 63, frame: 'POV', lens: '32 mm, up from the boat', action: 'The immense line and the giant float come down', cam: povUp },
  { shot: '16', t0: 63, t1: 66, frame: 'WS', lens: '32 mm', action: 'The hook hits the water; the float settles', cam: wsHit },
  { shot: '17', t0: 66, t1: 68.2, frame: 'CU', lens: '75 mm', action: 'Recognition', cam: faceFrontRight(1.1, 75, 17) },
  { shot: '17', t0: 68.2, t1: 70, frame: 'LOW', lens: '27 mm, tilting up', action: 'Up the immense line; he reaches for the oar', cam: lineTilt },
  { shot: '18', t0: 70, t1: 72, frame: 'ECU', lens: '100 mm macro', action: "The moon's skin peels back: the whole moon is an eye", cam: moonEye },
  { shot: '18', t0: 72, t1: 73, frame: 'WS', lens: '32 mm', action: 'The eye over the boat', cam: wsEye },
  { shot: '19', t0: 73, t1: 76, frame: 'UW', lens: '32 mm, under the surface', action: 'The hook catches the bow crossbeam', cam: underwater },
  { shot: '20', t0: 76, t1: 80, frame: 'EWS', lens: '25 mm, extreme wide', action: 'Float and boat rise and vanish into the sky', cam: ewsLift },
  { shot: '21', t0: 80, t1: 85, frame: 'EWS', lens: '32 mm (shot 01 exactly)', action: 'The empty ocean; silence', cam: E01 },
  { shot: '22', t0: 85, t1: 88, frame: 'TITLE', lens: '-', action: 'Black; the title; silence', cam: black },
];
export function cutAt(t) {
  for (const c of CUTS) if (t >= c.t0 && t < c.t1) return c;
  return CUTS[CUTS.length - 1];
}
