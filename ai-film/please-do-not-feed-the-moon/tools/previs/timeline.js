// The film's world over its 88 seconds: one clock, everything a function of t.
// Shot times follow the author's timed shot map (PDF page 8).
import * as THREE from 'three';

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
// keyframes [[t, value], ...], eased between keys; values may be numbers or arrays
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) {
      const k = smooth((t - t0) / (t1 - t0));
      if (Array.isArray(v0)) return v0.map((x, j) => lerp(x, v1[j], k));
      return lerp(v0, v1, k);
    }
  }
  return keys[keys.length - 1][1];
}

const DEG = Math.PI / 180;
// The moon: low, ahead of the bow and a little to port, always on that bearing (the bible's "consistent horizon axis",
// PDF p.6). When it is far (the opening, the false relief, the empty ocean) it sits 10 degrees up with a 1.05 degree
// radius. In the two encounters it comes toward the boat: it swells, and its centre climbs just enough that its lower
// limb stays above the horizon (p.6 frames 02 and 03: enlarged, then colossal with its rim on the sea).
export const MOON_EL = 10 * DEG, MOON_AZ = -20 * DEG;
export function moonDirAt(elDeg, out = new THREE.Vector3()) {
  const e = elDeg * DEG;
  return out.set(Math.cos(e) * Math.cos(MOON_AZ), Math.sin(e), Math.cos(e) * Math.sin(MOON_AZ)).normalize();
}
export const MOON_DIR = moonDirAt(10);          // the far moon
export const moonElDeg = (radDeg) => 10 + 0.55 * (radDeg - 1.05);
// horizontal unit vectors: toward the moon's bearing, and to its right as seen from the boat (disc +x)
export const MOON_H = new THREE.Vector3(Math.cos(MOON_AZ), 0, Math.sin(MOON_AZ));
export const MOON_RR = new THREE.Vector3().crossVectors(MOON_DIR, new THREE.Vector3(0, 1, 0)).normalize();
// Where every line enters the moon, in disc coordinates: just under the seam at its middle, the spot the pupil
// rolls to when it locks on him (timeline eyeState, gaze [0, -0.07]). Before the eye opens, the line goes into the fold.
export const LOCK_Q = [0.0, -0.07];
// world direction to the lock point for a moon of this radius (degrees)
export function lineDirFor(radDeg, out = new THREE.Vector3()) {
  const d = moonDirAt(moonElDeg(radDeg), out);
  const uu = new THREE.Vector3().crossVectors(MOON_RR, d).normalize();
  const s = Math.sin(radDeg * DEG);
  return d.addScaledVector(MOON_RR, LOCK_Q[0] * s).addScaledVector(uu, LOCK_Q[1] * s).normalize();
}
// Where the small float lands: off the starboard bow, inside the moon's reflection as the master sees it.
export const F = new THREE.Vector3(2.8, 0, 6.0);
// The far moon's line direction (kept for code that wants a constant); the film uses lineDir(t).
export const LINE_DIR = lineDirFor(1.05);
// Where the colossal hook hits the sea: beside the boat, off the starboard bow.
export const H = new THREE.Vector3(3.6, 0, 2.8);

