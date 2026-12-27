// Rig test: one new character on the Beyond-Engine rig, in our toon world. Walks in, talks, sits, thumbs up.
import { THREE, toon, flat, lights, lamp, camKeys, box, cyl, group, tex, paint, plane, ss, seg, lerp, clamp, rnd } from '/engine/web/engine.js';
import { room, windowPane, picture, curtain } from '/engine/web/kit.js';
import { Human, loadModel, walk, wear, HAND, STAND } from '/engine/beyond/human.js';
const model = await loadModel();
export const SPEC = { name: 'Test person', skin: '#b06a3c', iris: '#6b4220', hairCol: '#2b1a1c', brow: '#22151a', browW: 3.3, blush: '#d8452e',
  id: { skel_left_arm: .14, skel_right_arm: .14, skel_left_leg: -.06, skel_right_leg: -.06, skel_neck: -.05, body_000: .35, body_001: -1.9, body_004: -.8 },
  wear: [wear.trousers({ col: '#2f3b63' }), wear.jumper({ col: '#e0912f', trim: '#b5661a' }), wear.shoes({ col: '#7a4326' }), wear.hair({ col: '#2b1a1c', light: '#64423c', curls: 120, bump: .034, thick: (up, a) => .02 + .014 * ss((up + .5) / .6) + .018 * ss((up - .3) / .6) })] };
const FWD = [-3.05, -1.55], END = [0, 0], STEPS = 6, STEP = 14;
export const actor = () => { const h = new Human(model, SPEC), go = walk(h, { from: FWD, to: END, f0: 0, T: STEP, steps: STEPS, yaw1: 0 }); return { h, go }; };

