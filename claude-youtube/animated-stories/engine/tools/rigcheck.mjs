// Rig check: sole points on the floor must not slide, bones must not stretch, shoes must not sink. node engine/tools/rigcheck.mjs [project] [frames]
import { serve, browser } from './lib.mjs';
const [proj = 'rig-test', frames = 350] = process.argv.slice(2), srv = await serve(), b = await browser(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`${srv.url}/engine/web/film.html?p=${proj}&s=0.1`); await p.waitForFunction(() => window.grab);
const r = await p.evaluate(async ([proj, frames]) => {
  const { actor, poseAt } = await import(`/projects/${proj}/story.js`), A = actor(), h = A.h, geo = h.geo, rest = geo.attributes.rest.array, aux = geo.attributes.aux.array, n = geo.attributes.position.count, V = h.group.position.clone(), shoe = []; for (let i = 0; i < n; i++) if (aux[i * 3 + 2] === 0 && rest[i * 3 + 1] < 40) shoe.push(i);
  let old = null; const o = { slide: [0, 0, 0], scuff: [0, 0], bone: 0, reach: [0, 0], low: [9, 0], air: [-9, 0], hand: [0, 0] }, hold = {}, upd = h.update.bind(h); let pose = null; h.update = (q, m) => { pose = q; return upd(q, m); }; // feet are compared with the pose really given, so a deliberate toe tap is not an error
  for (let f = 0; f < frames; f++) {
    const w = A.go(f); poseAt(A, f, null, 0); h.group.updateMatrixWorld(true); const P = geo.attributes.position, cur = shoe.map(i => h.group.localToWorld(V.fromBufferAttribute(P, i)).toArray()), low = Math.min(...cur.map(q => q[1]));
    if (low < o.low[0]) o.low = [low, f]; if (low > o.air[0]) o.air = [low, f];
    if (old) cur.forEach((q, k) => { const a = old[k]; if (q[1] < .003 && a[1] < .003) { const d = Math.hypot(q[0] - a[0], q[2] - a[2]), s = rest[shoe[k] * 3] > 0 ? 'L' : 'R'; if (w['foot' + s].swing) { if (d > o.scuff[0]) o.scuff = [d, f]; } else if (d > o.slide[0]) o.slide = [d, f, s]; } }); old = cur;
    for (const s of ['L', 'R']) { const d = (a, c) => h.at(s + '_' + a).distanceTo(h.at(s + '_' + c)), L = h.L[s]; o.bone = Math.max(o.bone, ...[d('arm', 'elbow') - L.up, d('elbow', 'hand') - L.fo, d('leg', 'knee') - L.th, d('knee', 'foot') - L.sh].map(Math.abs)); const e = h.at(s + '_foot').distanceTo(pose['foot' + s].ank || h.ankleAt(s, pose['foot' + s])); if (e > o.reach[0]) o.reach = [e, f]; const q = h.at(s + '_hand').sub(h.group.position); if (hold[s]) { const v = q.distanceTo(hold[s]); if (v > o.hand[0]) o.hand = [v, f, s]; } hold[s] = q; }
  } return o; }, [proj, +frames]);
const mm = v => (v * 1000).toFixed(1) + ' mm'; console.log(`planted sole slide ${mm(r.slide[0])}/frame (f${r.slide[1]} ${r.slide[2]}) | swing scuff ${mm(r.scuff[0])} (f${r.scuff[1]}) | bone length change ${mm(r.bone)} | ankle off target ${mm(r.reach[0])} (f${r.reach[1]}) | deepest sole ${mm(r.low[0])} (f${r.low[1]}) | highest lowest-sole ${mm(r.air[0])} (f${r.air[1]}) | fastest hand ${mm(r.hand[0])}/frame (f${r.hand[1]} ${r.hand[2]})`);
await b.close(); srv.close(); process.exit(0);
