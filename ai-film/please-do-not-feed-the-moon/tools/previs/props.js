// The previs props: the boat and its fixed dressing, the rod and reel, the two floats, the hook, the two lines.
// Every measurement comes from spec.js (BOAT, COL) or from the prop reference prompts (prompts/refs/PROP_P01..P05).
// Frames: the boat is built in its own frame (spec.js: +Y up, bow +X, starboard +Z, waterline y = 0).
// Everything is MeshStandardMaterial, rough and matte, casting and receiving shadows; nothing is emissive.
// Textures are generated on canvases (seeded, so every run is identical); no image files are loaded.
//
// API (all lengths metres):
//   makeBoat() -> { group, parts }  parts: hull, keelStem, transom, rails, ribs, risers, floor, thwarts{stern,middle,bow},
//       oarlocks[2], crossbeam, oar, bucket, baitTin, tackleBox, beamEnds{starboard,port} (centre of each end face),
//       beamEndUnder{starboard,port} (under the middle of each protruding end: where a hook bears).
//       parts.oar: local +X runs handle -> blade, origin at its middle, blade flat in XZ; userData.handle/.bladeTip.
//       Reparent with parent.attach(parts.oar) to keep its world placement.
//   hullHalfWidth(x, y): half-width of the hull's mould surface at boat (x, y), 0 outside.
//   makeRod() -> { group, update(butt, dir, bend, opts), tip, reelPos, length }. Add group to the parent with an
//       identity transform; update() works in the parent's frame. bend = the tip's sideways displacement (Vector3 or
//       null); the rod is inextensible, curving most toward the tip. opts: { cut, crank (radians), under (Vector3:
//       the side the reel and guides hang on, default -Y) }. tip/reelPos are Vector3s refreshed by update().
//   makeSmallFloat(), makeGiantFloat() -> Group (origin at the body's centre) with .topEye (inside top of the eye,
//       where a taut line bears) and .bottomLoop (inside bottom of the loop).
//   makeHook() -> Group (eye centre at origin, hook in its XY plane, point on -X) with .bendBottom and .eyeTop.
//   hookCatchPose(side) -> { position, quaternion, yaw, roll } of the hook in the BOAT frame, caught under that
//       end of the crossbeam with its bar clear of the planking (side +1 starboard, -1 port).
//   makeThinLine(), makeBigLine() -> { object, setPoints(points) } (points: Vector3s or [x,y,z] arrays).
import * as THREE from 'three';
import { BOAT, COL } from './spec.js';

