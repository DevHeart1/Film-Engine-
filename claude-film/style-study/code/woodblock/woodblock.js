// woodblock.js — "First Lights" as a multi-block relief print in motion: ukiyo-e / shin-hanga crossed
// with a modern linocut. Every frame is printed. A white print buffer P takes, in painter's order, a
// knockout for each shape (the carver cleared the lower blocks there), then each colour block's ink,
// multiplied, at that block's own constant registration offset. Each ink is flat but carries the wood
// grain, uneven inking, baren rubbing and goma-zuri specks of its plank. The key block is a carved
// indigo-black line around every shape. White lines are cut into the blocks: hair, mortar, sky. Paper
// fibres lift the ink, and P is multiplied onto washi with an unprinted margin.
// Deterministic: everything is a function of t. Characters and props on twos, light on ones.
(function () {
  'use strict';
  const L = LIB, S = SCENE, W = 1920, H = 1080;
  const cv = document.getElementById('c'), out = cv.getContext('2d');
  const ss = (a, b, x) => { const t = L.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const TAU = Math.PI * 2;
  const MARGIN = 14;   // unprinted washi round the block, screen px (0 = full bleed)

  // ------------------------------------------------------------------ eight inks
  // [hex, registration offset of that block in screen px]. The key block is the reference.
  const INK = {
    key: ['#1b1a2e', [0, 0]],           // sumi-indigo key block
    ai: ['#27437f', [3.6, -2.4]],       // Prussian / indigo
    beni: ['#eca196', [-3.0, 2.6]],     // pale rose
    shu: ['#d4492b', [3.4, 2.0]],       // vermilion
    ki: ['#ecb143', [-3.2, -2.6]],      // ochre-yellow
    nezumi: ['#a69987', [2.4, 3.2]],    // warm grey
    midori: ['#4e8957', [-2.8, 3.0]],   // green
    tai: ['#8e4a32', [2.8, 2.6]],       // bengara red-brown (skin, brick)
  };
  const HEXC = {}; for (const k in INK) HEXC[k] = L.hex(INK[k][0]);
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  // ------------------------------------------------------------------ periodic noise (seamless tiles)
  const hp = (x, y, px, py, s) => L.h2(((x % px) + px) % px, ((y % py) + py) % py, s);
  function vnP(x, y, px, py, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hp(xi, yi, px, py, s), b = hp(xi + 1, yi, px, py, s), c = hp(xi, yi + 1, px, py, s), d = hp(xi + 1, yi + 1, px, py, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbmP(x, y, cx, cy, s, oct, nx, ny) {
    let v = 0, a = 0.5, n = 0;
    for (let i = 0; i < oct; i++) { v += a * vnP(x / cx, y / cy, nx / cx, ny / cy, s + i * 31); n += a; a *= 0.5; cx = Math.max(1, cx / 2); cy = Math.max(1, cy / 2); }
    return v / n;
  }
  // baren-suji: the coil marks a baren leaves, rubbed in rows along the grain (seamless)
  function barenTex(seed, nx, ny) {
    const c = L.canvas(nx, ny), g = c.getContext('2d'), r = L.rng('baren' + seed);
    g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, nx, ny);
    for (let row = 0; row < ny; row += 5 + r() * 6) {
      const R = 4 + r() * 6, m = Math.max(8, Math.round(nx / (TAU * R * 0.42))), k = nx / (TAU * m);
      const y0 = row + r() * 3, ph = r() * TAU, a = 0.06 + r() * 0.1;
      g.strokeStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.lineWidth = 0.8 + r() * 1.1;
      for (const dy of [-ny, 0, ny]) {
        if (y0 + dy < -20 || y0 + dy > ny + 20) continue;
        g.beginPath();
        for (let th = -4 * Math.PI; ; th += 0.25) {
          const x = k * th + R * Math.cos(th + ph), y = y0 + dy + R * 0.75 * Math.sin(th + ph);
          if (th === -4 * Math.PI) g.moveTo(x, y); else g.lineTo(x, y);
          if (k * th > nx + 4 * R) break;
        }
        g.stroke();
      }
    }
    const d = g.getImageData(0, 0, nx, ny).data, o = new Float32Array(nx * ny);
    for (let i = 0; i < nx * ny; i++) o[i] = d[i * 4] / 255 - 0.502;
    return o;
  }
  // density map = how much ink a plank transfers (1 = full). Flat-sawn grain with wide, wavy rings
  // that still read at thumbnail size, a fine grain on top, long streaks, uneven inking, baren coils,
  // and goma-zuri: clusters of specks where the ink sat on the fibres and missed the hollows.
  function makeDensity(seed, k, nx, ny) {
    const D = new Float32Array(nx * ny), B = barenTex(seed, nx, ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      // flat-sawn figure: the rings bunch and spread as the warp's slope changes
      const warp = k.warp * (fbmP(x, y, 1024, 256, seed, 3, nx, ny) - 0.5) + 14 * (fbmP(x, y, 128, 32, seed + 5, 2, nx, ny) - 0.5);
      const pm = fbmP(x, y, 512, 512, seed + 21, 2, nx, ny) - 0.5;
      const ph = (y + warp) * k.R1 / ny + 8 * pm, f = ph - Math.floor(ph);
      const v1 = Math.exp(-Math.pow((f - 0.5) / k.lw, 2));            // a grain line: the soft earlywood takes less ink
      const ph2 = (y + warp) * k.R2 / ny + 4 * pm, f2 = ph2 - Math.floor(ph2);
      const v2 = Math.exp(-Math.pow((f2 - 0.5) / 0.2, 2));
      const show = 0.12 + 0.88 * ss(0.32, 0.7, fbmP(x, y, 512, 256, seed + 3, 2, nx, ny));
      const streak = vnP(x / 64, y / 2, nx / 64, ny / 2, seed + 9) - 0.5;
      const mott = fbmP(x, y, 256, 128, seed + 13, 3, nx, ny) - 0.5;
      const i = y * nx + x;
      let d = k.base - k.grain * show * v1 - k.fine * v2 + k.streak * streak + k.mottle * mott + k.baren * B[i];
      // goma-zuri: a fine sparkle of specks, gathered where the inking was thin
      const pg = k.goma * ss(-0.02, 0.16, -mott);
      if (hp(x, y, nx, ny, seed + 41) < pg) d *= 0.72;
      if (hp(x >> 1, y >> 1, nx >> 1, ny >> 1, seed + 43) < pg * 0.35) d *= 0.8;
      D[i] = L.clamp(d, 0, 1);
    }
    return D;
  }
  let MAPS = null;
  const MS = { A: [2048, 1024], B: [1024, 1024], S: [1024, 1024] };
  const PAT = {};
  // gam > 1 deepens the grain of a plank (a pale ink on a heavily figured board)
  function pat(ink, map, gam = 1) {
    const key = ink + '|' + map + '|' + gam; if (PAT[key]) return PAT[key];
    const [nx, ny] = MS[map], col = HEXC[ink], D = MAPS[map], c = L.canvas(nx, ny), cg = c.getContext('2d'), im = cg.createImageData(nx, ny), d = im.data;
    for (let i = 0; i < nx * ny; i++) { const v = gam === 1 ? D[i] : Math.pow(D[i], gam); d[i * 4] = 255 - (255 - col[0]) * v; d[i * 4 + 1] = 255 - (255 - col[1]) * v; d[i * 4 + 2] = 255 - (255 - col[2]) * v; d[i * 4 + 3] = 255; }
    cg.putImageData(im, 0, 0);
    return PAT[key] = out.createPattern(c, 'repeat');
  }

  // ------------------------------------------------------------------ washi paper (frame-locked: it is the sheet)
  let PAPER = null, SKIP = null, MPATH = null;
  function makePaper() {
    const base = L.hex('#efe6d2');
    const c = L.canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const sk = L.canvas(W, H), kg = sk.getContext('2d'), km = kg.createImageData(W, H), kd = km.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const form = (L.fbm(x / 140, y / 140, 71, 4) - 0.5) * 16 + (L.fbm(x / 18, y / 18, 72, 2) - 0.5) * 7;
      const n = (L.h2(x, y, 73) - 0.5) * 6;
      const v = form + n, i = (y * W + x) * 4;
      d[i] = base[0] + v; d[i + 1] = base[1] + v; d[i + 2] = base[2] + v * 0.9; d[i + 3] = 255;
      // paper-level goma: specks where the ink did not catch in the fibres
      const sp = L.h2(x, y, 74), gz = sp > 0.9985 ? 0.3 : sp > 0.995 ? 0.1 : 0;
      const thin = ss(0.6, 0.85, L.fbm(x / 70, y / 70, 75, 3)) * 0.08;
      kd[i] = kd[i + 1] = kd[i + 2] = 255; kd[i + 3] = 255 * Math.min(0.7, gz + thin);
    }
    g.putImageData(im, 0, 0); kg.putImageData(km, 0, 0);
    // kozo fibres: long, thin, wandering; lighter than the sheet and lifting the ink
    const r = L.rng('fibres');
    // (kept short and faint: long bright fibres are locked to the frame, and over the moving figure they read as scratches)
    for (let i = 0; i < 1900; i++) {
      const x = r() * W, y = r() * H, len = 10 + Math.pow(r(), 3) * 60, a0 = r() * TAU, bend = (r() - 0.5) * 2.2;
      const pts = []; let px = x, py = y, a = a0;
      for (let s = 0; s < len; s += 4) { pts.push([px, py]); a += bend * 4 / len + (r() - 0.5) * 0.25; px += Math.cos(a) * 4; py += Math.sin(a) * 4; }
      const w = 0.45 + r() * 1.0, dark = r() < 0.12;
      g.beginPath(); L.trace(g, pts, false); g.lineWidth = w;
      g.strokeStyle = dark ? `rgba(150,128,96,${0.08 + r() * 0.12})` : `rgba(255,253,246,${0.12 + r() * 0.16})`; g.stroke();
      if (!dark && r() < 0.65) { kg.beginPath(); L.trace(kg, pts, false); kg.lineWidth = w * 0.9; kg.strokeStyle = `rgba(255,255,255,${0.03 + r() * 0.05})`; kg.stroke(); }
    }
    for (let i = 0; i < 180; i++) { // bark specks (chiri)
      g.fillStyle = `rgba(110,90,70,${0.18 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * W, r() * H, 0.6 + r() * 1.6, 0.4 + r() * 0.8, r() * 3, 0, TAU); g.fill();
    }
    PAPER = c; SKIP = sk;
    // the edge of the plank: straight, cut by hand
    if (MARGIN > 0) {
      const rr = L.rng('plank'), m = MARGIN, pts = [];
      const edge = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 30); for (let k = 0; k < n; k++) { const u = k / n; pts.push([L.lerp(x0, x1, u) + (rr() - 0.5) * 0.7, L.lerp(y0, y1, u) + (rr() - 0.5) * 0.7]); } };
      edge(m, m, W - m, m); edge(W - m, m, W - m, H - m); edge(W - m, H - m, m, H - m); edge(m, H - m, m, m);
      MPATH = pts;
    }
  }

  // ------------------------------------------------------------------ camera
  let Z = 1, CAM = S.CAMS.wide, LW = 1;
  function setCam(mode) { CAM = S.CAMS[mode] || S.CAMS.wide; Z = CAM.zoom; LW = 1 / Math.pow(Z, 0.7); }
  const camT = g => S.applyCam(g, CAM);
  const toScr = p => [(p[0] - CAM.cx) * Z + 960, (p[1] - CAM.cy) * Z + 540];
  // pattern matrices: pattern space -> user (scene) space. Grain keeps its screen size in both framings.
  const Mframe = (ox = 0, oy = 0) => new DOMMatrix().translate(CAM.cx, CAM.cy).scale(1 / Z).translate(-960 + ox, -540 + oy);
  const OFS = {};
  const ofsFor = key => OFS[key] || (OFS[key] = (() => { const r = L.rng('ofs' + key); return [Math.floor(r() * 1024), Math.floor(r() * 1024)]; })());
  const Mobj = (ax, ay, ang, key, extra) => { const o = ofsFor(key); let m = new DOMMatrix().translate(ax, ay).rotate(ang * 180 / Math.PI); if (extra) m = m.multiply(extra); return m.scale(1 / Z).translate(o[0], o[1]); };

  // ------------------------------------------------------------------ geometry helpers
  const path = (g, pts, closed = true) => { g.beginPath(); L.trace(g, pts, closed); };
  const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
  const orient = p => (area(p) < 0 ? p.slice().reverse() : p);
  function cum(pts, closed) {
    const n = pts.length, m = closed ? n + 1 : n, s = new Float64Array(m);
    for (let i = 1; i < m; i++) { const a = pts[i - 1], b = pts[i % n]; s[i] = s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]); }
    return s;
  }
  function at(pts, s, closed, q) {
    const n = pts.length, Lt = s[s.length - 1];
    q = closed ? ((q % Lt) + Lt) % Lt : L.clamp(q, 0, Lt);
    let lo = 0, hi = s.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (s[mid] <= q) lo = mid; else hi = mid; }
    const a = pts[lo % n], b = pts[hi % n], seg = (s[hi] - s[lo]) || 1, u = (q - s[lo]) / seg;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  const bboxScr = (pts, pad = 6) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) { const s = toScr(p); if (s[0] < x0) x0 = s[0]; if (s[1] < y0) y0 = s[1]; if (s[0] > x1) x1 = s[0]; if (s[1] > y1) y1 = s[1]; }
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); x1 = Math.min(W, Math.ceil(x1 + pad)); y1 = Math.min(H, Math.ceil(y1 + pad));
    return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  };

  // remove the small self-intersection loops a bent limb polygon makes on its inner side
  function segInt(a, b, c, d) {
    const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) return null;
    const qx = c[0] - a[0], qy = c[1] - a[1], t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
    return t > 0 && t < 1 && u > 0 && u < 1 ? [a[0] + t * rx, a[1] + t * ry] : null;
  }
  function untangle(poly, win = 80) {
    const n = poly.length, o = []; let i = 0;
    while (i < n) {
      const a = poly[i], b = poly[(i + 1) % n]; let cut = null;
      for (let j = i + 2; j < Math.min(i === 0 ? n - 1 : n, i + win); j++) { const p = segInt(a, b, poly[j], poly[(j + 1) % n]); if (p) cut = [j, p]; }
      o.push(a); if (cut) { o.push(cut[1]); i = cut[0] + 1; } else i++;
    }
    return o;
  }
  const UNT = {};
  const restU = id => UNT[id] || (UNT[id] = untangle(REST[id].poly));

  // ------------------------------------------------------------------ the keyblock: carved variable-width lines
  // A line is a polygon whose width swells slowly, starts blunt (brush pressure), ends with a taper or a
  // chisel-cut slant, and carries the odd knife nick. All variation is parameterised by arc length in the
  // REST pose, so a line on a moving part keeps its character from frame to frame (no boil).
  const RI = {};
  function findBreaks(poly, s, L0, key) {
    const n = Math.max(12, Math.floor(L0 / 2)), P = [];
    for (let i = 0; i < n; i++) P.push(at(poly, s, true, i * L0 / n));
    const k = Math.max(2, Math.round(6 / (L0 / n))), turn = [];
    for (let i = 0; i < n; i++) {
      const a = P[(i - k + n) % n], b = P[i], c = P[(i + k) % n];
      let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])); if (d > Math.PI) d = TAU - d; turn.push(d);
    }
    const cand = [];
    for (let i = 0; i < n; i++) if (turn[i] > 0.6 && turn[i] >= turn[(i + 1) % n] && turn[i] >= turn[(i - 1 + n) % n]) cand.push([turn[i], i / n]);
    cand.sort((a, b) => b[0] - a[0]);
    const nb = L.clamp(Math.round(L0 / 170), 1, 5), outB = [];
    for (const [, u] of cand) { if (outB.length >= nb) break; if (outB.every(v => Math.min(Math.abs(v - u), 1 - Math.abs(v - u)) > 0.14)) outB.push(u); }
    if (!outB.length) outB.push(L.rng(key)());
    return outB.sort((a, b) => a - b);
  }
  function restInfo(key, rest, closed, cache) {
    if (cache && RI[key]) return RI[key];
    const s = cum(rest, closed), L0 = s[s.length - 1], info = { L0, breaks: closed ? findBreaks(rest, s, L0, key) : [0] };
    if (cache) RI[key] = info;
    return info;
  }
  function strokePoly(P, G, cfg, seed) {
    const n = P.length; if (n < 2) return null;
    const w0 = cfg.w * LW, Ls = Math.abs(G[n - 1] - G[0]) || 1;
    const e0 = cfg.e0 ?? 0.55, e1 = cfg.e1 ?? 0.3, swell = cfg.swell ?? 0.2, nick = cfg.nick ?? 1;
    const tin = Math.min(Ls * 0.35, w0 * (cfg.tin ?? 4)), tout = Math.min(Ls * 0.45, w0 * (cfg.tout ?? 7));
    const left = [], right = [], ws = [], tg = [];
    const sd = seed % 9973;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; tg.push([tx, ty]);
      const sl = Math.abs(G[i] - G[0]);
      let w = w0 * (1 + swell * (L.vnoise(G[i] * 0.05, 0.5, sd) * 2 - 1));
      w *= L.lerp(e0, 1, ss(0, tin, sl)) * L.lerp(e1, 1, ss(0, tout, Ls - sl));
      if (nick) {
        const cell = Math.floor(G[i] / 36);
        for (let cc = cell - 1; cc <= cell + 1; cc++) {
          if (L.h2(cc, 3, sd) < 0.3 * nick) {
            const c = (cc + L.h2(cc, 5, sd)) * 36, dep = 0.28 + 0.36 * L.h2(cc, 7, sd);
            const dd = (G[i] - c) / (1.2 * LW + w0 * 0.45); w *= 1 - dep * Math.exp(-dd * dd);
          }
        }
      }
      ws.push(w);
      left.push([P[i][0] - ty * w / 2, P[i][1] + tx * w / 2]); right.push([P[i][0] + ty * w / 2, P[i][1] - tx * w / 2]);
    }
    const ch = cfg.chisel ?? 0.9;
    if (ch) { // chisel-cut ends: the knife leaves a slanted end, not a round cap
      const sg = (seed & 1) ? 1 : -1;
      let t = tg[0], c = ws[0] * ch * 0.5 * sg;
      left[0] = [left[0][0] - t[0] * c, left[0][1] - t[1] * c]; right[0] = [right[0][0] + t[0] * c, right[0][1] + t[1] * c];
      t = tg[n - 1]; c = ws[n - 1] * ch * 0.5 * sg;
      left[n - 1] = [left[n - 1][0] + t[0] * c, left[n - 1][1] + t[1] * c]; right[n - 1] = [right[n - 1][0] - t[0] * c, right[n - 1][1] - t[1] * c];
    }
    return orient(left.concat(right.reverse()));
  }
  function strokeSeg(pts, s, closed, qa, qb, sc, cfg, seed) {
    const sp = 1.1 / Z, n = Math.max(2, Math.ceil(Math.abs(qb - qa) / sp) + 1), P = [], G = [];
    for (let i = 0; i < n; i++) { const q = qa + (qb - qa) * i / (n - 1); P.push(at(pts, s, closed, q)); G.push(q * sc); }
    return strokePoly(P, G, cfg, seed);
  }
  // add the carved line(s) of a shape to `list`
  function key(list, pts, closed, cfg) {
    if (!pts || pts.length < 2) return;
    const s = cum(pts, closed), Lc = s[s.length - 1]; if (Lc < 0.5) return;
    const k = cfg.key || 'k', inf = cfg.rest ? restInfo(k, cfg.rest, closed, true) : restInfo(k, pts, closed, false);
    const sc = inf.L0 / Lc, seed = L.hash(k);
    if (!closed) { list.push(strokeSeg(pts, s, false, 0, Lc, sc, cfg, seed)); return; }
    const br = inf.breaks, ext = cfg.w * LW * 1.6;
    for (let i = 0; i < br.length; i++) {
      const ua = br[i], ub = i + 1 < br.length ? br[i + 1] : br[0] + 1;
      list.push(strokeSeg(pts, s, true, ua * Lc - ext, ub * Lc + ext, sc, Object.assign({ e0: 0.6, e1: 0.45 }, cfg), seed + i * 7));
    }
  }
  function flush(g, list, ink = 'key', alpha = 1) {
    if (!list.length) return;
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = INK[ink][0];
    g.beginPath(); for (const p of list) if (p) L.trace(g, p, true); g.fill('nonzero'); g.restore(); list.length = 0;
  }
  const KL = []; // shared stroke list

  // ------------------------------------------------------------------ colour blocks
  // knockout (paper) at key registration, then the block's ink at its own registration, multiplied.
  // Every block is one flat ink; a lighter impression of the same ink is a lower density.
  function knockMany(g, polys) { g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); for (const q of polys) L.trace(g, orient(q), true); g.fill('nonzero'); g.restore(); }
  function ink1(g, poly, ink, M, o = {}) {
    const off = INK[ink][1];
    g.save(); g.globalCompositeOperation = 'multiply'; g.translate(off[0] / Z, off[1] / Z);
    const p = pat(ink, o.map || 'B', o.gam || 1); p.setTransform(M); g.fillStyle = p; g.globalAlpha = o.dens ?? 1;
    path(g, poly); g.fill(); g.restore();
  }
  function block(g, poly, ink, M, o = {}) {
    if (o.knock !== false) { g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#fff'; path(g, poly); g.fill(); g.restore(); }
    ink1(g, poly, ink, M, o);
  }
  function blockMany(g, polys, ink, M, o = {}) {
    const off = INK[ink][1];
    g.save(); g.globalCompositeOperation = 'multiply'; g.translate(off[0] / Z, off[1] / Z);
    const p = pat(ink, o.map || 'B', o.gam || 1); p.setTransform(M); g.fillStyle = p; g.globalAlpha = o.dens ?? 1;
    g.beginPath(); for (const q of polys) L.trace(g, orient(q), true); g.fill('nonzero'); g.restore();
  }
  // a bokashi (used only for the sky and the shadow at the foot of the wall)
  function grad(g, poly, ink, x0, y0, x1, y1, stops) {
    const off = INK[ink][1], c = HEXC[ink];
    g.save(); g.globalCompositeOperation = 'multiply'; g.translate(off[0] / Z, off[1] / Z);
    const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [u, d] of stops) gr.addColorStop(u, L.rgb(c, d));
    g.fillStyle = gr; path(g, poly); g.fill(); g.restore();
  }
  function gofun(g, poly, a) { g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.fillStyle = '#fff'; path(g, poly); g.fill(); g.restore(); }
  // carve: cut the strokes in `list` out of the scratch layer (white-line work)
  function carve(list, a = 1) { scg.save(); scg.globalCompositeOperation = 'destination-out'; scg.globalAlpha = a; scg.fillStyle = '#000'; scg.beginPath(); for (const q of list) if (q) L.trace(scg, q, true); scg.fill('nonzero'); scg.restore(); list.length = 0; }

  // scratch layer for blocks that are carved inside (hair, brick) before printing
  const SC = L.canvas(W, H), scg = SC.getContext('2d');
  function scratchBegin(pts, pad) { const b = bboxScr(pts, pad); scg.setTransform(1, 0, 0, 1, 0, 0); scg.clearRect(b.x, b.y, b.w, b.h); camT(scg); return b; }
  function scratchEnd(g, b, op) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.drawImage(SC, b.x, b.y, b.w, b.h, b.x, b.y, b.w, b.h); g.restore(); }

  // a carver's edge: subdivide (keeping every corner) and wobble by well under a pixel
  function handCut(poly, seed, amp = 0.75) {
    const o = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (let k = 0; k < n; k++) o.push([L.lerp(a[0], b[0], k / n), L.lerp(a[1], b[1], k / n)]);
    }
    return L.jitter(o, amp, seed, 0.09);
  }
  // a static print layer: knockouts (k, source-over) and inks (i, multiplied)
  function mkLayer() { const k = L.canvas(W, H), i = L.canvas(W, H), kg = k.getContext('2d'), ig = i.getContext('2d'); camT(kg); camT(ig); return { k, i, kg, ig }; }
  function layer(g, Ly) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(Ly.k, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(Ly.i, 0, 0); g.restore(); }

  // ------------------------------------------------------------------ the sky (static, per framing)
  // five planks overprinted with hand-wiped bokashi: a hard-edged ichimonji band of indigo at the top,
  // the indigo fading down, rose, then ochre and a breath of vermilion at the horizon. Long horizontal
  // lines are cut into the indigo plank, so the rose and the paper show through them.
  const SKYCUTS = [
    { y: 108, x0: -60, x1: 520, ph: 0.3, w: 3.0 }, { y: 116, x0: 120, x1: 380, ph: 1.9, w: 2.2 },
    { y: 104, x0: 760, x1: 1480, ph: 1.1, w: 3.0 }, { y: 97, x0: 1600, x1: 2000, ph: 2.0, w: 2.6 },
    { y: 178, x0: 150, x1: 640, ph: 2.6, w: 2.6 }, { y: 196, x0: 1160, x1: 1880, ph: 0.9, w: 2.8 }, { y: 203, x0: 1420, x1: 1700, ph: 3.3, w: 2.0 },
    { y: 268, x0: -40, x1: 330, ph: 1.7, w: 2.4 }, { y: 356, x0: 540, x1: 1010, ph: 3.1, w: 2.6 }, { y: 345, x0: 1640, x1: 1990, ph: 0.4, w: 2.4 },
  ];
  function skyCutMask() {
    const c = L.canvas(W, H), g = c.getContext('2d'); camT(g);
    const list = [];
    SKYCUTS.forEach((s, i) => {
      const pts = []; for (let x = s.x0; x <= s.x1; x += 6) pts.push([x, s.y + 1.6 * Math.sin(x / 150 + s.ph) + 0.7 * Math.sin(x / 37 + 2 * s.ph)]);
      key(list, pts, false, { w: s.w, e0: 0.1, e1: 0.08, tin: 30, tout: 40, swell: 0.3, nick: 0.6, chisel: 0, key: 'cut' + i });
    });
    g.fillStyle = '#fff'; g.beginPath(); for (const p of list) if (p) L.trace(g, p, true); g.fill('nonzero');
    return g.getImageData(0, 0, W, H).data;
  }
  function makeSky() {
    const c = L.canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, A = MAPS.A, B = MAPS.B;
    const cut = skyCutMask();
    const cs = ['ai', 'ai', 'beni', 'ki', 'shu'].map(k => HEXC[k].map(v => v / 255));
    const ofs = [[11, 307], [431, 77], [701, 519], [233, 881], [907, 151]], ew = 1.2 / Z;
    for (let y = 0; y < H; y++) {
      const Y0 = CAM.cy + (y - 540) / Z;
      for (let x = 0; x < W; x++) {
        const X = CAM.cx + (x - 960) / Z, i = y * W + x;
        const j2 = (L.vnoise(X / 260, Y0 / 12, 12) - 0.5) * 34, j3 = (L.vnoise(X / 300, Y0 / 14, 13) - 0.5) * 30, j4 = (L.vnoise(X / 280, Y0 / 11, 14) - 0.5) * 26;
        const cu = 1 - cut[i * 4 + 3] / 255;
        const ich = 84 + 7 * Math.sin(X / 330 + 0.7) + 3 * (L.vnoise(X / 46, 0.5, 15) - 0.5);
        const dens = [
          0.74 * (1 - ss(ich - ew, ich + ew, Y0)) * cu,
          0.95 * Math.pow(1 - ss(0, 640, Y0 + j2), 0.8) * cu,
          0.9 * ss(120, 500, Y0 + j3) * (1 - 0.35 * ss(690, 790, Y0)),
          0.9 * ss(520, 790, Y0 + j4),
          0.22 * ss(620, 800, Y0 + j4),
        ];
        let r = 1, gg = 1, b = 1;
        for (let k = 0; k < 5; k++) {
          if (dens[k] < 0.002) continue;
          const o = ofs[k];
          const tex = k < 2 ? A[((x + o[0]) & 2047) + (((y + o[1]) & 1023) << 11)] : B[((x + o[0]) & 1023) + (((y + o[1]) & 1023) << 10)];
          const dd = dens[k] * (k < 2 ? Math.pow(tex, 1.3) : tex), cc = cs[k];
          r *= 1 - dd * (1 - cc[0]); gg *= 1 - dd * (1 - cc[1]); b *= 1 - dd * (1 - cc[2]);
        }
        const q = i * 4; d[q] = r * 255; d[q + 1] = gg * 255; d[q + 2] = b * 255; d[q + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  // the far skyline: a pale indigo block overprinted on the sky (no knockout: the sky glows through)
  function makeFar() {
    const c = L.canvas(W, H), g = c.getContext('2d'), C = S.CITY; camT(g);
    const polys = C.layers[0].blocks.map((b, i) => handCut(b.poly, 300 + i, 0.5));
    blockMany(g, polys, 'ai', Mframe(37, 291), { map: 'A', dens: 0.46 });
    g.save(); g.beginPath(); for (const q of polys) L.trace(g, orient(q), true); g.clip('nonzero');
    const sides = C.layers[0].blocks.filter(bl => bl.w > 70).map(bl => rect(bl.x + bl.w * 0.74, bl.top - 100, bl.w * 0.26 + 1, bl.base - bl.top + 100));
    blockMany(g, sides, 'ai', Mframe(530, 61), { map: 'B', dens: 0.3 });
    g.restore();
    polys.forEach((p, i) => key(KL, p, true, { w: 2.6, key: 'far' + i }));
    flush(g, KL, 'key', 0.75);
    return c;
  }
  // the near skyline: its own block, carved free of the sky. Prussian blue, side faces a second
  // impression of the same blue, a rose coping, windows framed by the key.
  function makeMid() {
    const Ly = mkLayer(), g = Ly.ig, C = S.CITY, T = C.tower;
    const polys = C.layers[1].blocks.map((b, i) => handCut(b.poly, 500 + i, 0.5));
    const all = T ? polys.concat([T.tank, T.roof]) : polys;
    knockMany(Ly.kg, all);
    blockMany(g, all, 'ai', Mframe(613, 97), { map: 'A' });
    blockMany(g, all, 'ai', Mframe(377, 211), { map: 'B', dens: 0.45 });
    g.save(); g.beginPath(); for (const q of polys) L.trace(g, orient(q), true); g.clip('nonzero');
    const sides = C.layers[1].blocks.filter(bl => bl.w > 80).map(bl => rect(bl.x + bl.w * 0.78, bl.top - 40, bl.w * 0.22 + 1, bl.base - bl.top + 40));
    blockMany(g, sides, 'ai', Mframe(271, 733), { map: 'B', dens: 0.62 });
    blockMany(g, C.layers[1].blocks.map(bl => rect(bl.x - 4, bl.top - 6, bl.w + 8, 13)), 'beni', Mframe(80, 90), { map: 'B', dens: 0.7 });
    g.restore();
    // unlit windows: a lighter impression of the key ink
    const dark = C.wins.filter(w => !w.lit && w.on === undefined).map(w => rect(w.x, w.y, w.w, w.h));
    blockMany(g, dark, 'key', Mframe(55, 505), { map: 'B', dens: 0.42 });
    // key block
    polys.forEach((p, i) => key(KL, p, true, { w: 3.6, key: 'mid' + i }));
    C.wins.forEach((w, i) => key(KL, rect(w.x, w.y, w.w, w.h), true, { w: WINK, key: 'win' + i, nick: 0.5, swell: 0.15 }));
    for (const bl of C.layers[1].blocks) if (bl.antenna) key(KL, bl.antenna, false, { w: 2.8, e0: 1, e1: 0.25, key: 'ant' + bl.x });
    if (T) {
      const tk = T.tank;
      key(KL, tk, true, { w: 3.0, key: 'tank' }); key(KL, T.roof, true, { w: 3.0, key: 'troof' });
      for (let i = 1; i < 4; i++) { const y = L.lerp(tk[0][1], tk[2][1], i / 4); key(KL, [[tk[0][0] + 1, y], [tk[1][0] - 1, y]], false, { w: 1.8, e0: 0.8, e1: 0.8, key: 'hoop' + i, nick: 0 }); }
      for (const l of T.legs) key(KL, l, false, { w: 3.4, e0: 0.9, e1: 0.9, key: 'leg' + l[0][0] });
    }
    flush(g, KL);
    return Ly;
  }
  // the parapet. The brick plank is printed whole and the mortar is carved out of it, so it prints as
  // paper; the odd slip of the gouge leaves chatter. Grey coping, rose top, key on the arrises.
  function makeLedge() {
    const Ly = mkLayer(), g = Ly.ig, Le = S.LEDGE;
    knockMany(Ly.kg, [[[-30, 777], [1950, 777], [1950, 1110], [-30, 1110]]]);
    ink1(g, Le.top, 'nezumi', Mframe(17, 513), { map: 'A', dens: 0.6, gam: 2 });
    ink1(g, Le.top, 'beni', Mframe(117, 13), { map: 'B', dens: 0.55 });
    ink1(g, Le.cap, 'nezumi', Mframe(77, 13), { map: 'A', gam: 2.6 });
    const wall = [[-30, 830], [1950, 830], [1950, 1110], [-30, 1110]];
    const b = scratchBegin(wall, 4);
    ink1(scg, wall, 'tai', Mframe(301, 89), { map: 'A' });
    const dk = Le.bricks.filter(k => k.v < 0.3).map(k => rect(k.x - 3, k.y - 3, k.w + 6, k.h + 6));
    const so = Le.bricks.filter(k => k.v > 0.86).map(k => rect(k.x - 3, k.y - 3, k.w + 6, k.h + 6));
    blockMany(scg, dk, 'tai', Mframe(901, 389), { map: 'B', dens: 0.5 });
    blockMany(scg, so, 'nezumi', Mframe(41, 689), { map: 'B', dens: 0.5 });
    const cuts = [];
    for (let r = 0; r < 8; r++) {
      const y = 836 + r * 38, rr = L.rng('mortar' + r); let x = -40;
      while (x < 1960) {
        const len = 220 + rr() * 420, pts = [];
        for (let u = x; u <= Math.min(1990, x + len); u += 8) pts.push([u, y + 1.1 * Math.sin(u / 97 + r * 1.7) + 1.4 * (L.vnoise(u / 31, r, 61) - 0.5)]);
        key(cuts, pts, false, { w: 4.2, e0: 0.5, e1: 0.35, tin: 2, tout: 3, swell: 0.45, nick: 1, key: 'm' + r + '_' + Math.round(x) });
        x += len + 3 + rr() * 5;   // a bridge the carver left
      }
      for (let X = -120 + (r % 2) * 60; X < 1960; X += 120) {
        const tl = (rr() - 0.5) * 2.6;
        key(cuts, [[X + tl, y + 1], [X - tl * 0.4, y + 19], [X - tl, y + 37]], false, { w: 3.4 + rr() * 1.4, e0: 0.75, e1: 0.55, swell: 0.3, nick: 0.6, key: 'j' + r + '_' + X });
      }
    }
    const cr = L.rng('chatter');
    for (let i = 0; i < 70; i++) {
      const bk = Le.bricks[Math.floor(cr() * Le.bricks.length)], side = cr() < 0.5;
      const x = side ? bk.x + 3 + cr() * 16 : bk.x + bk.w - 3 - cr() * 16, y = bk.y + 5 + cr() * (bk.h - 10);
      const a = (side ? 0 : Math.PI) + (cr() - 0.5) * 0.5, l = 6 + cr() * 14, bend = (cr() - 0.5) * 0.8, pts = [];
      for (let k = 0; k <= 6; k++) { const u = k / 6, aa = a + bend * u; pts.push([x + Math.cos(aa) * l * u, y + Math.sin(aa) * l * u]); }
      key(cuts, pts, false, { w: 1.6 + cr() * 1.3, e0: 0.9, e1: 0.1, tout: 6, chisel: 0, nick: 0, swell: 0.1, key: 'ch' + i });
    }
    carve(cuts);
    scratchEnd(g, b, 'multiply');
    // the shadow under the coping: a flat block with a carved, wavy edge
    const sh = [[-30, 826], [1950, 826]]; for (let x = 1950; x >= -30; x -= 16) sh.push([x, 842 + 2.4 * Math.sin(x / 61 + 1) + 1.2 * Math.sin(x / 23)]);
    ink1(g, sh, 'ai', Mframe(5, 5), { map: 'B', dens: 0.6 });
    // the ground bokashi at the foot of the wall
    grad(g, wall, 'ai', 0, 905, 0, 1085, [[0, 0], [0.45, 0.22], [1, 0.72]]);
    for (const [y, w, k] of [[778, 3.4, 'lc0'], [792, 3.0, 'lc1'], [829, 4.2, 'lc2']]) {
      for (let x = -40; x < 1960; x += 330) key(KL, [[x, y], [x + 345, y + 0.5]], false, { w, e0: 0.7, e1: 0.5, key: k + x });
    }
    flush(g, KL);
    return Ly;
  }
  // the neighbour's roof, chimney, pole and line (static)
  function makeRoof() {
    const Ly = mkLayer(), g = Ly.ig, Ld = S.at(0).laundry;
    const roof = [[1150, 702], [1960, 694], [1960, 800], [1150, 800]], cop = [[1150, 700], [1960, 692], [1960, 700], [1150, 708]];
    knockMany(Ly.kg, [roof, Ld.chimney, Ld.chimneyCap]);
    ink1(g, roof, 'ai', Mframe(140, 770), { map: 'A' });
    ink1(g, roof, 'ai', Mframe(40, 70), { map: 'B', dens: 0.62 });
    ink1(g, cop, 'nezumi', Mframe(9, 9), { map: 'B', dens: 0.8 });
    ink1(g, cop, 'beni', Mframe(19, 9), { map: 'B', dens: 0.5 });
    const b = scratchBegin(Ld.chimney, 8);
    ink1(scg, Ld.chimney, 'tai', Mframe(90, 40), { map: 'A' });
    ink1(scg, [[1786, 530], [1812, 530], [1812, 706], [1786, 706]], 'ai', Mframe(3, 3), { map: 'B', dens: 0.5 });
    const cuts = [];
    for (let y = 551, n = 0; y < 700; y += 15, n++) {
      key(cuts, [[1743, y + 0.4], [1806, y - 0.3]], false, { w: 2.6, e0: 0.6, e1: 0.5, nick: 0.6, key: 'cb' + y });
      const jx = n % 2 ? 1764 : 1786; key(cuts, [[jx, y + 1], [jx + 0.6, y + 14]], false, { w: 2.4, e0: 0.7, e1: 0.6, nick: 0, key: 'cj' + y });
    }
    carve(cuts);
    scratchEnd(g, b, 'multiply');
    ink1(g, Ld.chimneyCap, 'nezumi', Mframe(), { map: 'B', dens: 0.9 });
    key(KL, Ld.chimney, true, { w: 3.6, key: 'chim' }); key(KL, Ld.chimneyCap, true, { w: 3.0, key: 'ccap' });
    key(KL, [[1150, 700], [1960, 692]], false, { w: 3.4, key: 'roofedge' }); key(KL, [[1150, 708], [1960, 700]], false, { w: 2.2, key: 'roofedge2' });
    key(KL, [[1150, 702], [1150, 790]], false, { w: 3.0, key: 'roofside' });
    key(KL, Ld.pole, false, { w: 7, e0: 1, e1: 0.75, key: 'pole', swell: 0.1 });
    key(KL, Ld.line, false, { w: 2.4, e0: 0.8, e1: 0.8, key: 'line', nick: 0.4 });
    flush(g, KL);
    return Ly;
  }
  const CACHE = {};
  function caches(mode) {
    if (CACHE[mode]) return CACHE[mode];
    return CACHE[mode] = { sky: makeSky(), far: makeFar(), mid: makeMid(), roof: makeRoof(), ledge: makeLedge() };
  }

  // ------------------------------------------------------------------ light, sky life (on ones)
  // stylised cloud bands: lobed tops, flat bottoms, a hard key edge; the indigo is cleared under them,
  // rose printed in, and a flat ochre block on the underside of the low ones
  const CLOUDS = [
    { x: 640, y: 226, len: 720, th: 22, ph: 0.3, drift: 10, lobes: 4 },
    { x: 760, y: 252, len: 380, th: 9, ph: 3.3, drift: 10.5, lobes: 2 },
    { x: 1150, y: 306, len: 620, th: 18, ph: 1.7, drift: 8, lobes: 3 },
    { x: 1330, y: 282, len: 260, th: 9, ph: 2.2, drift: 8.5, lobes: 2 },
    { x: 40, y: 150, len: 480, th: 15, ph: 2.9, drift: 12, lobes: 3 },
    { x: 1460, y: 398, len: 460, th: 13, ph: 4.1, drift: 6, lobes: 3 },
    { x: 250, y: 322, len: 350, th: 11, ph: 5.3, drift: 9, lobes: 2 },
  ];
  function cloudShape(cl, t) {
    const x0 = cl.x - cl.drift * t, top = [], bot = [], n = 90, th = cl.th * 1.35;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + u * cl.len;
      const prof = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.5);
      const lob = 0.5 + 0.62 * Math.sqrt(Math.abs(Math.sin(u * Math.PI * (cl.lobes + 1) + cl.ph)));
      top.push([x, cl.y - th * prof * lob]); bot.push([x, cl.y + th * prof * 0.36]);
    }
    return { body: top.concat(bot.slice().reverse()), top, bot, x0, th };
  }
  let RCLOUD = null;
  function drawClouds(g, t) {
    CLOUDS.forEach((cl, ci) => {
      const sh = cloudShape(cl, t), M = Mobj(sh.x0, cl.y, 0, 'cloud' + ci), low = ss(150, 420, cl.y);
      block(g, sh.body, 'beni', M, { map: 'B', dens: 0.85 });
      const yb = cl.y - sh.th * 0.1, under = sh.top.map((p, i) => [p[0], Math.min(sh.bot[i][1], Math.max(p[1], yb))]).concat(sh.bot.slice().reverse());
      ink1(g, under, 'ki', M, { map: 'B', dens: 0.3 + 0.6 * low });
      key(KL, sh.body, true, { w: 2.8, key: 'cl' + ci, rest: RCLOUD[ci] });
      // the carver's second line inside the crown, as in the cloud bands of the old prints
      const n = sh.top.length, inner = [];
      for (let i = Math.floor(n * 0.14); i < Math.ceil(n * 0.86); i++) inner.push([sh.top[i][0], L.lerp(sh.top[i][1], cl.y, 0.42)]);
      key(KL, inner, false, { w: 1.5, e0: 0.15, e1: 0.15, tin: 12, tout: 12, chisel: 0, nick: 0.5, key: 'cli' + ci });
      flush(g, KL, 'key', 0.95);
    });
  }
  function drawStar(g, t) {
    const x = 1548, y = 146, tw = 0.5 + 0.5 * Math.sin(t * 2.2) * Math.sin(t * 1.3 + 1), r = (4.2 + 1.2 * tw) / Math.sqrt(Z);
    const st = [];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.32 : r * (i % 4 ? 1 : 1.35); st.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    g.fillStyle = '#fff'; path(g, st); g.fill();
    ink1(g, st, 'ki', Mframe(), { dens: 0.25 + 0.2 * tw });
  }
  // windows: cleared inside their key frame, printed ochre-yellow over a flat vermilion foot; the three
  // that switch on arrive as a vermilion block then the yellow one over it, a small printing shimmer
  const WINK = 2.0;
  function winRamp(t, on) {
    const f = (t - on) * 24; if (f < 0) return null;
    const steps = [[0.35, 1], [0.55, 0.85], [0.5, 0.6], [0.8, 0.35], [0.92, 0.15], [1, 0]];
    const s = steps[Math.min(steps.length - 1, Math.floor(f))];
    return { d: s[0], red: s[1] };
  }
  function drawWindows(g, t) {
    const M = Mframe(211, 643), lit = [], ins = 0.45 * WINK * LW;
    for (const w of S.CITY.wins) {
      let st = null;
      if (w.on !== undefined) st = winRamp(t, w.on); else if (w.lit) st = { d: 1, red: 0 };
      if (!st) continue;
      const poly = rect(w.x + ins, w.y + ins, w.w - 2 * ins, w.h - 2 * ins);
      g.fillStyle = '#fff'; path(g, poly); g.fill();
      lit.push([poly, st, w]);
    }
    for (const [poly, st, w] of lit) {
      if (st.red > 0) ink1(g, poly, 'shu', M, { dens: 0.55 * st.red + 0.1 });
      ink1(g, poly, 'ki', M, { dens: 0.8 * st.d });
      ink1(g, rect(w.x, w.y + w.h * 0.66, w.w, w.h * 0.34), 'shu', M, { dens: 0.3 * st.d });
    }
  }

  // ------------------------------------------------------------------ air: wind lines and birds (on twos)
  const WIND = [
    { y: 478, x0: 2050, v: 210, len: 280, amp: 8, lam: 210, t0: -1.6, sd: 1 },
    { y: 522, x0: 2050, v: 190, len: 230, amp: 7, lam: 170, t0: 0.6, sd: 2 },
    { y: 462, x0: 2050, v: 230, len: 300, amp: 9, lam: 240, t0: 2.2, sd: 3 },
    { y: 505, x0: 2050, v: 200, len: 260, amp: 8, lam: 190, t0: 3.9, sd: 4 },
    { y: 540, x0: 2050, v: 180, len: 210, amp: 6, lam: 160, t0: -4.0, sd: 5 },
  ];
  function spiralTail(pts, sgn, r0, turns) {
    const n = pts.length, a = pts[n - 2], b = pts[n - 1];
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]), p = b.slice(), step = r0 * 0.33;
    const o = [];
    for (let k = 0; k < turns * 20; k++) { ang += sgn * 0.31; step *= 0.965; p = [p[0] + Math.cos(ang) * step, p[1] + Math.sin(ang) * step]; o.push(p); }
    return o;
  }
  function drawWind(g, t) {
    for (const w of WIND) {
      const xh = w.x0 - w.v * (t - w.t0);
      if (xh > 2100 || xh < 1000) continue;
      const env = ss(2060, 1860, xh) * ss(1060, 1360, xh);
      if (env <= 0.01) continue;
      const pts = [];
      for (let s = w.len; s >= 0; s -= 6) { const x = xh + s; pts.push([x, w.y + w.amp * Math.sin(x / w.lam * Math.PI + w.sd)]); }
      const all = pts.concat(spiralTail(pts, -1, 14, 1.25));
      KL.length = 0;
      key(KL, all, false, { w: 2.6, e0: 0.05, e1: 0.3, tin: 60, tout: 10, chisel: 0, nick: 0, swell: 0.1, key: 'wind' + w.sd });
      g.save(); g.globalAlpha = 0.7 * env; g.fillStyle = '#fff'; g.beginPath(); for (const p of KL) if (p) L.trace(g, p, true); g.fill(); g.restore(); KL.length = 0;
    }
  }
  function drawBirds(g, F) {
    for (const b of F.birds) {
      const s = b.s, wing = b.wing;
      const lw = [[b.x, b.y], [b.x - s * 0.45, b.y - s * 0.22 - wing * s * 0.18], [b.x - s, b.y - wing * s * 0.5]];
      const rw = [[b.x, b.y], [b.x + s * 0.45, b.y - s * 0.22 - wing * s * 0.18], [b.x + s, b.y - wing * s * 0.5]];
      key(KL, L.smooth(lw, false, 6), false, { w: 3.8 * (s / 22), e0: 1, e1: 0.08, tout: 30, chisel: 0, nick: 0, key: 'bw' });
      key(KL, L.smooth(rw, false, 6), false, { w: 3.8 * (s / 22), e0: 1, e1: 0.08, tout: 30, chisel: 0, nick: 0, key: 'bw2' });
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.key[0]; g.beginPath(); g.ellipse(b.x + s * 0.04, b.y + s * 0.03, s * 0.17, s * 0.09, 0.1, 0, TAU); g.fill(); g.restore();
    }
    flush(g, KL);
  }

  // ------------------------------------------------------------------ laundry
  let F0 = null, REST = {};
  function affineFit(rest, cur) {
    let qx = 0, qy = 0, px = 0, py = 0; const n = rest.length;
    for (let i = 0; i < n; i++) { qx += rest[i][0]; qy += rest[i][1]; px += cur[i][0]; py += cur[i][1]; }
    qx /= n; qy /= n; px /= n; py /= n;
    let sxx = 0, sxy = 0, syy = 0, a = 0, b = 0, c = 0, d = 0;
    for (let i = 0; i < n; i++) {
      const X = rest[i][0] - qx, Y = rest[i][1] - qy, U = cur[i][0] - px, V = cur[i][1] - py;
      sxx += X * X; sxy += X * Y; syy += Y * Y; a += U * X; b += U * Y; c += V * X; d += V * Y;
    }
    const det = sxx * syy - sxy * sxy || 1, i00 = syy / det, i01 = -sxy / det, i11 = sxx / det;
    const A00 = a * i00 + b * i01, A01 = a * i01 + b * i11, A10 = c * i00 + d * i01, A11 = c * i01 + d * i11;
    return new DOMMatrix([A00, A10, A01, A11, px - (A00 * qx + A01 * qy), py - (A10 * qx + A11 * qy)]);
  }
  function drawCloth(g, c, idx) {
    const rest = F0.laundry.cloths[idx], M = affineFit([].concat(...rest.grid), [].concat(...c.grid)).multiply(new DOMMatrix().scale(1 / Z).translate(...ofsFor('cloth' + idx)));
    const white = c.mat === 'sheet';
    if (white) block(g, c.poly, 'nezumi', M, { dens: 0.12, map: 'A' });
    else block(g, c.poly, 'shu', M, { map: 'A' });
    // folds: flat indigo shapes along the grid columns where the cloth bunches, a carved line in each
    const G = c.grid, rows = G.length - 1, cols = G[0].length - 1;
    const topSp = (G[0][cols][0] - G[0][0][0]) / cols;
    for (let i = 1; i < cols; i++) {
      const pts = [], ws = []; let maxc = 0;
      for (let j = 0; j <= rows; j++) {
        const sp = (G[j][i + 1][0] - G[j][i - 1][0]) / 2, comp = L.clamp(1 - sp / topSp, 0, 1);
        pts.push(G[j][i]); const v = j / rows; ws.push(topSp * (0.15 + 1.4 * comp) * Math.pow(v, 0.7)); maxc = Math.max(maxc, comp);
      }
      if (maxc < 0.04) continue;
      ink1(g, L.limb(pts, ws, false, false), 'ai', M, { map: 'B', dens: L.clamp(maxc * 1.6, 0, white ? 0.4 : 0.45) });
      if (maxc > 0.1) key(KL, pts.slice(Math.floor(rows * 0.35)), false, { w: L.clamp((maxc - 0.1) * 6, 0, 1.8), e0: 0.1, e1: 0.5, key: 'fold' + idx + i, chisel: 0, nick: 0 });
    }
    if (!white) { // a placket and buttons make it a shirt
      const mid = G.map(r => r[Math.floor(cols / 2)]);
      key(KL, mid, false, { w: 1.6, e0: 0.6, e1: 0.6, key: 'placket', nick: 0 });
      for (let j = 1; j < rows; j += 2) { const p = mid[j]; KL.push(orient(L.smooth([[p[0] + 3, p[1] - 2], [p[0] + 5.5, p[1]], [p[0] + 3, p[1] + 2], [p[0] + 0.5, p[1]]], true, 3))); }
    }
    key(KL, c.poly, true, { w: 3.2, key: 'cloth' + idx, rest: rest.poly });
    flush(g, KL);
  }
  function drawLaundry(g, Ld) {
    Ld.cloths.forEach((c, i) => drawCloth(g, c, i));
    for (const p of Ld.pins) { const r = [[p[0] - 3, p[1] - 6], [p[0] + 3, p[1] - 6], [p[0] + 3, p[1] + 7], [p[0] - 3, p[1] + 7]]; block(g, r, 'nezumi', Mframe(), { dens: 0.8 }); key(KL, r, true, { w: 1.8, key: 'pin', nick: 0 }); }
    flush(g, KL);
  }

  // ------------------------------------------------------------------ plant
  function drawPlant(g, Pl) {
    Pl.leaves.forEach((lf, i) => {
      const v = lf.vein, ang = Math.atan2(v[1][1] - v[0][1], v[1][0] - v[0][0]);
      const M = Mobj(v[0][0], v[0][1], ang, 'leaf' + i);
      block(g, lf.poly, 'midori', M, { map: 'B' });
      if (lf.dark) ink1(g, lf.poly, 'ai', M, { map: 'B', dens: 0.45 });
      key(KL, lf.poly, true, { w: 2.8, key: 'leaf' + i, rest: F0.plant.leaves[i].poly });
      const mid = [L.lerp(v[0][0], v[1][0], 0.08), L.lerp(v[0][1], v[1][1], 0.08)], tip = [L.lerp(v[0][0], v[1][0], 0.86), L.lerp(v[0][1], v[1][1], 0.86)];
      key(KL, [mid, tip], false, { w: 1.8, e0: 1, e1: 0.1, key: 'vein' + i, nick: 0, chisel: 0 });
      flush(g, KL);
    });
    const M = Mframe(500, 33);
    block(g, Pl.pot, 'ki', M, { map: 'A' });
    ink1(g, Pl.pot, 'shu', M, { map: 'B', dens: 0.6 });
    ink1(g, [[204, 700], [240, 700], [228, 790], [199, 790]], 'ai', M, { map: 'B', dens: 0.38 });
    block(g, Pl.rim, 'ki', M, { map: 'A' });
    ink1(g, Pl.rim, 'shu', M, { map: 'B', dens: 0.6 });
    ink1(g, Pl.rim, 'tai', M, { map: 'B', dens: 0.45 });
    key(KL, Pl.pot, true, { w: 3.4, key: 'pot' }); key(KL, Pl.rim, true, { w: 3.0, key: 'rim' });
    flush(g, KL);
  }

  // ------------------------------------------------------------------ the woman
  function frames(F) {
    const P = F.woman.pose, Hd = F.woman.head;
    const sh = [562, 540 - P.breath];
    const armAng = Math.atan2(P.hand[1] - sh[1], P.hand[0] - sh[0]) - Math.atan2(592 - 540, 668 - 562);
    const tail = F.woman.parts.find(p => p.id === 'scarfTail').spine;
    return {
      body: Mobj(sh[0], sh[1], 0, 'body'), head: Mobj(Hd.C[0], Hd.C[1], Hd.rot, 'head'),
      arm: Mobj(sh[0], sh[1], armAng, 'arm'), hand: Mobj(P.hand[0], P.hand[1], P.mugTilt, 'hand'),
      tail: Mobj(tail[0][0], tail[0][1], Math.atan2(tail[1][1] - tail[0][1], tail[1][0] - tail[0][0]), 'tail'),
      legs: Mobj(600, 700, 0, 'legs'),
    };
  }
  // knitted stockinette: columns of small V's along the scarf's spine, cut in vermilion
  function knit(g, spine, halfW, clipPoly) {
    const s = cum(spine, false), Lt = s[s.length - 1], cols = [-0.55, 0, 0.55];
    g.save(); path(g, clipPoly); g.clip();
    const list = [];
    for (let q = 4; q < Lt - 2; q += 7) {
      const p = at(spine, s, false, q), p2 = at(spine, s, false, q + 1);
      let tx = p2[0] - p[0], ty = p2[1] - p[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty, ny = tx;
      for (const cpos of cols) {
        const c = [p[0] + nx * cpos * halfW, p[1] + ny * cpos * halfW], hw = halfW * 0.27, hh = 3.2;
        const v = [[c[0] + nx * hw - tx * hh, c[1] + ny * hw - ty * hh], [c[0] + tx * hh * 0.4, c[1] + ty * hh * 0.4], [c[0] - nx * hw - tx * hh, c[1] - ny * hw - ty * hh]];
        key(list, v, false, { w: 1.3, e0: 0.5, e1: 0.5, chisel: 0, nick: 0, swell: 0, key: 'knit' });
      }
    }
    flush(g, list, 'shu', 0.6);
    g.restore();
  }
  function scarfWrapSpine(neck) { return L.smooth([[neck[0] - 26, neck[1] + 10], [neck[0] + 4, neck[1] - 2], [neck[0] + 32, neck[1] + 8]], false, 6); }
  // groom: lift the curls that fall over the brow so the forehead, brow and eye read; the hairline
  // rises from the temple to the front of the crown
  const hairline = x => L.lerp(-0.05, -0.56, ss(0.1, 0.5, x));
  function groom(blobs, Hd) {
    const { C, r, rot } = Hd;
    return blobs.map(b => {
      const q = L.rot([b.x, b.y], C, -rot), bx = (q[0] - C[0]) / r, by = (q[1] - C[1]) / r, br = b.r / r;
      const ny = Math.min(by, hairline(bx) - 0.85 * br), w = L.rot([C[0] + bx * r, C[1] + ny * r], C, rot);
      return { x: w[0], y: w[1], r: b.r, ph: b.ph, lx: bx, ly: ny, lr: br };
    });
  }
  // hair: one solid mass of the key ink, white-line carved: gouge strokes follow every curl
  function drawHair(g, p, Hd) {
    const outp = orient(p.poly), blobs = groom(p.blobs, Hd);
    const union = gg => { gg.beginPath(); L.trace(gg, outp, true); for (const b of blobs) { gg.moveTo(b.x + b.r, b.y); gg.arc(b.x, b.y, b.r, 0, TAU); } };
    const M = Mobj(Hd.C[0], Hd.C[1], Hd.rot, 'hair');
    g.fillStyle = '#fff'; union(g); g.fill();
    const pts = outp.concat(blobs.map(b => [b.x - b.r, b.y - b.r]), blobs.map(b => [b.x + b.r, b.y + b.r]));
    const bb = scratchBegin(pts, 10);
    scg.fillStyle = INK.key[0]; union(scg); scg.fill();   // solid: the key ink at full strength
    const list = [];
    blobs.forEach((b, i) => {
      const a0 = -2.5 + b.ph * 0.8 + Hd.rot, a1 = a0 + 1.9 + b.ph * 0.6;
      const arc = (ra, rb, s0, s1, ox, oy, n = 12) => { const o = []; for (let k = 0; k <= n; k++) { const a = L.lerp(s0, s1, k / n), rr = b.r * L.lerp(ra, rb, k / n); o.push([b.x + ox * b.r + Math.cos(a) * rr, b.y + oy * b.r + Math.sin(a) * rr]); } return o; };
      key(list, arc(0.68, 0.56, a0, a1, 0, 0), false, { w: 1.7, e0: 0.2, e1: 0.1, tin: 3, tout: 5, chisel: 0, nick: 0, swell: 0.15, key: 'curl' + i });
      if (b.r > 0.25 * Hd.r) key(list, arc(0.36, 0.24, a0 + 1.0, a0 + 2.6, 0.08, 0.04, 10), false, { w: 1.3, e0: 0.2, e1: 0.1, tin: 3, tout: 4, chisel: 0, nick: 0, swell: 0.1, key: 'curlb' + i });
    });
    carve(list);
    scratchEnd(g, bb, 'multiply');
    const { C, r, rot } = Hd, toW = (x, y) => L.rot([C[0] + x * r, C[1] + y * r], C, rot);
    [0.14, 0.24, 0.33, 0.42, 0.5].forEach((x0, k) => {
      let ym = -9; for (const b of blobs) { const d = b.lr * b.lr - (x0 - b.lx) * (x0 - b.lx); if (d > 0) ym = Math.max(ym, b.ly + Math.sqrt(d)); }
      if (ym < -1) return;
      let x = x0, y = ym - 0.03, ang = Math.PI / 2 - 0.5 + (k % 2) * 0.25, step = 0.03; const q = [toW(x, y)];
      for (let i = 0; i < 15; i++) { x += Math.cos(ang) * step; y += Math.sin(ang) * step; q.push(toW(x, y)); ang -= 0.45; step *= 0.9; }
      key(KL, q, false, { w: 1.7, e0: 1, e1: 0.15, chisel: 0, nick: 0, swell: 0, key: 'baby' + k });
    });
    flush(g, KL);
  }
  // blinks as drawings on twos: half, closed, half; the closed drawing always lands
  function blinkDrawing(t2) {
    let b = 0;
    for (const tb of [0.55, 4.62]) { const d = (t2 - tb) * 24; b = Math.max(b, Math.abs(d) < 1.05 ? 1 : Math.abs(d) < 3.2 ? 0.55 : 0); }
    return b;
  }
  function drawFace(g, parts, Hd, pose, t2) {
    const { C, r, rot } = Hd, Hh = p => L.rot([C[0] + p[0] * r, C[1] + p[1] * r], C, rot);
    const by = id => parts.find(p => p.id === id);
    const brow = by('brow'), mouth = by('mouth'), nostril = by('nostril');
    const open = 1 - Math.max(pose.lid, blinkDrawing(t2));
    const eye = { open, poly: L.smooth([Hh([0.46, -0.1]), Hh([0.58, -0.17 * open - 0.03]), Hh([0.68, -0.08]), Hh([0.58, -0.04])], true, 4) };
    const lash = { line: [Hh([0.44, -0.12]), Hh([0.56, -0.2 * open - 0.06]), Hh([0.7, -0.09])] };
    if (eye.open > 0.3) {   // paper white, an iris touching the upper lid, a carved lower lid
      g.fillStyle = '#fff'; path(g, eye.poly); g.fill();
      g.save(); path(g, eye.poly); g.clip(); g.globalCompositeOperation = 'multiply'; g.fillStyle = INK.key[0];
      const ic = Hh([0.605, -0.105 - 0.02 * pose.wLook]); g.beginPath(); g.arc(ic[0], ic[1], 0.068 * r, 0, TAU); g.fill(); g.restore();
      key(KL, [Hh([0.5, -0.065]), Hh([0.58, -0.045]), Hh([0.645, -0.06])], false, { w: 1.2, e0: 0.2, e1: 0.4, chisel: 0, nick: 0, key: 'lowlid' });
    }
    key(KL, L.smooth(lash.line, false, 6), false, { w: 2.6, e0: 0.45, e1: 0.35, swell: 0.1, nick: 0, key: 'lash', tout: 3 });
    const fl = Hh([0.44, -0.12]); key(KL, [fl, Hh([0.405, -0.155 + 0.03 * (1 - eye.open)])], false, { w: 1.6, e0: 1, e1: 0.15, chisel: 0, nick: 0, key: 'flick' });
    key(KL, L.smooth(brow.line, false, 6), false, { w: 3.0, e0: 0.25, e1: 0.9, tin: 8, swell: 0.12, nick: 0, key: 'brow' });
    flush(g, KL);
    key(KL, L.smooth(mouth.line, false, 5), false, { w: 2.4, e0: 0.4, e1: 0.35, nick: 0, key: 'mouth', chisel: 0.5 });
    key(KL, nostril.line, false, { w: 1.8, e0: 0.9, e1: 0.2, nick: 0, key: 'nostril' });
    flush(g, KL, 'tai');   // the flesh lines: a second impression of the skin's own red-brown
  }
  function drawWoman(g, F) {
    const Wm = F.woman, parts = Wm.parts, P = Wm.pose, Hd = Wm.head, FR = frames(F);
    const rest = id => REST[id];
    ink1(g, SHADOW, 'ai', Mframe(71, 31), { map: 'B', dens: 0.4 });   // her shadow on the coping: a flat block
    let faceDone = false;
    for (const p of parts) {
      const id = p.id;
      switch (id) {
        case 'scarfTail': {
          block(g, p.poly, 'ki', FR.tail, { map: 'B' });
          knit(g, p.spine, 13, p.poly);
          key(KL, untangle(p.poly), true, { w: 3.2, key: id, rest: restU(id) }); flush(g, KL); break;
        }
        case 'scarfFringe': {
          for (let k = 0; k < p.lines.length; k++) {
            const ln = p.lines[k], strand = L.limb(ln, [3.4, 1.6], false, true);
            block(g, strand, 'ki', FR.tail, { map: 'B' });
            key(KL, strand, true, { w: 1.4, key: 'fr' + k, rest: L.limb(REST.scarfFringe.lines[k], [3.4, 1.6], false, true), nick: 0 });
          }
          flush(g, KL); break;
        }
        case 'legFar': case 'thigh': case 'shin': {
          block(g, p.poly, 'ai', FR.legs, { map: 'B' });
          if (id === 'legFar') ink1(g, p.poly, 'ai', FR.legs, { map: 'B', dens: 0.55 });
          key(KL, untangle(p.poly), true, { w: id === 'legFar' ? 3.8 : 4.2, key: id, rest: restU(id) });
          if (id === 'shin') { // folds behind the knee
            const kn = [662, 606];
            key(KL, [[kn[0] - 30, kn[1] + 36], [kn[0] - 18, kn[1] + 26], [kn[0] - 6, kn[1] + 28]], false, { w: 2.4, e0: 0.2, e1: 0.6, key: 'kf1' });
            key(KL, [[kn[0] - 26, kn[1] + 52], [kn[0] - 14, kn[1] + 44]], false, { w: 2.0, e0: 0.2, e1: 0.6, key: 'kf2' });
          }
          flush(g, KL); break;
        }
        case 'shoeFar': case 'shoe': {
          block(g, p.poly, 'nezumi', FR.legs, { map: 'B', dens: id === 'shoeFar' ? 0.5 : 0.3 });
          key(KL, p.poly, true, { w: 3.2, key: id, rest: rest(id).poly });
          if (id === 'shoe') { const a = [706, 784]; for (let k = 0; k < 3; k++) key(KL, [[a[0] + 2 + k * 9, a[1] - 13 + k * 2.5], [a[0] + 8 + k * 9, a[1] - 9 + k * 2.5]], false, { w: 1.6, key: 'lace' + k, nick: 0 }); }
          flush(g, KL); break;
        }
        case 'sole': {
          block(g, p.poly, 'nezumi', FR.legs, { dens: 0.75 });
          key(KL, [p.poly[0], p.poly[1]], false, { w: 2.2, key: 'sole' }); flush(g, KL); break;
        }
        case 'armFar': {
          block(g, p.poly, 'shu', FR.arm, { map: 'B' });
          ink1(g, p.poly, 'ai', FR.arm, { map: 'B', dens: 0.45 });
          key(KL, untangle(p.poly), true, { w: 3.6, key: id, rest: restU(id) }); flush(g, KL); break;
        }
        case 'handFar': {
          block(g, p.poly, 'tai', FR.hand, { map: 'S' });
          ink1(g, p.poly, 'tai', FR.hand, { map: 'S', dens: 0.4 });
          key(KL, p.poly, true, { w: 2.4, key: id, rest: rest(id).poly }); flush(g, KL); break;
        }
        case 'neck': {
          block(g, p.poly, 'tai', FR.body, { map: 'S' });
          // the shadow under the jaw: a second impression of the skin ink, a flat carved shape
          g.save(); path(g, p.poly); g.clip();
          const jy = Hd.C[1] + Hd.r * 0.9, jw = [[Hd.C[0] - 3 * Hd.r, jy - 3 * Hd.r], [Hd.C[0] + 3 * Hd.r, jy - 3 * Hd.r], [Hd.C[0] + 3 * Hd.r, jy - 0.1 * Hd.r], [Hd.C[0] - 3 * Hd.r, jy + 0.25 * Hd.r]];
          ink1(g, jw, 'tai', FR.body, { map: 'S', dens: 0.55 }); g.restore();
          key(KL, untangle(p.poly), true, { w: 2.6, key: id, rest: restU(id) }); flush(g, KL); break;
        }
        case 'torso': {
          block(g, p.poly, 'shu', FR.body, { map: 'B', gam: 1.7 });
          key(KL, p.poly, true, { w: 4.4, key: id, rest: rest(id).poly }); flush(g, KL); break;
        }
        case 'torsoShade': {
          ink1(g, p.poly, 'ai', FR.body, { map: 'B', dens: 0.5 }); break;
        }
        case 'head': {
          block(g, p.poly, 'tai', FR.head, { map: 'S' });
          key(KL, p.poly, true, { w: 3.0, key: id, rest: rest(id).poly, nick: 0.4 }); flush(g, KL); break;
        }
        case 'ear': {
          block(g, p.poly, 'tai', FR.head, { map: 'S' });
          ink1(g, p.poly, 'tai', FR.head, { map: 'S', dens: 0.35 });
          key(KL, p.poly, true, { w: 2.2, key: id, rest: rest(id).poly, nick: 0 }); flush(g, KL);
          const { C, r, rot } = Hd, Hh = q => L.rot([C[0] + q[0] * r, C[1] + q[1] * r], C, rot);
          key(KL, [Hh([-0.1, 0.06]), Hh([-0.02, 0.05]), Hh([0.0, 0.17]), Hh([-0.08, 0.26])], false, { w: 1.6, e0: 0.3, e1: 0.2, key: 'earin', nick: 0 });
          flush(g, KL, 'tai'); break;
        }
        case 'earring': {
          const [x, y] = p.circle, cy = y + 4.5, R = 5.2;
          g.save(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, cy, R, 0, TAU); g.stroke();
          g.globalCompositeOperation = 'multiply'; g.strokeStyle = INK.ki[0]; g.lineWidth = 2.6; g.beginPath(); g.arc(x + INK.ki[1][0] / Z * 0.5, cy + INK.ki[1][1] / Z * 0.5, R, 0, TAU); g.stroke(); g.restore();
          const ring = [], ring2 = []; for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; ring.push([x + Math.cos(a) * (R + 1.6), cy + Math.sin(a) * (R + 1.6)]); ring2.push([x + Math.cos(a) * (R - 1.6), cy + Math.sin(a) * (R - 1.6)]); }
          key(KL, ring, true, { w: 1.1, key: 'ring1', nick: 0 }); key(KL, ring2, true, { w: 0.9, key: 'ring2', nick: 0 }); flush(g, KL); break;
        }
        case 'hair': drawHair(g, p, Hd); break;
        case 'eye': case 'lash': case 'brow': case 'mouth': case 'cheek': case 'nostril':
          if (!faceDone) { drawFace(g, parts, Hd, P, F.t); faceDone = true; } break;
        case 'scarf': {
          block(g, p.poly, 'ki', FR.body, { map: 'B' });
          knit(g, scarfWrapSpine([572, 520 - P.breath]), 18, p.poly);
          key(KL, p.poly, true, { w: 3.4, key: id, rest: rest(id).poly }); flush(g, KL); break;
        }
        case 'scarfFold': {
          key(KL, L.smooth(p.line, false, 6), false, { w: 2.6, e0: 0.2, e1: 0.3, key: id }); flush(g, KL, 'shu', 0.9); break;
        }
        case 'mug': {
          const hdl = L.limb(p.handle, [7, 7, 7], true, true);
          block(g, hdl, 'midori', FR.hand, { map: 'B' }); ink1(g, hdl, 'ai', FR.hand, { map: 'B', dens: 0.5 });
          key(KL, hdl, true, { w: 2.4, key: 'handle', rest: L.limb(REST.mug.handle, [7, 7, 7], true, true) }); flush(g, KL);
          block(g, p.poly, 'midori', FR.hand, { map: 'B' });
          ink1(g, p.poly, 'ai', FR.hand, { map: 'B', dens: 0.5 });
          const [a, b, c2, d] = p.poly;
          ink1(g, [a, [L.lerp(a[0], b[0], 0.3), L.lerp(a[1], b[1], 0.3)], [L.lerp(d[0], c2[0], 0.3), L.lerp(d[1], c2[1], 0.3)], d], 'ai', FR.hand, { map: 'B', dens: 0.5 });
          // a carved highlight: a sliver of paper cut out of the block
          const hl = [[L.lerp(a[0], b[0], 0.6), a[1] + 6], [L.lerp(a[0], b[0], 0.7), b[1] + 6], [L.lerp(d[0], c2[0], 0.69), c2[1] - 7], [L.lerp(d[0], c2[0], 0.6), d[1] - 7]];
          gofun(g, hl, 0.8);
          key(KL, p.poly, true, { w: 3.0, key: 'mug', rest: REST.mug.poly });
          key(KL, p.rim, false, { w: 2.6, e0: 0.9, e1: 0.9, key: 'rim', nick: 0 }); flush(g, KL); break;
        }
        case 'arm': {
          block(g, p.poly, 'shu', FR.arm, { map: 'B', gam: 1.7 });
          const e = P.elbow, sh = [562, 540 - P.breath], hd = P.hand;
          key(KL, untangle(p.poly), true, { w: 4.2, key: id, rest: restU(id) });
          let ux = sh[0] - e[0], uy = sh[1] - e[1], dx = hd[0] - e[0], dy = hd[1] - e[1]; const lu = Math.hypot(ux, uy), ld = Math.hypot(dx, dy); ux /= lu; uy /= lu; dx /= ld; dy /= ld;
          let ix = ux + dx, iy = uy + dy; const li = Math.hypot(ix, iy) || 1; ix /= li; iy /= li;
          const f0 = [e[0] + ix * 19 + dx * 4, e[1] + iy * 19 + dy * 4];
          key(KL, [f0, [f0[0] - ix * 6 + dx * 4, f0[1] - iy * 6 + dy * 4], [f0[0] - ix * 9 + dx * 10, f0[1] - iy * 9 + dy * 10]], false, { w: 2.4, e0: 0.9, e1: 0.1, key: 'ef1' });
          flush(g, KL); break;
        }
        case 'cuff': {
          ink1(g, p.poly, 'ai', FR.arm, { map: 'B', dens: 0.45 });
          key(KL, [p.poly[0], p.poly[p.poly.length - 1]], false, { w: 2.2, key: 'cuff', nick: 0 }); flush(g, KL); break;
        }
        case 'hand': {
          block(g, p.poly, 'tai', FR.hand, { map: 'S' });
          const hd = [P.hand[0] + 2, P.hand[1] - 4];
          key(KL, p.poly, true, { w: 2.6, key: id, rest: rest(id).poly }); flush(g, KL);
          key(KL, [[hd[0] + 6, hd[1] - 4], [hd[0] + 15, hd[1] - 5], [hd[0] + 25, hd[1] - 2]], false, { w: 1.5, e0: 0.3, e1: 0.2, key: 'k1', nick: 0 });
          key(KL, [[hd[0] + 4, hd[1] + 4], [hd[0] + 14, hd[1] + 4], [hd[0] + 23, hd[1] + 6]], false, { w: 1.4, e0: 0.3, e1: 0.2, key: 'k2', nick: 0 });
          flush(g, KL, 'tai'); break;
        }
        default: break;
      }
    }
  }
  let SHADOW = null;
  // steam in gofun white, each wisp ending in the curling spiral of the print tradition
  function drawSteam(g, F) {
    F.steam.forEach((w, k) => {
      const pts = L.smooth(w.pts, false, 3);
      const sgn = k === 1 ? 1 : -1;   // fixed per wisp: a curl never flips side between drawings
      const all = pts.concat(spiralTail(pts, sgn, 9 - k, 1.15));
      KL.length = 0;
      key(KL, all, false, { w: w.width * 0.95 * Math.pow(Z, 0.7), e0: 0.95, e1: 0.25, tout: 16, chisel: 0, nick: 0, swell: 0.12, key: 'steam' + k });
      const poly = KL[0]; KL.length = 0;
      if (!poly) return;
      gofun(g, poly, Math.min(0.9, w.alpha * 1.45));
      key(KL, poly, true, { w: 0.8, e0: 0.4, e1: 0.4, nick: 0, key: 'steamL' + k });
      flush(g, KL, 'beni', 0.6);
    });
  }

  // ------------------------------------------------------------------ the print
  const P = L.canvas(W, H), pg = P.getContext('2d');
  window.draw = function (mode, t) {
    mode = mode === 'cu' ? 'cu' : 'wide';
    setCam(mode);
    if (mode === 'cu') t = CAM.t;
    const C = caches(mode);
    const t2 = L.step(t, 2);               // characters, cloth, steam, birds, wind: on twos
    const F = S.at(t2);
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = 'source-over'; pg.globalAlpha = 1;
    pg.drawImage(C.sky, 0, 0);
    camT(pg);
    drawClouds(pg, t);                     // light and sky drift: on ones
    drawStar(pg, t);
    pg.save(); pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = 'multiply'; pg.drawImage(C.far, 0, 0); pg.restore();
    layer(pg, C.mid);
    drawWindows(pg, t);
    drawWind(pg, t2);
    drawBirds(pg, F);
    layer(pg, C.roof);
    drawLaundry(pg, F.laundry);
    layer(pg, C.ledge);
    drawPlant(pg, F.plant);
    drawWoman(pg, F);
    drawSteam(pg, F);
    // paper fibres and goma-zuri specks lift the ink, then the whole print sits in the washi
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = 'source-over'; pg.drawImage(SKIP, 0, 0);
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalCompositeOperation = 'source-over'; out.drawImage(PAPER, 0, 0);
    out.globalCompositeOperation = 'multiply'; out.drawImage(P, 0, 0); out.globalCompositeOperation = 'source-over';
    if (MPATH) { out.save(); out.beginPath(); out.rect(0, 0, W, H); L.trace(out, MPATH, true); out.clip('evenodd'); out.drawImage(PAPER, 0, 0); out.restore(); }
  };

  // ------------------------------------------------------------------ init
  MAPS = {
    A: makeDensity(101, { R1: 34, R2: 150, lw: 0.17, warp: 140, base: 0.97, grain: 0.3, fine: 0.07, streak: 0.06, mottle: 0.26, baren: 0.22, goma: 0.3 }, 2048, 1024),
    B: makeDensity(202, { R1: 44, R2: 180, lw: 0.15, warp: 100, base: 0.97, grain: 0.2, fine: 0.05, streak: 0.05, mottle: 0.18, baren: 0.14, goma: 0.2 }, 1024, 1024),
    // skin: a plank with almost no figure, so the face, neck and hands print as a smooth flat with a soft mottle
    // (grain lines across the face read as scratches in the close-up)
    S: makeDensity(303, { R1: 44, R2: 180, lw: 0.15, warp: 100, base: 0.97, grain: 0.05, fine: 0.015, streak: 0.015, mottle: 0.14, baren: 0.1, goma: 0.12 }, 1024, 1024),
  };
  makePaper();
  F0 = S.at(0);
  for (const p of F0.woman.parts) REST[p.id] = p;
  RCLOUD = CLOUDS.map(cl => cloudShape(cl, 0).body);
  SHADOW = handCut(L.smooth([[392, 790], [600, 782], [818, 789], [600, 799]], true, 10), 77, 0.6);
  setCam('wide'); caches('wide');
  window.WB_DEBUG = { MAPS, MS };
  window.READY = true;
})();
