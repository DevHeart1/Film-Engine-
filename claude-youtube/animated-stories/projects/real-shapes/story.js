// Face sheet for a realistic person: every mouth shape on its own, close up. Look at this before letting anyone new talk.
//   node engine/tools/render.mjs real-shapes out/shapes "0-15" --s 0.35 --jobs 4
import { THREE } from '/engine/web/engine.js';
import { load, daylight } from '/engine/web/real.js';
import { STAND, loadModel } from '/engine/beyond/human.js';
import { RealHuman, PX } from '/engine/beyond/real-human.js';
import { PERSON } from '/projects/real-person/story.js';
const model = await loadModel(), Z = { jaw: 0, round: 0, flare: 0, wide: 0, upper: 0, lower: 0, tip: 0, front: 0, back: 0, out: 0, shut: 0, bite: 0 };
export const SHAPES = { rest: {}, 'AA father': { jaw: .34, lower: .3, upper: .16 }, 'AE cat': { jaw: .3, wide: .5, upper: .34, lower: .42 }, 'IY see': { jaw: .085, wide: .72, upper: .24, lower: .32, front: .9 }, 'UW too': { jaw: .07, round: .94 }, 'OW go': { jaw: .15, round: .7 }, 'SH she': { jaw: .035, flare: .95, round: .22, upper: .2, lower: .25 }, 'S see': { jaw: .022, wide: .42, upper: .26, lower: .4, tip: .7 }, 'F fee': { jaw: .05, bite: 1, upper: .22 }, 'M me': { jaw: .04, shut: 1 }, 'M in open': { jaw: .2, shut: 1, wide: .3 }, 'TH the': { jaw: .07, out: 1, lower: .2, upper: .14 }, 'L let': { jaw: .15, tip: 1, lower: .2 }, smile: { smile: 1 }, 'smile AE': { smile: 1, jaw: .3, wide: .5, upper: .34, lower: .42 }, surprise: { browUpL: .5, browUpR: .45, jaw: .12 } };
const set = q => s => { const L = daylight(s, 'kloofendal_48d_partly_cloudy_puresky', { el: 38, at: [0, 1.5, 0], span: .7, blur: .3 }); L.light.shadow.normalBias = .002; const h = new RealHuman(model, PERSON()); s.add(h.group); const { smile = .25, ...o } = q; return { ...L, update({ film }) { PX.value = film.r.domElement.height; h.update({ ...STAND, smile, footL: { x: .12, z: 0, yaw: .2 }, footR: { x: -.12, z: 0, yaw: -.2 } }, { ...Z, ...o }); } }; };
await load('kloofendal_48d_partly_cloudy_puresky');
export const build = () => ({ sets: Object.fromEntries(Object.values(SHAPES).map((q, i) => ['s' + i, set(q)])), cast: {}, shots: Object.keys(SHAPES).map((n, i) => ({ name: n, a: i, b: i + 1, set: 's' + i, cam: () => ({ p: [.16, 1.60, .95], l: [0, 1.565, .06], fov: 22, blur: 0, focus: 1 }) })) });
