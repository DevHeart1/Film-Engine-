// dump_scene.js: evaluate the shared 2D layout (lib.js + scene.js) in node and write it as JSON
// for the Blender build. Static set (city, windows, ledge) once; animated data per time sample.
//   node dump_scene.js <out.json>
const fs = require('fs'), path = require('path');
global.window = {};
const SH = path.join(__dirname, '..', 'shared');
eval(fs.readFileSync(path.join(SH, 'lib.js'), 'utf8'));
eval(fs.readFileSync(path.join(SH, 'scene.js'), 'utf8'));
const L = window.LIB, S = window.SCENE;
const r3 = v => Math.round(v * 1000) / 1000;
const R = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? r3(v) : v));
const FPS = 24, N = Math.round(S.DUR * FPS);
// character/cloth/fx samples on twos (held frames) + the two stills
const times = [];
for (let f = 0; f < N; f += 2) times.push(f / FPS);
times.push(2.9, S.CAMS.cu.t);
function sample(t) {
  const F = S.at(t), W = F.woman;
  const part = id => W.parts.find(p => p.id === id);
  return {
    t, pose: W.pose, head: W.head, mug: W.mug,
    scarfTail: part('scarfTail').spine,
    steam: F.steam, birds: F.birds, laundry: { line: F.laundry.line, cloths: F.laundry.cloths.map(c => ({ grid: c.grid, mat: c.mat })), pins: F.laundry.pins },
    plant: F.plant.leaves.map(l => ({ vein: l.vein, poly: l.poly, dark: l.dark })),
    hair: part('hair').blobs,
  };
}
// lights on ones: hero window state + star twinkle for every output frame
const ones = [];
for (let f = 0; f < N; f++) {
  const t = f / FPS, F = S.at(t);
  ones.push({ t, star: F.star, wins: F.wins.filter(w => w.hero).map(w => w.on) });
}
const F0 = S.at(0);
const out = {
  fps: FPS, frames: N, cams: S.CAMS, pal: S.PAL,
  city: { layers: S.CITY.layers.map(l => ({ name: l.name, blocks: l.blocks.map(b => ({ x: b.x, w: b.w, top: b.top, base: b.base, kind: b.kind, poly: b.poly, antenna: b.antenna, tower: !!b.tower, r: b.r })) })), tower: S.CITY.tower,
    wins: S.CITY.wins.map(w => ({ x: w.x, y: w.y, w: w.w, h: w.h, lit: w.lit, on: w.on === undefined ? null : w.on, hero: !!w.hero, flick: w.flick })) },
  ledge: S.LEDGE, laundryStatic: { pole: F0.laundry.pole, chimney: F0.laundry.chimney, chimneyCap: F0.laundry.chimneyCap },
  plantStatic: { pot: F0.plant.pot, rim: F0.plant.rim },
  samples: times.map(t => R(sample(t))), ones: R(ones),
};
fs.writeFileSync(process.argv[2], JSON.stringify(R(out)));
console.log('wrote', process.argv[2], times.length, 'samples,', N, 'frames on ones');