// ---- acting, as keyed poses: [frame, changes, how long the move takes]
const REST = { ...STAND }, up = (a, b, c) => [a, b, c];
const K = [
  [0, REST, 1],
  [87, { Ra: up(.20, .04, .28), Rpalm: [0, .1, 1], Rdir: [.12, 1, .1], Rpole: [.6, -1, -.1], Rf: HAND.open, Rspread: 1, brow: .5, smile: .9, headW: [-2, 0, -6], spine: [0, 0, -2] }, 9],
  [106, { Ra: up(.08, -.25, .30), Rpalm: [-.2, .9, .4], Rdir: [.4, .2, .8], Rf: HAND.open, Rspread: .5, La: up(.08, -.25, .30), Lpalm: [-.2, .9, .4], Ldir: [.4, .2, .8], Lf: HAND.open, Lspread: .5, brow: .35, smile: .5, headW: [2, 7, 4], spine: [2, 4, 0] }, 9],
  [128, { Ra: up(.10, -.15, .32), La: up(.10, -.15, .32), Rdir: [.25, .55, .8], Ldir: [.25, .55, .8], headW: [-3, -7, -5], spine: [-2, -4, 2], brow: .8, smile: .1 }, 8],
  [150, { Ra: up(-.02, -.16, .30), Rpalm: [-1, 0, 0], Rdir: [0, .6, .6], Rf: HAND.fist, Rspread: 0, La: up(-.02, -.16, .30), Lpalm: [-1, 0, 0], Ldir: [0, .6, .6], Lf: HAND.fist, Lspread: 0, brow: -.5, browA: 1, smile: -.8, shrug: .8, headW: [8, 0, 0], spine: [8, 0, 0], hip: [0, -.03, 0] }, 7],
  [172, { Ra: up(.11, .05, .27), Rpalm: [-.1, 0, 1], Rdir: [.05, 1, .05], Rpole: [.7, -1, 0], Rf: HAND.point, La: up(.03, -.40, .05), Lpalm: [-1, 0, 0], Ldir: [0, 0, 0], Lf: HAND.relax, brow: .5, browA: 0, smile: .2, shrug: 0, headW: [-2, 7, 6], spine: [0, 5, -2], hip: [0, -.01, 0], look: [-.1, 0] }, 8],
  [187, { Ra: up(.12, .01, .33), headW: [5, 0, 2], smile: .45 }, 6],
  [207, { Ra: up(.075, -.475, .03), Rpalm: [-1, 0, 0], Rdir: [0, 0, 0], Rpole: [.35, -.2, -1], Rf: HAND.relax, La: up(.075, -.475, .03), headW: [8, 26, 0], spine: [3, 14, 0], look: [.7, -.4], brow: .2, smile: .5 }, 10],
  [220, { spine: [32, 0, 0], headW: [8, 0, 0], look: [0, 0], hip: [0, -.13, -.16], La: up(.02, -.40, .18), Ra: up(.02, -.40, .18), browA: .5 }, 10],
  [230, { spine: [8, 0, 0], hip: [0, -.43, -.40], Lknee: 1, Rknee: 1, Lpalm: [0, -1, .2], Rpalm: [0, -1, .2], Ldir: [-.25, -.35, 1], Rdir: [-.25, -.35, 1], Lpole: [1, .2, -.6], Rpole: [1, .2, -.6], headW: [6, 0, 0], browA: 0 }, 12],
  [242, { hip: [0, -.415, -.40], spine: [2, 0, 0], headW: [-4, 0, 4], smile: 1, brow: .6 }, 6],
  [252, { spine: [10, 6, 3], headW: [2, 10, 7], look: [-.2, 0] }, 9],
  [264, { spine: [8, -7, -3], headW: [-2, -12, -7], look: [.2, 0], brow: .3 }, 9],
  [277, { Rknee: 0, Ra: up(.02, -.30, .20), Rpalm: [-1, 0, .25], Rdir: [-.2, .4, .8], Rpole: [1, -.7, -.3], Rf: HAND.fist, headW: [6, 0, 0], spine: [0, -4, 0], smile: .7, look: [0, 0] }, 7],
  [285, { Ra: up(.10, -.10, .38), Rdir: [-.35, .1, 1], Rf: HAND.thumb, headW: [-3, 5, 7], smile: 1.15, brow: .7, spine: [5, 7, 2] }, 6],
  [300, { lidR: -1 }, 3], [309, { lidR: 0 }, 4],
  [313, { Lknee: 0, La: up(.10, -.10, .38), Lpalm: [-1, 0, .25], Ldir: [-.35, .1, 1], Lpole: [1, -.7, -.3], Lf: HAND.thumb, headW: [-4, 0, -6], spine: [6, 0, -2], smile: 1.3, brow: .9 }, 7],
];
const hit = (f, c, w) => Math.exp(-(((f - c) / w) ** 2)), PATS = [250, 262], beat = (f, a, b) => seg(f, a, a + 6) * (1 - seg(f, b - 6, b));
function acting(f) { let a = { ...K[0][1] }; for (let i = 1; i < K.length; i++) { const [f1, p, d] = K[i]; if (f < f1) break; const t = seg(f, f1, f1 + d), k = t >= 1 ? 1 : ss(t) + .10 * Math.sin(Math.PI * t) * t * (d > 5 ? 1 : 0), n = { ...a }; for (const q in p) n[q] = Array.isArray(p[q]) ? p[q].map((v, j) => lerp(a[q][j], v, k)) : lerp(a[q], p[q], k); a = n; } return a; }
const BLINK = [40, 87, 121, 163, 207, 258, 282, 330], blink = f => { for (const b of BLINK) { const d = f - b; if (d >= 0 && d < 6) return [.35, 0, 0, .3, .7, .92][d]; } return 1; };
export function poseAt({ h, go }, f, mouth, loud = 0) {
  const w = go(f), a = acting(f), k = w.w, p = { ...a }; for (const q of ['La', 'Ra', 'spine', 'hipR']) p[q] = a[q].map((v, i) => lerp(v, w[q][i], k)); p.hip = a.hip.map((v, i) => v + w.hip[i]);
  // weight shift, breathing, talking energy: small, and the feet never move with it
  const br = Math.sin(f * .11), sit = seg(f, 236, 252); p.hip[0] += (1 - k) * (1 - sit) * .014 * Math.sin(f * .045); p.spine = [p.spine[0] + br * .7, p.spine[1], p.spine[2] + (1 - k) * 1.1 * Math.sin(f * .045)]; p.headW = [p.headW[0] + loud * 5 * Math.sin(f * .42), p.headW[1] + Math.sin(f * .05) * 1.4 + w.yaw * 0, p.headW[2] + loud * 1.6 * Math.sin(f * .31)];
  for (const s of ['La', 'Ra']) p[s] = [p[s][0], p[s][1] + br * .003 + loud * .012 * Math.sin(f * .5 + (s === 'La' ? 1 : 0)), p[s][2]];
  p.lid = a.lid * blink(f); const dart = Math.floor(f / 23); p.look = [a.look[0] + (rnd(dart) - .5) * .22, a.look[1] + (rnd(dart + 50) - .5) * .12]; p.footL = w.footL; p.footR = w.footR;
  // small business: a swinging wave, pats on the knees, a tapping foot, a bouncy finish
  const wv = beat(f, 90, 108), th = beat(f, 288, 400), ph = (f - 290) / 13 * Math.PI, pat = PATS.reduce((a, c) => a + hit(f, c - 4, 2.6), 0); p.Rdir = [p.Rdir[0] + wv * .42 * Math.sin((f - 90) * .72), p.Rdir[1], p.Rdir[2]]; p.Ra[0] += wv * .035 * Math.sin((f - 90) * .72);
  p.pat = pat * .075; p.Ra[1] += th * .032 * Math.cos(ph * 2); p.La[1] += th * seg(f, 316, 322) * .032 * Math.cos(ph * 2 + 1.6); p.spine[2] += th * 3.2 * Math.sin(ph); p.headW[2] -= th * 4.5 * Math.sin(ph - .4); p.headW[0] += th * 2.2 * Math.cos(ph * 2) + 3 * pat; p.hip[1] += -.006 * hit(f, 243, 3);
  const tap = beat(f, 250, 400) * Math.max(0, Math.sin((f - 250) / 13 * Math.PI * 2)); if (tap > 0) p.footR = { ...w.footR, ank: null, pitch: -15 * tap };
  h.group.position.set(w.x, 0, w.z); h.group.rotation.y = w.yaw; h.group.updateMatrixWorld(true); p.headW[1] += lerp(0, -w.yaw * 57.3 * .35, k); return h.update(p, mouth);
}
const sets = { study(scene) {
  lights(scene, { sun: '#fff0d2', si: 2.5, az: 38, el: 46, sky: '#dfe6ff', gr: '#8a6a58', hi: 1.25, span: 3.4, at: [0, 1, -.2], map: 2048 });
  room(scene, { w: 7, d: 4.4, h: 3.5, wall: toon(null, { map: tex(paint.plaster('#2f8f8a', '#1f6f70'), [2, 1]) }), side: toon('#2a8380'), floor: toon(null, { map: tex(paint.planks('#c98a52', '#7a4a28'), [2, 2]) }), wains: toon('#f0dfba'), wainsH: .6, trim: toon('#fff3d6') });
  windowPane(scene, -1.75, 1.95, -2.16, 1.05, 1.5, { glass: flat('#bfe4f5') }); picture(scene, 1.35, 2.05, -2.17, .8, .95, (g, w, h) => { g.fillStyle = '#f4d58a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0663a'; g.beginPath(); g.arc(w * .5, h * .42, w * .24, 0, 7); g.fill(); g.fillStyle = '#2f6b5a'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .7); g.quadraticCurveTo(w * .5, h * .5, w, h * .74); g.lineTo(w, h); g.fill(); }, { frame: '#7a4a28' });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), toon('#c8442f')); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .006, .05); rug.receiveShadow = true; scene.add(rug); const r2 = new THREE.Mesh(new THREE.RingGeometry(1.08, 1.2, 48), toon('#ffe0a0')); r2.rotation.x = -Math.PI / 2; r2.position.set(0, .009, .05); r2.receiveShadow = true; scene.add(r2);
  const st = group(scene, 0, 0, -.44), wd = toon('#8a5a34'); cyl(st, .21, .21, .06, toon('#d9a35c'), 0, .43, 0, { n: 28 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; const l = cyl(st, .024, .02, .41, wd, Math.cos(a) * .15, .2, Math.sin(a) * .15, { n: 10 }); l.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * -.12); }
  const A = actor(); scene.add(A.h.group); return { A, grade: { bg: '#2f8f8a', sat: 1.1, vig: .35 } };
} };
export function build(timing) {
  return { sets, cast: {}, shots: [{ name: 'test', a: 0, b: timing.frames, set: 'study',
    cam: ({ f }) => { const c = camKeys(f, [[0, { p: [-.9, 1.5, 4.7], l: [-1.35, 1.03, -.4], fov: 40 }], [84, { p: [.12, 1.5, 4.3], l: [0, 1.03, 0], fov: 38 }], [104, { p: [.12, 1.5, 4.2], l: [0, 1.05, 0], fov: 37 }], [124, { p: [.1, 1.6, 3.3], l: [0, 1.36, 0], fov: 36 }], [200, { p: [-.06, 1.6, 3.12], l: [0, 1.35, 0], fov: 36 }], [226, { p: [.55, 1.4, 4.1], l: [0, .97, -.1], fov: 37 }], [262, { p: [.42, 1.3, 3.8], l: [0, .88, -.1], fov: 35 }], [288, { p: [.2, 1.25, 3.55], l: [0, .87, -.1], fov: 34 }], [350, { p: [-.12, 1.25, 3.35], l: [0, .87, -.1], fov: 34 }]]); return { ...c, blur: 5 }; },
    world: ({ f, set, film }) => { const m = film.mouth(f); poseAt(set.A, f, m, film.loud(f)); } }] };
}
// ---- the bones, drawn in a corner from the same camera
const CH = [['hips', 'spine_1', 'spine_2', 'spine_3', 'neck', 'head'], ...['L', 'R'].flatMap(s => [['spine_3', s + '_shoulder', s + '_arm', s + '_elbow', s + '_hand'], ['hips', s + '_leg', s + '_knee', s + '_foot', s + '_toe_base'], ...['thumb', 'index', 'middle', 'ring', 'pinky'].map(n => [s + '_hand', 1, 2, 3, 4].map((x, i) => i ? `${s}_hand_${n}_${x}` : x))])];
export function overlay(c, f, film) {
  const h = film.set('study').A.h, B = [822, 36, 226, 330], pr = n => { const v = h.at(n).project(film.cam); return [v.x * 540, -v.y * 960]; }, key = ['head', 'L_foot', 'R_foot', 'L_hand', 'R_hand', 'hips', 'L_toe_base', 'R_toe_base'].map(pr), x0 = Math.min(...key.map(q => q[0])), x1 = Math.max(...key.map(q => q[0])), y0 = Math.min(...key.map(q => q[1])) - 90, y1 = Math.max(...key.map(q => q[1])) + 20, k = Math.min(.845 * B[2] / Math.max(x1 - x0, 1), .825 * B[3] / (y1 - y0)), X = q => [B[0] + B[2] / 2 + (q[0] - (x0 + x1) / 2) * k, B[1] + .505 * B[3] + (q[1] - (y0 + y1) / 2) * k];
  c.save(); c.fillStyle = 'rgba(24,18,34,.82)'; c.beginPath(); c.roundRect(...B, 26); c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffd98a'; c.stroke(); c.lineCap = c.lineJoin = 'round';
  for (const ch of CH) { const n = ch[1], col = /^L_/.test(n) ? '#ff9a4a' : /^R_/.test(n) ? '#5cc8ff' : '#fff3d6', fine = /hand_/.test(n); const P = ch.map(q => X(pr(q))); c.strokeStyle = col; c.lineWidth = fine ? 2.2 : 6; c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.stroke(); c.fillStyle = '#fff'; for (const q of P) { c.beginPath(); c.arc(...q, fine ? 2 : 5, 0, 7); c.fill(); } }
  c.restore();
}
