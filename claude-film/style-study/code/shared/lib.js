// lib.js: shared deterministic helpers for every style renderer.
// No Math.random, no clocks: everything is a function of t and seeds.
(function () {
  const L = {};
  L.W = 1920; L.H = 1080; L.FPS = 24;

  // ---- seeded randomness -------------------------------------------------
  L.hash = function (str) { // FNV-1a 32-bit
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  };
  L.rng = function (seed) { // mulberry32
    let a = (typeof seed === 'number' ? seed : L.hash(seed)) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // integer-lattice hash -> [0,1)
  L.h2 = function (x, y, s) {
    let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x165667b1) ^ Math.imul((y | 0) + 0x61c88647, 0x9e3779b1) ^ Math.imul((s | 0) + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  };
  const fade = t => t * t * (3 - 2 * t);
  L.vnoise = function (x, y, s = 0) { // value noise [0,1)
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = L.h2(xi, yi, s), b = L.h2(xi + 1, yi, s), c = L.h2(xi, yi + 1, s), d = L.h2(xi + 1, yi + 1, s);
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  L.fbm = function (x, y, s = 0, oct = 4) {
    let v = 0, amp = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { v += amp * L.vnoise(x * f, y * f, s + i * 17); n += amp; amp *= 0.5; f *= 2.03; }
    return v / n;
  };

  // ---- maths & easing ----------------------------------------------------
  L.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.seg = (t, a, b) => L.clamp((t - a) / (b - a));
  L.ease = {
    io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    out: t => 1 - Math.pow(1 - t, 3),
    in: t => t * t * t,
    sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  };
  // step time onto 1s, 2s, 3s ... (n = frames held). Animators' "on twos" = n 2.
  L.step = (t, n, fps = 24) => Math.floor(t * fps / n + 1e-6) * n / fps;
  L.frame = (t, fps = 24) => Math.round(t * fps);

  // ---- colour -----------------------------------------------------------
  L.hex = function (h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  L.rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  L.mix = (a, b, t) => [L.lerp(a[0], b[0], t), L.lerp(a[1], b[1], t), L.lerp(a[2], b[2], t)];
  L.mixHex = (a, b, t) => L.mix(L.hex(a), L.hex(b), t);

  // ---- canvas helpers ----------------------------------------------------
  L.canvas = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  L.trace = function (g, pts, closed = true) {
    if (!pts.length) return; g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    if (closed) g.closePath();
  };
  L.fillPoly = function (g, pts, style) { g.beginPath(); L.trace(g, pts, true); g.fillStyle = style; g.fill(); };
  // Catmull-Rom resampling: control points -> dense smooth polyline/polygon
  L.smooth = function (ctrl, closed = true, per = 8) {
    const out = [], n = ctrl.length;
    const P = i => closed ? ctrl[(i + n) % n] : ctrl[Math.max(0, Math.min(n - 1, i))];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        out.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    if (!closed) out.push(ctrl[n - 1].slice());
    return out;
  };
  // tapered limb polygon from a polyline of joints with widths
  L.limb = function (joints, widths, capStart = true, capEnd = true) {
    const dense = L.smooth(joints, false, 10), n = dense.length;
    const wAt = i => { const u = i / (n - 1) * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(u)); return L.lerp(widths[k], widths[k + 1], u - k); };
    const left = [], right = [];
    for (let i = 0; i < n; i++) {
      const a = dense[Math.max(0, i - 1)], b = dense[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = wAt(i) / 2;
      left.push([dense[i][0] - dy * w, dense[i][1] + dx * w]);
      right.push([dense[i][0] + dy * w, dense[i][1] - dx * w]);
    }
    const capPts = (c, dir, w, from) => { const out = []; for (let k = 1; k < 8; k++) { const ang = from + Math.PI * k / 8; out.push([c[0] + Math.cos(ang) * w, c[1] + Math.sin(ang) * w]); } return out; };
    const s0 = dense[0], s1 = dense[n - 1];
    const d0 = Math.atan2(dense[1][1] - s0[1], dense[1][0] - s0[0]);
    const d1 = Math.atan2(s1[1] - dense[n - 2][1], s1[0] - dense[n - 2][0]);
    const endCap = capEnd ? capPts(s1, d1, wAt(n - 1) / 2, d1 - Math.PI / 2) : [];
    const startCap = capStart ? capPts(s0, d0, wAt(0) / 2, d0 + Math.PI / 2) : [];
    return left.concat(endCap, right.reverse(), startCap);
  };
  L.rot = (p, c, a) => { const s = Math.sin(a), co = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; };
  L.bbox = function (pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[0] > x1) x1 = p[0]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, x1, y1]; };
  // jitter a polygon's outline (hand-cut / boiling edges). amp px, freq along length, seed.
  L.jitter = function (pts, amp, seed, freq = 0.05) {
    const out = []; let s = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const nx = (L.vnoise(s * freq, 0.5, seed) - 0.5) * 2 * amp, ny = (L.vnoise(s * freq, 7.5, seed) - 0.5) * 2 * amp;
      out.push([pts[i][0] + nx, pts[i][1] + ny]);
    }
    return out;
  };
  // resample a polyline to roughly equal spacing
  L.resample = function (pts, spacing, closed = true) {
    const src = closed ? pts.concat([pts[0]]) : pts, out = [src[0].slice()]; let carry = 0;
    for (let i = 1; i < src.length; i++) {
      const a = src[i - 1], b = src[i]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); let pos = spacing - carry;
      while (pos <= d) { const u = pos / d; out.push([L.lerp(a[0], b[0], u), L.lerp(a[1], b[1], u)]); pos += spacing; }
      carry = d - (pos - spacing);
    }
    return out;
  };
  // point-in-polygon
  L.inside = function (p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; };

  // ---- paper texture (cached) ------------------------------------------------
  L.paper = function (w, h, seed, opts = {}) {
    const base = L.hex(opts.color || '#efe6d4'), grain = opts.grain ?? 18, fibre = opts.fibre ?? 0.35, scale = opts.scale ?? 1;
    const c = L.canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n1 = L.fbm(x / (90 * scale), y / (90 * scale), seed, 4) - 0.5;
      const n2 = L.h2(x, y, seed) - 0.5;
      const f = (L.fbm(x / (6 * scale), y / (40 * scale), seed + 9, 2) - 0.5) * fibre;
      const v = n1 * grain * 1.2 + n2 * grain * 0.6 + f * grain * 2;
      const i = (y * w + x) * 4; d[i] = base[0] + v; d[i + 1] = base[1] + v; d[i + 2] = base[2] + v * 0.9; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  };
  // grain overlay (per-frame seed) drawn with 'overlay' or 'soft-light'
  L.grainLayer = function (w, h, seed, amt = 30) {
    const c = L.canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    for (let i = 0; i < w * h; i++) { const v = 128 + (L.h2(i % w, (i / w) | 0, seed) - 0.5) * amt * 2; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  };
  L.cache = {};
  L.cached = function (key, make) { return L.cache[key] || (L.cache[key] = make()); };

  window.LIB = L;
})();
