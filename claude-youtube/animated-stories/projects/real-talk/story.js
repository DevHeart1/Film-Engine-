// Test: a realistic person walks in and talks to us, in the yard from real-places. Voice: the first 12.4 s of the Jingle Bells voiceover.
//   node engine/tools/speak.mjs VOICE.mp3 WORDS.json projects/real-talk/face.json --to 12.45 --frames 420
//   node engine/tools/render.mjs real-talk out/talk "0-419"          picture
//   node engine/tools/render.mjs "real-talk&matte=1" out/matte "26-193"   the person alone, white on black: type can then stand behind them
//   node engine/tools/track.mjs real-talk projects/real-talk/head.json 0-419   where the head is, for type that follows it
import { THREE, lerp, clamp, ss, seg } from '/engine/web/engine.js';
import { load, tick } from '/engine/web/real.js';
import { sets as places } from '/projects/real-places/story.js';
import { loadModel, walk, HAND, STAND } from '/engine/beyond/human.js';
import { RealHuman, PX, speech } from '/engine/beyond/real-human.js';
import { PERSON } from '/projects/real-person/story.js';
const MATTE = new URLSearchParams(location.search).has('matte'), model = await loadModel(), S = await speech('/projects/real-talk/face.json');
const TO = [-.3, .45], STEP = 17, WALK = { from: [-1.5, -1.95], to: TO, f0: 0, T: STEP, steps: 5, yaw1: 0, width: .075, lift: .06 }, up = (a, b, c) => [a, b, c];
// ---- acting: [frame, changes, how long the move takes]. Hands land just before the word they belong to.
const K = [
  [0, { ...STAND, smile: .45, La: up(.09, -.47, .04), Ra: up(.09, -.47, .04) }, 1],
  [16, { G: .8, Ra: up(.12, -.22, .27), Rpalm: [-.3, .85, .4], Rdir: [.45, .35, .8], Rpole: [.7, -1, -.3], Rf: HAND.open, Rspread: .3, brow: .35, smile: .7 }, 12],        // "Jingle Bells"
  [58, { Ra: up(.20, -.24, .24), Rdir: [.8, .25, .5], brow: .7 }, 12],                                                                                                       // "mentions"
  [88, { G: 1, Ra: up(.10, -.40, .14), Rpalm: [-1, .2, 0], Rdir: [.1, -.4, .8], Rf: HAND.relax, Rspread: 0, brow: .2, smile: .35, headW: [1, 0, 0] }, 14],
  [103, { Ra: up(-.02, -.20, .30), Rpalm: [0, -.9, .3], Rdir: [-.6, .15, .7], Rpole: [1, -.6, -.2], Rf: HAND.open, headW: [3, -9, 0], brow: -.15, browA: .3, smile: .25, spine: [3, -3, 0] }, 6],   // "Not"
  [112, { Ra: up(.17, -.18, .25), Rdir: [.15, .1, .9], headW: [3, 9, 0] }, 8],
  [120, { headW: [2, -6, 0] }, 7], [128, { headW: [0, 1, 1], browA: 0, smile: .4 }, 8],                                                                                       // "once"
  [131, { Ra: up(.09, -.42, .10), Rpalm: [-1, .1, 0], Rdir: [0, -.4, .6], Rpole: [.35, -.2, -1], Rf: HAND.relax, spine: [0, 0, 0], brow: .1 }, 13],
  [146, { Ra: up(.05, .05, .27), Rpalm: [-.35, .1, .9], Rdir: [.12, 1, .1], Rpole: [.7, -1, -.1], Rf: HAND.point, La: up(.08, -.36, .16), Lpalm: [-1, .3, 0], Ldir: [0, .2, 1], Lpole: [.6, -.3, -1], brow: .75, headW: [-3, 5, 3], smile: .5, look: [0, 0], up: 1 }, 10],  // "eighteen"
  [164, { Ra: up(.05, .10, .28), up: 0 }, 6], [170, { Ra: up(.05, .05, .28) }, 7], [176, { Ra: up(.05, .10, .29) }, 6],                                                       // "fifty-seven"
  [190, { Ra: up(.13, -.26, .25), Rpalm: [-.25, .9, .3], Rdir: [.35, .3, .85], Rpole: [.7, -1, -.3], Rf: HAND.open, Rspread: .3, La: up(.13, -.27, .25), Lpalm: [-.25, .9, .3], Ldir: [.35, .3, .85], Lpole: [.7, -1, -.3], Lf: HAND.open, Lspread: .3, headW: [0, -4, -2], brow: .3 }, 11], // "an American"
  [212, { Ra: up(.18, -.23, .24), La: up(.18, -.23, .24), headW: [-2, 3, 2], brow: .5 }, 10],
  [236, { La: up(.07, -.40, .10), Lpalm: [-1, .2, 0], Ldir: [0, -.2, .8], Lf: HAND.relax, Ra: up(.10, -.17, .28), Rpalm: [-.6, .5, .6], Rdir: [.1, .7, .7], Rf: HAND.pinch, headW: [2, 0, 0], brow: .15, smile: .3 }, 8],                                           // "James"
  [250, { Ra: up(.13, -.20, .29), headW: [4, 2, 1] }, 6], [260, { Ra: up(.16, -.18, .28), headW: [2, 4, 1], brow: .4 }, 7],                                                    // "Lord" "Pierpont"
  [280, { Ra: up(.10, -.25, .28), La: up(.10, -.25, .28), Rpalm: [-1, .2, .2], Lpalm: [-1, .2, .2], Rdir: [0, .25, 1], Ldir: [0, .25, 1], Rf: HAND.open, Lf: HAND.open, headW: [0, -3, -1], brow: .3, smile: .5 }, 10], // "published a song"
  [316, { Ra: up(.10, -.15, .29), La: up(.10, -.15, .29), Rpalm: [-.4, .4, .8], Lpalm: [-.4, .4, .8], Rdir: [.2, .8, .6], Ldir: [.2, .8, .6], brow: .7, smile: .9, headW: [-3, 0, 0] }, 9],   // "One Horse Open Sleigh": hands show it
  [350, { Ra: up(.13, -.12, .28), La: up(.13, -.12, .28) }, 14],
  [374, { Ra: up(.09, -.43, .08), La: up(.09, -.43, .08), Rpalm: [-1, .1, 0], Lpalm: [-1, .1, 0], Rdir: [0, -.4, .5], Ldir: [0, -.4, .5], Rpole: [.35, -.2, -1], Lpole: [.35, -.2, -1], Rf: HAND.relax, Lf: HAND.relax, smile: 1.2, headW: [5, 2, 3], brow: .35, grin: 1 }, 14],
  [390, { headW: [-2, 0, 2], brow: .6 }, 9],
];
const D0 = { G: 0, up: 0, grin: 0 };
function acting(f) { let a = { ...D0, ...K[0][1] }; for (let i = 1; i < K.length; i++) { const [f1, p, d] = K[i]; if (f < f1) break; const t = seg(f, f1, f1 + d), k = ss(t) + .05 * Math.sin(Math.PI * t) * t, n = { ...a }; for (const q in p) n[q] = Array.isArray(p[q]) ? p[q].map((v, j) => lerp(a[q][j], v, k)) : lerp(a[q], p[q], k); a = n; } return a; }
const slow = (f, s) => Math.sin(f * .041 + s) * .6 + Math.sin(f * .073 + s * 2.3) * .4;
export const actor = () => { const h = new RealHuman(model, PERSON()); return { h, go: walk(h, WALK) }; };
export function poseAt({ h, go }, f, eye) {
  const w = go(f), a = acting(f), m = S.play(f), l = S.loud(f), k = w.w, p = { ...a }, g = a.G; h.group.position.set(w.x, 0, w.z); h.group.rotation.y = w.yaw;
  for (const q of ['La', 'Ra', 'spine', 'hipR']) { const own = q === 'Ra' ? g : q === 'La' ? 0 : 0, s = k * (1 - own); p[q] = a[q].map((v, i) => lerp(v, w[q][i], s)); } p.hip = a.hip.map((v, i) => v + w.hip[i]);
  // nobody stands still: breath, weight from foot to foot, the voice in chest and hands
  const br = Math.sin(f * .105), st = 1 - k; p.hip = [p.hip[0] + st * .016 * slow(f, 0), p.hip[1], p.hip[2] + st * .006 * slow(f, 2)]; p.hipR = [p.hipR[0], p.hipR[1] + st * 1.6 * slow(f, 1), p.hipR[2] + st * 1.3 * slow(f, 0)]; p.spine = [p.spine[0] + br * .6 + l * 1.4, p.spine[1] + st * 2 * slow(f, 4), p.spine[2] - st * 1.1 * slow(f, 0)]; p.shrug = .03 * br + (a.shrug || 0);
  for (const s of ['La', 'Ra']) p[s] = [p[s][0] + .006 * slow(f, s === 'La' ? 3 : 6), p[s][1] + br * .003 + l * .010, p[s][2] + .006 * slow(f, 5)];
  p.headW = [a.headW[0] + m.nod * 1.5 + k * 1.2 * Math.cos(f / STEP * 6.283), a.headW[1] - m.turn * 1.3 + w.yaw * 57.3 * 0, a.headW[2] + m.tilt * 1.1];
  p.smile = a.smile + .3; p.browA = a.browA - .32; p.brow = a.brow + .1; p.eyes = eye; p.glance = [m.lookX * 26, m.lookY * 26 + a.up * 9]; p.footL = w.footL; p.footR = w.footR;
  if (a.grin) { m.upper = Math.max(m.upper, .42 * a.grin); m.wide = Math.max(m.wide, .45 * a.grin); m.jaw = Math.max(m.jaw, .035 * a.grin); }
  h.update(p, m); return p;
}
await load('rough_linen', 'poly_wool_herringbone', 'brown_leather', 'ribbed_corduroy', 'kloofendal_48d_partly_cloudy_puresky');
// people stand low enough in the frame that big words have room above and behind them
const cams = {
  walk: f => { const t = ss(seg(f, 0, 100)); return { p: [lerp(-.62, -.40, t), lerp(1.34, 1.42, t), lerp(3.85, 4.55, t)], l: [lerp(-1.16, -.31, t), lerp(1.24, 1.46, t), lerp(-1.8, .35, t)], fov: 34, blur: 8 }; },
  mid: f => { const t = seg(f, 104, 194); return { p: [lerp(-.62, -.52, t), 1.52, lerp(3.45, 3.25, t)], l: [-.30, 1.56, .45], fov: 32, blur: 8 }; },
  close: f => { const t = seg(f, 194, 320); return { p: [lerp(.10, .02, t), 1.60, lerp(2.36, 2.20, t)], l: [-.30, 1.575, .45], fov: 28, blur: 7 }; },
  title: f => { const t = ss(seg(f, 320, 405)); return { p: [lerp(-.42, -.36, t), 1.53, lerp(3.1, 2.45, t)], l: [-.30, lerp(1.42, 1.50, t), .45], fov: 31, blur: 8 }; },
};
const cam = n => ({ f }) => { const c = cams[n](f), w = GO ? GO(f) : { x: TO[0], z: TO[1] }; return { ...c, ...(MATTE ? { blur: 0 } : {}), focus: Math.hypot(c.p[0] - w.x, c.p[1] - 1.5, c.p[2] - w.z) - .12 }; }; let GO;
const yard = s => {
  const n = s.children.length, L = places.yard(s), old = s.children.slice(n).filter(o => o.isGroup).pop(); s.remove(old); // the yard's own test person steps out
  L.light.shadow.mapSize.set(4096, 4096); L.light.shadow.normalBias = .009; const h = new RealHuman(model, PERSON()), go = GO = walk(h, WALK), A = { h, go }; if (MATTE) { s.traverse(o => { if (o.isMesh || o.isInstancedMesh || o.isSprite) o.visible = false; }); s.background = new THREE.Color(0); L.fog = null; L.grade = { real: 0, ink: 0, vig: 0, sat: 1, con: 1, ao: 0, bg: '#000' }; h.silhouette(); } s.add(h.group);
  return { ...L, A, h, update({ f, film }) { tick(f); PX.value = film.r.domElement.height; const n = film.shot(f).name; poseAt(A, f, new THREE.Vector3(...cams[n](f).p)); } };
};
const yardOnce = yard;
export const build = () => ({ sets: { yard: yardOnce }, cast: {}, shots: [{ name: 'walk', a: 0, b: 104, set: 'yard', cam: cam('walk') }, { name: 'mid', a: 104, b: 194, set: 'yard', cam: cam('mid') }, { name: 'close', a: 194, b: 320, set: 'yard', cam: cam('close') }, { name: 'title', a: 320, b: 420, set: 'yard', cam: cam('title') }] });
/** Where his head is in each frame, in 1080x1920 pixels: [x, y of the middle of the head, half its height]. For type that follows him. */
export function headAt(film, f) { const S = film.shot(f), set = film.set(S.set), v = new THREE.Vector3(), c = S.cam({ f }), cam = film.cam; cam.fov = c.fov; cam.position.set(...c.p); cam.position.y += Math.sin(f * .05) * .006; cam.position.x += Math.sin(f * .037) * .008; cam.up.set(0, 1, 0); cam.lookAt(...c.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); poseAt(set.A, f, new THREE.Vector3(...c.p)); const n = set.h.at('head'); v.copy(n); v.y += .085; v.z += .02; const m = v.clone().project(cam), t = v.setY(v.y + .125).project(cam); return [(m.x * .5 + .5) * 1080, (.5 - m.y * .5) * 1920, (t.y - m.y) * 960].map(x => Math.round(x * 10) / 10); }
