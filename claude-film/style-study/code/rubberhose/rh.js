// rh.js: "First Lights" as an early-sound-era rubber-hose cartoon (black & white, 120 bpm).
// Layers, as a 1930s studio would have shot them under the camera:
//   painted background (graphite + grey wash on paper)  ->  inked & painted cels  ->  the print (grain, weave, dust).
// Everything is a pure function of t. Timing: world cycles & acting on twos, fast moves on ones, the print on ones.
(function () {
  'use strict';
  const L = LIB, S = SCENE;
  const cv = document.getElementById('c'), G = cv.getContext('2d');
  // The city holds still: the author rejected boil and shimmer, and a skyline that squashes on every beat reads as jitter.
  // The dance lives in the character, the scarf and the props instead. Set CITY_DANCE = 0.035 for the old dancing city.
  const CITY_DANCE = 0;
  const W = 1920, H = 1080, FPS = 24, BPM = 120;          // 120 bpm = the "12-beat": one beat every 12 frames
  let ZOOM = 1, INKS = 1;                                   // sprite resolution / ink weight for the current camera

  // ------------------------------------------------------------------ values (0 paper .. 10 ink)
  const PAPER = [240, 235, 223], INKC = [19, 17, 16];
  const vcol = v => L.mix(PAPER, INKC, L.clamp(v / 10));
  const V = (v, a = 1) => L.rgb(vcol(v), a);
  const INK = V(10);
  // the cel paint chart (a period ink & paint department mixed ~7 greys)
  const C = {
    skin: 4.5, skinSh: 5.5, lip: 5.0, hair: 10, jacket: 6.3, jacketDk: 7.5, scarf: 1.3, scarfRib: 4.0, trousers: 9.0, shoe: 0.35, sole: 3.2,
    mug: 3.6, tea: 8.8, eyeW: 0.9, gold: 1.2, sheet: 0.5, shirt: 6.2, pot: 5.0, potRim: 4.2, leaf: 7.4, vein: 4.6,
    chimney: 6.3, chimneyCap: 8.4, smoke: 1.4, bird: 9.7, steam: 0.2, tower: 5.0, towerRoof: 7.6,
  };

  // ------------------------------------------------------------------ time helpers
  const EZ = { io: L.ease.io, sine: L.ease.sine, out: L.ease.out, in: L.ease.in, lin: x => x, out2: x => 1 - (1 - x) * (1 - x), in2: x => x * x };
  function keys(t, K) {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) {
      const a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * EZ[b[2] || 'io'](u);
    }
    return K[K.length - 1][1];
  }
  const beat = t => t * BPM / 60;
  const fr = x => x - Math.floor(x);
  const hop = (t, ph = 0) => Math.sin(Math.PI * fr(beat(t) + ph));                       // 0 on the beat, 1 between
  const hit = (t, ph = 0) => { const f = fr(beat(t) + ph), d = Math.min(f, 1 - f); return Math.exp(-(d / 0.15) * (d / 0.15)); }; // 1 on the beat
  const swing = (t, ph = 0) => { const c = Math.cos(Math.PI * (beat(t) + ph)); return Math.sign(c) * Math.pow(Math.abs(c), 0.55); }; // +1/-1 on alternate beats
  const sstep = (a, b, x) => { const u = L.clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

  // ------------------------------------------------------------------ geometry helpers
  const dense = (ctrl, closed = true, per = 8, sp = 2.4) => L.resample(L.smooth(ctrl, closed, per), sp, closed);
  function ell(cx, cy, rx, ry, rot = 0, n = 48) { const o = []; const c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; }
  function polar(cx, cy, rf, n = 72) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = rf(a); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
  const wob = (pts, seed, amp = 0.6) => L.jitter(pts, amp, seed, 0.022);
  function signedArea(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; }
  const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const bump = (a, c, w) => { const d = angd(a, c) / w; return Math.exp(-d * d); };
  const addv = (p, d, k = 1) => [p[0] + d[0] * k, p[1] + d[1] * k];
  const lerp2 = (a, b, u) => [L.lerp(a[0], b[0], u), L.lerp(a[1], b[1], u)];

  // ------------------------------------------------------------------ the pen: thick-thin ink ribbons
  // Closed outlines swell on the side turned away from the light (upper left), thin on the lit side;
  // open strokes behave like a pointed pen (swell across the nib angle) and taper at both ends.
  // Pressure noise is a function of arc length, so a held drawing never boils.
  const LIGHT = [-0.6, -0.8];
  function ink(g, pts, o = {}) {
    const n = pts.length; if (n < 2) return;
    const closed = !!o.closed, w = (o.w ?? 4) * INKS, seed = o.seed ?? 7;
    const out = closed ? (signedArea(pts) > 0 ? 1 : -1) : 1;
    const sl = [0]; for (let i = 1; i < n; i++) sl.push(sl[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = sl[n - 1] || 1, tp0 = o.t0 ?? 0.22, tp1 = o.t1 ?? 0.22;
    const A = [], B = [];
    for (let i = 0; i < n; i++) {
      const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const nx = dy * out, ny = -dx * out;
      let k;
      if (closed) { const d = -(nx * LIGHT[0] + ny * LIGHT[1]); k = 0.8 + 0.45 * Math.max(0, d) - 0.2 * Math.max(0, -d); }
      else k = 0.62 + 0.55 * Math.abs(Math.sin(Math.atan2(dy, dx) - 0.75));
      k *= 0.86 + 0.28 * L.vnoise(sl[i] * 0.02, 3.3, seed);
      if (!closed) { const u = sl[i] / tot; if (tp0 > 0 && u < tp0) k *= 0.12 + 0.88 * Math.sqrt(u / tp0); if (tp1 > 0 && 1 - u < tp1) k *= 0.12 + 0.88 * Math.sqrt((1 - u) / tp1); }
      const hw = w * k / 2, p = pts[i];
      A.push([p[0] + nx * hw, p[1] + ny * hw]); B.push([p[0] - nx * hw, p[1] - ny * hw]);
    }
    g.beginPath();
    if (closed) { L.trace(g, A, true); L.trace(g, B.reverse(), true); }
    else L.trace(g, A.concat(B.reverse()), true);
    g.fillStyle = o.color || INK; g.fill('nonzero');
    if (!closed && (tp0 === 0 || tp1 === 0)) { // round butt where a stroke is not tapered
      g.beginPath();
      if (tp0 === 0) { g.moveTo(pts[0][0] + w * 0.45, pts[0][1]); g.arc(pts[0][0], pts[0][1], w * 0.45, 0, 7); }
      if (tp1 === 0) { g.moveTo(pts[n - 1][0] + w * 0.45, pts[n - 1][1]); g.arc(pts[n - 1][0], pts[n - 1][1], w * 0.45, 0, 7); }
      g.fill();
    }
  }
  function fill(g, pts, col) { g.beginPath(); L.trace(g, pts, true); g.fillStyle = col; g.fill(); }
  // a cel: opaque paint on the back, ink on the front
  function cel(g, pts, v, o = {}) { if (v !== null && v !== undefined) fill(g, pts, typeof v === 'number' ? V(v) : v); ink(g, pts, Object.assign({ closed: true }, o)); }
  const line = (g, ctrl, o = {}) => ink(g, o.raw ? ctrl : dense(ctrl, false, 8, 2), o);

  // ------------------------------------------------------------------ painted background textures
  // Graphite on tooth paper, smudged with a stump, under a thin grey wash: world-locked, baked into sprites.
  const TEX = {};
  function camRect(z) {
    if (z === 1) return [-80, -80, 2000, 1160];
    const c = S.CAMS.cu, hw = 960 / z + 60, hh = 540 / z + 60; return [c.cx - hw, c.cy - hh, c.cx + hw, c.cy + hh];
  }
  function worldTex(z) {
    if (TEX[z]) return TEX[z];
    const [x0, y0, x1, y1] = camRect(z), w = Math.ceil((x1 - x0) * z), h = Math.ceil((y1 - y0) * z);
    const dk = L.canvas(w, h), lt = L.canvas(w, h);
    const D = dk.getContext('2d').createImageData(w, h), Lt = lt.getContext('2d').createImageData(w, h);
    const ca = Math.cos(-0.16), sa = Math.sin(-0.16);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = x0 + px / z, y = y0 + py / z;
      const u = x * ca - y * sa, vv = x * sa + y * ca;
      const smudge = L.vnoise(u / 60, vv / 2.4, 41) - 0.5;              // stump strokes, ~60 px long
      const wash = L.fbm(x / 160, y / 120, 21, 3) - 0.5;                 // wash pooling
      const tooth = L.h2(Math.floor(x * 1.6), Math.floor(y * 1.6), 77) - 0.5; // paper tooth (world-locked)
      const v = wash * 1.2 + smudge * 0.32 + tooth * 0.4;
      const i = (py * w + px) * 4;
      if (v > 0) D.data[i + 3] = Math.min(255, v * 130);
      else { Lt.data[i] = Lt.data[i + 1] = Lt.data[i + 2] = 255; Lt.data[i + 3] = Math.min(255, -v * 115); }
    }
    dk.getContext('2d').putImageData(D, 0, 0); lt.getContext('2d').putImageData(Lt, 0, 0);
    return TEX[z] = { dk, lt, x0, y0, w: x1 - x0, h: y1 - y0 };
  }
  function applyTex(g, k = 1) {
    const T = worldTex(ZOOM);
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.5 * k; g.drawImage(T.dk, T.x0, T.y0, T.w, T.h);
    g.globalAlpha = 0.42 * k; g.drawImage(T.lt, T.x0, T.y0, T.w, T.h);
    g.restore();
  }
  // watercolour edge: paint pools darker along the inside of a shape's edge
  function edgeDarken(g, pts, v, wdt = 7, a = 0.55) {
    g.save(); g.beginPath(); L.trace(g, pts, true); g.clip();
    g.filter = `blur(${(3 * ZOOM).toFixed(1)}px)`; g.strokeStyle = V(v, a); g.lineWidth = wdt; g.lineJoin = 'round';
    g.beginPath(); L.trace(g, pts, true); g.stroke(); g.filter = 'none'; g.restore();
  }
  function pencil(g, pts, v = 8.2, w = 1.8, closed = true, seed = 3) {
    g.save(); g.strokeStyle = V(v, 0.85); g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); L.trace(g, wob(L.resample(pts, 4, closed), seed, 0.7), closed); g.stroke(); g.restore();
  }

  // ------------------------------------------------------------------ sprites (cached per camera zoom)
  const SPR = {};
  function sprite(key, bb, paint) {
    const k = key + '@' + ZOOM; if (SPR[k]) return SPR[k];
    const pad = 14, x0 = bb[0] - pad, y0 = bb[1] - pad, w = bb[2] - bb[0] + 2 * pad, h = bb[3] - bb[1] + 2 * pad;
    const c = L.canvas(Math.ceil(w * ZOOM), Math.ceil(h * ZOOM)), g = c.getContext('2d');
    g.setTransform(ZOOM, 0, 0, ZOOM, -x0 * ZOOM, -y0 * ZOOM); paint(g);
    return SPR[k] = { c, x0, y0, w, h };
  }
  const blit = (g, s) => g.drawImage(s.c, s.x0, s.y0, s.w, s.h);

  // ------------------------------------------------------------------ the sky (painted once per camera, device-res)
  const SKYK = [[-200, 6.9], [0, 6.6], [150, 5.0], [280, 3.2], [400, 1.8], [520, 0.9], [650, 0.4], [1200, 0.3]];
  // dusk clouds: flat-bottomed bands, a darker body with the underside lit by the set sun
  const CLOUDS = [[330, 172, 420, 30, 1], [1120, 86, 560, 26, 2], [1800, 222, 300, 22, 3], [700, 326, 300, 16, 4], [1520, 356, 380, 14, 5], [140, 430, 240, 12, 6]];
  function skyV(x, y) {
    let v = SKYK[SKYK.length - 1][1];
    for (let i = 1; i < SKYK.length; i++) if (y <= SKYK[i][0]) { const a = SKYK[i - 1], b = SKYK[i]; v = L.lerp(a[1], b[1], sstep(0, 1, (y - a[0]) / (b[0] - a[0]))); break; }
    const gx = (x - 1160) / 820, gy = (y - 800) / 400; v -= 1.35 * Math.exp(-(gx * gx + gy * gy));           // afterglow
    // an airbrushed sunburst from below the skyline, very faint
    const dx = x - 1170, dy = y - 830;
    if (dy < 0) { const ang = Math.atan2(dy, dx), ray = 0.5 + 0.5 * Math.sin(ang * 26 + 0.8 * Math.sin(ang * 6)); v -= 0.5 * sstep(0.45, 0.95, ray) * Math.exp(-Math.hypot(dx, dy) / 650) * sstep(0, 160, -dy); }
    for (const [cx, cy, a, b, sd] of CLOUDS) {
      const nx = (x - cx) / a; if (Math.abs(nx) > 1.35) continue;
      let ny = (y - cy) / b; if (Math.abs(ny) > 3.2) continue;
      ny = ny > 0 ? ny * 1.5 : ny * 0.85;
      const pert = (L.fbm(x / 80, y / 26, 60 + sd, 3) - 0.5) * 1.0 + 0.32 * Math.abs(Math.sin(x / 46 + sd)) * (ny < 0 ? 1 : 0);
      const d = nx * nx + ny * ny - pert;
      const body = 1 - sstep(0.5, 1.0, d); if (body <= 0) continue;
      const rim = sstep(0.05, 0.95, ny) * body;
      v += -1.55 * body + 0.95 * rim;                                                           // lit tops, shaded bellies
    }
    v += (L.fbm(x / 260, y / 210, 5, 3) - 0.5) * 0.5;                                                       // wash pooling
    return v;
  }
  const SKY = {};
  function skyCanvas(cam) {
    const key = cam.zoom; if (SKY[key]) return SKY[key];
    const m = 10, w = W + 2 * m, h = H + 2 * m, c = L.canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    const z = cam.zoom, ca = Math.cos(-0.16), sa = Math.sin(-0.16);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const x = cam.cx + (px - m - W / 2) / z, y = cam.cy + (py - m - H / 2) / z;
      let v = skyV(x, y);
      const u = x * ca - y * sa, vv = x * sa + y * ca;
      v += (L.vnoise(u / 70, vv / 2.2, 41) - 0.5) * (0.1 + v * 0.03);                // graphite smudge, stronger in the darks
      v += (L.h2(Math.floor(x * 1.6), Math.floor(y * 1.6), 77) - 0.5) * 0.3;            // tooth
      const col = vcol(v), i = (py * w + px) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return SKY[key] = { c, m };
  }

  // ------------------------------------------------------------------ the city (painted flats that dance on the beat)
  const CITY = S.CITY, far = CITY.layers[0].blocks, mid = CITY.layers[1].blocks;
  far.forEach((b, i) => { b.idx = i; }); mid.forEach((b, i) => { b.idx = i; });
  // which building each window belongs to
  const WIN_B = CITY.wins.map(w => mid.findIndex(b => w.x >= b.x - 1 && w.x < b.x + b.w + 1));
  const HERO = CITY.wins.map((w, i) => w.on !== undefined ? i : -1).filter(i => i >= 0);
  function farSprite(b) {
    return sprite('far' + b.idx, L.bbox(b.poly), g => {
      const v = 4.5 + b.r * 0.7;
      fill(g, b.poly, V(v)); applyTex(g, 0.9); edgeDarken(g, b.poly, v + 1.1, 7, 0.6);
      // a few distant lit windows, painted as dabs
      const r = L.rng('farwin' + b.idx);
      for (let k = 0; k < Math.floor(b.w / 22); k++) if (r() < 0.45) {
        const x = b.x + 6 + r() * (b.w - 14), y = b.top + 20 + r() * (b.base - b.top - 60);
        g.fillStyle = V(1.2, 0.75); g.fillRect(x, y, 3.2, 4.2);
      }
      g.save(); g.globalCompositeOperation = 'source-atop'; const hz = g.createLinearGradient(0, 420, 0, 760); hz.addColorStop(0, V(1, 0)); hz.addColorStop(1, V(1, 0.55)); g.fillStyle = hz; g.fillRect(b.x - 5, b.top - 120, b.w + 10, b.base - b.top + 130); g.restore();
      pencil(g, b.poly, v + 2.2, 1.1, false, b.idx + 5);
    });
  }
  function midSprite(b) {
    const bb = L.bbox(b.poly); if (b.antenna) bb[1] = Math.min(bb[1], b.antenna[1][1] - 8);
    return sprite('mid' + b.idx, bb, g => {
      const cxb = b.x + b.w / 2, v = 6.5 + b.r * 0.8 - (cxb > 380 && cxb < 820 ? 1.1 : 0);
      fill(g, b.poly, V(v)); applyTex(g, 1); edgeDarken(g, b.poly, v + 1.4, 9, 0.55);
      // cornice
      const cy = b.top + (b.kind === 'step' && b.w > 90 ? 26 : 0);
      g.save(); g.beginPath(); L.trace(g, b.poly, true); g.clip();
      g.fillStyle = V(v + 1.4); g.fillRect(b.x, b.top, b.w, 7); if (cy > b.top) g.fillRect(b.x, cy, b.w, 7);
      g.fillStyle = V(v - 1.0, 0.7); g.fillRect(b.x, cy + 9, b.w, 2); g.restore();
      // painted windows (the hero three are drawn live as cels)
      CITY.wins.forEach((w, i) => {
        if (WIN_B[i] !== b.idx || w.on !== undefined) return;
        if (w.lit) {
          const gl = g.createRadialGradient(w.x + w.w / 2, w.y + w.h / 2, 2, w.x + w.w / 2, w.y + w.h / 2, 20);
          gl.addColorStop(0, V(0, 0.32)); gl.addColorStop(1, V(0, 0)); g.fillStyle = gl; g.fillRect(w.x - 20, w.y - 20, w.w + 40, w.h + 40);
          g.fillStyle = V(0.5); g.fillRect(w.x, w.y, w.w, w.h);
          g.fillStyle = V(5.5); g.fillRect(w.x + w.w / 2 - 0.7, w.y, 1.4, w.h); g.fillRect(w.x, w.y + w.h * 0.45, w.w, 1.4);
        } else { g.fillStyle = V(v + 1.6); g.fillRect(w.x, w.y, w.w, w.h); g.fillStyle = V(v - 0.8, 0.6); g.fillRect(w.x, w.y + w.h - 2, w.w, 2); }
        g.strokeStyle = V(9, 0.7); g.lineWidth = 1; g.strokeRect(w.x, w.y, w.w, w.h);
      });
      if (b.antenna) { g.strokeStyle = V(8.8); g.lineWidth = 2.2; g.beginPath(); L.trace(g, b.antenna, false); g.stroke(); g.fillStyle = V(8.8); g.beginPath(); g.arc(b.antenna[1][0], b.antenna[1][1], 3.5, 0, 7); g.fill(); }
      pencil(g, b.poly, 9, 1.9, false, b.idx + 11);
    });
  }
  // the dance: squash on the beat, stretch between, bend side to side on alternate beats (top bends most)
  function bldMotion(b, tw, amp) {
    const ax = b.x + b.w / 2, ay = b.base, hgt = b.base - b.top;
    const sy = 1 + amp * (0.6 * hop(tw) - 0.6 * hit(tw)), sx = 1 - 0.55 * (sy - 1);
    const bend = amp * 0.95 * swing(tw, b.idx % 2) * Math.min(1, hgt / 260);
    return { ax, ay, hgt, sx, sy, bend };
  }
  function mapPt(m, x, y) { const h = (m.ay - y) / Math.max(1, m.hgt); return [m.ax + (x - m.ax) * m.sx + m.bend * m.hgt * 0.9 * h * h, m.ay + (y - m.ay) * m.sy]; }
  function drawBent(g, s, m) { // draw a sprite in horizontal strips so the building bends like a hose
    const N = 12, y0 = s.y0, h = s.h, sh = h / N, zc = s.c.height / h;
    for (let i = 0; i < N; i++) {
      const ya = y0 + i * sh, ymid = ya + sh / 2, p = mapPt(m, m.ax, ymid), off = p[0] - m.ax;
      const ty = m.ay + (ya - m.ay) * m.sy;
      g.drawImage(s.c, 0, Math.max(0, i * sh * zc - 0.5), s.c.width, sh * zc + 1, m.ax + (s.x0 - m.ax) * m.sx + off, ty, s.w * m.sx, sh * m.sy + 0.6);
    }
  }

  // ------------------------------------------------------------------ static painted layers
  function roofSprite() {
    return sprite('roof', [1140, 680, 1980, 800], g => {
      const p = [[1150, 704], [1975, 696], [1975, 800], [1150, 800]];
      fill(g, p, V(7.4)); applyTex(g, 1); edgeDarken(g, p, 8.6, 8, 0.5);
      g.fillStyle = V(8.6); g.fillRect(1150, 700, 825, 7);
      g.fillStyle = V(5.8, 0.8); g.fillRect(1150, 707, 825, 2);
      // a vent pipe and a skylight, painted
      const vp = [[1600, 704], [1600, 672], [1612, 672], [1612, 704]]; fill(g, vp, V(7.8)); pencil(g, vp, 9.2, 1.4, true, 4);
      fill(g, [[1594, 668], [1618, 668], [1618, 674], [1594, 674]], V(8.8));
      pencil(g, p, 9.2, 1.6, true, 9);
    });
  }
  function ledgeSprite() {
    return sprite('ledge', [-30, 770, 1950, 1100], g => {
      const Le = S.LEDGE;
      fill(g, Le.wall, V(5.9));
      const r = L.rng('brickpaint');
      for (const b of Le.bricks) {
        const v = 6.7 + b.v * 1.2 + r() * 0.35;
        const p = wob([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].flatMap((q, i, arr) => { const nq = arr[(i + 1) % 4]; return [q, lerp2(q, nq, 0.5)]; }), b.x * 7 + b.y, 0.9);
        fill(g, p, V(v));
      }
      applyTex(g, 1.15);
      for (const b of Le.bricks) { const p = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]; edgeDarken(g, p, 7.4, 5, 0.35); }
      // shadow under the coping
      const sh = g.createLinearGradient(0, 826, 0, 862); sh.addColorStop(0, V(9, 0.75)); sh.addColorStop(1, V(9, 0)); g.fillStyle = sh; g.fillRect(-30, 826, 1990, 36);
      // coping: lit top, face in half-tone grey
      fill(g, Le.cap, V(4.2)); fill(g, Le.top, V(1.5));
      g.save(); g.beginPath(); L.trace(g, Le.top.concat(Le.cap), true); g.clip(); applyTex(g, 0.8); g.restore();
      g.fillStyle = V(2.8, 0.8); g.fillRect(-30, 792, 1990, 3);
      // coping joints
      for (let x = 60; x < 1960; x += 236) { g.fillStyle = V(5.6, 0.8); g.fillRect(x, 793, 2, 35); g.fillStyle = V(3.6, 0.7); g.fillRect(x, 779, 1.5, 13); }
      pencil(g, [[-30, 778], [1950, 778]], 7.6, 1.6, false, 2); pencil(g, [[-30, 792], [1950, 792]], 7, 1.3, false, 3); pencil(g, [[-30, 828], [1950, 828]], 8.6, 1.9, false, 4);
      // darker toward the bottom of frame (the wall falls into shadow)
      const gd = g.createLinearGradient(0, 840, 0, 1100); gd.addColorStop(0, V(10, 0)); gd.addColorStop(1, V(10, 0.45)); g.fillStyle = gd; g.fillRect(-30, 840, 1990, 260);
    });
  }

  // ------------------------------------------------------------------ the woman: pose
  const REST = { hand: [668, 594], elbow: [588, 664] }, BLOW = { hand: [668, 512], elbow: [604, 612] }, LOOK = { hand: [666, 588], elbow: [590, 658] };
  const K_LIFT = [[0, 0], [0.85, 0], [1.0, -0.14, 'sine'], [1.17, 1.1, 'io'], [1.27, 0.95, 'sine'], [1.38, 1.0, 'sine'], [1.96, 1.0], [2.05, 1.07, 'sine'], [2.21, -0.07, 'in2'], [2.33, 0.025, 'out'], [2.45, 0, 'sine']];
  const K_LOOK = [[0, 0], [2.35, 0], [2.47, -0.18, 'sine'], [2.62, 1.14, 'io'], [2.76, 0.95, 'sine'], [2.93, 1.0, 'sine'], [4.2, 1.0], [4.33, 1.05, 'sine'], [4.92, -0.05, 'io'], [5.1, 0, 'sine']];
  const K_PUFF = [[0, 0], [1.36, 0], [1.48, 1.1, 'out'], [1.56, 1.0, 'sine'], [1.62, 1.0], [1.92, 0.12, 'in2'], [2.0, 0, 'sine']];
  const K_BLAST = [[0, 0], [1.6, 0], [1.68, 1, 'out'], [1.94, 1], [2.16, 0, 'io']];
  const K_POP = [[0, 0], [2.35, 0], [2.47, 7, 'sine'], [2.6, -26, 'io'], [2.72, -3, 'sine'], [2.84, -11, 'sine'], [2.95, -8, 'sine'], [4.2, -8], [4.33, -11, 'sine'], [4.92, 1, 'io'], [5.1, 0, 'sine']];
  const K_PURSE = [[0, 0], [1.1, 0], [1.3, 1, 'sine'], [1.96, 1], [2.12, 0, 'sine']];
  const FAST = [[0.99, 1.2], [2.04, 2.26], [2.46, 2.66]];
  const isFast = t => FAST.some(([a, b]) => t >= a && t < b);

  function birdsAt(t) { // same flight as the shared scene, kept with its index
    const out = [];
    for (let k = 0; k < 3; k++) {
      const t0 = 2.05 + k * 0.22, u = (t - t0) / 1.9;
      if (u < -0.02 || u > 1.05) continue;
      out.push({ k, u, x: L.lerp(-60, 1980, u) - k * 40, y: 250 + k * 26 - Math.sin(u * Math.PI) * 40 + Math.sin(u * 9 + k) * 6, s: 22 - k * 3, wing: Math.sin((t - t0) * 2 * Math.PI * 3.4 + k) });
    }
    return out;
  }

  function pose(t) {
    const lift = keys(t, K_LIFT), look = keys(t, K_LOOK), puff = keys(t, K_PUFF), blast = keys(t, K_BLAST), purse = keys(t, K_PURSE);
    const liftP = L.clamp(lift, 0, 1.2);
    const P = { t, lift, look, puff, blast, purse };
    const mixPt = k => [REST[k][0] + (BLOW[k][0] - REST[k][0]) * lift + (LOOK[k][0] - REST[k][0]) * look, REST[k][1] + (BLOW[k][1] - REST[k][1]) * lift + (LOOK[k][1] - REST[k][1]) * look];
    P.hand = mixPt('hand'); P.elbow = mixPt('elbow');
    // the character keeps time: a small bob on every beat
    const bh = hop(t), bs = hit(t);
    P.bob = -2.4 * bh + 2.2 * bs; P.hitv = bs;
    P.S = [566 + 3 * liftP - 3 * look, 548 + P.bob + 3 * liftP - 3 * look];
    P.hip = [522, 780];
    // head
    const C0 = [590, 446];
    P.pop = keys(t, K_POP);
    P.C = [C0[0] + 6 * liftP - 5 * look, C0[1] + P.bob * 1.25 + 8 * liftP - 2 * look + P.pop];
    P.rot = 0.1 * liftP - 0.28 * look + 0.025 * swing(t) * (1 - look) * (1 - liftP);
    P.r = 70;
    const dl = (keys(t + 1 / 48, K_LOOK) - keys(t - 1 / 48, K_LOOK)) * 24;     // head speed (for the stretch)
    const dp = (keys(t + 1 / 48, K_POP) - keys(t - 1 / 48, K_POP)) * 24;
    const st = L.clamp(Math.abs(dl) * 0.035 + Math.max(0, -dp) * 0.00045, 0, 0.24);
    P.hsx = (1 + 0.028 * bs) * (1 - st * 0.45) * (1 + 0.6 * Math.max(0, -look) * 0.2);
    P.hsy = (1 - 0.032 * bs) * (1 + st) * (1 - 0.6 * Math.max(0, -look));
    P.lookVel = dl; P.headSpeed = Math.abs(dp) + Math.abs(dl) * 70;
    // face
    const blinkAt = tb => { const d = Math.abs(t - tb); return d < 0.05 ? 1 : d < 0.1 ? 0.55 : 0; };
    P.blink = Math.max(blinkAt(0.55), blinkAt(4.62));
    P.lid = Math.max(P.blink, 0.42 * L.clamp(lift) * (1 - look), 0.08 * (1 - look));
    P.smile = 0.35 + 0.65 * L.clamp(look);
    P.brow = 0.07 * L.clamp(look) - 0.03 * liftP;
    // gaze: at the city, then the mug, then the birds
    let gx = 0.75, gy = 0.22;
    gx = L.lerp(gx, 0.55, liftP); gy = L.lerp(gy, 0.6, liftP);
    const B = birdsAt(t);
    let tx = 0.2; if (B.length) { const bx = B.reduce((s, b) => s + b.x, 0) / B.length; tx = L.clamp((bx - P.C[0]) / 520, -0.7, 0.95); }
    gx = L.lerp(gx, tx, L.clamp(look)); gy = L.lerp(gy, -0.85, L.clamp(look));
    P.gaze = [gx, gy];
    // mug
    P.mugTilt = -0.08 * liftP;
    const dh = [(keys(t + 1 / 48, K_LIFT) - keys(t - 1 / 48, K_LIFT)) * 24, 0];
    P.mugVel = dh[0] * (BLOW.hand[1] - REST.hand[1]);   // px/s along y
    // scarf / earring / foot keep time
    P.swing = swing(t); P.foot = 0.2 * swing(t, 0) ; P.beatT = t;
    return P;
  }

  // ------------------------------------------------------------------ the woman: drawing
  function headXf(P) {
    const c = Math.cos(P.rot), s = Math.sin(P.rot), r = P.r, sx = P.hsx, sy = P.hsy, Cc = P.C;
    return (u, v) => [Cc[0] + (u * r * sx) * c - (v * r * sy) * s, Cc[1] + (u * r * sx) * s + (v * r * sy) * c];
  }
  function headOutline(P, Hf) {
    // a big round cranium with a real profile on the right: brow, a small nose, lips, chin (the period leading-lady head)
    const pu = P.puff, pr = P.purse, ch = 0.06 * pu, fl = 0.018 * L.clamp(P.smile);  // a smile pulls the lips flatter
    const prof = [
      [0.60, -0.83], [0.80, -0.62], [0.905, -0.37], [0.93, -0.21], [0.915, -0.12],          // forehead, brow, bridge
      [0.965, -0.03], [1.035, 0.07], [1.07, 0.125], [1.03, 0.168], [0.975, 0.19],            // a small nose
      [0.98 + 0.05 * pr + ch - fl, 0.255], [0.99 + 0.08 * pr + ch - fl, 0.298], [0.955 + 0.07 * pr + ch - fl, 0.336], // upper lip
      [0.972 + 0.07 * pr + ch - fl, 0.372], [0.958 + 0.035 * pr + ch - fl, 0.42], [0.922 + ch, 0.47],                  // lower lip, crease
      [0.935 + ch * 0.6, 0.55], [0.915, 0.63], [0.84, 0.705],                                // chin
      [0.66 + 0.07 * pu, 0.78 + 0.04 * pu], [0.42, 0.86], [0.18, 0.9],                       // jaw
    ];
    const pts = prof.slice();
    for (let i = 0; i < 26; i++) { const a = L.lerp(1.62, 2 * Math.PI - 1.0, i / 25), rr = 0.985 + 0.035 * Math.max(0, Math.sin(a)); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    return L.resample(L.smooth(pts.map(p => Hf(p[0], p[1])), true, 6), 2.4, true);
  }
  function hairShape(P, Hf) {
    const t = P.t, pts = [];
    const a0 = -0.66, a1 = -3.98, N = 11, steps = 180;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, a = L.lerp(a0, a1, u), k = fr(u * N + 0.15);
      const bmp = Math.sqrt(Math.max(0, Math.sin(Math.PI * k)));
      const jig = 0.025 * Math.sin(2 * Math.PI * beat(t) + u * 7);            // curls jiggle on the beat
      const rr = 1.04 + (0.17 + jig) * bmp + 0.07 * Math.sin(u * Math.PI);
      pts.push(Hf(Math.cos(a) * rr, Math.sin(a) * rr));
    }
    // hairline: behind the ear, over the crown, then a fringe of curls over the forehead
    const back = [[-0.72, 0.62], [-0.5, 0.52], [-0.4, 0.22], [-0.36, -0.06], [-0.22, -0.3]];
    for (const p of back) pts.push(Hf(p[0], p[1]));
    const fringe = L.resample(L.smooth([[-0.24, -0.3], [0.02, -0.5], [0.3, -0.62], [0.58, -0.66], [0.82, -0.63]], false, 10), 0.02, false);
    for (let i = 0; i < fringe.length; i++) {
      const u = i / (fringe.length - 1), k = fr(u * 5.0), bm = Math.sqrt(Math.max(0, Math.sin(Math.PI * k)));
      const p = fringe[i]; pts.push(Hf(p[0] + 0.04 * bm, p[1] + 0.1 * bm));
    }
    return pts;
  }
  // an almond eye in head units: corners at cx-w / cx+w, upper lid height hu, lower hl
  function almond(cx, cy, w, hu, hl, tilt, n = 26) {
    const up = [], lo = [];
    for (let i = 0; i <= n; i++) { const s = i / n, x = cx - w + 2 * w * s, sl = tilt * (s - 0.5), b = Math.sin(Math.PI * s);
      up.push([x, cy + sl - hu * Math.pow(b, 0.8)]); lo.push([x, cy + sl + hl * Math.pow(b, 1.15)]); }
    return { up, lo, poly: up.concat(lo.slice(1, -1).reverse()) };
  }
  function drawHead(g, P, o = {}) {
    const Hf = headXf(P), H = a => a.map(p => Hf(p[0], p[1]));
    const outline = headOutline(P, Hf);
    if (o.multiple) { cel(g, outline, C.skin, { w: 3.6, seed: 21 }); cel(g, L.resample(hairShape(P, Hf), 2.4, true), C.hair, { w: 3.2, seed: 22 }); return; }
    // skin: one warm mid grey, a soft cel shadow under the jaw, natural lip tone
    fill(g, outline, V(C.skinSh));
    g.save(); g.beginPath(); L.trace(g, outline, true); g.clip();
    fill(g, H(ell(0.12, -0.15, 1.06, 0.99, 0, 60)), V(C.skin));
    const pr = P.purse, ch = 0.06 * P.puff;
    fill(g, dense(H([[0.945, 0.262], [1.08 + 0.08 * pr + ch, 0.262], [1.08 + 0.08 * pr + ch, 0.415], [0.94, 0.41], [0.925, 0.336]]), true, 4), V(C.lip));
    if (P.puff > 0.2) fill(g, H(ell(0.74, 0.4, 0.2 * P.puff, 0.17 * P.puff, 0, 30)), V(C.skin - 0.5));   // the puffed cheek catches light
    g.restore();
    ink(g, outline, { closed: true, w: 4.4, seed: 21 });
    if (P.puff > 0.2) line(g, H([[0.6, 0.24], [0.56, 0.38], [0.62, 0.54]]), { w: 2.4 * P.puff, seed: 4 });
    // hair (one black mass, curl-scalloped) with shine
    const hp = L.resample(hairShape(P, Hf), 2.2, true);
    cel(g, hp, C.hair, { w: 3.6, seed: 22 });
    const shine = [[[-0.46, -0.78], [-0.2, -0.95], [0.08, -0.98]], [[-0.98, -0.18], [-0.96, 0.1], [-0.86, 0.3]]];
    for (const s of shine) line(g, H(s), { w: 3.2, color: V(1.2), seed: 5 });
    for (const [cx, cy] of [[-0.62, -0.62], [-0.3, -0.66], [-0.82, -0.3]]) {
      const sp = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 1.5 + 2.2, rr = 0.075 * (1 - i / 22); sp.push(Hf(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)); }
      line(g, sp, { raw: false, w: 2.2, color: V(1.6), seed: 6 });
    }
    // ear
    const ear = dense(H([[-0.26, 0.04], [-0.12, -0.12], [0.0, 0.06], [-0.04, 0.26], [-0.2, 0.3]]), true, 6);
    cel(g, ear, C.skin, { w: 3.2, seed: 8 });
    line(g, H([[-0.08, 0.0], [-0.15, 0.08], [-0.1, 0.18]]), { w: 2.2, seed: 9 });
    // eyes: almond, lidded, lashed; dark irises with the period pie-cut; whites kept modest
    const gz = P.gaze, ca = Math.cos(-P.rot), sa = Math.sin(-P.rot);
    const lg = [gz[0] * ca - gz[1] * sa, gz[0] * sa + gz[1] * ca];
    const lid = L.clamp(P.lid), wide = 1 + 0.22 * L.clamp(P.look);
    const eyes = [{ c: [0.5, -0.075], w: 0.155, hu: 0.135, hl: 0.075, tilt: 0.02, ir: [0.074, 0.088], side: -1, seed: 12 },
                  { c: [0.8, -0.08], w: 0.082, hu: 0.12, hl: 0.066, tilt: -0.015, ir: [0.05, 0.08], side: 1, seed: 11 }];
    for (const e of eyes) {
      const A = almond(e.c[0], e.c[1], e.w, e.hu * wide, e.hl, e.tilt), E = dense(H(A.poly), true, 3, 1.6);
      const lidY = s => { const i = Math.round(s * (A.up.length - 1)); return L.lerp(A.up[i][1], A.lo[i][1], lid); };
      if (lid > 0.93) { // closed: a soft downward lash line
        line(g, H([[e.c[0] - e.w, e.c[1] + 0.01], [e.c[0], e.c[1] + 0.06], [e.c[0] + e.w, e.c[1] + 0.01]]), { w: 3.6, seed: 10 });
      } else {
        fill(g, E, V(C.eyeW));
        g.save(); g.beginPath(); L.trace(g, E, true); g.clip();
        const px = e.c[0] + lg[0] * (e.w - e.ir[0]) * 0.8, py = e.c[1] + lg[1] * 0.05 - 0.008;
        const pts = [Hf(px, py)], cut0 = -1.25, cut1 = -0.45;
        for (let i = 0; i <= 30; i++) { const a = cut1 + i / 30 * (Math.PI * 2 - (cut1 - cut0)); pts.push(Hf(px + Math.cos(a) * e.ir[0], py + Math.sin(a) * e.ir[1])); }
        fill(g, pts, INK);
        if (lid > 0.02) { // the upper lid comes down like a blind
          const lp = []; for (let i = 0; i < A.up.length; i++) lp.push([A.up[i][0], lidY(i / (A.up.length - 1))]);
          fill(g, H([[e.c[0] - e.w * 1.3, e.c[1] - 0.4]].concat(lp, [[e.c[0] + e.w * 1.3, e.c[1] - 0.4]])), V(C.skin));
        }
        g.restore();
        ink(g, E, { closed: true, w: 2.2, seed: e.seed });
        // the lash line: heavy along the lid edge, tapering to the corners
        const edge = []; for (let i = 0; i < A.up.length; i++) edge.push([A.up[i][0], lid > 0.02 ? lidY(i / (A.up.length - 1)) : A.up[i][1]]);
        ink(g, dense(H(edge), false, 2, 1.6), { w: 4.6, seed: e.seed + 2, t0: 0.18, t1: 0.18 });
      }
      // three lashes flick out from the outer corner
      for (let k = 0; k < 3; k++) {
        const s = e.side < 0 ? 0.05 + k * 0.11 : 0.95 - k * 0.11, i = Math.round(s * (A.up.length - 1));
        const b0 = [A.up[i][0], lid > 0.93 ? e.c[1] + 0.03 : lidY(s)], ang = -Math.PI / 2 + e.side * (1.05 - k * 0.32), len = 0.085 - k * 0.008;
        line(g, H([b0, [b0[0] + Math.cos(ang) * len * 0.55, b0[1] + Math.sin(ang) * len * 0.55 - 0.012], [b0[0] + Math.cos(ang + e.side * 0.35) * len, b0[1] + Math.sin(ang + e.side * 0.35) * len]]), { w: 2.6, seed: 14 + k, t0: 0, t1: 0.7 });
      }
      // a fine arched brow
      const by = e.c[1] - e.hu * wide - 0.12 - P.brow;
      line(g, H([[e.c[0] - e.w * 1.05, by + 0.035], [e.c[0] - e.w * 0.1, by - 0.02], [e.c[0] + e.w * 1.0, by + 0.02]]), { w: 2.8, seed: 18 + (e.side > 0 ? 1 : 0) });
    }
    // the nose is in the profile line; a single nostril tick
    line(g, H([[1.0, 0.1], [0.975, 0.14], [0.995, 0.165]]), { w: 2.0, seed: 19 });
    // mouth: the lips are in the profile; one parting line to a soft corner
    const sm = P.smile;
    if (pr > 0.5) { // pursed to blow: a small round opening at the front of the lips
      const m = H(ell(1.03 + 0.07 * pr + ch, 0.338, 0.022, 0.03, 0, 18));
      fill(g, m, V(9)); ink(g, m, { closed: true, w: 2.2, seed: 20 });
      line(g, H([[0.99 + ch, 0.338], [0.93, 0.338]]), { w: 2.2, seed: 23 });
    } else {
      const k = L.clamp((sm - 0.35) / 0.65), cn = [0.85 - 0.035 * k, 0.335 - 0.075 * k];   // the corner rises and draws back
      if (k > 0.55) { // a small parted smile: a thin sliver, rising to the corner
        const o = (k - 0.55) / 0.45;
        const shape = dense(H([[0.955, 0.337], [0.9, 0.34], cn, [0.9, 0.352 + 0.022 * o], [0.95, 0.35 + 0.01 * o]]), true, 5);
        fill(g, shape, V(8.6)); ink(g, shape, { closed: true, w: 2.0, seed: 23 });
      } else line(g, H([[0.96, 0.337], [0.9, 0.342], cn]), { w: 2.8, seed: 23, t0: 0.1, t1: 0.35 });
      line(g, H([[cn[0] + 0.012, cn[1] - 0.035], [cn[0] - 0.012, cn[1] + 0.002], [cn[0] + 0.006, cn[1] + 0.035]]), { w: 1.8, seed: 24 });   // the corner
      if (sm > 0.5) line(g, H([[0.8, 0.13], [0.76, 0.2], [0.775, 0.26]]), { w: 1.6 * sm, color: V(C.skinSh + 1.2), seed: 25 }); // cheek lifts
    }
  }
  function earring(g, P) {
    const Hf = headXf(P), lobe = Hf(-0.12, 0.3);
    const a = 0.32 * swing(P.t, 0.3) - P.rot * 0.6, R = 0.13 * P.r;
    const c = [lobe[0] + Math.sin(a) * R, lobe[1] + Math.cos(a) * R];
    g.save(); g.lineWidth = 6.5 * INKS; g.strokeStyle = INK; g.beginPath(); g.ellipse(c[0], c[1], R, R * 1.05, a, 0, 7); g.stroke();
    g.lineWidth = 3.2 * INKS; g.strokeStyle = V(C.gold); g.beginPath(); g.ellipse(c[0], c[1], R, R * 1.05, a, 0, 7); g.stroke(); g.restore();
  }
  function scarfTail(P) {
    // hangs down her back and lifts a little on the breeze, one ripple per beat; short and flat with a cut
    // fringe edge so it never reads as an arm (the old tail streamed out level and read as a gloved hand)
    const t = P.t, b = beat(t), base = [P.S[0] - 30, P.S[1] + 8], pts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const wave = Math.sin(2 * Math.PI * fr(b) - u * 6.0) * 8 * Math.sin(u * Math.PI * 0.9) + Math.sin(4 * Math.PI * fr(b) - u * 10) * 2 * u;
      pts.push([base[0] - u * 44 - u * u * 12 + wave, base[1] + u * 112 + wave * 0.25]);
    }
    return pts;
  }
  function drawWomanBody(g, P) {
    const S0 = P.S, hip = P.hip, t = P.t;
    // --- scarf tail (behind)
    const tail = scarfTail(P);
    { // fringe first (behind the end): yarn strands, light with an ink edge
      const e = tail[tail.length - 1], e0 = tail[tail.length - 3], ang = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
      for (let k = -3; k <= 3; k++) {
        const bs = [e[0] - Math.sin(ang) * k * 4.2 - Math.cos(ang) * 3, e[1] + Math.cos(ang) * k * 4.2 - Math.sin(ang) * 3], ln = 13 + ((k * 7 + 11) % 3) * 2.5, wv = Math.sin(2 * Math.PI * beat(t) + k * 0.7) * 2;
        const strand = [bs, [bs[0] + Math.cos(ang) * ln * 0.5 - Math.sin(ang) * wv * 0.4, bs[1] + Math.sin(ang) * ln * 0.5 + Math.cos(ang) * wv * 0.4], [bs[0] + Math.cos(ang) * ln - Math.sin(ang) * wv, bs[1] + Math.sin(ang) * ln + Math.cos(ang) * wv]];
        line(g, strand, { w: 7.0, seed: 40 + k, t0: 0, t1: 0 });
        line(g, strand, { w: 3.8, color: V(C.scarf), seed: 40 + k, t0: 0, t1: 0 });
      }
    }
    const tailPoly = L.resample(L.limb(tail, [31, 27, 31], true, false), 2.4, true);
    cel(g, tailPoly, C.scarf, { w: 3.8, seed: 31 });
    g.save(); g.beginPath(); L.trace(g, tailPoly, true); g.clip();
    { // knit ribs run the length of the scarf
      const nrm = tail.map((p, i) => { const a = tail[Math.max(0, i - 1)], b = tail[Math.min(tail.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      for (const off of [-10, -2, 6, 13]) line(g, tail.slice(1).map((p, i) => addv(p, nrm[i + 1], off)), { raw: false, w: 1.5, color: V(C.scarfRib), seed: 32 + off, t0: 0.05, t1: 0 });
    }
    g.restore(); ink(g, tailPoly, { closed: true, w: 3.8, seed: 31 });
    // --- far leg along the ledge, with the toe keeping time
    const farLeg = L.resample(L.limb([[540, 778], [640, 788], [760, 788], [870, 784], [912, 780]], [50, 44, 40, 38, 36]), 2.4, true);
    cel(g, farLeg, C.trousers - 0.5, { w: 4, seed: 33 });
    farShoe(g, P);
    // --- torso (jacket), squashing on the beat about the hip
    const sy = 1 - 0.03 * P.hitv + 0.012 * hop(t), sxx = 1 + 0.5 * (1 - sy);
    const T = p => [hip[0] + (p[0] - hip[0]) * sxx, hip[1] + (p[1] - hip[1]) * sy];
    // a pear of a body: narrow shoulders, the jacket flaring to the seat
    const torso = dense([[S0[0] + 22, S0[1] - 14], [S0[0] + 38, S0[1] + 40], [S0[0] + 52, S0[1] + 124], [hip[0] + 72, hip[1] - 8], [hip[0] + 22, hip[1] + 8], [hip[0] - 36, hip[1] + 2], [hip[0] - 50, hip[1] - 44], [S0[0] - 46, S0[1] + 116], [S0[0] - 40, S0[1] + 34], [S0[0] - 20, S0[1] - 14]].map(T), true, 8);
    cel(g, torso, C.jacket, { w: 4.4, seed: 34 });
    // jacket: back seam, hem band, two buttons
        line(g, [T([hip[0] - 46, hip[1] - 30]), T([hip[0] - 6, hip[1] - 22]), T([hip[0] + 40, hip[1] - 30])], { w: 2.4, seed: 38 });
    for (const bp of [[S0[0] + 30, S0[1] + 58], [S0[0] + 36, S0[1] + 100]]) { const c = T(bp); cel(g, ell(c[0], c[1], 6, 6, 0, 18), 1.0, { w: 2.4, seed: 36 }); }
    // --- neck (a thin hose)
    const Hf = headXf(P);
    const neckTop = Hf(-0.08, 0.78), neckBot = [S0[0] + 2, S0[1] - 6];
    cel(g, L.resample(L.limb([neckBot, lerp2(neckBot, neckTop, 0.5), neckTop], [26, 24, 24]), 2.4, true), C.skinSh, { w: 3.6, seed: 37 });
  }
  function farShoe(g, P) {
    const piv = [918, 788], a = -1.42 + P.foot;
    const R = p => L.rot([piv[0] + p[0], piv[1] + p[1]], piv, a);
    const shoe = dense([[-6, -20], [40, -26], [84, -24], [102, -4], [92, 18], [40, 20], [-4, 16], [-14, 0]].map(R), true, 6);
    cel(g, shoe, C.shoe, { w: 4.2, seed: 50 });
    const sole = dense([[-10, 10], [40, 14], [92, 12], [100, 2], [92, 18], [40, 21], [-4, 18]].map(R), true, 4);
    fill(g, sole, V(C.sole));
    line(g, [R([-12, 10]), R([40, 14]), R([96, 10])], { w: 2.4, seed: 51 });
    line(g, [R([22, -20]), R([30, -6])], { w: 2.2, seed: 52 }); line(g, [R([36, -22]), R([44, -8])], { w: 2.2, seed: 53 });
    ink(g, shoe, { closed: true, w: 4.2, seed: 50 });
  }
  function nearLeg(g, P) {
    const knee = [654, 606 - 4 * Math.max(0, -P.lift) * 0];
    const leg = L.resample(L.limb([[518, 776], [590, 676], knee, [688, 624], [700, 700], [706, 768]], [56, 50, 46, 44, 42, 40]), 2.4, true);
    cel(g, leg, C.trousers, { w: 4.6, seed: 60 });
    line(g, [[600, 652], [626, 630], [640, 626]], { w: 2.2, color: V(6.4), seed: 61 });     // a knee crease, light on dark
    // big round sneaker
    const A0 = [706, 782];
    const shoe = dense([[A0[0] - 24, A0[1] + 6], [A0[0] - 22, A0[1] - 26], [A0[0] + 6, A0[1] - 34], [A0[0] + 38, A0[1] - 30], [A0[0] + 80, A0[1] - 22], [A0[0] + 102, A0[1] - 4], [A0[0] + 96, A0[1] + 12], [A0[0] + 40, A0[1] + 16]], true, 6);
    cel(g, shoe, C.shoe, { w: 4.4, seed: 62 });
    const sole = [[A0[0] - 24, A0[1] + 2], [A0[0] + 100, A0[1] + 0], [A0[0] + 96, A0[1] + 12], [A0[0] + 40, A0[1] + 16], [A0[0] - 22, A0[1] + 8]];
    g.save(); g.beginPath(); L.trace(g, shoe, true); g.clip(); fill(g, dense(sole, true, 3), V(C.sole)); g.restore();
    line(g, [[A0[0] - 24, A0[1] + 2], [A0[0] + 40, A0[1] + 4], [A0[0] + 100, A0[1] - 1]], { w: 2.4, seed: 63 });
    line(g, [[A0[0] + 52, A0[1] - 24], [A0[0] + 66, A0[1] - 2], [A0[0] + 90, A0[1] - 8]], { w: 2.2, seed: 64 });        // toe cap
    for (let k = 0; k < 3; k++) line(g, [[A0[0] + 8 + k * 11, A0[1] - 30], [A0[0] + 16 + k * 11, A0[1] - 20]], { w: 2.2, seed: 65 + k });
    ink(g, shoe, { closed: true, w: 4.4, seed: 62 });
  }
  function mugGroup(g, P, o = {}) {
    const hand = P.hand, mc = [hand[0] + 24, hand[1] - 14], tilt = P.mugTilt;
    // stretch along the motion on fast frames
    const sp = Math.abs(P.mugVel), st = L.clamp(sp / 2200, 0, 0.28);
    const R = p => { const q = [p[0], p[1] * (1 + st)]; return L.rot([mc[0] + q[0], mc[1] + q[1]], mc, tilt); };
    const body = dense([[-22, -24], [22, -24], [24, 4], [20, 26], [0, 29], [-20, 26], [-24, 4]].map(R), true, 6);
    const handle = dense([[20, -14], [38, -16], [42, 4], [34, 16], [20, 14]].map(R), false, 6);
    if (o.ghost) { cel(g, body, C.mug, { w: 3.4, seed: 75 }); cel(g, ell(0, 0, 22, 6.5, 0, 30).map(p => R([p[0], p[1] - 24])), C.tea, { w: 2.8, seed: 76 }); return; }
    // the arm: a hose from the shoulder, no elbow, round mitt of a hand
    const sh = [P.S[0] - 8, P.S[1] + 16], el = P.elbow;
    const arm = [sh, [sh[0] + 6, sh[1] + 52], [el[0] + 2, el[1] - 4], lerp2(el, hand, 0.55), [hand[0] - 10, hand[1] + 4]];
    const armPoly = L.resample(L.limb(arm, [30, 28, 27, 26, 26]), 2.4, true);
    cel(g, armPoly, C.jacket, { w: 4.2, seed: 70 });
    const dn = L.smooth(arm, false, 10), m = dn.length;
    const cuff = L.resample(L.limb([dn[Math.floor(m * 0.86)], dn[m - 1]], [30, 30], false, true), 2.4, true);
    cel(g, cuff, C.jacketDk, { w: 3.4, seed: 71 });
    // palm behind the mug
    cel(g, dense([[hand[0] - 14, hand[1] - 16], [hand[0] + 8, hand[1] - 20], [hand[0] + 16, hand[1] + 2], [hand[0] + 4, hand[1] + 18], [hand[0] - 14, hand[1] + 12], [hand[0] - 20, hand[1] - 2]], true, 5), C.skin, { w: 3.6, seed: 72 });
    // handle, body, rim with tea, a cel highlight
    ink(g, handle, { w: 12, seed: 73, t0: 0, t1: 0 }); ink(g, handle, { w: 6, color: V(C.mug), seed: 74, t0: 0, t1: 0 });
    cel(g, body, C.mug, { w: 4.2, seed: 75 });
    const hl = dense([[-15, -16], [-9, -16], [-9, 18], [-14, 16]].map(R), true, 3); fill(g, hl, V(1.2));
    g.save(); g.beginPath(); L.trace(g, body, true); g.clip(); fill(g, dense([[-26, 8], [26, 8], [26, 30], [-26, 30]].map(R), true, 2), V(C.mug + 1.4, 0.55)); g.restore();
    const rim = ell(0, 0, 22, 6.5, 0, 36).map(p => R([p[0], p[1] - 24]));
    cel(g, rim, C.tea, { w: 3.4, seed: 76 });
    // fingers wrapped round the front: three sausages and a thumb
    for (let k = 0; k < 3; k++) {
      const y = -8 + k * 12, f = dense([[-24, y - 5], [-6, y - 6], [-1, y], [-6, y + 6], [-24, y + 6]].map(R), true, 4);
      cel(g, f, C.skin, { w: 3.0, seed: 77 + k });
    }
    cel(g, dense([[-26, -22], [-14, -30], [-6, -28], [-10, -20], [-24, -14]].map(R), true, 4), C.skin, { w: 3.0, seed: 80 });
  }
  function speedLines(g, pts, n = 3, spread = 10, wdt = 2.6) {
    if (pts.length < 2) return;
    const a = pts[0], b = pts[pts.length - 1], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, nn = [-d[1] / l, d[0] / l];
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * spread;
      line(g, pts.map((p, i) => addv(p, nn, off * (0.6 + 0.4 * i / (pts.length - 1)))), { w: wdt, color: V(8.5), seed: 90 + k, t0: 0.6, t1: 0.1 });
    }
  }
  function drawWoman(g, tc, fast) {
    const P = pose(tc);
    const prev = fast ? [pose(tc - 2 / 24), pose(tc - 1 / 24)] : null;
    drawWomanBody(g, P);
    // multiples: on the fastest frames the head is drawn two more times where it just was (period "multiple images")
    if (fast && P.headSpeed > 260) {
      const q = [pose(tc - 3 / 24), ...prev, P].map(pp => headXf(pp)(-0.55, -1.12));
      speedLines(g, q, 3, 15, 3);
      for (const pp of prev) drawHead(g, pp, { multiple: true });
    }
    drawHead(g, P);
    nearLeg(g, P);
    if (fast && Math.abs(P.mugVel) > 300) {
      const path = [pose(tc - 3 / 24), ...prev, P].map(q => [q.hand[0] + 24, q.hand[1] - 14 + (P.mugVel < 0 ? 34 : -34)]);
      speedLines(g, path, 3, 14, 2.8);
      for (const pp of prev) mugGroup(g, pp, { ghost: true });
    }
    mugGroup(g, P);
    scarfWrap(g, P);
    earring(g, P);
    return P;
  }
  function scarfWrap(g, P) {
    // a chunky knitted roll right up under the chin
    const N = [P.S[0] + 4, P.S[1] - 14];
    const roll = dense([[N[0] - 48, N[1] - 2], [N[0] - 24, N[1] - 26], [N[0] + 14, N[1] - 30], [N[0] + 44, N[1] - 14], [N[0] + 50, N[1] + 10], [N[0] + 30, N[1] + 30], [N[0] - 6, N[1] + 36], [N[0] - 42, N[1] + 24]], true, 7);
    cel(g, roll, C.scarf, { w: 4.4, seed: 100 });
    g.save(); g.beginPath(); L.trace(g, roll, true); g.clip();
    for (let k = 0; k < 8; k++) { const x = N[0] - 40 + k * 12.5, bow = (k - 3.5) * 1.6; line(g, [[x - bow, N[1] - 30], [x + 3, N[1] + 2], [x + bow, N[1] + 36]], { w: 1.7, color: V(C.scarfRib), seed: 101 + k }); }
    g.restore();
    line(g, [[N[0] - 44, N[1] + 6], [N[0] + 2, N[1] + 12], [N[0] + 46, N[1] + 2]], { w: 2.6, seed: 108 });
  }

  // ------------------------------------------------------------------ steam: outlined ribbons that curl
  function steam(g, P, tw) {
    const mc = [P.hand[0] + 24, P.hand[1] - 14], top = L.rot([mc[0], mc[1] - 26], mc, P.mugTilt);
    const blast = P.blast, b = beat(tw);
    for (let k = 0; k < 2; k++) {
      // a wavy rising ribbon whose tip rolls up into a curl (the curl breathes on the beat)
      const pts = [], Hh = 96 + k * 22, x0 = top[0] - 7 + k * 13, side = k ? -1 : 1;
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        pts.push([x0 + Math.sin(2 * Math.PI * (u * 1.0 - b * 0.5) + k * 2.4) * 11 * Math.pow(u, 0.8), top[1] - 4 - u * Hh]);
      }
      let p = pts[pts.length - 1], q0 = pts[pts.length - 2], hd = Math.atan2(p[1] - q0[1], p[0] - q0[0]);
      const curlR = 13 + 3 * hop(tw, k * 0.5), steps = 18;
      for (let i = 1; i <= steps; i++) { const q = i / steps; hd += side * (Math.PI * 1.45 / steps) * (1 + q * 0.9); const st = curlR * (Math.PI * 1.45 / steps) * (1 - q * 0.45); p = [p[0] + Math.cos(hd) * st, p[1] + Math.sin(hd) * st]; pts.push(p); }
      // the blow bends it all to the right and flattens it
      const n = pts.length;
      const bent = pts.map((q, i) => { const u = i / (n - 1); return [q[0] + blast * Math.pow(u, 1.2) * (180 + k * 34), q[1] + blast * (top[1] - q[1]) * 0.6 * u]; });
      const rib = L.resample(L.limb(bent, [17 - k * 3, 15 - k * 2, 12, 8, 5]), 2.2, true);
      g.save(); g.globalAlpha = 0.94 - k * 0.1;
      fill(g, rib, V(C.steam)); ink(g, rib, { closed: true, w: 2.4, color: V(6.4), seed: 120 + k });
      g.restore();
    }
    if (blast > 0.2) { // whoosh lines of the breath
      const Hf = headXf(P), m = Hf(1.04, 0.34);
      for (let k = 0; k < 3; k++) line(g, [[m[0] + 16, m[1] - 10 + k * 10], [m[0] + 60 + k * 8, m[1] - 14 + k * 12], [m[0] + 110 * blast, m[1] - 18 + k * 16]], { w: 2.4, color: V(8, 0.9), seed: 125 + k, t0: 0.15, t1: 0.5 });
    }
  }

  // ------------------------------------------------------------------ set dressing that performs
  function star(g, tw) {
    const x = 1548, y = 146, s = 15 * (0.85 + 0.3 * hit(tw)), rot = 0.12 * swing(tw);
    const pts = []; for (let i = 0; i < 8; i++) { const a = rot + i / 8 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? s * 0.28 : s; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    const p = dense(pts, true, 3, 1.5);
    cel(g, p.map(q => q), 0.2, { w: 2.2, seed: 130 });
    if (hit(tw) > 0.5) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; line(g, [[x + Math.cos(a) * 14, y + Math.sin(a) * 14], [x + Math.cos(a) * 24, y + Math.sin(a) * 24]], { w: 2.2, color: V(1), seed: 131 + i }); }
  }
  function tower(g, tw) {
    const tb = mid.find(b => b.tower); if (!tb) return;
    const m = bldMotion(tb, tw, CITY_DANCE);
    const cx0 = tb.x + tb.w * 0.55, top = tb.top;
    const base = mapPt(m, cx0, top);
    const sq = 1 + 0.08 * hop(tw, 0.12) - 0.1 * hit(tw, 0.12), lift = 6 * hop(tw, 0.12);
    const T = (x, y) => [base[0] + x * (1 + (1 - sq) * 0.6), base[1] + (y) * sq - (y < -20 ? lift : lift * (-y / 20))];
    // legs: bendy hoses that bow on the squash
    const bow = (1 - sq) * 60 + 2;
    for (const sgn of [-1, 1]) line(g, [T(sgn * 28, -22), T(sgn * (31 + bow * 0.4), -11), T(sgn * 34, 0)], { w: 5, seed: 140 + sgn, t0: 0, t1: 0 });
    line(g, [T(-30, -9), T(30, -9)], { w: 3, seed: 142, t0: 0, t1: 0 });
    const tank = dense([T(-35, -72), T(0, -75), T(35, -72), T(37, -46), T(34, -22), T(0, -19), T(-34, -22), T(-37, -46)], true, 5);
    cel(g, tank, C.tower, { w: 3.8, seed: 143 });
    for (let k = -2; k <= 2; k++) line(g, [T(k * 13, -70), T(k * 13.5, -46), T(k * 13, -24)], { w: 1.6, color: V(7.6), seed: 144 + k });
    line(g, [T(-36, -40), T(0, -37), T(36, -40)], { w: 2.4, seed: 150 });
    const roof = dense([T(-42, -70), T(-20, -86), T(0, -104), T(20, -86), T(42, -70), T(0, -66)], true, 4);
    cel(g, roof, C.towerRoof, { w: 3.6, seed: 151 });
    const fin = T(0, -108); cel(g, ell(fin[0], fin[1], 5, 5, 0, 14), 8.5, { w: 2.2, seed: 152 });
  }
  function heroWindows(g, F, tw, t) {
    for (const i of HERO) {
      const w = CITY.wins[i], b = mid[WIN_B[i]], m = bldMotion(b, tw, CITY_DANCE), on = F.wins[i].on;
      const x = w.x - 3, y = w.y - 3, ww = w.w + 6, hh = w.h + 6;         // the three are drawn a touch larger
      const Q = (u, v) => mapPt(m, x + u * ww, y + v * hh);
      const box = [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1)];
      if (on > 0) { // glow, then the lit pane
        const c = Q(0.5, 0.5), gl = g.createRadialGradient(c[0], c[1], 3, c[0], c[1], 34);
        gl.addColorStop(0, V(0, 0.5 * on)); gl.addColorStop(1, V(0, 0)); g.fillStyle = gl; g.fillRect(c[0] - 40, c[1] - 40, 80, 80);
      }
      fill(g, box, on > 0 ? L.rgb(L.mix(vcol(7.8), vcol(0.3), on)) : V(7.8));
      // the blind snaps up like an eyelid when the light comes on (with a little flutter)
      const bl = w.on === undefined ? 0 : keys(t, [[0, 1], [w.on - 0.01, 1], [w.on + 0.08, -0.08, 'out'], [w.on + 0.16, 0.2, 'sine'], [w.on + 0.24, 0.12, 'sine']]);
      if (bl > 0.02) {
        const bp = [Q(0, 0), Q(1, 0), Q(1, bl), Q(0, bl)]; fill(g, bp, V(6.2));
        line(g, [Q(0, bl), Q(1, bl)], { w: 2, raw: true, seed: 160, t0: 0, t1: 0 });
        const ring = Q(0.5, Math.max(0.1, bl - 0.12)); g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.arc(ring[0], ring[1], 1.8, 0, 7); g.stroke();
      } else { const rl = [Q(0, 0), Q(1, 0), Q(1, 0.14), Q(0, 0.14)]; fill(g, rl, V(6.4)); }
      if (on > 0.3) { const a = Q(0.5, 0.14), b2 = Q(0.5, 1), c2 = Q(0, 0.5), d2 = Q(1, 0.5); g.strokeStyle = V(5.5); g.lineWidth = 1.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); g.moveTo(c2[0], c2[1]); g.lineTo(d2[0], d2[1]); g.stroke(); }
      ink(g, box, { closed: true, w: 2.2, seed: 161 });
    }
  }
  function chimneyAndSmoke(g, tw) {
    // a puff every second beat: the chimney squashes, then a smoke ball rises and drifts left on the breeze
    const pb = beat(tw), ph = fr(pb);
    const sq = 1 - 0.09 * Math.exp(-(((ph) / 0.08) ** 2)) - 0.09 * Math.exp(-(((1 - ph) / 0.08) ** 2)) + 0.05 * Math.sin(Math.PI * Math.min(1, ph / 0.4)) * (ph < 0.4 ? 1 : 0);
    const ax = 1774, ay = 702, top = 522;
    const M = (x, y) => [ax + (x - ax) * (2 - sq), ay + (y - ay) * sq];
    const topY = M(ax, top)[1];
    // smoke (behind the cap)
    for (let i = -5; i <= 1; i++) {
      const born = (Math.floor(pb) + i) * 0.5, age = tw - born, life = 2.2;      // one puff per beat (0.5 s)
      if (age < 0 || age > life) continue;
      const u = age / life, e = 1 - Math.pow(1 - u, 1.6);
      const cx = ax - 4 - e * 190 + Math.sin(u * 6 + i) * 8, cy = topY - 12 - e * 230, rr = 10 + 30 * Math.sqrt(u);
      // old puffs dissipate by shrinking away (no transparency on a cel)
      const sc = (1 + 0.08 * hit(tw)) * (u < 0.66 ? 1 : Math.pow(1 - (u - 0.66) / 0.34, 1.4));
      if (sc < 0.05) continue;
      const pts = polar(cx, cy, a => rr * sc * (1 + 0.16 * Math.abs(Math.sin(a * 2.5 + i))), 60);
      cel(g, L.resample(pts, 2.4, true), C.smoke - 0.4 + u * 1.2, { w: 3.0 - u * 0.9, seed: 170 + ((Math.floor(pb) + i + 99) % 7), color: V(8.4) });
    }
    const body = [M(1742, 702), M(1742, 538), M(1806, 538), M(1806, 702)];
    cel(g, body, C.chimney, { w: 4, seed: 180 });
    for (let r = 0; r < 7; r++) { const y = 552 + r * 22; line(g, [M(1744, y), M(1804, y)], { w: 1.6, color: V(8), seed: 181 + r, t0: 0.1, t1: 0.1 }); const xo = r % 2 ? 1764 : 1784; line(g, [M(xo, y), M(xo, y + 22)], { w: 1.4, color: V(8), seed: 190 + r, t0: 0, t1: 0 }); }
    const cap = [M(1732, 538), M(1732, 522), M(1816, 522), M(1816, 538)];
    cel(g, cap, C.chimneyCap, { w: 3.6, seed: 199 });
  }
  function laundry(g, tw) {
    const A = [1252, 568], B = [1772, 548], sagA = 46 + 7 * hop(tw, 0.1);
    const lineAt = u => [L.lerp(A[0], B[0], u), L.lerp(A[1], B[1], u) + Math.sin(Math.PI * u) * sagA];
    // pole
    cel(g, [[1247, 704], [1247, 560], [1257, 560], [1257, 704]], 9.2, { w: 3, seed: 200 });
    cel(g, ell(1252, 556, 7, 7, 0, 18), 9.4, { w: 2.6, seed: 201 });
    const ln = []; for (let i = 0; i <= 30; i++) ln.push(lineAt(i / 30));
    line(g, ln, { raw: true, w: 2.6, seed: 202, t0: 0, t1: 0 });
    const b = beat(tw);
    // sheet: billows, swings its hem on the beat
    const u0 = 0.16, u1 = 0.42, cols = 8, rows = 6, len = 150, grid = [];
    for (let j = 0; j <= rows; j++) { const row = []; for (let i = 0; i <= cols; i++) {
      const u = L.lerp(u0, u1, i / cols), p = lineAt(u), v = j / rows;
      const sw = 20 * swing(tw, 0.15) * Math.pow(v, 1.3), fl = Math.sin(2 * Math.PI * b - v * 2.4 + i * 0.6) * 7 * v;
      row.push([p[0] - v * v * 26 + sw + fl, p[1] + v * len - Math.abs(sw) * 0.25 * v + 6 * Math.sin(Math.PI * i / cols) * v * hop(tw)]);
    } grid.push(row); }
    const sheet = grid[0].concat(grid.map(r => r[cols]).slice(1), grid[rows].slice().reverse().slice(1), grid.map(r => r[0]).reverse().slice(1, -1));
    const sp = L.resample(L.smooth(sheet, true, 4), 2.4, true);
    cel(g, sp, C.sheet, { w: 3.8, seed: 203 });
    for (const ci of [3, 5]) line(g, grid.slice(0, 5).map(r => r[ci]), { raw: false, w: 2.0, color: V(5), seed: 204 + ci, t0: 0.1, t1: 0.5 });
    // shirt: pinned at the shoulders, sleeves waving like arms in time
    const TL = lineAt(0.58), TR = lineAt(0.76), sw2 = 12 * swing(tw, 0.35);
    const BL = [TL[0] - 10 + sw2, TL[1] + 104], BR = [TR[0] - 10 + sw2, TR[1] + 104];
    const s4 = swing(tw, 0.4);
    const armL = [addv(TL, [4, 10]), [TL[0] - 14 - 9 * s4, TL[1] + 38 - 5 * s4], [TL[0] - 14 - 18 * s4 + sw2 * 0.5, TL[1] + 70 - 10 * s4]];
    const armR = [addv(TR, [-4, 10]), [TR[0] + 14 - 9 * s4, TR[1] + 38 + 5 * s4], [TR[0] + 14 - 18 * s4 + sw2 * 0.5, TR[1] + 70 + 10 * s4]];
    for (const arm of [armL, armR]) { const p = L.resample(L.limb(arm, [24, 22, 20]), 2.4, true); cel(g, p, C.shirt, { w: 3.4, seed: 210 }); const e = arm[2]; cel(g, ell(e[0], e[1], 10, 10, 0, 16), C.shirt - 1.5, { w: 2.6, seed: 211 }); }
    const body = dense([TL, lerp2(TL, TR, 0.5), TR, [TR[0] + 2 + sw2 * 0.4, TR[1] + 52], BR, lerp2(BL, BR, 0.5), BL, [TL[0] - 2 + sw2 * 0.4, TL[1] + 52]], true, 5);
    cel(g, body, C.shirt, { w: 3.8, seed: 212 });
    const mt = lerp2(TL, TR, 0.5);
    cel(g, dense([[mt[0] - 20, mt[1] + 2], [mt[0], mt[1] + 18], [mt[0] + 20, mt[1] + 2], [mt[0], mt[1] + 8]], true, 3), 0.8, { w: 2.4, seed: 213 });
    for (let k = 0; k < 3; k++) { const p = lerp2([mt[0], mt[1] + 30], [lerp2(BL, BR, 0.5)[0], lerp2(BL, BR, 0.5)[1] - 12], k / 2); cel(g, ell(p[0], p[1], 3.6, 3.6, 0, 12), 0.6, { w: 1.6, seed: 214 + k }); }
    // pegs
    for (const u of [0.16, 0.42, 0.58, 0.76]) { const p = lineAt(u); cel(g, [[p[0] - 3, p[1] - 9], [p[0] + 3, p[1] - 9], [p[0] + 3, p[1] + 9], [p[0] - 3, p[1] + 9]], 3.2, { w: 2, seed: 220 }); }
  }
  function plant(g, tw) {
    const PX = 190, base = [PX, 784];
    const sy = 1 + 0.015 * hop(tw) - 0.02 * hit(tw), sx = 1 - 0.5 * (sy - 1);   // a small bob on the beat (was 0.045/0.06)
    const M = p => [base[0] + (p[0] - base[0]) * sx, base[1] + (p[1] - base[1]) * sy];
    const defs = [[-1.15, 58], [-0.9, 80], [-0.55, 100], [-0.22, 112], [0.1, 106], [0.42, 94], [0.75, 76], [1.05, 60]];
    defs.forEach(([a, len], i) => {
      const bp = M([PX + a * 12, 704]);
      const sway = 0.05 * Math.sin(Math.PI * beat(tw) + i * 0.35) - 0.04;   // leaves rock smoothly in the breeze (the old snap on alternate beats read as jitter)
      const ang = -Math.PI / 2 + a * 0.85 + sway, ls = len * sy;
      const tip = [bp[0] + Math.cos(ang) * ls, bp[1] + Math.sin(ang) * ls];
      const ctrl = [bp]; const nx = -Math.sin(ang), ny = Math.cos(ang), wdt = 15 + (i % 3) * 3;
      const q1 = [bp[0] + Math.cos(ang) * ls * 0.35 + nx * wdt, bp[1] + Math.sin(ang) * ls * 0.35 + ny * wdt], q2 = [bp[0] + Math.cos(ang) * ls * 0.65 + nx * wdt * 0.8, bp[1] + Math.sin(ang) * ls * 0.65 + ny * wdt * 0.8];
      const q3 = [bp[0] + Math.cos(ang) * ls * 0.65 - nx * wdt * 0.8, bp[1] + Math.sin(ang) * ls * 0.65 - ny * wdt * 0.8], q4 = [bp[0] + Math.cos(ang) * ls * 0.35 - nx * wdt, bp[1] + Math.sin(ang) * ls * 0.35 - ny * wdt];
      const leaf = dense([bp, q1, q2, tip, q3, q4], true, 6);
      cel(g, leaf, C.leaf - (i % 2) * 0.8, { w: 3.2, seed: 230 + i });
      line(g, [bp, [bp[0] + Math.cos(ang) * ls * 0.5, bp[1] + Math.sin(ang) * ls * 0.5], [bp[0] + Math.cos(ang) * ls * 0.86, bp[1] + Math.sin(ang) * ls * 0.86]], { w: 1.8, color: V(C.vein), seed: 240 + i, t0: 0.1, t1: 0.4 });
    });
    const pot = dense([M([PX - 47, 708]), M([PX + 47, 708]), M([PX + 40, 760]), M([PX + 35, 784]), M([PX - 35, 784]), M([PX - 40, 760])], true, 4);
    cel(g, pot, C.pot, { w: 4, seed: 250 });
    fill(g, dense([M([PX - 30, 716]), M([PX - 20, 716]), M([PX - 22, 776]), M([PX - 28, 776])], true, 3), V(3.2));
    const rim = [M([PX - 55, 696]), M([PX + 55, 696]), M([PX + 55, 716]), M([PX - 55, 716])];
    cel(g, rim, C.potRim, { w: 3.8, seed: 251 });
  }
  function bird(g, b, wingW) {
    const s = b.s * 1.7, x = b.x, y = b.y;
    // big leaf wings flapping from the shoulder: tip well above the back on the upstroke, below the belly on the down
    const wing = (sgn, dark) => {
      const root = [x - s * 0.02 + sgn * s * 0.06, y - s * 0.1], up = wingW;
      const tip = [root[0] - s * (0.42 + 0.12 * sgn), root[1] - s * (0.95 * up + 0.05)];
      const mid = lerp2(root, tip, 0.5), d = [tip[0] - root[0], tip[1] - root[1]], l = Math.hypot(d[0], d[1]) || 1, n = [-d[1] / l, d[0] / l];
      const p = dense([root, addv(mid, n, s * 0.2), tip, addv(mid, n, -s * 0.12)], true, 5, 1.6);
      cel(g, p, dark, { w: 2.2, seed: 260 + sgn });
    };
    wing(-1, 7.4);
    const body = dense(ell(x, y, s * 0.5, s * 0.36, -0.08, 20), true, 3, 1.6);
    cel(g, body, C.bird, { w: 2.2, seed: 262 });
    line(g, [[x - s * 0.42, y - s * 0.05], [x - s * 0.75, y - s * 0.2], [x - s * 0.82, y - s * 0.08]], { w: 4, seed: 263, t0: 0, t1: 0.4 });
    const hc = [x + s * 0.44, y - s * 0.26];
    cel(g, ell(hc[0], hc[1], s * 0.27, s * 0.26, 0, 18), C.bird, { w: 2.2, seed: 264 });
    cel(g, [[hc[0] + s * 0.22, hc[1] - s * 0.04], [hc[0] + s * 0.5, hc[1] + s * 0.04], [hc[0] + s * 0.22, hc[1] + s * 0.1]], 2.0, { w: 1.6, seed: 265 });
    const ec = [hc[0] + s * 0.08, hc[1] - s * 0.04];
    fill(g, ell(ec[0], ec[1], s * 0.1, s * 0.13, 0, 14), V(0.2));
    const pp = [ec[0] + s * 0.035, ec[1]], pts = [pp]; for (let i = 0; i <= 12; i++) { const a = -0.4 + i / 12 * (Math.PI * 2 - 0.85); pts.push([pp[0] + Math.cos(a) * s * 0.055, pp[1] + Math.sin(a) * s * 0.075]); } fill(g, pts, INK);
    wing(1, 8.3);
  }

  // ------------------------------------------------------------------ the print: grain, weave, breathing, dust, scratch, gate
  const GR = [], GRAIN_A = 0.13;
  function grainTiles() {
    if (GR.length) return GR;
    for (let k = 0; k < 8; k++) {
      const n = 384, c = L.canvas(n, n), g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const v = 128 + (L.h2(x, y, 500 + k) + L.h2(x, y, 700 + k) - 1) * 62;   // fine, single-pixel silver grain (triangular, no clumps)
        const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0); GR.push(c);
    }
    return GR;
  }
  let VIG = null;
  function vignette() {
    if (VIG) return VIG;
    const c = L.canvas(W, H), g = c.getContext('2d');
    const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
    gr.addColorStop(0, 'rgba(10,8,6,0)'); gr.addColorStop(0.62, 'rgba(10,8,6,0.1)'); gr.addColorStop(1, 'rgba(10,8,6,0.5)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // the projector gate: rounded corners, a soft edge
    g.filter = 'blur(2.5px)'; g.fillStyle = 'rgb(8,7,6)';
    g.beginPath(); g.rect(-20, -20, W + 40, H + 40); g.roundRect(9, 7, W - 18, H - 14, 46); g.fill('evenodd'); g.filter = 'none';
    return VIG = c;
  }
  function weave(t) { return [0.28 * Math.sin(2 * Math.PI * 0.71 * t + 0.3) + 0.12 * Math.sin(2 * Math.PI * 1.93 * t + 2.1), 0.42 * Math.sin(2 * Math.PI * 0.53 * t + 1.0) + 0.16 * Math.sin(2 * Math.PI * 1.61 * t + 0.4)]; }   // gate weave, always under 0.6 px
  function printPass(g, t, frame, mode) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    // exposure breathing: slow and shallow, never a strobe
    const br = 0.5 + 0.32 * Math.sin(2 * Math.PI * 0.31 * t + 0.6) + 0.18 * Math.sin(2 * Math.PI * 0.83 * t + 2.0);
    g.fillStyle = `rgba(12,10,8,${(0.012 + 0.04 * br).toFixed(4)})`; g.fillRect(0, 0, W, H);
    // grain (changes every frame, fine and low)
    const T = grainTiles(), r = L.rng('grain' + frame), tile = T[Math.floor(r() * T.length)], ox = -Math.floor(r() * 384), oy = -Math.floor(r() * 384);
    g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = GRAIN_A;
    for (let y = oy; y < H; y += 384) for (let x = ox; x < W; x += 384) g.drawImage(tile, x, y);
    g.restore();
    // dust: a speck or two on some frames, black (dirt on the print) or white (dirt on the negative); a hair now and then
    const d = L.rng('dust' + frame), nd = d() < 0.4 ? 1 + (d() < 0.3 ? 1 : 0) : 0;
    for (let k = 0; k < nd; k++) {
      const x = 80 + d() * (W - 160), y = 60 + d() * (H - 120), rr = 1.4 + d() * 3.2, white = d() < 0.45;
      g.fillStyle = white ? 'rgba(250,246,236,0.85)' : 'rgba(12,10,9,0.85)';
      g.beginPath(); const pts = polar(x, y, a => rr * (0.7 + 0.5 * L.vnoise(a * 2, k, frame)), 10); L.trace(g, pts, true); g.fill();
    }
    if (frame % 37 === 11) { // a hair
      const x = 200 + d() * 1500, y = 150 + d() * 700, pts = [];
      for (let i = 0; i < 20; i++) pts.push([x + i * 2.6 + Math.sin(i * 0.5) * 6, y + Math.sin(i * 0.35 + 1) * 10 + i * 0.6]);
      g.strokeStyle = 'rgba(14,12,10,0.7)'; g.lineWidth = 1.1; g.beginPath(); L.trace(g, pts, false); g.stroke();
    }
    // one rare scratch, running down the print for half a second
    if (frame >= 104 && frame < 115) {
      const x = 1364 + Math.sin(frame * 0.9) * 2.5 + (frame - 104) * 0.4;
      g.fillStyle = 'rgba(245,241,232,0.32)';
      for (let y = 0; y < H; y += 90) { const s = L.h2(frame, y, 7); if (s > 0.18) g.fillRect(x, y, 1.3, 90 * (0.6 + s * 0.4)); }
    }
    g.drawImage(vignette(), 0, 0);
  }
  function iris(g, t, cam) {
    // the cartoon sign-off: iris closes on her, holds on the face, then shuts
    if (t < 5.3) return;
    const R = keys(t, [[5.3, 1500], [5.72, 150, 'io'], [5.84, 150], [5.98, 0, 'in2']]);
    const c = [(588 - cam.cx) * cam.zoom + W / 2, (430 - cam.cy) * cam.zoom + H / 2];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgb(8,7,6)';
    g.beginPath(); g.rect(-10, -10, W + 20, H + 20); g.arc(c[0], c[1], Math.max(0.1, R * cam.zoom), 0, Math.PI * 2, true); g.fill('evenodd');
  }

  // ------------------------------------------------------------------ the frame
  window.draw = function (mode, t) {
    const cam = S.CAMS[mode] || S.CAMS.wide; if (mode === 'cu') t = cam.t;
    ZOOM = cam.zoom; INKS = mode === 'cu' ? 0.6 : 1;
    const frame = Math.round(t * FPS), tw = L.step(t, 2), fast = isFast(t), tc = fast ? t : tw;
    const F = S.at(t);
    const [wx, wy] = weave(t);
    G.setTransform(1, 0, 0, 1, 0, 0); G.fillStyle = '#000'; G.fillRect(0, 0, W, H);
    // painted sky (device-res, per camera)
    const sk = skyCanvas(cam); G.drawImage(sk.c, -sk.m + wx, -sk.m + wy);
    // world camera
    const z = cam.zoom; G.setTransform(z, 0, 0, z, W / 2 - cam.cx * z + wx, H / 2 - cam.cy * z + wy);
    G.lineCap = 'round'; G.lineJoin = 'round';
    star(G, tw);
    for (const b of far) { const m = bldMotion(b, tw, CITY_DANCE * 0.5); drawBent(G, farSprite(b), m); }
    for (const b of mid) { const m = bldMotion(b, tw, CITY_DANCE); drawBent(G, midSprite(b), m); }
    heroWindows(G, F, tw, t);
    tower(G, tw);
    blit(G, roofSprite());
    laundry(G, tw);
    chimneyAndSmoke(G, tw);
    for (const b of birdsAt(t)) { const bw = birdsAt(tw).find(q => q.k === b.k); bird(G, { x: b.x, y: b.y + 5 * hop(tw, b.k * 0.3), s: b.s }, bw ? bw.wing : b.wing); }
    blit(G, ledgeSprite());
    // cel shadows under the props that sit on the ledge
    G.fillStyle = V(9, 0.3); G.beginPath(); G.ellipse(640, 790, 250, 8, 0, 0, 7); G.fill(); G.beginPath(); G.ellipse(190, 789, 62, 6, 0, 0, 7); G.fill();
    plant(G, tw);
    const P = drawWoman(G, tc, fast);
    steam(G, P, tw);
    printPass(G, t, frame, mode);
    if (mode !== 'cu') iris(G, t, cam);
  };
  // build the wide camera's paint before declaring ready
  ZOOM = 1; skyCanvas(S.CAMS.wide); worldTex(1); grainTiles(); vignette();
  window.READY = true;
})();