const V3 = THREE.Vector3;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(i, j, seed) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// value noise, optionally periodic in x (period px lattice cells)
function vnoise(x, y, seed, px = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  let x0 = xi, x1 = xi + 1;
  if (px) { x0 = ((x0 % px) + px) % px; x1 = ((x1 % px) + px) % px; }
  const a = hash2(x0, yi, seed), b = hash2(x1, yi, seed), c = hash2(x0, yi + 1, seed), d = hash2(x1, yi + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
function fbm(x, y, seed, oct = 4, px = 0) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { s += a * vnoise(x * f, y * f, seed + o * 31, px ? px * f : 0); n += a; a *= 0.5; f *= 2; }
  return s / n;
}
const rgb = (hex, k = 1) => [((hex >> 16) & 255) * k, ((hex >> 8) & 255) * k, (hex & 255) * k];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// ---------------------------------------------------------------- materials, textures

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });
}
function withShadows(root) {
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}
function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}
function canvasTex(c, srgb = true) {
  if (!c) return null;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const TEX = {};
const cached = (name, make) => (name in TEX ? TEX[name] : (TEX[name] = make()));

// The hull planking: u along the boat (transom 0 .. stem 1), v round the girth (keel 0 .. sheer 1); six strakes.
// outer: weathered grey-brown, dark and damp below a faint water line, a shadow under every lap, rivet rows.
function hullTexture(outer) {
  return cached(outer ? 'hullOut' : 'hullIn', () => {
    const W = outer ? 2048 : 1024, H = outer ? 1024 : 512;
    const c = makeCanvas(W, H); if (!c) return null;
    const g = c.getContext('2d'); const R = mulberry32(outer ? 11 : 23);
    const N = BOAT.planks, band = H / N, k = W / 2048;
    const base = rgb(COL.hullWood), wet = rgb(COL.hullWoodWet);
    for (let i = 0; i < N; i++) {
      const y0 = (1 - (i + 1) / N) * H; // top of strake i in the canvas (its upper edge)
      const tone = 0.95 + 0.22 * R();
      g.fillStyle = css([base[0] * tone, base[1] * tone, base[2] * tone * 0.98]); g.fillRect(0, y0, W, band + 1);
      // grain: long, slightly wavy streaks along the plank
      for (let n = 0; n < 150 * k + 40; n++) {
        const yy = y0 + R() * band, x0 = R() * W * 1.2 - W * 0.1, len = (200 + R() * 1400) * k;
        const dark = R() < 0.5;
        g.strokeStyle = dark ? `rgba(18,13,9,${0.08 + 0.18 * R()})` : `rgba(175,158,135,${0.06 + 0.12 * R()})`;
        g.lineWidth = (0.6 + 1.6 * R()) * (outer ? 1 : 0.7);
        g.beginPath(); g.moveTo(x0, yy);
        const amp = 1 + R() * 3;
        g.bezierCurveTo(x0 + len / 3, yy + amp * (R() - 0.5) * 2, x0 + 2 * len / 3, yy + amp * (R() - 0.5) * 2, x0 + len, yy + (R() - 0.5) * 3);
        g.stroke();
      }
      // fine splits along the grain
      for (let n = 0; n < 10; n++) {
        const yy = y0 + band * (0.15 + 0.7 * R()), x0 = R() * W, len = (40 + R() * 160) * k;
        g.strokeStyle = 'rgba(8,6,4,0.55)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + len, yy + (R() - 0.5) * 2); g.stroke();
      }
      // knots
      for (let n = 0; n < 3; n++) {
        const cx = R() * W, cy = y0 + band * (0.25 + 0.5 * R()), rx = (6 + R() * 8) * k, ry = rx * 0.45;
        for (let r = 0; r < 4; r++) {
          g.strokeStyle = `rgba(20,14,9,${0.35 - r * 0.07})`; g.lineWidth = 1.2;
          g.beginPath(); g.ellipse(cx, cy, rx * (1 + r * 0.7), ry * (1 + r * 0.5), 0, 0, Math.PI * 2); g.stroke();
        }
        g.fillStyle = 'rgba(15,10,6,0.6)'; g.beginPath(); g.ellipse(cx, cy, rx * 0.6, ry * 0.6, 0, 0, Math.PI * 2); g.fill();
      }
    }
    // damp, darker toward the keel (outside: below a faint water line ~20 cm up; inside: the bilge)
    const wl = outer ? 0.34 : 0.2;
    const gr = g.createLinearGradient(0, H, 0, (1 - wl - 0.06) * H);
    gr.addColorStop(0, css(wet, outer ? 0.85 : 0.7)); gr.addColorStop(0.82, css(wet, outer ? 0.55 : 0.35)); gr.addColorStop(1, css(wet, 0));
    g.fillStyle = gr; g.fillRect(0, (1 - wl - 0.06) * H, W, (wl + 0.06) * H);
    if (outer) {
      // the faint water line: a ragged pale-grey tide mark
      for (let x = 0; x < W; x += 3) {
        const y = (1 - wl) * H + Math.sin(x * 0.01) * 3 + (R() - 0.5) * 4;
        g.fillStyle = `rgba(150,148,138,${0.10 + 0.10 * R()})`; g.fillRect(x, y - 1, 3, 2 + R() * 2);
      }
      // scrapes and gouges, mostly low on the hull
      for (let n = 0; n < 90; n++) {
        const x = R() * W, y = H * (1 - Math.pow(R(), 1.7) * 0.75), len = (10 + R() * 60) * k;
        g.strokeStyle = R() < 0.6 ? `rgba(135,118,96,${0.20 + 0.25 * R()})` : 'rgba(10,8,6,0.45)';
        g.lineWidth = 0.8 + R() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (R() - 0.5) * 6); g.stroke();
      }
    }
    // the laps: a hard shadow line under each overlap, a worn pale edge just above it, then the rivet row
    for (let i = 1; i < N; i++) {
      const yl = (1 - i / N) * H;
      const sh = g.createLinearGradient(0, yl - 1, 0, yl + (outer ? 9 : 5));
      sh.addColorStop(0, outer ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh; g.fillRect(0, yl - 1, W, outer ? 10 : 6);
      g.fillStyle = 'rgba(185,165,138,0.30)'; g.fillRect(0, yl - (outer ? 5 : 3), W, outer ? 3 : 2);
      const yr = (1 - i / N - 0.014) * H, step = (2048 / 4.2) * 0.065 * k;
      for (let x = step * (0.3 + 0.4 * R()); x < W; x += step * (0.9 + 0.2 * R())) {
        if (R() < 0.35) { g.fillStyle = 'rgba(60,32,16,0.28)'; g.fillRect(x - 1.5 * k, yr, 3 * k, (5 + R() * 10) * k); }
        g.fillStyle = 'rgba(12,11,10,0.95)'; g.beginPath(); g.arc(x, yr, 2.2 * k + 0.4, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(120,120,118,0.35)'; g.beginPath(); g.arc(x - 0.6 * k, yr - 0.6 * k, 0.8 * k + 0.2, 0, Math.PI * 2); g.fill();
      }
    }
    // nail rows where the planks are fastened to the frames
    for (const xf of FRAME_X) {
      const x = ((xf + 2.1) / 4.2) * W;
      for (let i = 0; i < N; i++) {
        const y = (1 - (i + 0.5) / N) * H;
        g.fillStyle = 'rgba(14,12,10,0.8)'; g.beginPath(); g.arc(x, y, 1.6 * k + 0.4, 0, Math.PI * 2); g.fill();
      }
    }
    return canvasTex(c);
  });
}
// damp sheen only along the bottom: roughness map for the outer planking
function hullRoughTexture() {
  return cached('hullRough', () => {
    const c = makeCanvas(16, 256); if (!c) return null; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 256, 0, 0);
    gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(0.3, '#a8a8a8'); gr.addColorStop(0.42, '#ebebeb'); gr.addColorStop(1, '#f0f0f0');
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
    return canvasTex(c, false);
  });
}
// a neutral wood-grain detail (multiplied by each material's colour): one texture tile = 1 m x 0.25 m, grain along u
function grainTexture(seed = 5) {
  return cached('grain' + seed, () => {
    const W = 1024, H = 256; const c = makeCanvas(W, H); if (!c) return null;
    const g = c.getContext('2d'); const R = mulberry32(seed);
    g.fillStyle = '#ececec'; g.fillRect(0, 0, W, H);
    for (let n = 0; n < 700; n++) {
      const y = R() * H, x0 = R() * W * 1.4 - W * 0.2, len = 80 + R() * 700, dark = R() < 0.7;
      g.strokeStyle = dark ? `rgba(40,30,22,${0.10 + 0.25 * R()})` : `rgba(255,250,240,${0.10 + 0.2 * R()})`;
      g.lineWidth = 0.6 + R() * 1.8;
      g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + len / 3, y + (R() - 0.5) * 6, x0 + 2 * len / 3, y + (R() - 0.5) * 6, x0 + len, y + (R() - 0.5) * 4); g.stroke();
    }
    for (let n = 0; n < 25; n++) { // splits
      const y = R() * H, x0 = R() * W, len = 20 + R() * 120;
      g.strokeStyle = 'rgba(20,14,10,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + len, y + (R() - 0.5) * 2); g.stroke();
    }
    // wrap the tile seamlessly in u by cross-fading the ends
    const t = canvasTex(c); return t;
  });
}
function rotatedGrain(seed, rot) {
  return cached(`grain${seed}r${rot}`, () => {
    const b = grainTexture(seed); if (!b) return null;
    const t = b.clone(); t.rotation = rot; t.center.set(0.5, 0.5); t.needsUpdate = true; return t;
  });
}
function endGrainTexture() {
  return cached('endGrain', () => {
    const c = makeCanvas(128, 128); if (!c) return null; const g = c.getContext('2d'); const R = mulberry32(77);
    g.fillStyle = '#d8d0c6'; g.fillRect(0, 0, 128, 128);
    const cx = 30 + R() * 20, cy = -20 - R() * 30;
    for (let r = 8; r < 220; r += 3 + R() * 3) {
      g.strokeStyle = `rgba(40,28,20,${0.25 + 0.3 * R()})`; g.lineWidth = 1 + R();
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    for (let n = 0; n < 6; n++) { // checks (radial cracks)
      const a = Math.PI * (0.2 + 0.6 * R()); g.strokeStyle = 'rgba(10,6,4,0.8)'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); g.lineTo(cx + Math.cos(a) * 170, cy + Math.sin(a) * 170); g.stroke();
    }
    return canvasTex(c);
  });
}
// neutral pitted-iron detail (colour comes from the material or vertex colours); also used as its bump map
function ironTexture() {
  return cached('iron', () => {
    const S = 512; const c = makeCanvas(S, S); if (!c) return null; const g = c.getContext('2d'); const R = mulberry32(31);
    const img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = fbm(x / 64, y / 64, 7, 4, 8), m = fbm(x / 18, y / 18, 9, 2, 28);
      const v = 200 + (n - 0.5) * 70 + (m - 0.5) * 30;
      const i = (y * S + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = clamp(v, 0, 255); img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let n = 0; n < 1400; n++) { // pits
      const x = R() * S, y = R() * S, r = 1 + Math.pow(R(), 3) * 4.5;
      g.fillStyle = `rgba(40,40,40,${0.3 + 0.35 * R()})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(x + r * 0.5, y + r * 0.5, r * 0.6, 0, Math.PI * 2); g.fill();
    }
    for (let n = 0; n < 60; n++) { // hammer facets
      const x = R() * S, y = R() * S;
      g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
      g.beginPath(); g.ellipse(x, y, 20 + R() * 30, 8 + R() * 10, R() * Math.PI, 0, Math.PI * 2); g.fill();
    }
    return canvasTex(c);
  });
}
function ironBump() {
  return cached('ironBump', () => { const t = ironTexture(); if (!t) return null; const b = t.clone(); b.colorSpace = THREE.NoColorSpace; b.needsUpdate = true; return b; });
}
function galvTexture() {
  return cached('galv', () => {
    const S = 256; const c = makeCanvas(S, S); if (!c) return null; const g = c.getContext('2d'); const R = mulberry32(41);
    g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, S, S);
    for (let n = 0; n < 500; n++) { // zinc spangle
      const x = R() * S, y = R() * S, r = 4 + R() * 12, v = 200 + R() * 55;
      g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.beginPath();
      const k = 5 + (R() * 3) | 0; for (let j = 0; j < k; j++) { const a = (j / k) * Math.PI * 2 + R() * 0.5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill();
    }
    for (let n = 0; n < 40; n++) { // dull smudges
      const x = R() * S, y = R() * S; g.fillStyle = `rgba(70,72,74,${0.06 + 0.1 * R()})`;
      g.beginPath(); g.ellipse(x, y, 10 + R() * 30, 5 + R() * 15, R() * 3, 0, Math.PI * 2); g.fill();
    }
    return canvasTex(c);
  });
}
// tackle box: dark grey paint, chipped to bare steel at the corners and edges of every face (box UVs are 0..1 per face)
function tackleTexture() {
  return cached('tackle', () => {
    const S = 256; const c = makeCanvas(S, S); if (!c) return null; const g = c.getContext('2d'); const R = mulberry32(53);
    const p = rgb(COL.tackleBox); g.fillStyle = css(p); g.fillRect(0, 0, S, S);
    for (let n = 0; n < 300; n++) { const x = R() * S, y = R() * S; g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '120,124,128'},0.06)`; g.fillRect(x, y, 6 + R() * 20, 2 + R() * 8); }
    const chip = (x, y, r) => {
      g.fillStyle = 'rgba(150,154,158,0.95)'; g.beginPath();
      for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; const rr = r * (0.5 + R() * 0.8); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.fill(); g.strokeStyle = 'rgba(20,20,22,0.6)'; g.lineWidth = 1; g.stroke();
    };
    for (let n = 0; n < 90; n++) { // along the edges
      const t = R() * S, e = Math.pow(R(), 2) * 10, side = (R() * 4) | 0;
      const [x, y] = side === 0 ? [t, e] : side === 1 ? [t, S - e] : side === 2 ? [e, t] : [S - e, t];
      chip(x, y, 2 + R() * 6);
    }
    for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S]]) for (let n = 0; n < 6; n++) chip(cx + (R() - 0.5) * 30, cy + (R() - 0.5) * 30, 5 + R() * 9);
    for (let n = 0; n < 8; n++) chip(R() * S, R() * S, 1.5 + R() * 3);
    for (let n = 0; n < 25; n++) { const x = R() * S, y = R() * S; g.strokeStyle = 'rgba(140,144,148,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 20); g.stroke(); }
    return canvasTex(c);
  });
}
function smallFloatTexture() {
  return cached('smallFloat', () => {
    const W = 512, H = 256; const c = makeCanvas(W, H); if (!c) return null; const g = c.getContext('2d'); const R = mulberry32(61);
    const e = rgb(COL.floatPaint); g.fillStyle = css(e); g.fillRect(0, 0, W, H);
    for (let n = 0; n < 200; n++) { const x = R() * W, y = R() * H; g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},0.035)`; g.beginPath(); g.arc(x, y, 3 + R() * 10, 0, Math.PI * 2); g.fill(); }
    for (let n = 0; n < 6; n++) { // a few small scuffs showing pale balsa at the lower end
      const x = R() * W, y = H * (0.86 + R() * 0.1);
      g.fillStyle = 'rgba(214,196,160,0.9)'; g.beginPath(); g.ellipse(x, y, 3 + R() * 6, 1.5 + R() * 2.5, R() * 0.6, 0, Math.PI * 2); g.fill();
    }
    return canvasTex(c);
  });
}
// the giant float: thick emerald paint crazed into hand-sized plates, chipped along the cracks, worn through to dark
// ancient timber in patches (most of them low down), long splits along the grain in the bare wood. u around, v bottom..top.
function giantFloatTextures() {
  return cached('giantFloat', () => {
    const W = 1536, H = 1152; // ~10 m round by ~7.5 m along the profile: ~1.5 px per cm both ways
    const c = makeCanvas(W, H), cb = makeCanvas(W, H); if (!c) return { map: null, bump: null };
    const g = c.getContext('2d'), gb = cb.getContext('2d');
    const img = g.createImageData(W, H), bimg = gb.createImageData(W, H);
    const GX = 48, GY = 36, cw = W / GX, ch = H / GY; // ~21 cm cells: hand-sized paint plates
    const sx = new Float32Array(GX * GY), sy = new Float32Array(GX * GY);
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      sx[j * GX + i] = (i + 0.15 + 0.7 * hash2(i, j, 91)) * cw; sy[j * GX + i] = (j + 0.15 + 0.7 * hash2(i, j, 92)) * ch;
    }
    const em = rgb(COL.floatPaint), wood = [62, 46, 33];
    for (let y = 0; y < H; y++) {
      const v = 1 - y / H; // 0 bottom .. 1 top
      const cj = Math.floor(y / ch);
      for (let x = 0; x < W; x++) {
        const ci = Math.floor(x / cw);
        let f1 = 1e9, f2 = 1e9;
        for (let dj = -1; dj <= 1; dj++) {
          const jj = cj + dj; if (jj < 0 || jj >= GY) continue;
          for (let di = -1; di <= 1; di++) {
            let ii = ci + di, off = 0;
            if (ii < 0) { ii += GX; off = -W; } else if (ii >= GX) { ii -= GX; off = W; }
            const dx = x - (sx[jj * GX + ii] + off), dy = y - sy[jj * GX + ii];
            const d = dx * dx + dy * dy;
            if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
          }
        }
        const edge = Math.sqrt(f2) - Math.sqrt(f1); // distance to the crack network (px)
        const u = x / W;
        const nLow = fbm(u * 6, v * 4.5, 3, 4, 6);
        const nChip = fbm(u * 60, v * 45, 5, 3, 60);
        // worn-through patches, mostly toward the lower end
        const wearBias = 0.70 - 0.34 * Math.pow(1 - v, 2.2) - 0.06 * Math.exp(-Math.pow((v - 0.42) / 0.05, 2));
        const bareWear = nLow > wearBias + 0.08 * (nChip - 0.5);
        const bareChip = edge < 1 + 7 * (nChip - 0.58) * (1.3 - v) && nChip > 0.58;
        const bare = bareWear || bareChip;
        const crack = 1 - sstep(0.35, 1.5, edge);
        const i4 = (y * W + x) * 4;
        let r, gg, b, h;
        if (bare) {
          const grain = vnoise(x * 0.35, y * 0.012, 17, 0) * 0.6 + vnoise(x * 1.3, y * 0.05, 19, 0) * 0.4;
          const split = vnoise(x * 0.9, y * 0.004, 23, 0) > 0.93 ? 0.35 : 1;
          const k = (0.75 + 0.5 * grain) * split;
          r = wood[0] * k; gg = wood[1] * k; b = wood[2] * k; h = 70 + 40 * grain * split;
        } else {
          const k = 0.86 + 0.22 * nLow + 0.08 * (nChip - 0.5);
          r = em[0] * k; gg = em[1] * k; b = em[2] * k;
          h = 205 + 30 * (nChip - 0.5);
          if (crack > 0) { const kk = 1 - 0.8 * crack; r = lerp(r, wood[0] * 0.5, crack * 0.6) * kk + 0; gg *= kk; b *= kk; h = h * (1 - crack) + 50 * crack; }
          else if (edge < 5) { r *= 1.08; gg *= 1.08; b *= 1.08; h += 10; } // paint lifting at the plate edges
        }
        img.data[i4] = r; img.data[i4 + 1] = gg; img.data[i4 + 2] = b; img.data[i4 + 3] = 255;
        bimg.data[i4] = bimg.data[i4 + 1] = bimg.data[i4 + 2] = h; bimg.data[i4 + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0); gb.putImageData(bimg, 0, 0);
    return { map: canvasTex(c), bump: canvasTex(cb, false) };
  });
}

// ---------------------------------------------------------------- geometry helpers

// Loft a sequence of rings (each an array of Vector3, same count) into a solid with sharp edges between ring faces
// and smooth shading along its length. uvU: per-ring u values (metres along); faces get v in metres across.
function loftRings(rings, { closed = true, caps = true, uvScale = 1 } = {}) {
  const n = rings[0].length, faces = closed ? n : n - 1;
  const pos = [], uv = [], idx = [];
  const along = [0];
  for (let r = 1; r < rings.length; r++) {
    let c0 = new V3(), c1 = new V3();
    for (const p of rings[r - 1]) c0.add(p); for (const p of rings[r]) c1.add(p);
    along.push(along[r - 1] + c0.distanceTo(c1) / n);
  }
  // which winding faces outward? test the middle ring against its own centroid
  let flip = false;
  {
    const r = Math.max(0, Math.min(rings.length - 2, (rings.length / 2) | 0)), ring = rings[r], ctr = new V3();
    for (const p of ring) ctr.add(p); ctr.multiplyScalar(1 / n);
    let sc = 0; const e1 = new V3(), e2 = new V3(), mid = new V3();
    for (let f = 0; f < faces; f++) {
      const a = f, b = (f + 1) % n;
      e1.subVectors(rings[r + 1][a], ring[a]); e2.subVectors(ring[b], ring[a]);
      mid.addVectors(ring[a], ring[b]).multiplyScalar(0.5).sub(ctr);
      sc += e1.cross(e2).dot(mid);
    }
    flip = sc < 0;
  }
  for (let f = 0; f < faces; f++) {
    const a = f, b = (f + 1) % n, base = pos.length / 3;
    for (let r = 0; r < rings.length; r++) {
      const pa = rings[r][a], pb = rings[r][b], w = pa.distanceTo(pb);
      pos.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
      uv.push(along[r] * uvScale, 0, along[r] * uvScale, w * 4 * uvScale);
    }
    for (let r = 0; r < rings.length - 1; r++) {
      const i0 = base + r * 2, i1 = i0 + 1, i2 = i0 + 2, i3 = i0 + 3;
      if (flip) idx.push(i0, i1, i2, i1, i3, i2); else idx.push(i0, i2, i1, i1, i2, i3);
    }
  }
  if (caps) {
    const cen = (ring) => { const c = new V3(); for (const p of ring) c.add(p); return c.multiplyScalar(1 / ring.length); };
    for (const [ri, rj] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const base = pos.length / 3, ring = rings[ri];
      const out = cen(ring).sub(cen(rings[rj])); // the cap faces away from its neighbour ring
      const nn = new V3(); // Newell normal of the ring polygon
      for (let k = 0; k < n; k++) { const p = ring[k], q = ring[(k + 1) % n]; nn.x += (p.y - q.y) * (p.z + q.z); nn.y += (p.z - q.z) * (p.x + q.x); nn.z += (p.x - q.x) * (p.y + q.y); }
      const rev = nn.dot(out) < 0;
      for (const p of ring) { pos.push(p.x, p.y, p.z); uv.push(p.x, p.y); }
      for (let k = 1; k < n - 1; k++) rev ? idx.push(base, base + k + 1, base + k) : idx.push(base, base + k, base + k + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
// Tube along a polyline with per-point radii, rotation-minimising frames. Returns BufferGeometry with uv (u round, v metres*vScale).
function tubeGeometry(points, radii, radial = 12, { closed = false, caps = true, vScale = 1, startNormal = null } = {}) {
  const N = points.length;
  const T = [], Nn = [], B = [];
  for (let i = 0; i < N; i++) {
    const a = closed ? points[(i - 1 + N) % N] : points[Math.max(0, i - 1)];
    const b = closed ? points[(i + 1) % N] : points[Math.min(N - 1, i + 1)];
    T.push(new V3().subVectors(b, a).normalize());
  }
  let n0 = startNormal ? startNormal.clone() : new V3(0, 0, 1);
  if (Math.abs(n0.dot(T[0])) > 0.9) n0 = new V3(1, 0, 0);
  n0.sub(T[0].clone().multiplyScalar(n0.dot(T[0]))).normalize();
  Nn.push(n0); B.push(new V3().crossVectors(T[0], n0));
  for (let i = 1; i < N; i++) {
    const n = Nn[i - 1].clone(); n.sub(T[i].clone().multiplyScalar(n.dot(T[i]))).normalize();
    Nn.push(n); B.push(new V3().crossVectors(T[i], n));
  }
  const pos = [], nor = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < N; i++) {
    if (i > 0) acc += points[i].distanceTo(points[i - 1]);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const nx = Nn[i].x * ca + B[i].x * sa, ny = Nn[i].y * ca + B[i].y * sa, nz = Nn[i].z * ca + B[i].z * sa;
      const r = radii[i];
      pos.push(points[i].x + nx * r, points[i].y + ny * r, points[i].z + nz * r);
      nor.push(nx, ny, nz); uv.push(j / radial, acc * vScale);
    }
  }
  const segs = closed ? N : N - 1;
  for (let i = 0; i < segs; i++) {
    const i0 = i, i1 = (i + 1) % N;
    for (let j = 0; j < radial; j++) {
      const a = i0 * (radial + 1) + j, b = i1 * (radial + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  if (!closed && caps) {
    for (const [i, s] of [[0, -1], [N - 1, 1]]) {
      if (radii[i] < 1e-5) continue;
      const base = pos.length / 3;
      pos.push(points[i].x, points[i].y, points[i].z); nor.push(T[i].x * s, T[i].y * s, T[i].z * s); uv.push(0.5, 0.5);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); nor.push(T[i].x * s, T[i].y * s, T[i].z * s); uv.push(0.5, 0.5);
      }
      for (let j = 0; j < radial; j++) s > 0 ? idx.push(base, base + 1 + j, base + 2 + j) : idx.push(base, base + 2 + j, base + 1 + j);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}
// BoxGeometry whose UVs are in metres (so wood grain is not stretched), grain along x on the long faces
function box(w, h, d, grainZ = false) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i);
    if (grainZ && f >= 2 && f <= 3) uv.setXY(i, v * d, u * w * 4); // top/bottom: grain along z
    else uv.setXY(i, u * dims[f][0], v * dims[f][1] * 4);
  }
  return g;
}
function basisQuat(ex, ey, ez) { return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez)); }
function placeCylinder(mesh, a, b) { // unit cylinder (height 1 along y) from a to b
  const d = new V3().subVectors(b, a), L = d.length();
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.multiplyScalar(1 / Math.max(L, 1e-9)));
  mesh.scale.set(1, Math.max(L, 1e-6), 1);
}

// ---------------------------------------------------------------- the hull shape (shared by every boat part)
// A section at station x0 is a cubic Bezier from the keel (z = 0) to the top of the planking (z = halfBeam):
// a flat-floored round bilge amidships with flared topsides, sharpening to a V toward the bow. The top of the
// planking is RAIL_H below spec's sheer (the capping rail's top IS the sheer). The planking meets the keel KEEL_H
// above spec's keel line (the keel timber's underside IS spec's keel). Two small deformations: the forefoot is
// swept back so the stem curves (FORE at the keel), and the transom is raked (its foot RAKE forward of its top).
const RAIL_H = 0.03, RAIL_W = 0.058, KEEL_H = 0.045, KEEL_W = 0.06, LAP = 0.017, FORE = 0.22, RAKE = 0.10;
const FRAME_X = []; for (let x = -1.86; x < 1.9; x += 0.255) FRAME_X.push(+x.toFixed(3));

function section(x0) {
  const b = sstep(0.0, 2.05, x0), st = sstep(-1.0, -2.1, x0);
  return {
    x0, hb: BOAT.halfBeam(x0), kl: BOAT.keel(x0) + KEEL_H, top: BOAT.sheer(x0) - RAIL_H,
    get D() { return this.top - this.kl; },
    a1: lerp(lerp(0.80, 0.86, st), 0.34, b), b1: lerp(0.012, 0.22, b),
    a2: lerp(0.965, 0.80, b), b2: lerp(0.19, 0.56, b),
  };
}
function secEval(S, t, out) {
  const u = 1 - t, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
  const d1 = 3 * u * u - 6 * u * t, d2 = 6 * u * t - 3 * t * t, d3 = 3 * t * t;
  const D = S.D;
  out[0] = S.hb * (b1 * S.a1 + b2 * S.a2 + b3);
  out[1] = S.kl + D * (b1 * S.b1 + b2 * S.b2 + b3);
  out[2] = S.hb * (d1 * S.a1 + d2 * S.a2 + d3);
  out[3] = D * (d1 * S.b1 + d2 * S.b2 + d3);
  return out;
}
const _e = [0, 0, 0, 0];
function arcTable(S, n = 48) {
  const L = new Float32Array(n + 1); let pz = 0, py = S.kl, acc = 0;
  for (let i = 1; i <= n; i++) { secEval(S, i / n, _e); acc += Math.hypot(_e[0] - pz, _e[1] - py); pz = _e[0]; py = _e[1]; L[i] = acc; }
  return L;
}
function tForS(L, s) {
  const n = L.length - 1, target = clamp(s, 0, 1) * L[n];
  let lo = 0, hi = n;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] < target) lo = m; else hi = m; }
  const seg = L[hi] - L[lo]; return (lo + (seg > 1e-9 ? (target - L[lo]) / seg : 0)) / n;
}
function deformX(x0, y, S) {
  const hf = clamp((y - S.kl) / S.D, 0, 1);
  let x = x0;
  if (x0 > 1.2) x -= FORE * Math.pow((x0 - 1.2) / 0.9, 2.5) * (1 - hf) * (1 - hf);
  if (x0 < -1.5) x += RAKE * Math.pow((-1.5 - x0) / 0.6, 2) * (1 - hf);
  return x;
}
// point on the planking at station x0, girth s (0 keel .. 1 top), offset `off` along the outward normal; side +1/-1
const _stCache = new Map();
function station(x0) {
  const k = Math.round(x0 * 10000);
  let st = _stCache.get(k);
  if (!st) { const S = section(x0); st = { S, L: arcTable(S) }; if (_stCache.size > 4000) _stCache.clear(); _stCache.set(k, st); }
  return st;
}
function hullPt(x0, s, off, side, out = new V3()) {
  const { S, L } = station(x0);
  secEval(S, tForS(L, s), _e);
  let nz = _e[3], ny = -_e[2]; const nl = Math.hypot(nz, ny) || 1; nz /= nl; ny /= nl;
  const z = _e[0] + nz * off, y = _e[1] + ny * off;
  return out.set(deformX(x0, y, S), y, side * z);
}
function lapOffset(s) { const f = s * BOAT.planks; const fr = f - Math.floor(f); return LAP * (1 - fr); }

// Mould half-width of the hull at boat (x, y), metres (0 outside the hull). Exported for other modules.
function hullHWExact(x, y) {
  let x0 = x, S = null, t = 0;
  for (let it = 0; it < 14; it++) {
    const xc = clamp(x0, -2.1, 2.1); S = section(xc);
    if (y < S.kl) return 0;
    if (y > S.top + RAIL_H + 1e-6) return 0;
    if (y >= S.top) t = 1;
    else { let a = 0, b = 1; for (let i = 0; i < 28; i++) { const m = (a + b) / 2; secEval(S, m, _e); if (_e[1] < y) a = m; else b = m; } t = (a + b) / 2; }
    const xd = deformX(xc, Math.min(y, S.top), S);
    const dx = x - xd; x0 = xc + dx;
    if (Math.abs(dx) < 1e-5) break;
  }
  if (x0 > 2.1 + 1e-4 || x0 < -2.1 - 1e-4) return 0;
  secEval(S, t, _e); return Math.max(0, _e[0]);
}
let HW = null;
const HW_X0 = -2.2, HW_X1 = 2.25, HW_Y0 = -0.26, HW_Y1 = 0.72, HW_NX = 179, HW_NY = 99;
function hwTable() {
  if (!HW) {
    HW = new Float32Array(HW_NX * HW_NY);
    for (let j = 0; j < HW_NY; j++) for (let i = 0; i < HW_NX; i++)
      HW[j * HW_NX + i] = hullHWExact(HW_X0 + (HW_X1 - HW_X0) * i / (HW_NX - 1), HW_Y0 + (HW_Y1 - HW_Y0) * j / (HW_NY - 1));
  }
  return HW;
}
function hwFast(x, y) { // table only (no exact solve at the hull's edges)
  const T = hwTable();
  const fx = (x - HW_X0) / (HW_X1 - HW_X0) * (HW_NX - 1), fy = (y - HW_Y0) / (HW_Y1 - HW_Y0) * (HW_NY - 1);
  if (fx < 0 || fy < 0 || fx > HW_NX - 1 || fy > HW_NY - 1) return 0;
  const i = Math.min(HW_NX - 2, Math.floor(fx)), j = Math.min(HW_NY - 2, Math.floor(fy)), u = fx - i, v = fy - j;
  return lerp(lerp(T[j * HW_NX + i], T[j * HW_NX + i + 1], u), lerp(T[(j + 1) * HW_NX + i], T[(j + 1) * HW_NX + i + 1], u), v);
}
export function hullHalfWidth(x, y) {
  hwTable();
  const fx = (x - HW_X0) / (HW_X1 - HW_X0) * (HW_NX - 1), fy = (y - HW_Y0) / (HW_Y1 - HW_Y0) * (HW_NY - 1);
  if (fx < 0 || fy < 0 || fx > HW_NX - 1 || fy > HW_NY - 1) return 0;
  const i = Math.min(HW_NX - 2, Math.floor(fx)), j = Math.min(HW_NY - 2, Math.floor(fy)), u = fx - i, v = fy - j;
  const a = HW[j * HW_NX + i], b = HW[j * HW_NX + i + 1], c = HW[(j + 1) * HW_NX + i], d = HW[(j + 1) * HW_NX + i + 1];
  if (Math.min(a, b, c, d) <= 0) return hullHWExact(x, y); // near an edge of the hull: solve exactly
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function hullNormal(x, y, side) { // outward normal of the mould surface at (x, y) on one side
  const e = 0.01, hx = (hullHalfWidth(x + e, y) - hullHalfWidth(x - e, y)) / (2 * e), hy = (hullHalfWidth(x, y + e) - hullHalfWidth(x, y - e)) / (2 * e);
  return new V3(-hx, -hy, 1).normalize().multiply(new V3(1, 1, side));
}

// ---------------------------------------------------------------- the boat

export function makeBoat() {
  const group = new THREE.Group(); group.name = 'boat';
  const parts = {};
  const N = BOAT.planks;

  // materials
  const mHullOut = std(0xffffff, { map: hullTexture(true), roughnessMap: hullRoughTexture(), roughness: 1, side: THREE.FrontSide });
  const mHullIn = std(0xffffff, { map: hullTexture(false), roughness: 0.92, side: THREE.BackSide });
  if (!mHullOut.map) { mHullOut.color.setHex(COL.hullWood); mHullIn.color.setHex(COL.hullWood); }
  const grain = grainTexture(5), grainR = rotatedGrain(5, Math.PI / 2);
  const mOak = std(COL.oak, { map: grain, roughness: 0.88 });
  const mOakDark = std(0x2e241c, { map: grain, roughness: 0.9 });
  const mPale = std(COL.gunwale, { map: grain, roughness: 0.82 });
  const mSeat = std(COL.gunwale, { map: grainR, roughness: 0.82 });
  const mFloor = std(0x3b322b, { map: grain, roughness: 0.78 }); // dark from soaking
  const mTransom = std(COL.hullWood, { map: grain, roughness: 0.9 });
  const mEnd = std(0x5a4838, { map: endGrainTexture(), roughness: 0.95 });
  const mIron = std(COL.iron, { map: ironTexture(), bumpMap: ironBump(), bumpScale: 0.6, roughness: 0.72, metalness: 0.25 });
  const mRivet = std(0x161616, { roughness: 0.6, metalness: 0.3 });

  // --- hull planking: six strakes a side, each overlapping the one below (a stepped lap with a downward face)
  const NX = 72, GS = 4;
  const xs = []; for (let k = 0; k <= NX; k++) xs.push(-2.1 + 4.2 * k / NX);
  const pos = [], uv = [], idx = [];
  const P = new V3();
  const strip = (rows, side) => { // rows: [{s, off, v}], builds a (NX+1) x rows grid
    const base = pos.length / 3;
    for (const r of rows) for (let k = 0; k <= NX; k++) {
      hullPt(xs[k], r.s, r.off, side, P); pos.push(P.x, P.y, P.z); uv.push((xs[k] + 2.1) / 4.2, r.v);
    }
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < NX; k++) {
      const a = base + j * (NX + 1) + k, b = a + 1, d = a + NX + 1, c = d + 1;
      if (side > 0) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
    }
  };
  for (const side of [1, -1]) for (let i = 0; i < N; i++) {
    const s0 = i / N, s1 = (i + 1) / N;
    strip([{ s: s0, off: 0, v: s0 - 0.004 }, { s: s0, off: LAP, v: s0 - 0.004 }], side); // the lap's lower edge (in its own shadow)
    const rows = []; for (let j = 0; j <= GS; j++) rows.push({ s: lerp(s0, s1, j / GS), off: LAP * (1 - j / GS), v: lerp(s0, s1, j / GS) });
    strip(rows, side);
  }
  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hullGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hullGeo.setIndex(idx); hullGeo.computeVertexNormals();
  const hull = new THREE.Group(); hull.name = 'hull';
  const hullOut = new THREE.Mesh(hullGeo, mHullOut); hullOut.name = 'hullOutside';
  const hullIn = new THREE.Mesh(hullGeo, mHullIn); hullIn.name = 'hullInside';
  hull.add(hullOut, hullIn);

  // rivet heads along every lap (instanced low cones, catching the light)
  {
    const cone = new THREE.ConeGeometry(0.0065, 0.004, 6, 1, true); cone.translate(0, 0.002, 0);
    const list = [];
    for (const side of [1, -1]) for (let i = 1; i < N; i++) for (let x0 = -2.06; x0 < 2.04; x0 += 0.065) {
      const s = i / N + 0.012; list.push([x0, s, side]);
    }
    const inst = new THREE.InstancedMesh(cone, mRivet, list.length); inst.name = 'rivets';
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new V3(), b = new V3();
    list.forEach(([x0, s, side], n) => {
      hullPt(x0, s, lapOffset(s), side, a); hullPt(x0, s, lapOffset(s) + 0.01, side, b);
      q.setFromUnitVectors(new V3(0, 1, 0), b.sub(a).normalize());
      m.compose(a, q, new V3(1, 1, 1)); inst.setMatrixAt(n, m);
    });
    hull.add(inst);
  }
  group.add(hull); parts.hull = hull;

  // --- keel and stem: one oak timber along the centreline, curving up into the stem, its head proud of the sheer
  {
    const inner = [];
    for (let x0 = -2.1; x0 <= 2.1001; x0 += 0.05) { const S = section(x0); inner.push(new THREE.Vector2(deformX(x0, S.kl, S), S.kl)); }
    const S = section(2.1);
    for (let k = 1; k <= 20; k++) { const y = S.kl + S.D * (k / 20); inner.push(new THREE.Vector2(deformX(2.1, y, S), y)); }
    inner.push(new THREE.Vector2(2.1, BOAT.sheer(2.1) + 0.03));
    const outer = [], inn = [];
    for (let i = 0; i < inner.length; i++) {
      const a = inner[Math.max(0, i - 1)], b = inner[Math.min(inner.length - 1, i + 1)];
      const t = new THREE.Vector2().subVectors(b, a).normalize(), n = new THREE.Vector2(t.y, -t.x);
      outer.push(inner[i].clone().addScaledVector(n, KEEL_H)); inn.push(inner[i].clone().addScaledVector(n, -0.025));
    }
    const shape = new THREE.Shape([...outer, ...inn.reverse()]);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: KEEL_W - 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 1 });
    geo.translate(0, 0, -(KEEL_W - 0.008) / 2);
    const keel = new THREE.Mesh(geo, mOak); keel.name = 'keelAndStem';
    group.add(keel); parts.keelStem = keel;
  }

  // --- transom: a flat board raked back, filling the stern, its top level with the rails
  {
    const S = section(-2.1), pts = [];
    const up = new V3(-RAKE, S.D, 0).normalize(); // along the raked plane
    const bottom = new V3(deformX(-2.1, S.kl, S), S.kl, 0);
    const ez = new V3(0, 0, 1).cross(up).normalize(); // points aft (outboard of the transom)
    const Q = new V3();
    for (let k = 0; k <= 16; k++) { hullPt(-2.1, k / 16, 0, 1, Q); pts.push(new THREE.Vector2(Q.z, Q.clone().sub(bottom).dot(up))); }
    const hTop = BOAT.sheer(-2.1) - S.kl; // the board's top: level with the rail tops
    pts.push(new THREE.Vector2(pts[pts.length - 1].x, hTop / up.y));
    const all = [...pts, ...pts.slice(1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))];
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(all), { depth: 0.032, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 1 });
    const ex = new V3(0, 0, 1);
    const tr = new THREE.Mesh(geo, mTransom); tr.name = 'transom';
    tr.quaternion.copy(basisQuat(ex, up, ez));
    tr.position.copy(bottom).addScaledVector(ez, -0.036); // planks lap over its edges, its aft face flush with their ends
    group.add(tr); parts.transom = tr;
  }

  // --- capping rails along both gunwales (pale worn wood, chamfered edges), their tops at spec's sheer
  {
    const rails = new THREE.Group(); rails.name = 'rails';
    for (const side of [1, -1]) {
      const rings = [];
      for (let x0 = -2.1; x0 <= 2.035; x0 += 0.05) {
        const S = section(x0), Q = hullPt(x0, 1, 0, side);
        const z = Math.abs(Q.z) + 0.006, x = Q.x, yt = S.top + RAIL_H, yb = S.top - 0.012, w = RAIL_W / 2, c = 0.008;
        const ring = [[z + w, yb], [z + w, yt - c], [z + w - c, yt], [z - w + c, yt], [z - w, yt - c], [z - w, yb]];
        rings.push(ring.map(([zz, yy]) => new V3(x, yy, side * zz)));
      }
      const geo = loftRings(side > 0 ? rings : rings.map((r) => r.slice().reverse()), { uvScale: 1 });
      const m = new THREE.Mesh(geo, mPale); rails.add(m);
    }
    // breasthook: a small oak knee joining the rails behind the stem head
    const S = section(1.95), hb = BOAT.halfBeam(1.95);
    const shp = new THREE.Shape([new THREE.Vector2(1.84, -hb * 0.9), new THREE.Vector2(2.08, 0), new THREE.Vector2(1.84, hb * 0.9)]);
    const bg = new THREE.ExtrudeGeometry(shp, { depth: 0.03, bevelEnabled: false }); bg.rotateX(Math.PI / 2);
    const bh = new THREE.Mesh(bg, mPale); bh.position.y = BOAT.sheer(1.95) + 0.0; rails.add(bh);
    void S;
    group.add(rails); parts.rails = rails;
  }

  // --- ribs: close-set steamed oak frames inside, joggled over the laps, from gunwale to gunwale
  {
    const ribs = new THREE.Group(); ribs.name = 'ribs';
    const geos = [];
    for (const xf of FRAME_X) {
      const rings = [], w = 0.019;
      const ss = [];
      for (let i = 0; i < N; i++) { ss.push(i / N + 0.002, (i + 0.5) / N, (i + 1) / N - 0.002); }
      ss.push(0.985);
      const sAll = [...ss.slice().reverse().map((s) => -s), ...ss];
      for (const sv of sAll) {
        const side = sv < 0 ? -1 : 1, s = Math.abs(sv), lo = lapOffset(s) - 0.001;
        rings.push([hullPt(xf - w, s, lo, side), hullPt(xf + w, s, lo, side), hullPt(xf + w, s, -0.02, side), hullPt(xf - w, s, -0.02, side)]);
      }
      geos.push(loftRings(rings));
    }
    for (const g of geos) ribs.add(new THREE.Mesh(g, mOakDark));
    group.add(ribs); parts.ribs = ribs;
  }

  // --- risers (the stringers the thwarts sit on), along the inside of each side
  const seatBot = BOAT.seatTopY - BOAT.seatThick;
  {
    const risers = new THREE.Group(); risers.name = 'risers';
    for (const side of [1, -1]) {
      const rings = [];
      for (let x = -1.92; x <= 1.42; x += 0.08) {
        const yt = seatBot, yb = seatBot - 0.055;
        const zt = hullHalfWidth(x, yt) - 0.022, zb = hullHalfWidth(x, yb) - 0.022;
        rings.push([[zt, yt], [zt - 0.022, yt], [zb - 0.022, yb], [zb, yb]].map(([z, y]) => new V3(x, y, side * z)));
      }
      const geo = loftRings(side > 0 ? rings : rings.map((r) => r.slice().reverse()));
      risers.add(new THREE.Mesh(geo, mOakDark));
    }
    group.add(risers); parts.risers = risers;
  }

  // --- floorboards: slats laid fore and aft on bearers, top at spec's floorY
  {
    const floor = new THREE.Group(); floor.name = 'floorboards';
    const top = BOAT.floorY, th = 0.02, sw = 0.085, pitch = 0.11, yb = top - th;
    for (let k = -3; k <= 3; k++) {
      const zc = k * pitch, need = Math.abs(zc) + sw / 2 + 0.012;
      let x0 = null, x1 = null;
      for (let x = -1.78; x <= 1.36; x += 0.01) { if (hullHalfWidth(x, yb) >= need) { if (x0 === null) x0 = x; x1 = x; } }
      if (x0 === null || x1 - x0 < 0.3) continue;
      const len = x1 - x0, m = new THREE.Mesh(box(len, th, sw), mFloor);
      m.position.set((x0 + x1) / 2, top - th / 2, zc); floor.add(m);
    }
    for (const xb of [-1.6, -1.0, -0.4, 0.25, 0.85, 1.25]) {
      const yB = yb - 0.03, hw = Math.min(hullHalfWidth(xb, yB), hullHalfWidth(xb, yb)) - 0.015;
      if (hw < 0.05) continue;
      const m = new THREE.Mesh(box(0.045, 0.03, hw * 2), mOakDark); m.position.set(xb, yb - 0.015, 0); floor.add(m);
    }
    group.add(floor); parts.floor = floor;
  }

  // --- thwarts: three plain plank seats, ends cut to the hull, edges rounded by use
  {
    const thwarts = new THREE.Group(); thwarts.name = 'thwarts'; parts.thwarts = {};
    const bev = 0.006;
    for (const [name, xc] of Object.entries(BOAT.seats)) {
      const d = BOAT.seatDepth, yMid = BOAT.seatTopY - BOAT.seatThick / 2;
      const right = [];
      for (let k = 0; k <= 6; k++) {
        const x = xc - d / 2 + bev + (d - 2 * bev) * k / 6;
        const z = Math.min(hullHalfWidth(x, BOAT.seatTopY), hullHalfWidth(x, yMid), hullHalfWidth(x, seatBot)) - 0.006 - bev;
        right.push(new THREE.Vector2(x, -z));
      }
      const left = right.map((p) => new THREE.Vector2(p.x, -p.y)).reverse();
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape([...right, ...left]), { depth: BOAT.seatThick - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 1 });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, mSeat); m.name = name + 'Thwart'; m.position.y = seatBot + bev;
      thwarts.add(m); parts.thwarts[name] = m;
    }
    group.add(thwarts);
  }

  // --- two iron oarlocks in the gunwales just behind the middle seat, upright and empty
  {
    parts.oarlocks = [];
    const x = BOAT.oarlocksX, y = BOAT.sheer(x);
    for (const side of [1, -1]) {
      const ol = new THREE.Group(); ol.name = side > 0 ? 'oarlockStarboard' : 'oarlockPort';
      const z = side * (BOAT.halfBeam(x) + 0.006);
      const pad = new THREE.Mesh(box(0.16, 0.025, 0.07), mPale); pad.position.set(0, -0.012 + 0.0125, 0); ol.add(pad);
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0075, 6, 14, Math.PI), mIron);
      horn.rotation.z = Math.PI; horn.position.y = 0.085; ol.add(horn);
      for (const sx of [-1, 1]) { const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), mIron); tip.position.set(sx * 0.034, 0.085, 0); ol.add(tip); }
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.05, 8), mIron); neck.position.y = 0.038; ol.add(neck);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 10), mIron); plate.position.y = 0.016; ol.add(plate);
      ol.position.set(x, y, z);
      group.add(ol); parts.oarlocks.push(ol);
    }
  }

  // --- THE REINFORCED BOW CROSSBEAM: oak, 12 x 12 cm, its square-cut ends standing 15 cm out through both sides,
  // each passing through a square bolted iron plate; inside, an iron strap over it at each side, running down the planking.
  {
    const cb = new THREE.Group(); cb.name = 'crossbeam';
    const bx = BOAT.beamX, by = BOAT.beamY, bs = BOAT.beamSize, h = bs / 2;
    let zOut = 0;
    for (const dx of [-h, 0, h]) for (const dy of [-h, 0, h]) zOut = Math.max(zOut, hullHalfWidth(bx + dx, by + dy));
    zOut += LAP; // outside face of the planking where the beam passes through
    const halfLen = zOut + BOAT.beamProtrude;
    const beamGeo = box(bs, bs, halfLen * 2, true); // grain along the beam
    const beam = new THREE.Mesh(beamGeo, [mOak, mOak, mOak, mOak, mEnd, mEnd]); beam.name = 'beam';
    beam.position.set(bx, by, 0); cb.add(beam);
    parts.beamEnds = {}; parts.beamEndUnder = {};
    for (const side of [1, -1]) {
      // outside: square iron plate on the hull, bolted at its corners
      const zc = hullHalfWidth(bx, by);
      const n = hullNormal(bx, by, side);
      const ey = new V3(0, 1, 0).sub(n.clone().multiplyScalar(n.y)).normalize();
      const ex = new V3().crossVectors(ey, n);
      // the plate is bent to the planking: a 25 cm square patch of the hull surface, 9 mm thick
      const e = 0.01, hx = (hullHalfWidth(bx + e, by) - hullHalfWidth(bx - e, by)) / (2 * e), hy = (hullHalfWidth(bx, by + e) - hullHalfWidth(bx, by - e)) / (2 * e);
      const ax = 0.125 / Math.sqrt(1 + hx * hx), ay = 0.125 / Math.sqrt(1 + hy * hy), NP = 6;
      const zAt = (x, y, o) => side * (hullHalfWidth(x, y) + o);
      const prings = [];
      for (let i = 0; i <= NP; i++) {
        const x = bx - ax + 2 * ax * i / NP, ring = [];
        for (let j = 0; j <= NP; j++) { const y = by - ay + 2 * ay * j / NP; ring.push(new V3(x, y, zAt(x, y, LAP + 0.011))); }
        for (let j = NP; j >= 0; j--) { const y = by - ay + 2 * ay * j / NP; ring.push(new V3(x, y, zAt(x, y, LAP * 0.4))); }
        prings.push(ring);
      }
      const plate = new THREE.Mesh(loftRings(prings), mIron); plate.name = 'beamPlate'; cb.add(plate);
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = bx + u * ax * 0.78, y = by + v * ay * 0.78, nb = hullNormal(x, y, side);
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mIron);
        bolt.scale.set(1, 0.55, 1); bolt.quaternion.setFromUnitVectors(new V3(0, 1, 0), nb);
        bolt.position.set(x, y, zAt(x, y, LAP + 0.011)); cb.add(bolt);
      }
      void ex; void zc;
      parts.beamEnds[side > 0 ? 'starboard' : 'port'] = new V3(bx, by, side * halfLen);
      parts.beamEndUnder[side > 0 ? 'starboard' : 'port'] = new V3(bx, by - h, side * (zOut + BOAT.beamProtrude / 2));
      // inside: a strap over the beam close to the hull, its two legs running down the planking fore and aft of the beam
      const zi = hullHalfWidth(bx, by + h) - 0.03, t = 0.007, wS = 0.05;
      const top = new THREE.Mesh(box(bs + 2 * t, t, wS), mIron); top.position.set(bx, by + h + t / 2, side * zi); cb.add(top);
      for (const fx of [-1, 1]) {
        const xl = bx + fx * (h + t / 2);
        const rings = []; let yEnd = by;
        for (let y = by + h + t; y >= by - 0.24; y -= 0.02) {
          const hw = Math.min(hullHalfWidth(xl - t, y), hullHalfWidth(xl + t, y));
          if (hw < wS + 0.03) break;
          const zz = Math.min(zi + wS / 2, hw - 0.004); yEnd = y;
          rings.push([[xl - t / 2, zz], [xl + t / 2, zz], [xl + t / 2, zz - wS], [xl - t / 2, zz - wS]].map(([x, z]) => new V3(x, y, side * z)));
        }
        const leg = new THREE.Mesh(loftRings(rings), mIron); cb.add(leg);
        for (const yy of [by - 0.09, yEnd + 0.03]) {
          if (yy > by - h - 0.02) continue;
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mIron);
          bolt.rotation.z = -fx * Math.PI / 2; bolt.scale.set(1, 0.6, 1);
          bolt.position.set(xl + fx * t / 2, yy, side * (Math.min(zi, hullHalfWidth(xl, yy) - 0.004) - wS / 2)); cb.add(bolt);
        }
      }
      for (const dz of [-0.012, 0.012]) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mIron);
        bolt.scale.set(1, 0.6, 1); bolt.position.set(bx, by + h + t, side * zi + dz); cb.add(bolt);
      }
      // a band round the beam further in
      const zb = side * (zi - 0.09);
      for (const [w, hh, d, px, py] of [[bs + 2 * t, t, 0.045, 0, h + t / 2], [bs + 2 * t, t, 0.045, 0, -h - t / 2], [t, bs, 0.045, h + t / 2, 0], [t, bs, 0.045, -h - t / 2, 0]]) {
        const m = new THREE.Mesh(box(w, hh, d), mIron); m.position.set(bx + px, by + py, zb); cb.add(m);
      }
    }
    group.add(cb); parts.crossbeam = cb;
  }

  // --- the oar: lying along the starboard side on the thwarts, handle aft, blade forward, flat
  {
    const oar = makeOar(mPale);
    const from = new V3(...BOAT.oar.from), to = new V3(...BOAT.oar.to);
    const dir = to.clone().sub(from).normalize(), L = BOAT.oar.length;
    const mid = from.clone().add(to).multiplyScalar(0.5);
    let a = mid.clone().addScaledVector(dir, -L / 2), b = mid.clone().addScaledVector(dir, L / 2);
    // keep both ends inside the hull (spec's points sit outside the planking forward): clamp z inboard
    a.z = Math.min(a.z, hullHalfWidth(a.x, a.y) - 0.045);
    b.z = Math.min(b.z, Math.min(hullHalfWidth(b.x - 0.3, a.y), hullHalfWidth(b.x, a.y + 0.04)) - 0.075);
    const d = b.clone().sub(a).normalize();
    const ez = new V3().crossVectors(d, new V3(0, 1, 0)).normalize(), ey = new V3().crossVectors(ez, d);
    oar.quaternion.copy(basisQuat(d, ey, ez));
    oar.position.copy(a).addScaledVector(d, L / 2);
    group.add(oar); parts.oar = oar;
  }

  // --- the bucket: empty, dented, galvanised, on the floorboards by his left boot; handle down against the rim
  {
    const bk = makeBucket(); bk.position.set(...BOAT.bucket.pos); bk.rotation.y = 0.7;
    group.add(bk); parts.bucket = bk;
  }
  // --- the small open bait tin beside it
  {
    const bt = makeBaitTin(); bt.position.set(...BOAT.baitTin.pos);
    group.add(bt); parts.baitTin = bt;
  }
  // --- the battered tackle box under the middle seat
  {
    const tb = makeTackleBox(); tb.position.set(...BOAT.tackleBox.pos); tb.rotation.y = 0.06;
    group.add(tb); parts.tackleBox = tb;
  }

  withShadows(group);
  return { group, parts };
}

function makeOar(mPale) {
  // local frame: +X along the oar toward the blade, origin at its middle, blade flat in the XZ plane
  const L = BOAT.oar.length;
  const oar = new THREE.Group(); oar.name = 'oar';
  const mHandle = std(0x6e5a46, { map: grainTexture(5), roughness: 0.6 });
  const prof = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
  const hg = new THREE.LatheGeometry(prof([[0, 0], [0.016, 0.002], [0.018, 0.02], [0.018, 0.19], [0.016, 0.205], [0.016, 0.22]]), 12);
  hg.rotateZ(-Math.PI / 2); hg.translate(-L / 2, 0, 0);
  const sg = new THREE.LatheGeometry(prof([[0.016, 0.0], [0.024, 0.03], [0.03, 0.06], [0.031, 0.7], [0.029, 1.3], [0.025, 1.8], [0.022, 2.08], [0.016, 2.2]]), 12);
  sg.rotateZ(-Math.PI / 2); sg.translate(-L / 2 + 0.22, 0, 0);
  oar.add(new THREE.Mesh(hg, mHandle), new THREE.Mesh(sg, mPale));
  // blade: narrow, flat, rounded tip; from the throat to the tip
  const x0 = -L / 2 + 2.12, x1 = L / 2, w = 0.065;
  const sh = new THREE.Shape();
  sh.moveTo(x0, -0.018); sh.bezierCurveTo(x0 + 0.12, -0.02, x0 + 0.16, -w, x0 + 0.3, -w);
  sh.lineTo(x1 - 0.05, -w); sh.quadraticCurveTo(x1, -w, x1, -w + 0.04); sh.lineTo(x1, w - 0.04); sh.quadraticCurveTo(x1, w, x1 - 0.05, w);
  sh.lineTo(x0 + 0.3, w); sh.bezierCurveTo(x0 + 0.16, w, x0 + 0.12, 0.02, x0, 0.018); sh.lineTo(x0, -0.018);
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 6 });
  bg.translate(0, 0, -0.005); bg.rotateX(Math.PI / 2);
  oar.add(new THREE.Mesh(bg, mPale));
  oar.userData = { length: L, handle: new V3(-L / 2 + 0.1, 0, 0), bladeTip: new V3(L / 2, 0, 0) };
  return withShadows(oar);
}

function makeBucket() {
  const { r, h } = BOAT.bucket, rb = r - 0.025;
  const g = new THREE.Group(); g.name = 'bucket';
  const mGalv = std(COL.galvanised, { map: galvTexture(), roughness: 0.62, metalness: 0.3, side: THREE.DoubleSide });
  const prof = [[0, 0.006], [rb - 0.004, 0.006], [rb - 0.002, 0.0], [rb + 0.002, 0.004], [rb + 0.001, 0.014]];
  for (let k = 1; k <= 10; k++) prof.push([lerp(rb + 0.001, r - 0.001, k / 10), lerp(0.014, h - 0.004, k / 10)]);
  const geo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 36);
  // two dents in its side
  const p = geo.attributes.position, dents = [[0.6, 0.16, 0.014, 0.05], [3.5, 0.08, 0.010, 0.04]];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < rb - 0.01) continue;
    const a = Math.atan2(x, z); let dr = 0;
    for (const [a0, y0, dep, sz] of dents) { let da = a - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const d2 = (da * rr) ** 2 + (y - y0) ** 2; dr += dep * Math.exp(-d2 / (sz * sz)); }
    const k = (rr - dr) / rr; p.setX(i, x * k); p.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mGalv));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.001, 0.0045, 6, 36), mGalv); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(box(0.012, 0.03, 0.025), mGalv); ear.position.set(0, h - 0.02, s * (r + 0.004)); g.add(ear); }
  const wire = new THREE.Mesh(new THREE.TorusGeometry(r + 0.006, 0.0022, 5, 28, Math.PI), std(0x6c7074, { roughness: 0.55, metalness: 0.4 }));
  wire.rotation.y = Math.PI / 2; wire.position.y = h - 0.02; wire.rotation.z = 0; // arc over +y between the ears on z
  const pivot = new THREE.Group(); pivot.position.y = h - 0.02; wire.position.y = 0; pivot.add(wire); pivot.rotation.z = 1.72; g.add(pivot);
  return withShadows(g);
}

function makeBaitTin() {
  const { r, h } = BOAT.baitTin;
  const g = new THREE.Group(); g.name = 'baitTin';
  const mTin = std(COL.baitTin, { map: galvTexture(), roughness: 0.58, metalness: 0.3, side: THREE.DoubleSide });
  const prof = [[0, 0.003], [r - 0.003, 0.003], [r - 0.001, 0], [r, 0.004], [r, h - 0.003]];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 28), mTin));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0025, 5, 28), mTin); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  const stain = new THREE.Mesh(new THREE.CircleGeometry(r - 0.006, 20), std(0x1c140f, { roughness: 0.55 }));
  stain.rotation.x = -Math.PI / 2; stain.position.y = 0.0045; g.add(stain);
  const stainWall = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.0012, r - 0.0012, 0.012, 28, 1, true), std(0x241a13, { roughness: 0.6, side: THREE.BackSide }));
  stainWall.position.y = 0.009; g.add(stainWall);
  const R = mulberry32(5); const mScrap = std(0x2b1a12, { roughness: 0.5 });
  for (let k = 0; k < 3; k++) {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.006 + R() * 0.004, 0), mScrap);
    s.scale.set(1.4, 0.4, 0.8); s.rotation.y = R() * 3; s.position.set((R() - 0.5) * 0.05, 0.006, (R() - 0.5) * 0.05); g.add(s);
  }
  return withShadows(g);
}

function makeTackleBox() {
  const [L, H, W] = BOAT.tackleBox.size;
  const g = new THREE.Group(); g.name = 'tackleBox';
  const mBox = std(0xffffff, { map: tackleTexture(), roughness: 0.7, metalness: 0.15 });
  if (!mBox.map) mBox.color.setHex(COL.tackleBox);
  const mMetal = std(0x55595d, { roughness: 0.55, metalness: 0.4 });
  const bodyH = H - 0.035;
  const body = new THREE.Mesh(new THREE.BoxGeometry(L, bodyH, W), mBox); body.position.y = bodyH / 2; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(L + 0.006, 0.035, W + 0.006), mBox); lid.position.y = bodyH + 0.0175; lid.rotation.z = 0.012; g.add(lid);
  // hinge along the back (port, -z) edge; latch at the front (+z)
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, L * 0.8, 8), mMetal); hinge.rotation.z = Math.PI / 2; hinge.position.set(0, bodyH, -W / 2 - 0.004); g.add(hinge);
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.008), mMetal); latch.position.set(0, bodyH - 0.002, W / 2 + 0.006); g.add(latch);
  const hasp = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.012), mMetal); hasp.position.set(0, bodyH + 0.012, W / 2 + 0.007); g.add(hasp);
  // fold-down handle lying flat on the lid
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.02), mMetal); ear.position.set(s * 0.06, H + 0.004, 0); g.add(ear); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.008, 0.016), std(0x1b1b1c, { roughness: 0.7 })); bar.position.set(0, H + 0.006, 0.035); g.add(bar);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.04), mMetal); arm.position.set(s * 0.063, H + 0.004, 0.018); g.add(arm); }
  return withShadows(g);
}

// ---------------------------------------------------------------- the rod and reel

export function makeRod() {
  const L = 2.1, RS = 10, M = 72, K = 2.3; // K: curvature grows toward the tip (theta = THETA * t^K)
  const group = new THREE.Group(); group.name = 'rod';
  const mBlank = std(COL.rodBlank, { roughness: 0.55 });
  const mCork = std(COL.cork, { roughness: 0.95 });
  const mCorkDark = std(0x6a5440, { roughness: 0.95 });
  const mSeat = std(0x6c6f72, { roughness: 0.5, metalness: 0.45 });
  const mRubber = std(0x121212, { roughness: 0.9 });
  const mThread = std(0x2a1c14, { roughness: 0.5 });
  const mGuide = std(0x8d9296, { roughness: 0.4, metalness: 0.55 });
  const mReel = std(COL.reel, { roughness: 0.55, metalness: 0.35 });
  const mReelEdge = std(0x8a8e92, { roughness: 0.45, metalness: 0.5 });
  const mKnob = std(0x161616, { roughness: 0.6 });
  const mLineOnSpool = std(0xb9c2c6, { roughness: 0.4 });
  const mats = [mBlank, mCork, mSeat, mRubber, mThread, mCorkDark];
  // the blank's profile: rings at arc length s, radius r, material of the segment arriving at this ring
  const prof = [];
  const P = (s, r, m) => prof.push({ s, r, m });
  P(0, 0, 3); P(0, 0.013, 3); P(0.004, 0.0152, 3); P(0.024, 0.0152, 3);
  P(0.024, 0.0153, 1);
  for (let s = 0.04; s <= 0.30001; s += 0.026) P(s, 0.0153 + 0.0006 * Math.sin((s / 0.3) * Math.PI), s > 0.27 ? 5 : 1);
  P(0.30, 0.012, 2); P(0.31, 0.0128, 2); P(0.315, 0.012, 2); P(0.385, 0.012, 2); P(0.39, 0.0128, 2); P(0.40, 0.012, 2);
  P(0.40, 0.0150, 5);
  for (let s = 0.43; s <= 0.55001; s += 0.03) P(s, lerp(0.0150, 0.0118, (s - 0.40) / 0.15), 1);
  P(0.55, 0.0082, 2); P(0.56, 0.0082, 2); P(0.56, 0.0072, 0);
  const blankR = (s) => lerp(0.0072, 0.0015, Math.pow((s - 0.56) / (L - 0.56), 0.92));
  const GUIDES = [
    { s: 0.80, R: 0.0145, h: 0.040 }, { s: 1.08, R: 0.0105, h: 0.030 }, { s: 1.33, R: 0.0082, h: 0.023 },
    { s: 1.55, R: 0.0068, h: 0.018 }, { s: 1.74, R: 0.0058, h: 0.014 }, { s: 1.90, R: 0.005, h: 0.011 },
  ];
  for (let s = 0.60; s < L - 0.001; s += 0.05) if (!GUIDES.some((g) => Math.abs(g.s - s) < 0.024)) P(s, blankR(s), 0);
  for (const g of GUIDES) { // dark thread bindings over each guide's feet
    const r = blankR(g.s);
    P(g.s - 0.02, r, 0); P(g.s - 0.0195, r + 0.0007, 4); P(g.s + 0.0195, r + 0.0007, 4); P(g.s + 0.02, r, 4);
  }
  P(L, blankR(L), 0); P(L, 0, 0);
  prof.sort((a, b) => a.s - b.s);
  // geometry (positions/normals rebuilt in update)
  const NR = prof.length, nV = NR * RS;
  const posA = new Float32Array(nV * 3), norA = new Float32Array(nV * 3);
  const byMat = mats.map(() => []);
  for (let k = 0; k < NR - 1; k++) for (let j = 0; j < RS; j++) {
    const a = k * RS + j, b = k * RS + (j + 1) % RS, c = a + RS, d = b + RS;
    byMat[prof[k + 1].m].push(a, b, c, b, d, c);
  }
  const index = []; const geo = new THREE.BufferGeometry();
  byMat.forEach((arr, m) => { if (arr.length) { geo.addGroup(index.length, arr.length, m); index.push(...arr); } });
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.BufferAttribute(posA, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(norA, 3));
  const blank = new THREE.Mesh(geo, mats); blank.name = 'blank'; blank.frustumCulled = false;
  group.add(blank);
  // guides: a ring on a V of wire legs, standing off the blank on the reel's side
  const legGeo = new THREE.CylinderGeometry(0.0007, 0.0007, 1, 5);
  const guides = GUIDES.map((gd) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(gd.R, 0.0012, 6, 16), mGuide);
    const l1 = new THREE.Mesh(legGeo, mGuide), l2 = new THREE.Mesh(legGeo, mGuide);
    group.add(ring, l1, l2); return { ...gd, ring, l1, l2 };
  });
  const tipRing = new THREE.Mesh(new THREE.TorusGeometry(0.0035, 0.0009, 6, 14), mGuide); group.add(tipRing);
  // the reel (local: +x toward the tip, +y toward the rod, z = x cross y; its crank on the LEFT, i.e. -z)
  const reel = new THREE.Group(); reel.name = 'reel'; group.add(reel);
  const rb = (w, h, d, x, y, z, m = mReel) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); reel.add(o); return o; };
  rb(0.055, 0.004, 0.014, 0, -0.0135, 0, mReelEdge);
  const leg = rb(0.012, 0.066, 0.010, 0.004, -0.048, 0); leg.rotation.z = -0.12;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.036, 22), mReel); body.rotation.x = Math.PI / 2; body.position.set(-0.006, -0.11, 0); reel.add(body);
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0305, 0.0016, 5, 22), mReelEdge); rim.position.set(-0.006, -0.11, s * 0.018); reel.add(rim); }
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.025, 0.026, 18), mReel); rotor.rotation.z = -Math.PI / 2; rotor.position.set(0.034, -0.11, 0); reel.add(rotor);
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.0275, 0.0275, 0.004, 22), mReelEdge); spool.rotation.z = -Math.PI / 2; spool.position.set(0.05, -0.11, 0); reel.add(spool);
  const spool2 = spool.clone(); spool2.position.x = 0.074; reel.add(spool2);
  const lineOn = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0255, 0.021, 22), mLineOnSpool); lineOn.rotation.z = -Math.PI / 2; lineOn.position.set(0.062, -0.11, 0); reel.add(lineOn);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.007, 12), mKnob); knob.rotation.z = -Math.PI / 2; knob.position.set(0.079, -0.11, 0); reel.add(knob);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0014, 5, 18, Math.PI), mReelEdge); bail.rotation.y = Math.PI / 2; bail.position.set(0.058, -0.11, 0); reel.add(bail);
  for (const s of [-1, 1]) rb(0.024, 0.006, 0.004, 0.046, -0.11, s * 0.029);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.008, 10), mReelEdge); roller.rotation.z = Math.PI / 2; roller.position.set(0.058, -0.11, 0.031); reel.add(roller);
  const crank = new THREE.Group(); crank.position.set(-0.006, -0.11, -0.03); reel.add(crank);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.014, 8), mReelEdge); axle.rotation.x = Math.PI / 2; axle.position.z = 0.007; crank.add(axle);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.005), mReel); arm.position.set(0, -0.032, 0); crank.add(arm);
  const cknob = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.02, 12), mKnob); cknob.rotation.x = Math.PI / 2; cknob.position.set(0, -0.065, -0.012); crank.add(cknob);
  const ROLLER_LOCAL = new V3(0.058, -0.11 + 0.0, 0.031), SPOOL_LOCAL = new V3(0.062, -0.11, 0);
  // the line through the guides (and, once cut, a short loose end hanging from the tip ring)
  const lineMat = new THREE.LineBasicMaterial({ color: COL.line, transparent: true, opacity: 0.7 });
  const linePos = new Float32Array(16 * 3);
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const line = new THREE.Line(lineGeo, lineMat); line.frustumCulled = false; line.name = 'rodLine'; group.add(line);
  withShadows(group); line.castShadow = false;

  const tip = new V3(), reelPos = new V3();
  const sX = new Float32Array(M + 1), sY = new Float32Array(M + 1);
  const _dir = new V3(), _n = new V3(), _D0 = new V3(), _A = new V3(), _q = new THREE.Quaternion();
  let THETA = 0;
  const frameAt = (s, C, T, D, S) => { // centre, tangent, "down" (reel side), left
    const f = clamp(s / L, 0, 1) * M, i = Math.min(M - 1, Math.floor(f)), u = f - i;
    const X = lerp(sX[i], sX[i + 1], u), Y = lerp(sY[i], sY[i + 1], u);
    C.copy(butt0).addScaledVector(_dir, X).addScaledVector(_n, Y);
    const th = THETA * Math.pow(clamp(s / L, 0, 1), K);
    _q.setFromAxisAngle(_A, th);
    T.copy(_dir).applyQuaternion(_q); D.copy(_D0).applyQuaternion(_q); S.crossVectors(T, D);
  };
  const butt0 = new V3();
  const C = new V3(), T = new V3(), D = new V3(), S = new V3(), tmp = new V3(), tmp2 = new V3();

  function update(butt, dir, bend = null, opts = {}) {
    butt0.copy(butt); _dir.copy(dir).normalize();
    const under = opts.under ? opts.under.clone() : new V3(0, -1, 0);
    let mag = 0;
    if (bend) { _n.copy(bend).addScaledVector(_dir, -bend.dot(_dir)); mag = _n.length(); }
    _D0.copy(under).addScaledVector(_dir, -under.dot(_dir));
    if (_D0.lengthSq() < 1e-6) { _D0.set(1, 0, 0).addScaledVector(_dir, -_dir.x); if (_D0.lengthSq() < 1e-6) _D0.set(0, 0, 1); }
    _D0.normalize();
    if (mag > 1e-6) _n.multiplyScalar(1 / mag); else _n.copy(_D0);
    _A.crossVectors(_dir, _n).normalize();
    // solve the tip angle so the tip's sideways displacement equals |bend| (inextensible rod)
    const lat = (th) => { let s = 0; const n = 48; for (let i = 0; i < n; i++) s += Math.sin(th * Math.pow((i + 0.5) / n, K)); return (s / n) * L; };
    if (mag < 1e-6) THETA = 0;
    else { const TMAX = 2.6; if (lat(TMAX) <= mag) THETA = TMAX; else { let a = 0, b = TMAX; for (let i = 0; i < 32; i++) { const m = (a + b) / 2; if (lat(m) < mag) a = m; else b = m; } THETA = (a + b) / 2; } }
    sX[0] = 0; sY[0] = 0;
    for (let i = 1; i <= M; i++) {
      const s0 = (i - 1) / M, s1 = i / M, sub = 4; let x = 0, y = 0;
      for (let k = 0; k < sub; k++) { const t = lerp(s0, s1, (k + 0.5) / sub), th = THETA * Math.pow(t, K); x += Math.cos(th); y += Math.sin(th); }
      sX[i] = sX[i - 1] + (x / sub) * (L / M); sY[i] = sY[i - 1] + (y / sub) * (L / M);
    }
    // blank
    for (let k = 0; k < NR; k++) {
      frameAt(prof[k].s, C, T, D, S); const r = prof[k].r;
      for (let j = 0; j < RS; j++) {
        const a = (j / RS) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), i3 = (k * RS + j) * 3;
        const nx = D.x * ca + S.x * sa, ny = D.y * ca + S.y * sa, nz = D.z * ca + S.z * sa;
        posA[i3] = C.x + nx * r; posA[i3 + 1] = C.y + ny * r; posA[i3 + 2] = C.z + nz * r;
        if (r < 1e-6) { const sg = k === 0 ? -1 : 1; norA[i3] = T.x * sg; norA[i3 + 1] = T.y * sg; norA[i3 + 2] = T.z * sg; }
        else { norA[i3] = nx; norA[i3 + 1] = ny; norA[i3 + 2] = nz; }
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.computeBoundingSphere();
    // guides
    let nl = 0; const lp = (v) => { linePos[nl * 3] = v.x; linePos[nl * 3 + 1] = v.y; linePos[nl * 3 + 2] = v.z; nl++; };
    // reel, its foot in the seat 0.35 m up from the butt
    frameAt(0.35, C, T, D, S);
    reel.quaternion.copy(basisQuat(T, tmp.copy(D).negate(), tmp2.crossVectors(T, tmp).normalize()));
    reel.position.copy(C);
    crank.rotation.z = opts.crank || 0;
    reel.updateMatrix(); reel.updateMatrixWorld(true);
    reelPos.copy(SPOOL_LOCAL).applyQuaternion(reel.quaternion).add(reel.position);
    lp(tmp.copy(ROLLER_LOCAL).applyQuaternion(reel.quaternion).add(reel.position));
    for (const gd of guides) {
      frameAt(gd.s, C, T, D, S);
      const rb0 = blankR(gd.s);
      const rc = C.clone().addScaledVector(D, rb0 + gd.h + gd.R);
      gd.ring.position.copy(rc); gd.ring.quaternion.copy(basisQuat(S, tmp.copy(D).negate(), T));
      const foot = C.clone().addScaledVector(D, rb0);
      placeCylinder(gd.l1, foot.clone().addScaledVector(T, -0.006), rc.clone().addScaledVector(S, gd.R * 0.85).addScaledVector(D, -gd.R * 0.5));
      placeCylinder(gd.l2, foot.clone().addScaledVector(T, -0.006), rc.clone().addScaledVector(S, -gd.R * 0.85).addScaledVector(D, -gd.R * 0.5));
      lp(rc);
    }
    frameAt(L, C, T, D, S);
    tip.copy(C).addScaledVector(D, blankR(L) + 0.0035);
    tipRing.position.copy(tip); tipRing.quaternion.copy(basisQuat(S, tmp.copy(D).negate(), T));
    lp(tip);
    // cut between the reel and the first guide: the pull whips the rest out through the guides and away,
    // leaving bare guides and a short end at the reel (drawn by the scene)
    line.visible = !opts.cut;
    lineGeo.setDrawRange(0, nl); lineGeo.attributes.position.needsUpdate = true; lineGeo.computeBoundingSphere();
    api.nl = nl;
    return api;
  }
  // the line's path from the reel's roller through the guides to the tip, in the rod's parent frame
  const linePts = () => { const out = []; for (let i = 0; i < api.nl; i++) out.push(new V3(linePos[i * 3], linePos[i * 3 + 1], linePos[i * 3 + 2])); return out; };
  const api = { group, update, tip, reelPos, length: L, line, linePts, nl: 0 };
  update(new V3(0, 0, 0), new V3(1, 0, 0), null, {});
  return api;
}

// ---------------------------------------------------------------- the floats

// The float's body: an elongated egg, broad end down, widest 40% of the way up; H tall, W across.
function eggProfile(H, W, n = 28) {
  const R = W / 2, yw = -H / 2 + 0.4 * H, pts = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-6, R * Math.cos(a)), yw + 0.4 * H * Math.sin(a))); }
  for (let i = 1; i <= n; i++) { const a = (i / n) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(1e-6, R * Math.cos(a)), yw + 0.6 * H * Math.sin(a))); }
  pts[0].x = 0; pts[pts.length - 1].x = 0;
  return { pts, yw, R };
}
function eggRadiusAt(H, W, y) {
  const R = W / 2, yw = -H / 2 + 0.4 * H, k = y < yw ? (yw - y) / (0.4 * H) : (y - yw) / (0.6 * H);
  return R * Math.sqrt(Math.max(0, 1 - k * k));
}
// teardrop loop under the body (closed path in the XY plane), from the body's bottom
function loopPath(yTop, len, halfW, n = 40) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const f = (i / n) * Math.PI * 2;
    pts.push(new V3(halfW * Math.sin(f) * Math.pow(Math.abs(Math.sin(f / 2)), 0.9), yTop - len * (1 - Math.cos(f)) / 2, 0));
  }
  return pts;
}
function buildFloat({ H, W, bandW, bandT, bar, eyeOuter, eyeStem, loopLen, loopHalfW, mBody, mBand, mIron, radial = 48 }) {
  const g = new THREE.Group();
  const { pts, yw } = eggProfile(H, W);
  const bodyGeo = new THREE.LatheGeometry(pts, radial);
  { // v by arc length along the profile, so the paint texture is not stretched over the narrow top
    const arc = [0]; for (let j = 1; j < pts.length; j++) arc.push(arc[j - 1] + pts[j].distanceTo(pts[j - 1]));
    const uv = bodyGeo.attributes.uv, np = pts.length;
    for (let i = 0; i < uv.count; i++) uv.setY(i, arc[i % np] / arc[np - 1]);
  }
  g.add(new THREE.Mesh(bodyGeo, mBody));
  // the band, exactly at the widest point, a little proud
  const bp = [], nb = 6;
  for (let i = 0; i <= nb; i++) { const y = yw - bandW / 2 + bandW * i / nb; bp.push(new THREE.Vector2(eggRadiusAt(H, W, y) + bandT, y)); }
  const y0 = yw - bandW / 2, y1 = yw + bandW / 2;
  bp.unshift(new THREE.Vector2(eggRadiusAt(H, W, y0) - bandT * 0.5, y0));
  bp.push(new THREE.Vector2(eggRadiusAt(H, W, y1) - bandT * 0.5, y1));
  const band = new THREE.Mesh(new THREE.LatheGeometry(bp, radial), mBand); band.name = 'band'; g.add(band);
  // the top eye: a short stem and a closed ring in the XY plane
  const ringR = eyeOuter / 2 - bar / 2;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(bar * 0.6, bar * 0.75, eyeStem + bar, 12), mIron);
  stem.position.y = H / 2 + (eyeStem - bar) / 2; g.add(stem);
  const eyeY = H / 2 + eyeStem + ringR;
  const eye = new THREE.Mesh(new THREE.TorusGeometry(ringR, bar / 2, 10, 28), mIron); eye.position.y = eyeY; g.add(eye);
  // the bottom loop
  const yTop = -H / 2 + bar * 0.6, lenC = loopLen + bar * 0.6 - bar / 2; // outer bottom hangs loopLen below the body
  const lp = loopPath(yTop, lenC, loopHalfW);
  const loop = new THREE.Mesh(tubeGeometry(lp, lp.map(() => bar / 2), 10, { closed: true }), mIron); g.add(loop);
  const topEye = new THREE.Object3D(); topEye.name = 'topEye'; topEye.position.set(0, eyeY + ringR - bar / 2, 0); g.add(topEye);
  const bottomLoop = new THREE.Object3D(); bottomLoop.name = 'bottomLoop'; bottomLoop.position.set(0, yTop - lenC + bar / 2, 0); g.add(bottomLoop);
  g.topEye = topEye; g.bottomLoop = bottomLoop; g.userData.topEye = topEye; g.userData.bottomLoop = bottomLoop;
  return withShadows(g);
}

export function makeSmallFloat() {
  const mBody = std(0xffffff, { map: smallFloatTexture(), roughness: 0.72 });
  if (!mBody.map) mBody.color.setHex(COL.floatPaint);
  const mBand = std(COL.floatBand, { roughness: 0.7 });
  const mWire = std(0x1c1d1f, { roughness: 0.5, metalness: 0.4 });
  const g = buildFloat({ H: 0.06, W: 0.032, bandW: 0.004, bandT: 0.00012, bar: 0.0009, eyeOuter: 0.0045, eyeStem: 0.0012, loopLen: 0.007, loopHalfW: 0.0018, mBody, mBand, mIron: mWire, radial: 40 });
  g.name = 'smallFloat';
  return g;
}

export function makeGiantFloat() {
  const tx = giantFloatTextures();
  const mBody = std(0xffffff, { map: tx.map, bumpMap: tx.bump, bumpScale: 2.5, roughness: 0.88 });
  if (!mBody.map) mBody.color.setHex(COL.floatPaint);
  const mIron = std(COL.iron, { map: ironTexture(), bumpMap: ironBump(), bumpScale: 1.5, roughness: 0.7, metalness: 0.25 });
  const g = buildFloat({ H: 6, W: 3.2, bandW: 0.40, bandT: 0.025, bar: 0.10, eyeOuter: 0.45, eyeStem: 0.06, loopLen: 0.70, loopHalfW: 0.17, mBody, mBand: mIron, mIron, radial: 72 });
  g.name = 'giantFloat';
  return g;
}

// ---------------------------------------------------------------- the hook

// In the hook's own XY plane: ring eye's centre at the origin; the shank straight down; a round bend; the point
// rising back up on the -X side with one barb turned in toward the shank.
export const HOOK = {
  eyeR: 0.175, eyeBar: 0.10, bar: 0.12, shankTop: -0.13, bendY: -2.55, bendR: 0.56,
  get gape() { return 2 * this.bendR - this.bar; },
  get bendBottom() { return new V3(-this.bendR, this.bendY - this.bendR + this.bar / 2, 0); },
  get tipY() { return this.bendY - this.bendR - this.bar / 2 + 1.2; },
};
function hookCenterline() {
  const H = HOOK, r0 = H.bar / 2, pts = [], rad = [];
  for (let y = H.shankTop; y > H.bendY; y -= 0.1) { pts.push(new V3(0, y, 0)); rad.push(r0); }
  const nb = 30;
  for (let i = 0; i <= nb; i++) {
    const f = -(i / nb) * Math.PI; pts.push(new V3(-H.bendR + H.bendR * Math.cos(f), H.bendY + H.bendR * Math.sin(f), 0));
    rad.push(lerp(r0, r0 * 0.94, i / nb));
  }
  const xP = -2 * H.bendR, y0 = H.bendY, y1 = H.tipY, n = 16;
  for (let i = 1; i <= n; i++) {
    const t = i / n, y = lerp(y0, y1, t);
    pts.push(new V3(xP + 0.03 * Math.pow(t, 3), y, 0));
    rad.push(Math.max(0.0025, r0 * 0.94 * Math.pow(1 - t, 0.75)));
  }
  return { pts, rad };
}
function barbLine() {
  const H = HOOK, xP = -2 * H.bendR, top = H.tipY - 0.10, bot = H.tipY - 0.33;
  const pts = [], rad = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new V3(xP + 0.03 * t + 0.008 + 0.1 * Math.pow(t, 1.15), lerp(top, bot, t) - 0.01 * Math.sin(t * Math.PI), 0));
    rad.push(Math.max(0.002, 0.016 * Math.pow(1 - t, 0.8)));
  }
  return { pts, rad };
}
function ringPoints(n = 28) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push(new V3(HOOK.eyeR * Math.cos(a), HOOK.eyeR * Math.sin(a), 0)); } return p; }

export function makeHook() {
  const g = new THREE.Group(); g.name = 'hook';
  const mat = std(0xffffff, { map: ironTexture(), bumpMap: ironBump(), bumpScale: 0.8, roughness: 0.68, metalness: 0.25, vertexColors: true });
  const base = new THREE.Color(COL.iron), wear = new THREE.Color(0x4b4d50), steel = new THREE.Color(0x6e7377);
  const colorize = (geo, fn) => {
    const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color(), v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, col); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  };
  const H = HOOK, bc = new V3(-H.bendR, H.bendY, 0);
  // hammer marks: shallow facets on the bar
  const hammer = (geo) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(y * 5 + x * 3, z * 14, 3, 2) - 0.5;
      const k = 1 + n * 0.06; p.setZ(i, z * k);
    }
    geo.computeVertexNormals();
  };
  const cl = hookCenterline();
  const bodyGeo = tubeGeometry(cl.pts, cl.rad, 16, { vScale: 1 / 0.38, startNormal: new V3(0, 0, 1) });
  hammer(bodyGeo);
  colorize(bodyGeo, (v, col) => {
    col.copy(base);
    if (v.y < H.bendY + 0.05) { // dull grey wear on the outside of the bend, where it has dragged
      const d = Math.hypot(v.x - bc.x, v.y - bc.y), w = sstep(H.bendR + 0.01, H.bendR + 0.055, d) * sstep(H.bendY + 0.05, H.bendY - 0.25, v.y);
      col.lerp(wear, w * 0.9);
    }
    if (v.x < -H.bendR) col.lerp(steel, sstep(H.tipY - 0.22, H.tipY - 0.02, v.y)); // the sharp point
  });
  g.add(new THREE.Mesh(bodyGeo, mat));
  const bl = barbLine();
  const barbGeo = tubeGeometry(bl.pts, bl.rad, 10, { startNormal: new V3(0, 0, 1) });
  barbGeo.scale(1, 1, 0.75);
  colorize(barbGeo, (v, col) => { col.copy(base).lerp(steel, sstep(H.tipY - 0.2, H.tipY - 0.33, v.y) * 0.8); });
  g.add(new THREE.Mesh(barbGeo, mat));
  // the ring eye, turned over from the top of the shank, in the same plane as the bend
  const rp = ringPoints(36);
  const eyeGeo = tubeGeometry(rp, rp.map(() => H.eyeBar / 2), 12, { closed: true });
  colorize(eyeGeo, (v, col) => { col.copy(base); if (v.y > 0.05) { const d = Math.hypot(v.x, v.y); col.lerp(wear, sstep(H.eyeR - 0.01, H.eyeR - 0.045, d) * 0.85); } });
  g.add(new THREE.Mesh(eyeGeo, mat));
  const bendBottom = new THREE.Object3D(); bendBottom.name = 'bendBottom'; bendBottom.position.copy(H.bendBottom); g.add(bendBottom);
  const eyeTop = new THREE.Object3D(); eyeTop.name = 'eyeTop'; eyeTop.position.set(0, H.eyeR - H.eyeBar / 2, 0); g.add(eyeTop);
  g.bendBottom = bendBottom; g.eyeTop = eyeTop; g.userData.bendBottom = bendBottom; g.userData.eyeTop = eyeTop;
  return withShadows(g);
}

// Where the hook sits when it has caught one end of the bow crossbeam, in the BOAT's frame: its bendBottom just
// under the middle of the beam's protruding end, its plane turned and tilted (searched) so the bar clears the
// planking, the stem and the rail. side: +1 starboard, -1 port. Returns { position, quaternion, yaw, roll }.
export function hookCatchPose(side = 1) {
  const key = 'pose' + side; if (TEX[key]) return { ...TEX[key], position: TEX[key].position.clone(), quaternion: TEX[key].quaternion.clone() };
  const bx = BOAT.beamX, by = BOAT.beamY, h = BOAT.beamSize / 2;
  let zOut = 0; for (const dx of [-h, 0, h]) for (const dy of [-h, 0, h]) zOut = Math.max(zOut, hullHalfWidth(bx + dx, by + dy));
  zOut += LAP;
  const samples = [];
  const cl = hookCenterline(); cl.pts.forEach((p, i) => { if (p.y < -0.4 || i % 3 === 0) samples.push([p, cl.rad[i]]); });
  const bl = barbLine(); bl.pts.forEach((p, i) => samples.push([p, bl.rad[i]]));
  ringPoints(12).forEach((p) => samples.push([p, HOOK.eyeBar / 2]));
  const bb = HOOK.bendBottom;
  const q = new THREE.Quaternion(), qy = new THREE.Quaternion(), qx = new THREE.Quaternion(), v = new V3();
  const AX = new V3(1, 0, 0), AY = new V3(0, 1, 0);
  const evalPose = (yaw, roll, zf) => {
    qy.setFromAxisAngle(AY, side * yaw * DEG); qx.setFromAxisAngle(AX, side * roll * DEG); q.multiplyQuaternions(qx, qy);
    const target = new V3(bx, by - h - 0.004, side * (zOut + BOAT.beamProtrude * zf));
    const pos = target.clone().sub(bb.clone().applyQuaternion(q));
    let pen = 0;
    for (const [p, r] of samples) {
      v.copy(p).applyQuaternion(q).add(pos);
      if (v.y > 0.75 || v.y < -0.3) continue;
      let reach = 0;
      for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) reach = Math.max(reach, hwFast(v.x + dx, v.y + dy));
      if (v.y > -0.2 && v.y < 0.7 && v.x > 1.8 && v.x < 2.2 + r) reach = Math.max(reach, 0.035); // the stem timber
      if (reach > 0) { const d = reach + LAP + 0.03 + r - side * v.z; if (d > 0) pen += d * d; }
      const inX = Math.abs(v.x - bx) < h + r, inY = v.y > by - h + 0.01 && v.y < by + h + r, inZ = side * v.z < zOut + BOAT.beamProtrude + r && side * v.z > zOut - 0.05;
      if (inX && inY && inZ) pen += 0.01; // through the beam's own end
    }
    const score = pen + 1e-6 * (yaw * yaw + roll * roll) + 1e-5 * (zf - 0.5) ** 2;
    return { score, pen, position: pos, quaternion: q.clone(), yaw, roll, zf };
  };
  let best = null;
  for (const zf of [0.35, 0.55, 0.75]) for (let yaw = -10; yaw <= 70; yaw += 5) for (let roll = 0; roll <= 50; roll += 5) {
    const r = evalPose(yaw, roll, zf); if (!best || r.score < best.score) best = r;
  }
  const c = best;
  for (let yaw = c.yaw - 4; yaw <= c.yaw + 4; yaw += 1) for (let roll = Math.max(0, c.roll - 4); roll <= c.roll + 4; roll += 1) {
    const r = evalPose(yaw, roll, c.zf); if (r.score < best.score) best = r;
  }
  TEX[key] = best;
  return { ...best, position: best.position.clone(), quaternion: best.quaternion.clone() };
}

// ---------------------------------------------------------------- the lines

export function makeThinLine() {
  let cap = 64;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3));
  const object = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: COL.line, transparent: true, opacity: 0.72 }));
  object.name = 'thinLine'; object.frustumCulled = false;
  function setPoints(points) {
    const n = points.length;
    if (n > cap) { cap = Math.ceil(n * 1.5); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3)); }
    const a = geo.attributes.position.array;
    for (let i = 0; i < n; i++) { const p = points[i]; if (Array.isArray(p)) { a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; } else { a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z; } }
    geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, n); geo.computeBoundingSphere();
  }
  return { object, setPoints };
}

export function makeBigLine({ radius = 0.04, segments = 200, radial = 10 } = {}) {
  const NV = (segments + 1) * (radial + 1);
  const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), idx = [];
  for (let i = 0; i < segments; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const object = new THREE.Mesh(geo, std(COL.bigLine, { roughness: 0.58 })); // smooth, matte, a faint damp sheen
  object.name = 'bigLine'; object.castShadow = true; object.receiveShadow = true; object.frustumCulled = false;
  function setPoints(points) {
    const pts = points.map((p) => (Array.isArray(p) ? new V3(p[0], p[1], p[2]) : p.clone()));
    if (pts.length < 2) { object.visible = false; return; }
    object.visible = true;
    if (pts.length === 2) pts.splice(1, 0, pts[0].clone().lerp(pts[1], 0.5));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    // rings spaced by control point, not by length: a line kilometres long keeps a fine bend where its points are dense
    const PS = [], TS = [], NS = [], BS = [];
    for (let i = 0; i <= segments; i++) PS.push(curve.getPoint(i / segments));
    for (let i = 0; i <= segments; i++) {
      const tg = PS[Math.min(segments, i + 1)].clone().sub(PS[Math.max(0, i - 1)]);
      TS.push(tg.lengthSq() > 1e-12 ? tg.normalize() : (TS[i - 1] || new V3(0, 1, 0)).clone());
    }
    // normals carried along the line without twisting
    let nrm = Math.abs(TS[0].y) > 0.9 ? new V3(1, 0, 0) : new V3(0, 1, 0);
    for (let i = 0; i <= segments; i++) {
      const n = nrm.clone().addScaledVector(TS[i], -nrm.dot(TS[i]));
      if (n.lengthSq() > 1e-10) nrm = n.normalize();
      NS.push(nrm.clone()); BS.push(new V3().crossVectors(TS[i], nrm).normalize());
    }
    let len = 0;
    for (let i = 0; i <= segments; i++) {
      if (i > 0) len += PS[i].distanceTo(PS[i - 1]);
      const P = PS[i], N = NS[i], B = BS[i];
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = i * (radial + 1) + j;
        const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
        pos[k * 3] = P.x + nx * radius; pos[k * 3 + 1] = P.y + ny * radius; pos[k * 3 + 2] = P.z + nz * radius;
        nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
        uv[k * 2] = j / radial; uv[k * 2 + 1] = len;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
    geo.computeBoundingSphere();
  }
  return { object, setPoints };
}