// Swell: four long, low components (deep-water dispersion). Same numbers in the sea shader.
const g = 9.81;
export const WAVES = [
  { dir: [0.92, 0.39], L: 44, A: 0.20, ph: 0.0 },
  { dir: [0.70, -0.71], L: 27, A: 0.11, ph: 1.7 },
  { dir: [0.99, 0.12], L: 15, A: 0.05, ph: 4.1 },
  { dir: [0.35, 0.94], L: 8.5, A: 0.025, ph: 2.3 },
].map((w) => {
  const n = Math.hypot(w.dir[0], w.dir[1]);
  const k = (2 * Math.PI) / w.L;
  return { dx: w.dir[0] / n, dz: w.dir[1] / n, k, A: w.A, om: Math.sqrt(g * k), ph: w.ph };
});
// shots 10-12: the pull raises a hill of water under the boat; after the cut it collapses, overshoots, settles
export const MOUND_R = 7.5;
// the sea heaves toward the moon under the boat, a long swell no higher than the boat (the bible's locked rule: the
// line pulls the man, not the boat; the hull stays on the sea); when the line is cut it holds a moment, then falls
// back in the wide of shot 12
export function moundH(t) { return kf(t, [[34.3, 0], [39.6, 0.62], [43.9, 0.75], [45.9, 0.66], [46.6, 0.05], [47.0, -0.22], [47.6, 0.06], [48.4, 0]]); }
export function waveH(x, z, t, swell) {
  let h = 0;
  for (const w of WAVES) h += w.A * Math.sin((w.dx * x + w.dz * z) * w.k - w.om * t + w.ph);
  const m = moundH(t);
  return h * swell + (m !== 0 ? m * Math.exp(-(x * x + z * z) / (MOUND_R * MOUND_R)) : 0);
}
export function waveGrad(x, z, t, swell) {
  let gx = 0, gz = 0;
  for (const w of WAVES) {
    const c = w.A * w.k * Math.cos((w.dx * x + w.dz * z) * w.k - w.om * t + w.ph);
    gx += c * w.dx; gz += c * w.dz;
  }
  const m = moundH(t), e = m * Math.exp(-(x * x + z * z) / (MOUND_R * MOUND_R)) * -2 / (MOUND_R * MOUND_R);
  return [gx * swell + e * x, gz * swell + e * z];
}

