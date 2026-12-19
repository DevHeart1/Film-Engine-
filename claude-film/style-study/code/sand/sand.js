// sand.js: "Sand on a Light Table".
// The picture is light shining through sand on backlit glass. Every element is drawn as
// sand density (how thick the sand lies) into an alpha-only canvas: pouring adds sand,
// fingertips clear it. A second canvas holds, per pixel, which object the sand belongs
// to, so each object's grains are locked to that object and move with it. A final pass
// turns density into discrete grains (a Poisson count per grain cell), softens them a
// touch like a lens would, and turns optical depth into transmitted light: thin sand
// glows gold, thick sand goes umber-black.
(function () {
  'use strict';
  const L = LIB, S = SCENE, W = 1920, H = 1080;
  const cv = document.getElementById('c'), out = cv.getContext('2d');

  // ---------------------------------------------------------------- parameters
  const LAMBDA = 34;      // grains per grain cell at density 1
  const KG = 0.18;        // optical depth of one grain inside packed sand
  const KC = 1.4;         // continuous optical depth at density 1 (light lost in packed sand)
  const GT = 2048, GMASK = GT - 1;   // grain texture (tiling), texels
  const TAU_RES = 32, TAU_MAX = 12, NT = TAU_RES * TAU_MAX + 1;

  // ---------------------------------------------------------------- grain texture
  // Worley cells: every cell is one grain. GU = the grain's rank (0..255), GSH = distance
  // from the grain centre, GCL = clumping of the sand at a few grains' scale.
  const GU = new Uint8Array(GT * GT), GSH = new Uint8Array(GT * GT), GCL = new Uint8Array(GT * GT);
  (function buildGrain() {
    const N = 560, c = GT / N;
    const jx = new Float32Array(N * N), jy = new Float32Array(N * N), uv = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i; jx[k] = 0.1 + 0.8 * L.h2(i, j, 101); jy[k] = 0.1 + 0.8 * L.h2(i, j, 202); uv[k] = Math.min(255, (L.h2(i, j, 303) * 256) | 0);
    }
    // periodic value noise for clumps (two octaves)
    const P1 = 256, P2 = 64, v1 = new Float32Array(P1 * P1), v2 = new Float32Array(P2 * P2);
    for (let i = 0; i < P1 * P1; i++) v1[i] = L.h2(i % P1, (i / P1) | 0, 404);
    for (let i = 0; i < P2 * P2; i++) v2[i] = L.h2(i % P2, (i / P2) | 0, 505);
    const vn = (v, P, x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
      const x0 = ((xi % P) + P) % P, y0 = ((yi % P) + P) % P, x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
      const a = v[y0 * P + x0], b = v[y0 * P + x1], cc = v[y1 * P + x0], d = v[y1 * P + x1];
      return a + (b - a) * u + (cc - a) * w + (a - b - cc + d) * u * w;
    };
    for (let y = 0; y < GT; y++) {
      const cy = Math.floor(y / c);
      for (let x = 0; x < GT; x++) {
        const cx = Math.floor(x / c); let best = 1e9, bk = 0;
        for (let dj = -1; dj <= 1; dj++) {
          const j0 = cy + dj, jj = (j0 + N) % N;
          for (let di = -1; di <= 1; di++) {
            const i0 = cx + di, ii = (i0 + N) % N, k = jj * N + ii;
            const dx = (i0 + jx[k]) * c - x - 0.5, dy = (j0 + jy[k]) * c - y - 0.5, d = dx * dx + dy * dy;
            if (d < best) { best = d; bk = k; }
          }
        }
        const o = y * GT + x; GU[o] = uv[bk]; GSH[o] = Math.min(255, (Math.sqrt(best) / c * 300) | 0);
        GCL[o] = Math.min(255, (0.62 * vn(v1, P1, x / 8, y / 8) + 0.38 * vn(v2, P2, x / 32, y / 32)) * 256 | 0);
      }
    }
  })();
  const SHD = new Float32Array(256); for (let s = 0; s < 256; s++) SHD[s] = 0.84 + 0.3 * s / 255;
  const CLM = new Float32Array(256); for (let s = 0; s < 256; s++) CLM[s] = 0.8 + 0.4 * L.ease.sine(s / 255);

  // inverse Poisson table: PT[density byte][grain rank] = optical depth of the grains on that
  // cell. A lone grain on clear glass scatters its light away and reads as a dark speck; in
  // packed sand light diffuses on through, so each grain costs less.
  const PT = new Float32Array(256 * 256);
  for (let a = 0; a < 256; a++) {
    const lam = LAMBDA * a / 255, kg = KG * (1 + 2.3 * Math.exp(-lam / 1.6)); let k = 0, pk = Math.exp(-lam), cdf = pk;
    for (let u = 0; u < 256; u++) {
      const target = (u + 0.5) / 256;
      while (cdf < target && k < 160) { k++; pk *= lam / k; cdf += pk; }
      PT[a * 256 + u] = k * kg;
    }
  }

  // transfer: optical depth -> transmitted light (linear RGB). Thin sand passes gold light,
  // thick sand passes almost none, and what it passes is deep red-brown.
  const s2l = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const STOPS = [[0, '#fff6e2'], [0.3, '#ffe8b4'], [0.75, '#fdcb78'], [1.3, '#f0a248'], [2.0, '#cc7328'], [2.9, '#8f4818'],
    [3.9, '#57290d'], [5.0, '#2e1407'], [6.3, '#180a04'], [8, '#0e0603'], [12, '#090402']].map(([t, h]) => [t, L.hex(h).map(s2l)]);
  const LR = new Float32Array(NT), LG = new Float32Array(NT), LB = new Float32Array(NT);
  for (let q = 0; q < NT; q++) {
    const tau = q / TAU_RES; let k = 0; while (k < STOPS.length - 2 && STOPS[k + 1][0] < tau) k++;
    const [t0, c0] = STOPS[k], [t1, c1] = STOPS[k + 1], u = L.clamp((tau - t0) / (t1 - t0));
    LR[q] = L.lerp(c0[0], c1[0], u); LG[q] = L.lerp(c0[1], c1[1], u); LB[q] = L.lerp(c0[2], c1[2], u);
  }
  const RF = new Float32Array(NT); for (let q = 0; q < NT; q++) RF[q] = 1 - Math.exp(-0.45 * q / TAU_RES);   // sand reflects a little room light
  const TOS = new Uint8Array(4096);
  for (let i = 0; i < 4096; i++) { const v = i / 4095, s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; TOS[i] = Math.round(L.clamp(s) * 255); }

  // ---------------------------------------------------------------- working canvases
  const Dc = L.canvas(W, H), Dx = Dc.getContext('2d', { willReadFrequently: true });   // alpha = sand
  const Ic = L.canvas(W, H), Ix = Ic.getContext('2d', { willReadFrequently: true });   // red = object id * 8
  const OUT = out.createImageData(W, H), TA = new Float32Array(W * H), TB = new Float32Array(W * H);
  const SM = L.canvas(480, 270), SMx = SM.getContext('2d');
  let gD = Dx, gI = Ix;

  // ---------------------------------------------------------------- grain frames (object-locked)
  // XF[id] maps a screen pixel to grain-texture texels in the object's own frame. In a close-up
  // the artist redraws bigger rather than the camera zooming, so grains keep their screen size.
  const NID = 32, XF = new Float64Array(NID * 6);
  const OFF = []; for (let i = 0; i < NID; i++) OFF.push([L.h2(i, 1, 9) * GT + GT * 64, L.h2(i, 2, 9) * GT + GT * 64]);
  const GSCALE = 2.0; // texels per screen px (a grain cell is ~1.8 px)
  let CAM = S.CAMS.wide, WS = 1;   // WS: finger widths per world px (a fingertip has a fixed physical size)
  function setXF(id, ax, ay, th, gs = GSCALE) {
    const z = CAM.zoom, co = Math.cos(th), si = Math.sin(th), g = gs * z;
    const qx = CAM.cx - W / 2 / z - ax, qy = CAM.cy - H / 2 / z - ay, b = id * 6;
    XF[b] = g * co / z; XF[b + 1] = g * si / z; XF[b + 2] = g * (co * qx + si * qy) + OFF[id][0];
    XF[b + 3] = -g * si / z; XF[b + 4] = g * co / z; XF[b + 5] = g * (-si * qx + co * qy) + OFF[id][1];
  }

  // ---------------------------------------------------------------- sand-drawing primitives
  const rgba = a => `rgba(0,0,0,${L.clamp(a).toFixed(4)})`;
  const num = s => typeof s === 'number' ? s : (L.hash(s) % 1000003);   // string seeds -> numbers
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function path(g, pts, closed) { g.beginPath(); L.trace(g, pts, closed); }
  function addFill(pts, d) { if (!pts || d <= 0) return; gD.globalCompositeOperation = 'source-over'; gD.fillStyle = rgba(d); path(gD, pts, true); gD.fill(); }
  function clrFill(pts, a) { if (!pts || a <= 0) return; gD.globalCompositeOperation = 'destination-out'; gD.fillStyle = rgba(a); path(gD, pts, true); gD.fill(); gD.globalCompositeOperation = 'source-over'; }
  function addStroke(pts, w, d, closed = false) { gD.globalCompositeOperation = 'source-over'; gD.strokeStyle = rgba(d); gD.lineWidth = w * WS; gD.lineCap = 'round'; gD.lineJoin = 'round'; path(gD, pts, closed); gD.stroke(); }
  function clrStroke(pts, w, a, closed = false) { gD.globalCompositeOperation = 'destination-out'; gD.strokeStyle = rgba(a); gD.lineWidth = w * WS; gD.lineCap = 'round'; gD.lineJoin = 'round'; path(gD, pts, closed); gD.stroke(); gD.globalCompositeOperation = 'source-over'; }
  function lay(pts, d) { clrFill(pts, 1); addFill(pts, d); }            // clear the glass, then pour to a density
  function spray(pts, d, w, closed = true) {                             // stray grains rolled off an edge
    addStroke(pts, w * 2, d * 0.04, closed); addStroke(pts, w * 1.1, d * 0.065, closed); addStroke(pts, w * 0.5, d * 0.1, closed);
  }
  function idFill(pts, id, grow = 2) {
    gI.globalCompositeOperation = 'source-over'; gI.fillStyle = gI.strokeStyle = `rgb(${id * 8},0,0)`;
    path(gI, pts, true); gI.fill(); if (grow > 0) { gI.lineWidth = grow * 2; gI.lineJoin = 'round'; gI.stroke(); }
  }
  const circ = (cx, cy, r, n = 18) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  const arcPts = (cx, cy, r, a0, a1, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const a = L.lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  // hand-made edge: the outline wanders, locked to arc length so it never boils
  function rough(poly, seed, amp = 1.6, freq = 0.06, closed = true) {
    seed = num(seed); const r = L.resample(poly, 3.5, closed);
    return L.jitter(L.jitter(r, amp, seed, freq), amp * 0.35, seed + 7, freq * 5);
  }
  function openPath(pts, spacing) {
    const P = L.resample(pts, spacing, false), e = pts[pts.length - 1], l = P[P.length - 1];
    if (dist(e, l) > 0.3) P.push(e.slice());
    return P;
  }
  // variable-width ribbon along a polyline: the shape of a finger stroke
  function ribbon(pts, w, seed, o = {}) {
    seed = num(seed); w *= WS; const P = openPath(pts, o.spacing || 2.5), n = P.length; if (n < 2) return null;
    const s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + dist(P[i], P[i - 1]));
    const tot = s[n - 1] || 1, tl0 = o.taper0 ?? Math.min(tot * 0.3, w * 2), tl1 = o.taper1 ?? Math.min(tot * 0.35, w * 2.5);
    const pf = o.pf ?? 0.045, pa = o.press ?? 0.45, ph = o.phase || 0;
    const left = [], right = [];
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      let ww = w * (o.wf ? o.wf(s[i] / tot) : 1) * (1 - pa / 2 + pa * L.vnoise(s[i] * pf + ph, 3.3, seed));
      ww *= Math.sqrt(L.clamp((s[i] + 0.6) / tl0)) * Math.sqrt(L.clamp((tot - s[i] + 0.6) / tl1));
      ww = Math.max(ww, 0.15) / 2;
      left.push([P[i][0] - dy * ww, P[i][1] + dx * ww]); right.push([P[i][0] + dy * ww, P[i][1] - dx * ww]);
    }
    return left.concat(right.reverse());
  }
  // a fingertip dragged through sand: cleared core, soft shoulders, a ridge of pushed sand
  // along both sides and a small pile where the finger lifts.
  function finger(pts, w, a, seed, o = {}) {
    const rid = o.ridge ?? 0.12;
    if (rid > 0) addFill(ribbon(pts, w * 2.6, seed, o), rid);
    clrFill(ribbon(pts, w * 1.8, seed, o), a * 0.45);
    clrFill(ribbon(pts, w, seed, o), a * 0.78);
    const pile = o.pile ?? 0.22;
    if (pile > 0 && pts.length > 1) {
      const e = pts[pts.length - 1], f = pts[pts.length - 2], l = dist(e, f) || 1, k = w * WS;
      addFill(circ(e[0] + (e[0] - f[0]) / l * k * 0.7, e[1] + (e[1] - f[1]) / l * k * 0.7, k * 0.62, 10), pile);
    }
  }
  // a finger line that lifts off and touches down again: drawn only where pressure is up
  function broken(pts, w, a, seed, o = {}) {
    seed = num(seed); const P = openPath(pts, 3), thr = o.thr ?? 0.36, f = o.f ?? 0.013;
    const runs = []; let cur = null, s = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) s += dist(P[i], P[i - 1]);
      if (L.vnoise(s * f, 1.7, seed) > thr) { if (!cur) runs.push(cur = []); cur.push(P[i]); } else cur = null;
    }
    runs.forEach((r, i) => { if (r.length > 3) finger(r, w, a, seed + i * 13, Object.assign({ ridge: 0, pile: 0, taper0: 9, taper1: 14, press: 0.5 }, o)); });
  }
  const sepLine = (poly, w, a, seed, o) => broken(poly.concat([poly[0]]), w, a, seed, o);
  // sand trickled from pinched fingers: a dark granular line
  function trickle(pts, w, d, seed, o = {}) {
    addFill(ribbon(pts, w * 2.4, seed, o), d * 0.16);
    addFill(ribbon(pts, w, seed, o), d);
  }
  // a fingertip pressed into the sand: a clear hole with a soft rim
  function dabPoly(cx, cy, w, h, seed, rot = 0) {
    seed = num(seed); const o = [], n = 20;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const e = Math.pow(Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4, -1 / 3.4), j = 1 + (L.vnoise(i * 0.7, 0, seed) - 0.5) * 0.24;
      const x = c * e * w / 2 * j, y = s * e * h / 2 * j;
      o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return o;
  }
  const scalePoly = (p, c, k) => p.map(q => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
  function dab(cx, cy, w, h, a, seed, rot = 0) {
    const p = dabPoly(cx, cy, w, h, seed, rot);
    clrFill(p, a * 0.55); clrFill(scalePoly(p, [cx, cy], 0.7), a * 0.82);
  }
  // offset an open polyline sideways (positive = left of travel direction, y down)
  function offsetLine(pts, d) {
    const n = pts.length, o = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1;
      o.push([pts[i][0] + dy / l * d, pts[i][1] - dx / l * d]);
    }
    return o;
  }
  const lerp2 = (a, b, u) => [L.lerp(a[0], b[0], u), L.lerp(a[1], b[1], u)];

  // ---------------------------------------------------------------- the sky: palm-spread sand
  function skyD(x, y) {
    const h = L.clamp(y / 750);
    const base = 0.6 * Math.pow(1 - h, 1.75) + 0.006;
    // the palm spreads sand in broad arcs pivoting on the wrist below the glass
    const X = x + (L.fbm(x / 420, y / 420, 21, 3) - 0.5) * 140, Y = y + (L.fbm(x / 420, y / 420, 22, 3) - 0.5) * 110;
    const r1 = Math.hypot(X - 260, Y - 1650), r2 = Math.hypot(X - 1700, Y - 1450);
    const m = L.ease.sine(L.clamp((X - 600) / 800)), rr = L.lerp(r1, r2, m);
    const patch = 0.35 + 0.65 * L.clamp((L.fbm(x / 560, y / 560, 23, 2) - 0.36) * 3.2);
    const sweep = Math.sin(rr / 70 * Math.PI * 2 + (L.fbm(x / 300, y / 160, 27, 2) - 0.5) * 4) * patch;
    // where the fingers trailed: fine striations, only in places
    const rake = L.clamp((L.fbm(x / 240, y / 240, 25, 2) - 0.5) * 4);
    const str = Math.sin(rr / 5.2 * Math.PI * 2 + L.fbm(x / 45, y / 45, 24, 2) * 5) * rake;
    const lump = L.fbm(x / 180, y / 180, 14, 4) - 0.5;
    // a few long side-of-the-hand drags: soft streaks of cloud
    let cloud = 0;
    for (const [cx, cy, sx, sy, a] of [[1340, 318, 300, 13, 0.55], [1080, 352, 190, 8, 0.4], [260, 262, 240, 11, 0.45], [1760, 405, 200, 9, 0.35]]) {
      const dx = (x - cx) / sx, dy = (y - cy + Math.sin(x / 90) * 4) / sy; cloud += a * Math.exp(-dx * dx - dy * dy) * (0.6 + 0.8 * L.fbm(x / 40, y / 14, 26, 2));
    }
    let d = base * (1 + 0.18 * sweep + 0.06 * str + 0.22 * lump + cloud);
    // near the horizon the glass was wiped clean with the side of the hand: horizontal streaks
    const hz = L.clamp((y - 460) / 260);
    d *= 1 - hz * 0.4 * (0.5 + 0.5 * Math.sin(y / 3.6 + L.fbm(x / 110, y / 30, 15, 2) * 7));
    return L.clamp(d, 0, 1);
  }

  // ---------------------------------------------------------------- static layer (cached per camera)
  const MODES = {};
  function modeSetup(mode) {
    if (MODES[mode]) return MODES[mode];
    const cam = S.CAMS[mode] || S.CAMS.wide, z = cam.zoom;
    const wx = sx => (sx - W / 2) / z + cam.cx, wy = sy => (sy - H / 2) / z + cam.cy;
    // the lamp under the glass: a broad warm hot spot, falling off to the corners
    const lamp = new Float32Array(W * H), tR = new Float32Array(H), tG = new Float32Array(H), tB = new Float32Array(H);
    const aR = new Float32Array(H), aG = new Float32Array(H), aB = new Float32Array(H);
    for (let y = 0; y < H; y++) {
      const Y = wy(y + 0.5), vy = (y + 0.5 - H / 2) / (H / 2);
      const c = Math.pow(L.clamp(1 - Y / 420), 1.3);                 // a faint cool gel toward the top of the glass
      tR[y] = 1 - 0.18 * c; tG[y] = 1 - 0.04 * c; tB[y] = 1 + 1.3 * c;
      const c2 = Math.pow(L.clamp(1 - Y / 520), 1.2);                 // cool dusk light from the room, caught by the thick sand
      aR[y] = 0.011 * c2; aG[y] = 0.011 * c2; aB[y] = 0.03 * c2;
      for (let x = 0; x < W; x++) {
        const X = wx(x + 0.5), dx = (X - 960) / 1250, dy = (Y - 560) / 860, vx = (x + 0.5 - W / 2) / (W / 2);
        let l = 1.06 - 0.5 * (dx * dx + dy * dy) + 0.06 * (L.vnoise(X / 420, Y / 420, 5) - 0.5);
        l *= 1 - 0.2 * Math.pow((vx * vx + vy * vy) / 2, 1.6);   // lens
        lamp[y * W + x] = Math.max(0.3, l);
      }
    }
    const sd = L.canvas(W, H), si = L.canvas(W, H);
    const gd = sd.getContext('2d'), gi = si.getContext('2d');
    // sky at half resolution (it is soft), then the drawn world on top
    const hw = W / 2, hh = H / 2, sc = L.canvas(hw, hh), sg = sc.getContext('2d'), img = sg.createImageData(hw, hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) img.data[(y * hw + x) * 4 + 3] = Math.round(skyD(wx(x * 2 + 1), wy(y * 2 + 1)) * 255);
    sg.putImageData(img, 0, 0);
    gd.imageSmoothingEnabled = true; gd.drawImage(sc, 0, 0, W, H);
    gi.fillStyle = '#000'; gi.fillRect(0, 0, W, H);
    for (const g of [gd, gi]) { g.lineCap = 'round'; g.lineJoin = 'round'; }
    S.applyCam(gd, cam); S.applyCam(gi, cam);
    const keep = [gD, gI, WS]; gD = gd; gI = gi; WS = Math.pow(z, -0.55);
    drawStatic();
    gD = keep[0]; gI = keep[1]; WS = keep[2];
    return (MODES[mode] = { cam, lamp, tR, tG, tB, aR, aG, aB, sd, si, ws: Math.pow(z, -0.55) });
  }

  function drawStatic() {
    const C = S.CITY;
    // the first star: one fingertip dot, with the sand it pushed aside
    dab(1548, 146, 11, 11, 1, 'star');
    addStroke(circ(1548, 146, 9.5), 3, 0.14, true);
    addFill(circ(1556, 152, 2.2, 8), 0.3);
    // far skyline: thinner sand, a mid-tone behind
    C.layers[0].blocks.forEach((b, i) => {
      const p = rough(b.poly, 100 + i, 2.0, 0.05); spray(p, 0.42, 9); addFill(p, 0.38);
      if (i % 3 === 1) finger([[b.x + 2, b.top + 30], [b.x + 3, b.base - 4]], 1.6, 0.2, 140 + i, { ridge: 0, pile: 0 });
      // distant lights: tiny dim fingernail pricks
      for (let y = b.top + 22; y < b.base - 10; y += 21) for (let x = b.x + 9; x < b.x + b.w - 8; x += 15)
        if (L.h2(x | 0, y | 0, 150) < 0.075) clrFill(dabPoly(x, y, 4.2, 5.2, 'fl' + x + '_' + y), 0.42);
    });
    // near skyline: thick, near black
    C.layers[1].blocks.forEach((b, i) => {
      const p = rough(b.poly, 200 + i, 2.0, 0.05); spray(p, 0.9, 9); addFill(p, 0.97);
      if (b.antenna) trickle(b.antenna, 3, 0.9, 260 + i, { taper0: 2, taper1: 8 });
    });
    // water tower
    const T = C.tower;
    if (T) {
      const tk = rough(T.tank, 301, 1.2, 0.08), rf = rough(T.roof, 302, 1.2, 0.08);
      spray(tk, 0.9, 7); spray(rf, 0.9, 7); addFill(tk, 0.97); addFill(rf, 0.97);
      T.legs.forEach((l, i) => trickle(l, 4.5, 0.95, 310 + i, { taper0: 1, taper1: 1, press: 0.2 }));
      const top = T.tank[2][1] + 22, cx = (T.tank[0][0] + T.tank[1][0]) / 2;
      finger([[cx - 30, top - 58], [cx + 30, top - 57]], 2.2, 0.62, 320, { ridge: 0, pile: 0 });
      finger([[cx - 30, top - 37], [cx + 30, top - 36]], 2.2, 0.5, 321, { ridge: 0, pile: 0 });
      finger([[cx - 36, top - 72], [cx - 2, top - 99]], 2, 0.35, 322, { ridge: 0, pile: 0 });
    }
    // windows: lit ones are fingertip holes, dark ones a light fingernail touch
    C.wins.forEach((w, i) => {
      const cx = w.x + w.w / 2, cy = w.y + w.h / 2, rot = (L.h2(i, 3, 7) - 0.5) * 0.14;
      if (w.lit && !w.hero) dab(cx, cy, w.w * 1.05, w.h, 0.94, 'w' + i, rot);
      else if (L.h2(i, 5, 7) < 0.7) clrFill(dabPoly(cx, cy, w.w * 0.85, w.h * 0.85, 'w' + i, rot), 0.1 + 0.1 * L.h2(i, 4, 7));
    });
    // the neighbour's roof, chimney, pole, line
    const roof = rough([[1150, 700], [1960, 690], [1960, 800], [1150, 800]], 400, 1.4, 0.05);
    spray(roof, 0.9, 8); addFill(roof, 0.97);
    broken([[1156, 703], [1500, 699], [1960, 693]], 3, 0.5, 401, { thr: 0.3 });
    const Ld = S.at(0).laundry;
    const ch = rough(Ld.chimney, 410, 1.2, 0.06), cap = rough(Ld.chimneyCap, 411, 1, 0.08);
    sepLine(ch, 3, 0.6, 415, { thr: 0.3 }); addFill(ch, 0.97); addFill(cap, 0.97);
    finger([[1734, 539], [1814, 540]], 2.2, 0.55, 412, { ridge: 0, pile: 0 });
    finger([[1746, 548], [1745, 700]], 2.4, 0.3, 413, { ridge: 0, pile: 0 });
    [[1760, 570, 1786], [1752, 610, 1772], [1770, 650, 1796]].forEach(([a, y, b], i) => finger([[a, y], [b, y + 1]], 1.8, 0.3, 414 + i, { ridge: 0, pile: 0 }));
    clrStroke(Ld.pole, 16, 0.7); trickle(Ld.pole, 6.5, 0.97, 420, { taper0: 1, taper1: 3, press: 0.25 });
    clrStroke(Ld.line, 6, 0.55); trickle(Ld.line, 2.2, 0.9, 421, { taper0: 1, taper1: 1, press: 0.3 });
    // the parapet: a lit coping, a darker cap, a wall of bricks the finger only suggests
    const Le = S.LEDGE;
    lay(rough(Le.wall, 430, 0.8, 0.04), 0.92);
    for (const b of Le.bricks) {
      const p = rough([[b.x + 1, b.y + 1], [b.x + b.w - 1, b.y + 1], [b.x + b.w - 1, b.y + b.h - 1], [b.x + 1, b.y + b.h - 1]], 'b' + b.x + '_' + b.y, 1, 0.08);
      if (b.v < 0.3) addFill(p, 0.6); else if (b.v > 0.8 && b.y < 960) clrFill(p, 0.1);
    }
    for (let r = 0; r <= 7; r++) {
      const y = 836 + r * 38 - 0.5, fade = r === 0 ? 1 : L.clamp(1 - r / 6.2);
      if (fade < 0.05) break;
      const pts = [];
      for (let x = -30; x <= 1950; x += 40) pts.push([x, y + (L.vnoise(x / 140, r, 431) - 0.5) * 3.2]);
      broken(pts, 4, 0.62 * fade, 440 + r, { thr: 0.25 + r * 0.05, f: 0.006 });
      if (r >= 6) continue;
      const off = (r % 2) * 60, y0 = 836 + r * 38 + 3, y1 = y0 + 32;
      for (let x = -120 + off; x < 1960; x += 120) {
        if (L.h2(x, r, 434) > 0.9 * fade) continue;
        const xx = x + (L.h2(x, r, 432) - 0.5) * 3;
        finger([[xx, y0], [xx + (L.h2(x, r, 433) - 0.5) * 3, y1]], 3.6, 0.5 * fade, 'v' + x + '_' + r, { ridge: 0, pile: 0, taper0: 5, taper1: 5 });
      }
    }
    lay(rough(Le.cap, 450, 0.8, 0.04), 0.5);
    lay(rough(Le.top, 451, 0.7, 0.04), 0.16);
    broken([[-20, 792], [1940, 792]], 2.5, 0.3, 452, { thr: 0.3, f: 0.008 });
    // flower pot (leaves are drawn per frame, then the rim again on top)
    const Pl = S.at(0).plant;
    const pot = rough(Pl.pot, 460, 1.0, 0.07);
    sepLine(pot, 3, 0.6, 466, { thr: 0.3 }); lay(pot, 0.56);
    finger([[150, 724], [158, 776]], 6, 0.42, 461, { ridge: 0, pile: 0 });
    finger([[222, 724], [216, 772]], 2.4, 0.28, 462, { ridge: 0, pile: 0 });
  }
  function potRim() {
    const Pl = S.at(0).plant, rim = rough(Pl.rim, 463, 0.9, 0.07);
    sepLine(rim, 3, 0.6, 467, { thr: 0.3 }); lay(rim, 0.78);
    finger([[140, 715], [240, 715]], 2.4, 0.65, 464, { ridge: 0, pile: 0 });
    finger([[142, 702], [196, 700]], 2.2, 0.4, 465, { ridge: 0, pile: 0 });
  }

  // ---------------------------------------------------------------- moving things
  function heroWindows(t) {
    S.CITY.wins.forEach((w, i) => {
      if (!w.hero) return; const d = t - w.on; if (d < 0) return;
      const cx = w.x + w.w / 2, cy = w.y + w.h / 2, rot = (L.h2(i, 3, 7) - 0.5) * 0.14;
      // the fingertip presses (partly clear), sand slides back in, then a firm wipe
      const a = d < 0.045 ? 0.62 : d < 0.09 ? 0.2 : 0.96, k = d < 0.045 ? 0.72 : d < 0.09 ? 0.85 : 1;
      dab(cx, cy, w.w * 1.05 * k, w.h * k, a, 'w' + i, rot);
    });
  }

  function birdsAt(t) {    // as SCENE's birds, but keeping each bird's index
    const o = [];
    for (let k = 0; k < 3; k++) {
      const t0 = 2.05 + k * 0.22, u = (t - t0) / 1.9;
      if (u < -0.02 || u > 1.05) { o.push(null); continue; }
      o.push({ x: L.lerp(-60, 1980, u) - k * 40, y: 250 + k * 26 - Math.sin(u * Math.PI) * 40 + Math.sin(u * 9 + k) * 6, s: 22 - k * 3, wing: Math.sin((t - t0) * 2 * Math.PI * 3.4 + k) });
    }
    return o;
  }
  function drawBirds(birds, prev) {
    birds.forEach((b, k) => {
      if (!b) return;
      const id = 18 + k; setXF(id, b.x, b.y, 0);
      const tick = (bb, d, wd) => {
        const s = bb.s, wing = bb.wing;
        const lw = L.smooth([[bb.x - s, bb.y - wing * s * 0.5], [bb.x - s * 0.45, bb.y - s * 0.15 - wing * s * 0.1], [bb.x, bb.y]], false, 4);
        const rw = L.smooth([[bb.x, bb.y], [bb.x + s * 0.45, bb.y - s * 0.15 - wing * s * 0.1], [bb.x + s, bb.y - wing * s * 0.5]], false, 4);
        trickle(lw, wd, d, 'bl' + k, { taper0: 3, taper1: 1.5, press: 0.3 });
        trickle(rw, wd, d, 'br' + k, { taper0: 1.5, taper1: 3, press: 0.3 });
        return lw.concat(rw);
      };
      const pb = prev && prev[k];
      if (pb) {   // the sand the finger left behind on the last push: a faint streak
        tick(pb, 0.14, 2.6);
        addFill(ribbon([[pb.x, pb.y], [b.x, b.y]], 3, 'bs' + k, { taper0: 40, taper1: 6, press: 0.6 }), 0.05);
      }
      const pts = tick(b, 0.95, 4.4);
      gI.lineWidth = 9; gI.strokeStyle = `rgb(${id * 8},0,0)`; gI.lineCap = 'round'; path(gI, pts, false); gI.stroke();
    });
  }

  function drawLaundry(Ld) {
    Ld.cloths.forEach((c, ci) => {
      const id = 7 + ci, G = c.grid, rows = G.length - 1, cols = G[0].length - 1;
      const mid = G[rows >> 1][cols >> 1], top = G[0][cols >> 1], bot = G[rows][cols >> 1];
      setXF(id, mid[0], mid[1], Math.atan2(bot[1] - top[1], bot[0] - top[0]) - Math.PI / 2);
      const poly = rough(c.poly, 500 + ci, 1.0, 0.07);
      const colPts = i => G.map(r => r[i]);
      if (c.mat === 'sheet') {
        // the sheet is wiped out of the dark mass: it glows. Folds are thin sand left in it.
        addStroke(poly, 7, 0.12, true);
        lay(poly, 0.05);
        for (let i = 1; i < cols; i++) {
          const col = colPts(i), sw = Math.abs(col[rows][0] - col[0][0] - (G[rows][0][0] - G[0][0][0]));
          addFill(ribbon(col, 4 + sw * 0.1, 's' + i, { taper0: 30, taper1: 40, pf: 0.03 }), 0.06 + 0.05 * (i % 2));
        }
        addFill(ribbon(G[0], 6, 'stop', { taper0: 8, taper1: 8 }), 0.1);
      } else {
        sepLine(poly, 3, 0.75, 'shs', { thr: 0.28 }); lay(poly, 0.5);
        [2, 5].forEach(i => finger(colPts(i), 2.6, 0.5, 'sh' + i, { ridge: 0, pile: 0, taper0: 14, taper1: 20 }));
        finger(colPts(cols >> 1).slice(1), 1.8, 0.32, 'shp', { ridge: 0, pile: 0 });
      }
      idFill(poly, id, 3);
    });
    Ld.pins.forEach((p, i) => { clrStroke([[p[0], p[1] - 7], [p[0], p[1] + 9]], 8, 0.55); trickle([[p[0], p[1] - 6], [p[0], p[1] + 8]], 3.6, 0.95, 'pin' + i, { taper0: 1, taper1: 1, press: 0.1 }); });
  }

  function drawPlant(Pl) {
    // the plant sits in a soft pocket of light, like her: the sand thinned round its silhouette
    for (const [w, a] of [[26, 0.2], [12, 0.3]]) for (const lf of Pl.leaves) clrStroke(lf.poly, w, a, true);
    Pl.leaves.forEach((lf, i) => {
      const id = 9 + i, [b, tip] = lf.vein;
      setXF(id, b[0], b[1], Math.atan2(tip[1] - b[1], tip[0] - b[0]));
      const poly = rough(lf.poly, 600 + i, 0.7, 0.1);
      sepLine(poly, 2.4, 0.6, 620 + i, { thr: 0.42, f: 0.025 }); lay(poly, lf.dark ? 0.92 : 0.8);
      finger([lerp2(b, tip, 0.12), lerp2(b, tip, 0.5), lerp2(b, tip, 0.86)], 1.9, 0.7, 'vein' + i, { ridge: 0, pile: 0, taper0: 6, taper1: 14 });
      idFill(poly, id, 2.5);
    });
    potRim();
  }

  // ---------------------------------------------------------------- the woman
  const REST = (function () { const F = S.at(0), p = {}; for (const q of F.woman.parts) p[q.id] = q; return { pose: F.woman.pose, tailA: Math.atan2(p.scarfTail.spine[5][1] - p.scarfTail.spine[0][1], p.scarfTail.spine[5][0] - p.scarfTail.spine[0][0]) }; })();
  function hairPath(g, hp) {
    g.beginPath(); L.trace(g, hp.poly, true);
    for (const b of hp.blobs) if (!b.off) { g.moveTo(b.x + b.r, b.y); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); }
  }
  // curls that would hang over the eye are left off: in sand the eye has to be a clear mark
  function trimHair(hp, hd) {
    for (const b of hp.blobs) {
      const u = L.rot([b.x, b.y], hd.C, -hd.rot), lx = (u[0] - hd.C[0]) / hd.r, ly = (u[1] - hd.C[1]) / hd.r;
      b.off = lx + b.r / hd.r * 0.55 > 0.47 && ly + b.r / hd.r * 0.6 > -0.42;
    }
    return hp;
  }
  function drawWoman(F2, F1) {
    const Wm = F2.woman, P = Wm.pose, hd = Wm.head, C = hd.C, r = hd.r, rot = hd.rot;
    const p = {}; for (const q of Wm.parts) p[q.id] = q;
    trimHair(p.hair, hd);
    const q1 = {}; for (const q of F1.woman.parts) q1[q.id] = q;
    const tail = q1.scarfTail, fringe = q1.scarfFringe;      // breeze-driven: on ones
    const br = P.breath, shoulder = [562, 540 - br];
    const Hh = (x, y) => L.rot([C[0] + x * r, C[1] + y * r], C, rot);
    const hand = P.hand, elbow = P.elbow;
    // grain frames
    setXF(1, 600, 700, 0.4);
    setXF(2, shoulder[0], shoulder[1], 0);
    setXF(3, C[0], C[1], rot);
    setXF(4, elbow[0], elbow[1], Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]) - Math.atan2(REST.pose.hand[1] - REST.pose.elbow[1], REST.pose.hand[0] - REST.pose.elbow[0]));
    setXF(5, hand[0], hand[1], P.mugTilt);
    const sp = tail.spine; setXF(6, sp[0][0], sp[0][1], Math.atan2(sp[5][1] - sp[0][1], sp[5][0] - sp[0][0]) - REST.tailA);

    // where she overlaps the dark city she sits in a soft pocket of light (sand thinned round her)
    gD.save(); gD.beginPath(); gD.rect(-600, 552, 3200, 224); gD.clip();
    const sil = [p.torso.poly, p.arm.poly, p.mug.poly, p.hand.poly, p.scarf.poly, tail.poly, p.legFar.poly, p.thigh.poly];
    for (const [w, a] of [[34, 0.18], [18, 0.26], [8, 0.3]]) for (const s of sil) clrStroke(s, w, a, true);
    gD.restore();

    // --- scarf tail (z 1): lighter sand, finger-drawn folds and knit ribs, a trickled fringe
    {
      const poly = rough(tail.poly, 701, 0.8, 0.08);
      spray(poly, 0.35, 7); sepLine(poly, 2.6, 0.75, 705, { thr: 0.3 }); lay(poly, 0.3);
      finger(offsetLine(sp, 6).slice(1, 10), 2.4, 0.5, 702, { ridge: 0, pile: 0, taper0: 10, taper1: 30 });
      finger(offsetLine(sp, -5).slice(2, 10), 2, 0.36, 703, { ridge: 0, pile: 0, taper0: 10, taper1: 20 });
      addFill(ribbon(offsetLine(sp, 0).slice(1, 11), 3, 704, { taper0: 20, taper1: 20 }), 0.12);
      for (let i = 2; i < 10; i += 2) {   // knit ribs across the tail
        const a = sp[i], b = sp[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        finger([[a[0] - nx * 10, a[1] - ny * 10], [a[0] + nx * 10, a[1] + ny * 10]], 1.3, 0.28, 706 + i, { ridge: 0, pile: 0, taper0: 4, taper1: 4 });
      }
      idFill(poly, 6, 3);
      fringe.lines.forEach((l, k) => { trickle(l, 2.6, 0.5, 'fr' + k, { taper0: 1, taper1: 3, press: 0.3 }); addFill(circ(l[1][0], l[1][1], 1.8, 8), 0.28); });
      gI.lineWidth = 7; gI.strokeStyle = `rgb(${6 * 8},0,0)`; fringe.lines.forEach(l => { path(gI, l, false); gI.stroke(); });
    }
    // --- far leg + far shoe (z 2)
    {
      const lf = rough(p.legFar.poly, 710, 0.7, 0.08); lay(lf, 0.92); idFill(lf, 1, 2);
      const lt = L.smooth([[560, 762], [640, 764], [736, 752], [840, 760], [910, 758]], false, 6);
      broken(lt, 2.6, 0.42, 715, { thr: 0.4 });
      const sh = rough(p.shoeFar.poly, 711, 0.6, 0.1); sepLine(sh, 2.4, 0.7, 716, { thr: 0.2 }); lay(sh, 0.1); idFill(sh, 1, 2);
      const a = [930, 780];
      trickle([[a[0] - 14, a[1] + 12], [a[0] + 24, a[1] + 12]], 3, 0.6, 712, { taper0: 2, taper1: 2 });
      trickle([[a[0] - 4, a[1] - 22], [a[0] + 12, a[1] - 30]], 1.8, 0.45, 713, { taper0: 2, taper1: 2 });
      trickle([[a[0] - 6, a[1] - 12], [a[0] + 14, a[1] - 20]], 1.8, 0.45, 714, { taper0: 2, taper1: 2 });
    }
    // --- far arm & hand (z 3), neck (z 4)
    { const a = rough(p.armFar.poly, 720, 0.6, 0.08); lay(a, 0.84); idFill(a, 4, 2); const h = rough(p.handFar.poly, 721, 0.5, 0.1); lay(h, 0.5); idFill(h, 5, 2); }
    { const n = rough(p.neck.poly, 722, 0.5, 0.08); lay(n, 0.42); idFill(n, 2, 2); }
    // --- torso (z 5): jacket, darker down the back, seams cleared by a fingernail
    {
      const tp = rough(p.torso.poly, 730, 0.9, 0.07); spray(tp, 0.7, 7); lay(tp, 0.6);
      addFill(rough(p.torsoShade.poly, 731, 0.8, 0.08), 0.55);
      const sx = shoulder[0], sy = shoulder[1];
      broken(L.smooth([[sx - 12, sy + 14], [sx - 26, sy + 80], [sx - 34, sy + 160], [488, 760]], false, 6), 2.4, 0.45, 732, { thr: 0.3 });
      finger(L.smooth([[476, 752], [520, 768], [580, 770]], false, 6), 2.8, 0.45, 733, { ridge: 0, pile: 0, taper0: 14, taper1: 20 });
      broken(L.smooth([[sx + 34, sy + 20], [sx + 44, sy + 80], [sx + 50, sy + 150]], false, 6), 2.1, 0.32, 734, { thr: 0.3 });
      idFill(tp, 2, 3);
    }
    // --- head (z 6): mid-dark skin, a thin rim of horizon light round the profile
    {
      const hp = rough(p.head.poly, 740, 0.4, 0.12); spray(hp, 0.4, 5); lay(hp, 0.37);
      const prof = [];
      for (const q of p.head.poly) {
        const u = L.rot(q, C, -rot), lx = (u[0] - C[0]) / r, ly = (u[1] - C[1]) / r;
        if (lx > 0.3 && ly > -0.86 && ly < 0.94) prof.push(q);
      }
      // the head polygon runs clockwise (y down): a negative offset is inward
      finger(offsetLine(prof, -2.0), 3.2, 0.8, 741, { ridge: 0, pile: 0, taper0: 26, taper1: 20, press: 0.4, wf: u => 0.55 + 0.6 * Math.sin(Math.PI * L.clamp(u * 1.1)) });
      finger(offsetLine(prof, -5.5), 6, 0.12, 742, { ridge: 0, pile: 0, taper0: 40, taper1: 30 });
      // jaw and ear, drawn by a fingertip
      finger([Hh(-0.06, 0.62), Hh(0.22, 0.82), Hh(0.48, 0.9)], 1.9, 0.3, 743, { ridge: 0, pile: 0 });
      finger(L.smooth([Hh(-0.02, -0.02), Hh(0.07, 0.14), Hh(-0.02, 0.32), Hh(-0.18, 0.28)], false, 5), 2.1, 0.55, 744, { ridge: 0, pile: 0, taper0: 4, taper1: 8 });
      // cheek: a soft thinning that grows as she puffs
      const ck = p.cheek.circle; for (let k = 0; k < 3; k++) clrFill(circ(ck[0], ck[1], ck[2] * (1.0 - k * 0.27), 16), 0.09 + P.puff * 0.05);
      idFill(hp, 3, 3);
      // gold hoop: a fingernail ring
      const e = p.earring.circle; clrStroke(circ(e[0], e[1] + 1.5, 6.6, 20), 3.6, 0.3, true); clrStroke(circ(e[0], e[1] + 1.5, 6.6, 20), 1.9, 0.9, true);
    }
    // --- hair (z 6.2): densest sand, curls drawn as small fingertip hooks
    {
      const hp = p.hair;
      gD.globalCompositeOperation = 'source-over'; gD.lineJoin = 'round';
      for (const [w, a] of [[16, 0.035], [8, 0.06], [3.5, 0.1]]) { hairPath(gD, hp); gD.lineWidth = w * WS; gD.strokeStyle = rgba(a); gD.stroke(); }
      gD.globalCompositeOperation = 'destination-out'; hairPath(gD, hp); gD.fillStyle = rgba(1); gD.fill();
      gD.globalCompositeOperation = 'source-over'; hairPath(gD, hp); gD.fillStyle = rgba(0.97); gD.fill();
      hp.blobs.forEach((b, k) => {
        if (b.ph > 0.62 || b.off) return;
        const q = L.h2(k, 1, 77), a0 = b.ph * 23 + rot, sw = 1.9 + q * 1.6, rr = b.r * (0.32 + 0.28 * q);
        const cx = b.x + Math.cos(a0 + 2) * b.r * 0.15, cy = b.y + Math.sin(a0 + 2) * b.r * 0.15;
        finger(arcPts(cx, cy, rr, a0, a0 + sw, 10), 1.5, 0.42 + 0.35 * b.ph, 'c' + k, { ridge: 0, pile: 0, taper0: 4, taper1: 6, press: 0.35 });
      });
      hairPath(gI, hp); gI.fillStyle = gI.strokeStyle = `rgb(${3 * 8},0,0)`; gI.fill(); gI.lineWidth = 6; gI.stroke();
    }
    // --- face features
    {
      const eo = p.eye.open;
      if (eo > 0.12) { clrFill(p.eye.poly, 0.6); const c = p.eye.centre; addFill(circ(c[0] + 2.5 * Math.cos(rot), c[1] + 2.5 * Math.sin(rot) - 0.3, 2.8 * Math.min(1, eo * 1.3), 10), 0.95); }
      trickle(p.lash.line, 2.4, 0.95, 750, { taper0: 2, taper1: 4, press: 0.2 });
      trickle(p.brow.line, 3.6, 0.85, 751, { taper0: 3, taper1: 5, press: 0.3 });
      if (p.mouth.purse > 0.3) { const m = p.mouth.line[1]; addFill(circ(m[0] - 1, m[1], 3.4, 10), 0.9); }
      else trickle(p.mouth.line, 2.3, 0.9, 752, { taper0: 2, taper1: 2, press: 0.2 });
      trickle(p.nostril.line, 2.1, 0.75, 753, { taper0: 1, taper1: 2 });
    }
    // --- scarf wrap (z 7): mustard = thin sand, folds: a dark trickle and a cleared sheen
    {
      const sc = rough(p.scarf.poly, 760, 0.7, 0.09); sepLine(sc, 2.6, 0.8, 764, { thr: 0.22 }); lay(sc, 0.3);
      const f = p.scarfFold.line;
      trickle(L.smooth(f, false, 5), 3.2, 0.3, 761, { taper0: 6, taper1: 6 });
      finger(L.smooth(f.map(q => [q[0], q[1] - 8]), false, 5), 2.4, 0.5, 762, { ridge: 0, pile: 0 });
      finger(L.smooth(f.map(q => [q[0] + 2, q[1] + 12]), false, 5), 1.9, 0.36, 763, { ridge: 0, pile: 0 });
      idFill(sc, 2, 2);
    }
    // --- near leg (z 8): dense, lit along the top by the sky
    {
      const th = rough(p.thigh.poly, 770, 0.7, 0.08); sepLine(th, 2.8, 0.75, 778, { thr: 0.3 }); lay(th, 0.88); idFill(th, 1, 2);
      const sn = rough(p.shin.poly, 771, 0.7, 0.08); lay(sn, 0.88); idFill(sn, 1, 2);
      const tj = L.smooth([[516, 782], [600, 700], [662, 606]], false, 8);
      finger(offsetLine(tj, 25), 2.8, 0.5, 772, { ridge: 0, pile: 0, taper0: 30, taper1: 20 });
      const sj = L.smooth([[662, 606], [690, 700], [706, 784]], false, 8);
      finger(offsetLine(sj, 17), 2.5, 0.42, 773, { ridge: 0, pile: 0, taper0: 16, taper1: 30 });
      finger(L.smooth([[640, 622], [652, 640], [648, 660]], false, 4), 2, 0.32, 774, { ridge: 0, pile: 0 });
      const so = rough(p.shoe.poly, 775, 0.5, 0.1); sepLine(so, 2.4, 0.7, 779, { thr: 0.2 }); lay(so, 0.1); idFill(so, 1, 2);
      lay(p.sole.poly, 0.34);
      const a = [706, 784];
      for (let k = 0; k < 3; k++) trickle([[a[0] + 4 + k * 9, a[1] - 16 + k * 1.5], [a[0] + 10 + k * 9, a[1] - 6 + k * 1.5]], 1.7, 0.5, 776 + k, { taper0: 1, taper1: 1 });
    }
    // --- mug (z 9): teal = a mid-dark pour, a cleared rim and a glaze highlight
    {
      const mg = p.mug, poly = rough(mg.poly, 780, 0.4, 0.12);
      clrStroke(mg.handle, 13, 0.7); sepLine(poly, 2.6, 0.85, 784, { thr: 0.18 });
      lay(poly, 0.6); trickle(mg.handle, 6, 0.75, 781, { taper0: 2, taper1: 2, press: 0.2 });
      finger([mg.rim[0], mg.rim[1]], 2.8, 0.85, 782, { ridge: 0, pile: 0, taper0: 4, taper1: 4 });
      const c = mg.centre, t = P.mugTilt, R = q => L.rot([c[0] + q[0], c[1] + q[1]], c, t);
      finger([R([-13, -20]), R([-12, 0]), R([-10, 18])], 4.2, 0.48, 783, { ridge: 0, pile: 0, taper0: 10, taper1: 12 });
      idFill(poly, 5, 2); gI.lineWidth = 9; path(gI, mg.handle, false); gI.stroke();
    }
    // --- near arm (z 10), cuff, hand
    {
      const ar = rough(p.arm.poly, 790, 0.6, 0.08); spray(ar, 0.6, 6); sepLine(ar, 2.8, 0.8, 798, { thr: 0.3 }); lay(ar, 0.62);
      const e = elbow, sh = [shoulder[0] - 4, shoulder[1] + 8];
      finger(L.smooth([lerp2(sh, e, 0.62), lerp2(sh, e, 0.86), [e[0] + 6, e[1] - 6]], false, 5).map(q => [q[0] + 8, q[1] - 2]), 2, 0.4, 791, { ridge: 0, pile: 0 });
      finger([lerp2(e, hand, 0.2), lerp2(e, hand, 0.55)].map(q => [q[0] + 2, q[1] - 10]), 2, 0.32, 792, { ridge: 0, pile: 0 });
      idFill(ar, 4, 2);
      lay(rough(p.cuff.poly, 793, 0.4, 0.1), 0.84);
      const hn = rough(p.hand.poly, 794, 0.4, 0.12); sepLine(hn, 2.2, 0.75, 799, { thr: 0.2 }); lay(hn, 0.4);
      const hd2 = [hand[0] + 2, hand[1] - 4];
      for (let k = 0; k < 3; k++) finger([[hd2[0] + 8 + k * 6, hd2[1] - 10], [hd2[0] + 11 + k * 6, hd2[1] + 2]], 1.5, 0.4, 795 + k, { ridge: 0, pile: 0, taper0: 2, taper1: 3 });
      idFill(hn, 5, 2);
    }
  }

  // smear: sand left behind by the previous push (only when something moved)
  function drawGhosts(tW) {
    if (tW < 2 / 24 - 1e-6) return;
    const now = S.at(tW).woman, prv = S.at(tW - 2 / 24).woman;
    const b = {}; for (const q of prv.parts) b[q.id] = q; trimHair(b.hair, prv.head);
    const dh = dist(now.pose.hand, prv.pose.hand);
    if (dh > 1.2) { const al = Math.min(0.14, dh * 0.005); for (const id of ['arm', 'hand', 'mug']) addFill(b[id].poly, al); }
    const dc = dist(now.head.C, prv.head.C) + Math.abs(now.head.rot - prv.head.rot) * 60;
    if (dc > 0.8) { const al = Math.min(0.1, dc * 0.016); addFill(b.head.poly, al); gD.fillStyle = rgba(al); hairPath(gD, b.hair); gD.fill(); }
  }

  // steam: a finger lifting a thin stream of sand off the mug; on ones
  function drawSteam(t, mugTop, blow) {
    setXF(21, mugTop[0], mugTop[1] - t * 42, 0);
    for (let k = 0; k < 3; k++) {
      const pts = [], ph = k * 2.1, x0 = mugTop[0] - 10 + k * 10, y0 = mugTop[1] - 4;
      for (let i = 0; i <= 14; i++) {
        const u = i / 14, rise = u * (130 + k * 18);
        const drift = u * u * 26 * (1 - blow) + u * 120 * blow;
        const sway = Math.sin(t * 2.4 + ph - u * 6) * 9 * u + Math.sin(t * 4.1 + ph * 3 - u * 11) * 4 * u;
        pts.push([x0 + drift + sway, y0 - rise * (1 - blow * 0.55)]);
      }
      const w = 9 - k * 1.5, al = 0.62 - k * 0.12, o = { taper0: 10, taper1: 60, pf: 0.05, phase: -t * 1.7, press: 0.6 };
      addFill(ribbon(pts, w * 2.6, 'st' + k, o), 0.1);
      clrFill(ribbon(pts, w * 1.6, 'st' + k, o), al * 0.5);
      clrFill(ribbon(pts, w * 0.8, 'st' + k, o), al * 0.9);
      idFill(ribbon(pts, w * 2.8, 'st' + k, o), 21, 0);
    }
  }

  // ---------------------------------------------------------------- light through sand
  function develop(M) {
    const dd = Dx.getImageData(0, 0, W, H).data, ii = Ix.getImageData(0, 0, W, H).data, o = OUT.data;
    const KCB = KC / 255;
    // 1. grains: optical depth per pixel
    for (let y = 0, i = 0; y < H; y++) {
      const sy = y + 0.5;
      for (let x = 0; x < W; x++, i++) {
        const p = i << 2, a = dd[p + 3], b = ((ii[p] + 4) >> 3) * 6, sx = x + 0.5;
        const tx = (XF[b] * sx + XF[b + 1] * sy + XF[b + 2]) & GMASK;
        const ty = (XF[b + 3] * sx + XF[b + 4] * sy + XF[b + 5]) & GMASK;
        const k = (ty << 11) | tx;
        TA[i] = (PT[(a << 8) | GU[k]] * SHD[GSH[k]] + a * KCB) * CLM[GCL[k]];
      }
    }
    // 2. the lens: a slight softening of the grains ([1 2 1] both ways)
    for (let y = 0; y < H; y++) {
      const r = y * W; TB[r] = TA[r]; TB[r + W - 1] = TA[r + W - 1];
      for (let x = 1; x < W - 1; x++) { const i = r + x; TB[i] = 0.25 * (TA[i - 1] + TA[i + 1]) + 0.5 * TA[i]; }
    }
    for (let x = 0; x < W; x++) { TA[x] = TB[x]; TA[(H - 1) * W + x] = TB[(H - 1) * W + x]; }
    for (let y = 1; y < H - 1; y++) { const r = y * W; for (let x = 0; x < W; x++) { const i = r + x; TA[i] = 0.25 * (TB[i - W] + TB[i + W]) + 0.5 * TB[i]; } }
    // 3. transmitted light
    const lamp = M.lamp;
    for (let y = 0, i = 0; y < H; y++) {
      const tr = M.tR[y] * 4095, tg = M.tG[y] * 4095, tb = M.tB[y] * 4095, ar = M.aR[y] * 4095, ag = M.aG[y] * 4095, ab = M.aB[y] * 4095;
      for (let x = 0; x < W; x++, i++) {
        let q = (TA[i] * TAU_RES) | 0; if (q >= NT) q = NT - 1;
        const l = lamp[i], p = i << 2, rf = RF[q];
        const R = (LR[q] * l * tr + rf * ar) | 0, G = (LG[q] * l * tg + rf * ag) | 0, B = (LB[q] * l * tb + rf * ab) | 0;
        o[p] = TOS[R > 4095 ? 4095 : R]; o[p + 1] = TOS[G > 4095 ? 4095 : G]; o[p + 2] = TOS[B > 4095 ? 4095 : B]; o[p + 3] = 255;
      }
    }
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
    out.putImageData(OUT, 0, 0);
    // the lamp blooms through the clearest glass (camera halation)
    SMx.globalCompositeOperation = 'copy'; SMx.filter = 'brightness(0.8) contrast(3) blur(5px)';
    SMx.drawImage(cv, 0, 0, 480, 270); SMx.filter = 'none';
    out.globalCompositeOperation = 'screen'; out.globalAlpha = 0.22; out.drawImage(SM, 0, 0, W, H);
    out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- frame
  window.draw = function (mode, t) {
    const M = modeSetup(mode); CAM = M.cam; WS = M.ws; if (mode === 'cu') t = CAM.t;
    t = L.clamp(t, 0, S.DUR);
    const tW = L.step(t, 2);                       // the woman and the birds: on twos
    const F1 = S.at(t), F2 = Math.abs(tW - t) < 1e-9 ? F1 : S.at(tW);
    Dx.setTransform(1, 0, 0, 1, 0, 0); Dx.globalCompositeOperation = 'copy'; Dx.drawImage(M.sd, 0, 0); Dx.globalCompositeOperation = 'source-over';
    Ix.setTransform(1, 0, 0, 1, 0, 0); Ix.globalCompositeOperation = 'copy'; Ix.drawImage(M.si, 0, 0); Ix.globalCompositeOperation = 'source-over';
    for (const g of [Dx, Ix]) {                  // every frame starts from the same context state
      g.lineCap = 'round'; g.lineJoin = 'round'; g.miterLimit = 10; g.globalAlpha = 1; g.filter = 'none'; g.setLineDash([]);
      g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineWidth = 1; g.imageSmoothingEnabled = true;
    }
    S.applyCam(Dx, CAM); S.applyCam(Ix, CAM); gD = Dx; gI = Ix;
    // every grain frame starts each frame defined (anti-aliased edges in the id canvas can blend
    // into ids that are not drawn this frame; they must never carry state from another frame)
    for (let id = 1; id < NID; id++) setXF(id, 0, 0, 0.37);
    setXF(0, 0, 0, 0.37, 2.15);                  // the glass's own (static) grain: sifted, a touch finer
    heroWindows(t);                              // light: on ones
    drawBirds(birdsAt(tW), birdsAt(tW - 2 / 24));
    drawLaundry(F1.laundry);                     // breeze: on ones
    drawPlant(F1.plant);
    drawGhosts(tW);
    drawWoman(F2, F1);
    const m = F2.woman.parts.find(q => q.id === 'mug');
    drawSteam(t, [(m.rim[0][0] + m.rim[1][0]) / 2, (m.rim[0][1] + m.rim[1][1]) / 2], F1.woman.pose.wBlow);
    develop(M);
  };
  modeSetup('wide');
  window.READY = true;
})();
