// dump_scene.js: evaluate the shared scene (lib.js + scene.js) in node and write the
// data the Blender build needs, so the 3D set lines up with every other style sample.
// node dump_scene.js > scene_data.json
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { window: {}, Math, console };
vm.createContext(ctx);
for (const f of ['lib.js', 'scene.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../shared', f), 'utf8'), ctx);
const S = ctx.window.SCENE;
const r2 = v => Math.round(v * 1000) / 1000;
const pts = a => a.map(p => [r2(p[0]), r2(p[1])]);
function frameData(t) {
  const F = S.at(t), W = F.woman, P = W.pose;
  const part = id => W.parts.find(p => p.id === id);
  return {
    t,
    pose: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, Array.isArray(v) ? v.map(r2) : r2(v)])),
    head: { C: W.head.C.map(r2), r: W.head.r, rot: r2(W.head.rot) },
    mug: { c: W.mug.c.map(r2), tilt: r2(W.mug.tilt) },
    scarfTail: pts(part('scarfTail').spine),
    fringe: part('scarfFringe').lines.map(pts),
    hair: part('hair').blobs.map(b => [r2(b.x), r2(b.y), r2(b.r), r2(b.ph)]),
    steam: F.steam.map(s => ({ pts: pts(s.pts), width: s.width, alpha: s.alpha })),
    birds: F.birds.map(b => ({ x: r2(b.x), y: r2(b.y), s: b.s, wing: r2(b.wing) })),
    laundry: { line: pts(F.laundry.line), cloths: F.laundry.cloths.map(c => ({ mat: c.mat, grid: c.grid.map(pts) })), pins: pts(F.laundry.pins) },
    plant: F.plant.leaves.map(l => ({ base: l.vein[0].map(r2), tip: l.vein[1].map(r2), dark: l.dark })),
    star: { x: F.star.x, y: F.star.y, a: r2(F.star.a) },
    winsOn: F.wins.map(w => r2(w.on)),
    breeze: r2(F.breeze),
  };
}
const held = []; for (let k = 0; k < 72; k++) held.push(frameData(k * 2 / 24));
const F0 = S.at(0);
const out = {
  cams: S.CAMS, pal: S.PAL,
  city: { layers: S.CITY.layers.map(L => ({ name: L.name, blocks: L.blocks.map(b => ({ x: r2(b.x), w: r2(b.w), top: r2(b.top), base: b.base, kind: b.kind, tower: !!b.tower, poly: pts(b.poly), antenna: b.antenna ? pts(b.antenna) : null })) })),
    wins: S.CITY.wins.map(w => ({ x: r2(w.x), y: r2(w.y), w: w.w, h: w.h, lit: w.lit, hero: !!w.hero, on: w.on === undefined ? null : w.on })),
    tower: S.CITY.tower },
  laundryStatic: { pole: F0.laundry.pole, chimney: F0.laundry.chimney, chimneyCap: F0.laundry.chimneyCap },
  ledge: { bricks: S.LEDGE.bricks.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h, v: r2(b.v) })) },
  held, cu: frameData(S.CAMS.cu.t),
};
process.stdout.write(JSON.stringify(out));