// The moon is the eye (the author, 13 December: "the entire moon should be an eyeball"; a cosmic horror).
// gaze: where it looks, in disc axes (the gaze direction is normalize(x, y, 1); 0, 0 is straight at him).
// eye: the lids of lunar crust, 0 shut .. 1 peeled back to the limb. pupil: radius as a fraction of the iris.
const hashT = (k, s) => { const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
function microSaccades(t, amp) {
  // a living eye never holds still: small jumps every ~0.55 s, each made in 0.07 s
  const T = 0.55, i = Math.floor(t / T), k = smooth((t - i * T) / 0.07);
  return [amp * lerp(hashT(i - 1, 1), hashT(i, 1), k), amp * lerp(hashT(i - 1, 2), hashT(i, 2), k)];
}
// shot 12: the eye rolling under the closed skin, in jerks, like a sleeper's under the lid
const REM = [[46.6, [-0.58, -0.03]], [47.12, [-0.58, -0.03]], [47.2, [-0.14, -0.06]], [47.52, [-0.12, -0.05]], [47.6, [0.36, -0.01]],
  [47.88, [0.38, -0.02]], [47.95, [0.04, -0.06]], [48.12, [0.02, -0.05]], [48.2, [0.52, -0.02]], [48.6, [0.54, -0.03]]];
export function eyeState(t) {
  if (t >= 80) return { eye: 0, gaze: [0, 0], pupil: 0.5 };
  if (t < 69) return { eye: 0, gaze: kf(t, REM), pupil: 0.5 };
  // the lids peel back in jerks
  const eye = kf(t, [[70.15, 0], [70.4, 0.10], [70.55, 0.09], [70.85, 0.34], [71.0, 0.32], [71.5, 0.92], [71.75, 1]]);
  // it wakes looking away, up and to the side; then it finds him: one fast turn, the pupil snaps small,
  // and it holds on him, the pupil slowly widening; when the boat is lifted it rolls up to watch it come
  // (a little to the side, so the boat never hangs over the pupil like a keyhole)
  let gaze = kf(t, [[70.15, [0.78, 0.50]], [71.25, [0.70, 0.44]], [71.42, [0.0, -0.07]], [76.3, [0.0, -0.07]], [77.0, [0.30, 0.02]], [79.5, [0.28, 0.26]]]);
  if (t > 71.42) { const j = microSaccades(t, 0.016); gaze = [gaze[0] + j[0], gaze[1] + j[1]]; }
  let pupil = kf(t, [[70.15, 0.30], [71.36, 0.30], [71.62, 0.17], [72.2, 0.19], [76.3, 0.27], [79.5, 0.42]]);
  pupil *= 1 + 0.05 * Math.sin(t * 2.3) * clamp01((t - 71.7) * 2);   // the slow tremor of a pupil
  return { eye, gaze, pupil };
}

// The moon's angular radius (degrees): far, then coming toward him twice.
export function moonRadAt(t) {
  return kf(t, [[0, 1.05], [27, 1.05], [30, 4.4], [40, 5.6], [44.3, 5.8], [48.4, 1.05],
    [55.4, 1.05], [59, 2.4], [63.2, 5.2], [66, 7.0], [69, 9.0], [72, 13.0], [76, 14.8], [79.99, 15.8], [80, 1.05]]);
}
// Where the lines point at film time t: into the moon at the lock point.
export function lineDir(t, out = new THREE.Vector3()) { return lineDirFor(moonRadAt(t), out); }
export function moonDir(t, out = new THREE.Vector3()) { return moonDirAt(moonElDeg(moonRadAt(t)), out); }

// Everything that is not a camera.
export function worldState(t) {
  const s = {};
  // the sea: a low swell; unnaturally still from 20 s to the cut; normal again in Act III
  s.swell = kf(t, [[0, 1], [19.2, 1], [21.5, 0.05], [44.6, 0.05], [46.5, 0.9], [49, 0.75], [79.99, 0.75], [80, 1]]);
  s.ripple = kf(t, [[0, 1], [18.8, 1], [20.5, 0.04], [44.6, 0.04], [46, 0.5], [55, 0.45], [79.99, 0.45], [80, 1]]);
  // the moon: size (angular radius, degrees), light, fold, eye
  // it comes toward him twice: the first time to about 6 degrees (p.6 frame 02); after the cut it backs off to normal;
  // the second time it follows its cast in and keeps coming, colossal by the lift (frame 03); hard cut back to normal
  s.moonRadDeg = moonRadAt(t);
  s.moonElDeg = moonElDeg(s.moonRadDeg);
  s.moonLight = kf(t, [[0, 1], [27, 1], [31, 1.55], [40, 1.8], [44.3, 1.8], [48.4, 1], [70, 1], [72, 1.25], [79.99, 1.3], [80, 1]]);
  s.fold = kf(t, [[0, 0.22], [28, 0.22], [32, 0.5], [46, 0.6], [48.5, 0.35], [62, 0.35], [69, 0.9], [79.99, 0.9], [80, 0.22]]);
  s.foldWave = kf(t, [[46.6, 0], [47.0, 1], [48.2, 1], [48.6, 0]]);
  Object.assign(s, eyeState(t));
  s.cloudPull = kf(t, [[0, 0], [33, 0], [39, 1], [44.5, 1], [48.5, 0.15], [60, 0.0]]);
  s.cloudAmt = kf(t, [[0, 0.9], [33, 0.9], [38, 1.4], [46, 1.4], [49, 0.9]]);
  s.stars = kf(t, [[0, 1], [29, 1], [33, 0.55], [46, 0.55], [49, 1], [70, 1], [73, 0.6], [79.99, 0.6], [80, 1]]);
  // the reflection sliding on its own (seen from above in shot 07)
  s.reflYaw = 0;
  s.patch = { amt: 0, pos: new THREE.Vector3(), along: 1.2, across: 0.9, ang: 0 };
  if (t > 19.8 && t < 25.0) {
    // it slides to the float, stretching only a little, and sinks into the moon path there (no hard pop)
    const k = ramp(t, 20.8, 24.6);
    const a = new THREE.Vector3(-1.0, 0, 4.2), b = new THREE.Vector3(F.x - 0.2, 0, F.z - 0.3);
    s.patch.pos.lerpVectors(a, b, k);
    s.patch.amt = kf(t, [[19.8, 0.0], [20.4, 0.75], [24.2, 0.85], [24.95, 0.0]]);
    s.patch.along = lerp(1.3, 1.9, ramp(t, 22.5, 24.8));
    s.patch.across = lerp(0.95, 0.62, ramp(t, 22.5, 24.8));
    s.patch.ang = Math.atan2(b.z - a.z, b.x - a.x);
  }
  // droplets rising (shot 10) and falling back (shot 12)
  s.dropRise = ramp(t, 34.3, 40.5);
  s.dropFall = ramp(t, 45.7, 47.6);
  // the occluding shadow of the descending tackle (shot 14)
  s.shadowK = t > 55 && t < 59.5 ? ramp(t, 55.6, 57.4) : (t >= 59.5 ? 1 : 0);
  return s;
}

// The boat's own motion: riding the swell; rocked by the fight; lifted at the end.
export function boatMotion(t, st) {
  const x = 0, z = 0;
  const sw = st.swell;
  // it rides most of each wave, and all of the swell under it in shots 10-12 (so the sea never stands over its floor)
  const md = moundH(t);
  let y = (waveH(x, z, t, sw) - md) * 0.85 + md - 0.02;
  const [gx, gz] = waveGrad(x, z, t, sw);
  let pitch = Math.atan(gx) * 0.7; // about z (bow up when positive)
  let roll = -Math.atan(gz) * 0.7; // about x
  // the fight: hard rocking
  const fight = ramp(t, 10.6, 12) * (1 - ramp(t, 17.3, 18.2));
  roll += fight * 0.07 * Math.sin(t * 2.6) + fight * 0.04 * Math.sin(t * 4.1 + 1);
  pitch += fight * 0.03 * Math.sin(t * 3.1);
  // falling water rocks it (46-49), the colossal splash (63-66)
  const fall = ramp(t, 44.3, 45) * (1 - ramp(t, 47.5, 50));
  roll += fall * 0.06 * Math.sin(t * 5.0);
  const sp = ramp(t, 63.2, 63.6) * (1 - ramp(t, 65.5, 69));
  roll += sp * 0.16 * Math.sin((t - 63.2) * 3.6) * Math.exp(-(t - 63.2) * 0.4);
  pitch += sp * 0.05 * Math.sin((t - 63.2) * 2.4);
  // the hook pulls the bow a little before the lift
  pitch += -0.04 * ramp(t, 74.6, 75.4) * (1 - ramp(t, 75.8, 76.2));
  return { y, pitch, roll };
}

// The man: which pose, when. Pose names are defined in world.js.
export const POSES = [
  [0.0, 'REEL'], [4.4, 'REEL_STOP'], [5.0, 'PACK'], [5.7, 'HESITATE'], [5.95, 'CAST_BACK'], [6.15, 'CAST_FWD'], [6.7, 'HOLD'],
  [10.3, 'EXCITE'], [11.6, 'FIGHT'], [17.6, 'FIGHT_LOCK'], [18.5, 'TUG'], [19.2, 'FIGHT_LOCK'],
  [20.0, 'HOLD_TAUT'], [25.5, 'LOOKUP_ROD'], [33.6, 'LOOKUP_ROD'], [34.8, 'YANKED'], [39.6, 'YANKED'], [40.6, 'BRACE'],
  [42.0, 'BRACE_KNIFE'], [43.6, 'CUT'], [44.4, 'FALLEN'], [49.4, 'FALLEN'], [51.0, 'SIT_UP'], [52.2, 'CHECK_LINE'],
  [56.6, 'CHECK_LINE'], [57.6, 'LOOKUP'], [63.1, 'LOOKUP'], [63.4, 'FLINCH'], [65.3, 'CHECK_LINE'], [66.1, 'LOOK_TACKLE'],
  [68.0, 'LOOKUP'], [69.0, 'REACH_OAR'], [70.0, 'HOLD_OAR'], [74.6, 'HOLD_OAR'], [75.6, 'CLING'],
];
export function poseAt(t) {
  let i = 0;
  while (i < POSES.length - 1 && t >= POSES[i + 1][0]) i++;
  const [t0, a] = POSES[i];
  const next = POSES[Math.min(i + 1, POSES.length - 1)];
  // blend into the next pose over its last 0.35 s (fast moves over 0.15 s)
  // (bracing the rod against the seat takes him most of a second: it must not look like a jump)
  const dur = next[1] === 'CAST_FWD' || next[1] === 'CUT' || next[1] === 'FLINCH' ? 0.15 : next[1] === 'BRACE' ? 0.95 : next[1] === 'LOOKUP' ? 0.6 : 0.45;
  // never start blending away before this pose has been reached (HESITATE lasts only 0.25 s)
  const d = Math.min(dur, next[0] - t0);
  const k = next[0] > t0 ? smooth((t - (next[0] - d)) / d) : 0;
  return { a, b: next[1], k };
}
