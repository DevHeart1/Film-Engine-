// A realistic person in the yard from real-places, next to the cartoon person in the same place and pose.
// node engine/tools/render.mjs real-person out/person "0,1,2" --s 0.5       0 yard, 1 face, 2 the cartoon person in shot 0
import { THREE, lerp } from '/engine/web/engine.js';
import { load, scan, plain, daylight, tick } from '/engine/web/real.js';
import { sets as places } from '/projects/real-places/story.js';
import { Human, loadModel, HAND, STAND } from '/engine/beyond/human.js';
import { SPEC as TOON } from '/projects/rig-test/story.js';
import { RealHuman, cloth, dress, PX } from '/engine/beyond/real-human.js';
await load('rough_linen', 'poly_wool_herringbone', 'brown_leather', 'ribbed_corduroy', 'kloofendal_48d_partly_cloudy_puresky');
const model = await loadModel();
const cast = q => { const id = {}; let s = q * 7919 + 13; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, g = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(6.283 * R()); for (let i = 0; i < 60; i++) id['face_' + String(i).padStart(3, '0')] = g() * .85; return id; };
export const PERSON = ({ id, ...o } = {}) => ({ name: 'Yard worker', skin: '#80573f', lips: '#6d3d34', iris: '#3a2110', seed: 11, lid: .03,
  id: { skel_left_arm: .1, skel_right_arm: .1, body_000: .1, body_001: -1.7, body_004: -.6, ...cast(9), ...id },
  hair: { col: '#17100d', light: '#3a281f', len: .014, side: .003 }, beard: { len: .0042, per: 60 }, brow: { w: 3.7 },
  wear: [dress.boots(cloth('brown_leather', { tint: '#6e4424', mono: 2, size: .5, fold: .25, shine: .8, rough: .9 }), plain('#1d1512', { rough: .8, vertexColors: true, side: THREE.DoubleSide })), dress.trousers(cloth('ribbed_corduroy', { tint: '#6b5743', mono: 2.2, fold: 1.7 })), dress.shirt(cloth('rough_linen', { tint: '#cbbfa8', mono: 1.6, fold: 1.1, wrap: .22, trim: .84 })), dress.scarf(cloth('rough_linen', { tint: '#a8322a', mono: 1.7, bump: .7, fold: 0, wrap: .25 })), dress.waistcoat(cloth('poly_wool_herringbone', { tint: '#7a6a5c', fold: .55, trim: .93 }), plain('#3a2a1c', { rough: .35, vertexColors: true }))], ...o, });
const POSE = { ...STAND, hip: [.02, -.012, 0], hipR: [0, 4, 1.5], spine: [1, 3, -2], headW: [0, 3, 2], La: [.09, -.46, .05], Ra: [.17, -.27, .25], Rpalm: [-.35, .85, .35], Rdir: [.75, .15, .6], Rf: HAND.open, Rspread: .4, Lf: HAND.relax, smile: 1, brow: .45, look: [0, 0], footL: { x: .12, z: -.03, yaw: .22 }, footR: { x: -.12, z: .04, yaw: -.16 } };
const put = (h, x, z) => { h.group.position.set(x, 0, z); const p = { ...POSE }; for (const k of ['footL', 'footR']) p[k] = { ...POSE[k], x: POSE[k].x + x, z: POSE[k].z + z }; return p; };
const yard = make => s => {
  const n = s.children.length, L = places.yard(s), old = s.children.slice(n).filter(o => o.isGroup).pop(); s.remove(old); // the yard's own test person steps out
  L.light.shadow.mapSize.set(4096, 4096); L.light.shadow.normalBias = .009; const h = make(), pose = put(h, -.3, .35); s.add(h.group); return { ...L, h, update({ f, film }) { tick(40); PX.value = film.r.domElement.height; h.update(pose, {}); } };
};
const faceSet = o => s => { const L = daylight(s, 'kloofendal_48d_partly_cloudy_puresky', { turn: 0, el: 38, at: [0, 1.5, 0], span: .7, map: 2048, blur: .3 }); L.light.shadow.normalBias = .002; const h = new RealHuman(model, PERSON(o)); s.add(h.group); return { ...L, update({ film }) { PX.value = film.r.domElement.height; h.update(POSE, {}); } }; };
const S = { yard: yard(() => new RealHuman(model, PERSON())), toon: yard(() => new Human(model, TOON)) }; for (let i = 0; i < 24; i++) S['c' + i] = faceSet({ id: cast(i), beard: null });
const wide = () => ({ p: [-.28, 1.45, 5.3], l: [-.28, .98, .35], fov: 31, blur: 9, focus: 4.95 }), hemc = () => ({ p: [-.25, 1.0, 1.5], l: [-.28, .98, .4], fov: 22, blur: 0, focus: 1 }), near = () => ({ p: [.12, 1.66, 1.45], l: [-.0, 1.55, .02], fov: 24, blur: 5, focus: 1.38 }), close = () => ({ p: [-.02, 1.64, 1.85], l: [-.27, 1.555, .37], fov: 23, blur: 7, focus: 1.42 });
export const build = () => ({ sets: S, cast: {}, shots: [{ name: 'yard', a: 0, b: 1, set: 'yard', cam: wide }, { name: 'face', a: 1, b: 2, set: 'yard', cam: close }, { name: 'hem', a: 3, b: 4, set: 'yard', cam: hemc }, { name: 'knee', a: 4, b: 5, set: 'yard', cam: () => ({ p: [-.05, .55, 2.0], l: [-.3, .5, .4], fov: 30, blur: 0, focus: 1 }) }, { name: 'boot', a: 5, b: 6, set: 'yard', cam: () => ({ p: [.12, .55, 1.35], l: [-.26, .07, .5], fov: 24, blur: 0, focus: 1 }) }, { name: 'toon', a: 2, b: 3, set: 'toon', cam: wide }, ...Array.from({ length: 24 }, (_, i) => ({ name: 'c' + i, a: 10 + i, b: 11 + i, set: 'c' + i, cam: near }))] });
