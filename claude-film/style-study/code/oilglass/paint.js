// paint.js — "oilglass": paint-on-glass animation, rendered in Canvas 2D.
//
// The model, in one paragraph: every brush stroke deposits two things on the glass — a pigment
// colour (the PIGMENT canvas) and a paint thickness (the THICK canvas, 128 = the stroke's nominal
// film). A lightbox shines through the glass from behind: the camera sees light transmitted through
// the paint film (Beer–Lambert: out = target ^ (thickness ratio)), so where the paint is thin —
// a dry-brush tail, a bristle valley, a scraped window, the steam wiped with a fingertip — the
// light glows through, and where paint piles up it goes darker and richer. A low top light rakes
// the film: the gradient of the thickness map gives the impasto sheen on stroke ridges.
//
// Strokes are anchored to what they paint: in mean-value coordinates of the part's polygon (the
// figure), on a blob (curls), in (u,v) of the cloth grid (laundry), along a leaf's vein, along a
// steam wisp. So strokes travel and deform with the motion and never re-shuffle: no strobing.
// Moving strokes stretch back along their motion (the finger drags the paint) and leave a faint
// residue of where they were a few frames ago. A slow, smooth drift keeps the paint alive.
(function () {
  'use strict';
  const L = LIB, S = SCENE, PAL = S.PAL, W = 1920, H = 1080;
  const clamp = L.clamp, lerp = L.lerp;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = k => L.hex(PAL[k] || k);
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const rgba = (c, a) => `rgba(${c[0] < 0 ? 0 : c[0] > 255 ? 255 : c[0] | 0},${c[1] < 0 ? 0 : c[1] > 255 ? 255 : c[1] | 0},${c[2] < 0 ? 0 : c[2] > 255 ? 255 : c[2] | 0},${a.toFixed(3)})`;
  const thk = (h, gl, a) => `rgba(${h < 0 ? 0 : h > 255 ? 255 : h | 0},${gl | 0},0,${a.toFixed(3)})`;

  const cv = document.getElementById('c'), g = cv.getContext('2d');
  const mkc = (w = W, h = H) => { const c = L.canvas(w, h); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [pigC, PG] = mkc(), [thkC, TG] = mkc();
  let GP = PG, GT = TG;          // current paint targets (pigment, thickness)
  let ZOOM = 1;                  // current mode's camera zoom (stroke sizes are authored in screen px)

  // ------------------------------------------------------------------ the brush
  // A stroke = a centreline through control points, a width profile (loaded start, long taper),
  // a body that stops short of the end, and bristle streaks that run on past it (dry brush).
  function mkStroke(rnd, w, col, o = {}) {
    const s = {
      w, a: o.a ?? 0.93, h: o.h ?? 128, gl: o.gl ?? 100,
      tip: o.tip ?? (0.45 + rnd() * 0.45), bodyEnd: o.bodyEnd ?? (0.72 + rnd() * 0.2),
      ph: rnd() * 6.283, dr: rnd() * 97, sm: o.sm ?? 1, td: o.td ?? (0.3 + rnd() * 0.3),
    };
    const wpx = w * ZOOM, n = Math.max(2, Math.min(4, Math.round(wpx / 11)));
    s.fade = o.fade ?? (0.4 + rnd() * 0.4);   // how much the body thins out toward its end (wet-into-wet)
    s.br = []; let s0 = 0, c0 = 0, s1 = 0, c1 = 0;
    for (let j = 0; j < n; j++) {
      const b = {
        o: ((j + 0.5) / n * 2 - 1) * 0.7 + (rnd() - 0.5) * 0.3,
        s: rnd() * 0.12,
        e: Math.min(1, s.bodyEnd + rnd() * (1.04 - s.bodyEnd)) - (rnd() < 0.3 ? rnd() * 0.3 : 0),
        grp: rnd() < 0.5 ? 0 : 1, lw: (0.1 + rnd() * 0.16) / Math.max(1.4, n * 0.6),
      };
      s.br.push(b); if (b.grp) { s1 += b.lw; c1++; } else { s0 += b.lw; c0++; }
    }
    s.bw0 = c0 ? s0 / c0 : 0.1; s.bw1 = c1 ? s1 / c1 : 0.1;
    setCol(s, col);
    return s;
  }
  function setCol(s, col) {
    s.col = col;
    s.cL = [col[0] * 1.07 + 5, col[1] * 1.07 + 5, col[2] * 1.06 + 5];   // bristle groove: paint dragged thin, lighter
    s.cD = [col[0] * 0.88, col[1] * 0.88, col[2] * 0.9];               // bristle ridge: paint piled, deeper
    s._fs = null;
  }
  function jit(c, rnd, amt, warmAmt = 0.6) {
    const v = 1 + (rnd() - 0.5) * 2 * amt, w = (rnd() - 0.5) * amt * 60 * warmAmt;
    return [c[0] * v + w, c[1] * v + w * 0.2, c[2] * v - w];
  }

  // centreline + paths for a stroke at given control points
  function paths(ctrl, s) {
    const K = ctrl.length;
    let len = 0; for (let i = 1; i < K; i++) len += Math.hypot(ctrl[i][0] - ctrl[i - 1][0], ctrl[i][1] - ctrl[i - 1][1]);
    const segN = Math.max(4, Math.min(30, Math.round(len / (s.w * 0.5))));
    let cl;
    if (K === 2) { cl = []; for (let i = 0; i <= segN; i++) { const u = i / segN; cl.push([lerp(ctrl[0][0], ctrl[1][0], u), lerp(ctrl[0][1], ctrl[1][1], u)]); } }
    else cl = L.smooth(ctrl, false, Math.max(2, Math.ceil(segN / (K - 1))));
    const N = cl.length, us = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N), wd = new Float32Array(N);
    let acc = 0; for (let i = 1; i < N; i++) { acc += Math.hypot(cl[i][0] - cl[i - 1][0], cl[i][1] - cl[i - 1][1]); us[i] = acc; }
    for (let i = 0; i < N; i++) us[i] /= acc || 1;
    for (let i = 0; i < N; i++) {
      const a = cl[i > 0 ? i - 1 : 0], b = cl[i < N - 1 ? i + 1 : N - 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      nx[i] = -dy / l; ny[i] = dx / l;
      const u = us[i];
      wd[i] = s.w * 0.5 * (s.td + (1 - s.td) * Math.sqrt(Math.min(1, u / 0.2))) * (1 - s.tip * sstep(0.42, 1.0, u)) * (1 + 0.07 * Math.sin(u * 8.5 + s.ph));
    }
    let iE = N - 1; while (iE > 1 && us[iE] > s.bodyEnd) iE--;
    const body = new Path2D();
    body.moveTo(cl[0][0] + nx[0] * wd[0], cl[0][1] + ny[0] * wd[0]);
    for (let i = 1; i <= iE; i++) body.lineTo(cl[i][0] + nx[i] * wd[i], cl[i][1] + ny[i] * wd[i]);
    const e = cl[Math.min(N - 1, iE + 1)]; body.lineTo(e[0], e[1]);
    for (let i = iE; i >= 0; i--) body.lineTo(cl[i][0] - nx[i] * wd[i], cl[i][1] - ny[i] * wd[i]);
    const tx = ny[0], ty = -nx[0];                       // tangent at the start
    body.quadraticCurveTo(cl[0][0] - tx * wd[0] * 1.1, cl[0][1] - ty * wd[0] * 1.1, cl[0][0] + nx[0] * wd[0], cl[0][1] + ny[0] * wd[0]);
    body.closePath();
    const b0 = new Path2D(), b1 = new Path2D();
    for (const b of s.br) {
      const P = b.grp ? b1 : b0; let st = false;
      for (let i = 0; i < N; i++) {
        const u = us[i]; if (u < b.s) continue; if (u > b.e) break;
        const o = b.o * wd[i], x = cl[i][0] + nx[i] * o, y = cl[i][1] + ny[i] * o;
        if (!st) { P.moveTo(x, y); st = true; } else P.lineTo(x, y);
      }
    }
    const inner = new Path2D();
    inner.moveTo(cl[0][0] + nx[0] * wd[0] * 0.45, cl[0][1] + ny[0] * wd[0] * 0.45);
    for (let i = 1; i <= iE; i++) inner.lineTo(cl[i][0] + nx[i] * wd[i] * 0.45, cl[i][1] + ny[i] * wd[i] * 0.45);
    for (let i = iE; i >= 0; i--) inner.lineTo(cl[i][0] - nx[i] * wd[i] * 0.45, cl[i][1] - ny[i] * wd[i] * 0.45);
    inner.closePath();
    const ed = new Path2D();
    for (const sg of [0.8, -0.8]) {
      ed.moveTo(cl[0][0] + nx[0] * wd[0] * sg, cl[0][1] + ny[0] * wd[0] * sg);
      for (let i = 1; i <= iE; i++) ed.lineTo(cl[i][0] + nx[i] * wd[i] * sg, cl[i][1] + ny[i] * wd[i] * sg);
    }
    return { body, inner, b0, b1, ed, x0: cl[0][0], y0: cl[0][1], x1: cl[iE][0], y1: cl[iE][1] };
  }

  // paint one stroke into pigment + thickness. am = alpha multiplier; ghost = body only (residue)
  function paint(ctrl, s, am = 1, ghost = false, hOff = 0) {
    const p = paths(ctrl, s), a = s.a * am, h = s.h + hOff;
    if (s.fade > 0.02 && !ghost) {   // the body thins out along the stroke: the tail melts into the wet paint beneath
      const gA = GP.createLinearGradient(p.x0, p.y0, p.x1, p.y1), gB = GT.createLinearGradient(p.x0, p.y0, p.x1, p.y1);
      gA.addColorStop(0, rgba(s.col, a)); gA.addColorStop(0.55, rgba(s.col, a * (1 - s.fade * 0.35))); gA.addColorStop(1, rgba(s.col, a * (1 - s.fade)));
      gB.addColorStop(0, thk(h + 10, s.gl, a)); gB.addColorStop(0.55, thk(h, s.gl, a * (1 - s.fade * 0.35))); gB.addColorStop(1, thk(h - 14, s.gl, a * (1 - s.fade)));
      GP.fillStyle = gA; GT.fillStyle = gB;
    } else { GP.fillStyle = rgba(s.col, a); GT.fillStyle = thk(h, s.gl, a); }
    GP.fill(p.body); GT.fill(p.body);
    if (ghost) return;
    const w = s.w;
    GP.lineWidth = w * s.bw0; GP.strokeStyle = rgba(s.cL, a * 0.3); GP.stroke(p.b0);
    GP.lineWidth = w * s.bw1; GP.strokeStyle = rgba(s.cD, a * 0.34); GP.stroke(p.b1);
    GT.fillStyle = thk(h + 16, s.gl, a * 0.55); GT.fill(p.inner);
    GT.lineWidth = w * s.bw0; GT.strokeStyle = thk(h - 26, s.gl, a * 0.5); GT.stroke(p.b0);
    GT.lineWidth = w * s.bw1; GT.strokeStyle = thk(h + 20, s.gl, a * 0.4); GT.stroke(p.b1);
  }
  function setupCtx(c) { c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; }

  // ------------------------------------------------------------------ geometry helpers
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let u = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
    const x = ax + dx * u - px, y = ay + dy * u - py; return Math.sqrt(x * x + y * y);
  }
  function distPoly(x, y, poly) { let d = 1e9; for (let i = 0, n = poly.length; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; const e = segDist(x, y, a[0], a[1], b[0], b[1]); if (e < d) d = e; } return d; }
  // mean value coordinates of (x,y) w.r.t. a polygon (Floater 2003); reproduces affine maps exactly
  function mvc(poly, x, y) {
    const n = poly.length, w = new Float32Array(n), sx = new Float64Array(n), sy = new Float64Array(n), r = new Float64Array(n), th = new Float64Array(n);
    for (let i = 0; i < n; i++) { sx[i] = poly[i][0] - x; sy[i] = poly[i][1] - y; r[i] = Math.hypot(sx[i], sy[i]); if (r[i] < 1e-5) { w[i] = 1; return w; } }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, cr = sx[i] * sy[j] - sy[i] * sx[j], dt = sx[i] * sx[j] + sy[i] * sy[j], den = r[i] * r[j] + dt; th[i] = Math.abs(den) < 1e-9 ? 0 : cr / den; }
    let sum = 0; for (let i = 0; i < n; i++) { const v = (th[(i - 1 + n) % n] + th[i]) / r[i]; w[i] = v; sum += v; }
    if (!isFinite(sum) || Math.abs(sum) < 1e-12) { w.fill(0); let bi = 0; for (let i = 1; i < n; i++) if (r[i] < r[bi]) bi = i; w[bi] = 1; return w; }
    for (let i = 0; i < n; i++) w[i] /= sum;
    return w;
  }
  // orientation field that follows a polygon's contour (doubled-angle average of nearby edges)
  function edgeField(poly) {
    const segs = [];
    for (let i = 0, n = poly.length; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue; const an = Math.atan2(dy, dx); segs.push([a[0], a[1], b[0], b[1], Math.cos(2 * an) * l, Math.sin(2 * an) * l]); }
    return (x, y) => { let cx = 0, cy = 0; for (const s of segs) { const d = segDist(x, y, s[0], s[1], s[2], s[3]), w = 1 / (d * d * d + 8); cx += w * s[4]; cy += w * s[5]; } return Math.atan2(cy, cx) / 2; };
  }
  // streamline through a seed, centred on it (Hertzmann-style curved stroke)
  function trace(x, y, len, K, theta, keep, rnd) {
    const st = len / (K - 1), half = (K - 1) / 2;
    const walk = (back, nS) => {
      const out = []; let px = x, py = y, pa = theta(x, y) + (back ? Math.PI : 0);
      for (let k = 0; k < nS; k++) {
        let a = theta(px, py); if (Math.cos(a - pa) < 0) a += Math.PI;
        const qx = px + Math.cos(a) * st, qy = py + Math.sin(a) * st;
        if (keep && !keep(qx, qy)) break;
        px = qx; py = qy; pa = a; out.push([px, py]);
      }
      return out;
    };
    const f = walk(false, Math.ceil(half)), b = walk(true, Math.floor(half));
    let pts = b.reverse().concat([[x, y]], f);
    if (pts.length < 2) { const a = theta(x, y), d = st * 0.45; pts = [[x - Math.cos(a) * d, y - Math.sin(a) * d], [x + Math.cos(a) * d, y + Math.sin(a) * d]]; }
    if (rnd() < 0.5) pts.reverse();
    return pts;
  }
  function seeds(bb, sp, rnd, test) {
    const out = [];
    for (let y = bb[1] + sp * 0.5 * rnd(); y < bb[3]; y += sp * 0.87)
      for (let x = bb[0] + sp * rnd() * 0.5; x < bb[2]; x += sp) {
        const px = x + (rnd() - 0.5) * sp * 0.9, py = y + (rnd() - 0.5) * sp * 0.9;
        if (!test || test(px, py)) out.push([px, py]);
      }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  // inward-normal sign of a polygon (y-down)
  function inwardSign(poly) {
    let v = 0; for (let i = 0, n = poly.length; i < n; i += Math.max(1, (n / 24) | 0)) {
      const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n], p = poly[i]; const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      v += L.inside([p[0] - ty / l * 1.5, p[1] + tx / l * 1.5], poly) ? 1 : -1;
    }
    return v >= 0 ? 1 : -1;
  }
  // sky colour at height y (world): the light that rims the figure
  const SKYSTOPS = [[0, hex('skyTop')], [0.38, hex('skyMid')], [0.66, hex('skyLow')], [0.86, hex('skyGlow')], [1, hex('horizon')]];
  function skyCol(y) { const u = clamp(y / 800); for (let i = 1; i < SKYSTOPS.length; i++) if (u <= SKYSTOPS[i][0]) return mixc(SKYSTOPS[i - 1][1], SKYSTOPS[i][1], (u - SKYSTOPS[i - 1][0]) / (SKYSTOPS[i][0] - SKYSTOPS[i - 1][0])); return SKYSTOPS[4][1]; }

  // ------------------------------------------------------------------ anchors
  let PARTS = null, PARTS_P = null;
  function partMap(F) { const m = {}; for (const p of F.woman.parts) m[p.id] = p; return m; }
  function resolve(s, F, pm) {
    const a = s.anc;
    switch (a.k) {
      case 'w': return a.pts;
      case 'mvc': {
        const poly = pm[a.part].poly, out = [];
        for (const w of a.W) { let x = 0, y = 0; for (let i = 0; i < w.length; i++) { const wi = w[i]; if (wi !== 0) { x += wi * poly[i][0]; y += wi * poly[i][1]; } } out.push([x, y]); }
        return out;
      }
      case 'edge': {
        const poly = pm[a.part].poly, n = poly.length, out = [];
        for (const i of a.idx) { const p = poly[i], q0 = poly[(i - 1 + n) % n], q1 = poly[(i + 1) % n]; let tx = q1[0] - q0[0], ty = q1[1] - q0[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; out.push([p[0] - ty * a.sg * a.ins, p[1] + tx * a.sg * a.ins]); }
        return out;
      }
      case 'blob': {
        const b = pm.hair.blobs[a.i], rot = F.woman.head.rot, out = [];
        for (let k = 0; k < a.K; k++) { const an = lerp(a.a0, a.a1, k / (a.K - 1)) + rot, rr = b.r * a.rf * (1 + a.sp * k / (a.K - 1)); out.push([b.x + Math.cos(an) * rr, b.y + Math.sin(an) * rr]); }
        return out;
      }
      case 'grid': return a.uv.map(([u, v]) => gridAt(F.laundry.cloths[a.c].grid, u, v));
      case 'leaf': {
        const lf = F.plant.leaves[a.i], b = lf.vein[0], t = lf.vein[1], dx = t[0] - b[0], dy = t[1] - b[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        return a.uv.map(([u, v]) => { const wv = v * a.hw * Math.sin(Math.PI * clamp(u, 0, 1)) ; return [b[0] + dx * u + nx * wv, b[1] + dy * u + ny * wv]; });
      }
      case 'wisp': {
        const p = F.steam[a.i].pts, n = p.length - 1, out = [];
        for (let k = 0; k < a.K; k++) {
          const u = lerp(a.u0, a.u1, k / (a.K - 1)) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i;
          const x = lerp(p[i][0], p[i + 1][0], f), y = lerp(p[i][1], p[i + 1][1], f);
          const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy) || 1;
          out.push([x - dy / l * a.off, y + dx / l * a.off]);
        }
        return out;
      }
      case 'fn': return a.fn(F, pm);
    }
  }
  function plen(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
  function gridAt(gr, u, v) {
    const rows = gr.length - 1, cols = gr[0].length - 1;
    const x = clamp(u) * cols, y = clamp(v) * rows, i = Math.min(cols - 1, Math.floor(x)), j = Math.min(rows - 1, Math.floor(y)), fx = x - i, fy = y - j;
    const a = gr[j][i], b = gr[j][i + 1], c = gr[j + 1][i], d = gr[j + 1][i + 1];
    return [lerp(lerp(a[0], b[0], fx), lerp(c[0], d[0], fx), fy), lerp(lerp(a[1], b[1], fx), lerp(c[1], d[1], fx), fy)];
  }

  // live stroke with drift, smear (tail drags along the motion) and residue
  const DT = 2 / 24;
  function liveCtrl(s, F, pm, Fp, pmp, t, drift) {
    let c0 = resolve(s, F, pm);
    if (Fp && s.sm > 0) {
      const c1 = resolve(s, Fp, pmp), K = c0.length;
      let mx = 0, my = 0; for (let k = 0; k < K; k++) { mx += c0[k][0] - c1[k][0]; my += c0[k][1] - c1[k][1]; }
      mx /= K; my /= K; const sp = Math.hypot(mx, my);
      if (sp > 0.25) {
        const ux = mx / sp, uy = my / sp; let cx = 0, cy = 0; for (const p of c0) { cx += p[0]; cy += p[1]; } cx /= K; cy /= K;
        const pr = c0.map(p => (p[0] - cx) * ux + (p[1] - cy) * uy); let pm2 = 1e-6; for (const v of pr) pm2 = Math.max(pm2, Math.abs(v));
        const SM = 1.15 * s.sm;
        c0 = c0.map((p, k) => { const sg = SM * clamp(0.5 - 0.5 * pr[k] / pm2); return [p[0] + (c1[k][0] - p[0]) * sg, p[1] + (c1[k][1] - p[1]) * sg]; });
        s._sp = sp;
      } else s._sp = sp;
    }
    if (drift) {
      const dx = (L.vnoise(t * 0.42 + s.dr, 0.5, 31) - 0.5) * 2 * drift, dy = (L.vnoise(t * 0.42 + s.dr, 9.5, 31) - 0.5) * 2 * drift;
      c0 = c0.map(p => [p[0] + dx, p[1] + dy]);
    }
    return c0;
  }

  // ------------------------------------------------------------------ the painted reference (layout colours)
  function drawRef(c, cam, level) {   // level 0: sky, 1: + far city, 2: + mid city (no windows), 3: everything static
    S.applyCam(c, cam);
    const F = S.at(0);
    const gr = c.createLinearGradient(0, 0, 0, 800);
    gr.addColorStop(0, PAL.skyTop); gr.addColorStop(0.36, PAL.skyMid); gr.addColorStop(0.64, PAL.skyLow); gr.addColorStop(0.85, PAL.skyGlow); gr.addColorStop(1, PAL.horizon);
    c.fillStyle = gr; c.fillRect(-1000, -1000, 4000, 3000);
    // the sun has just gone behind the city: a warm bloom low in the sky, right of centre
    const rg = c.createRadialGradient(1210, 830, 10, 1210, 830, 760);
    rg.addColorStop(0, 'rgba(255,230,168,0.7)'); rg.addColorStop(0.4, 'rgba(255,176,120,0.3)'); rg.addColorStop(1, 'rgba(255,150,120,0)');
    c.fillStyle = rg; c.fillRect(-1000, -1000, 4000, 3000);
    if (level === 0) return;
    // far city: violet, lifted by haze toward the horizon; each block a slightly different hue
    const far = F.city.layers[0].blocks;
    for (const b of far) {
      const fg = c.createLinearGradient(0, b.top - 100, 0, 780);
      const base = mixc(hex('cityFar'), b.r < 0.5 ? [150, 96, 140] : [112, 86, 140], 0.25);
      fg.addColorStop(0, rgba(mulc(base, 0.95), 1)); fg.addColorStop(0.7, rgba(mixc(base, hex('skyLow'), 0.22), 1)); fg.addColorStop(1, rgba(mixc(base, hex('skyGlow'), 0.38), 1));
      L.fillPoly(c, b.poly, fg);
    }
    if (level === 1) return;
    const mid = F.city.layers[1].blocks, cm = hex('cityMid');
    for (const b of mid) {
      const fg = c.createLinearGradient(0, b.top, 0, 790);
      const base = mixc(cm, b.r < 0.5 ? [70, 44, 86] : [52, 42, 84], 0.35);
      fg.addColorStop(0, rgba(mulc(base, 1.08), 1)); fg.addColorStop(1, rgba(mixc(base, hex('cityNear'), 0.6), 1));
      L.fillPoly(c, b.poly, fg);
      if (b.antenna) { c.strokeStyle = rgba(base, 1); c.lineWidth = 3; c.beginPath(); L.trace(c, b.antenna, false); c.stroke(); }
    }
    const T = F.tower;
    if (T) { L.fillPoly(c, T.tank, PAL.cityMid); L.fillPoly(c, T.roof, PAL.cityMid); c.strokeStyle = PAL.cityMid; c.lineWidth = 5; for (const l of T.legs) { c.beginPath(); L.trace(c, l, false); c.stroke(); } }
    if (level === 2) return;
    for (const w of F.wins) { c.fillStyle = (w.on > 0 && !w.hero) ? PAL.windowOn : PAL.windowOff; c.fillRect(w.x, w.y, w.w, w.h); }
    const Ld = F.laundry;
    L.fillPoly(c, [[1150, 700], [1960, 690], [1960, 800], [1150, 800]], PAL.roofR);
    L.fillPoly(c, Ld.chimney, PAL.chimney); L.fillPoly(c, Ld.chimneyCap, '#4a3858');
    // ledge: wall in shadow, darkening toward the bottom of frame
    const Le = F.ledge;
    L.fillPoly(c, Le.wall, '#6e5458');
    for (const b of Le.bricks) { c.fillStyle = b.v < 0.3 ? PAL.brickDark : b.v > 0.8 ? '#86534c' : PAL.brick; c.fillRect(b.x, b.y, b.w, b.h); }
    const wg = c.createLinearGradient(0, 828, 0, 1080); wg.addColorStop(0, 'rgba(30,18,40,0.3)'); wg.addColorStop(0.5, 'rgba(28,16,38,0.5)'); wg.addColorStop(1, 'rgba(22,12,30,0.78)');
    c.fillStyle = wg; c.fillRect(-100, 828, 2200, 300);
    L.fillPoly(c, Le.cap, PAL.ledgeFace); L.fillPoly(c, Le.top, PAL.ledgeTop);
  }

  // a window scraped through the paint with a palette-knife corner: a slightly irregular quad, thin where lit
  function winMark(cp, ct, w, c, h, a, seed, Z) {
    const r = L.rng(seed), j = () => (r() - 0.5) * 1.6;
    const q = [[w.x + j(), w.y + j()], [w.x + w.w + j(), w.y + j()], [w.x + w.w + j(), w.y + w.h + j()], [w.x + j(), w.y + w.h + j()]];
    cp.fillStyle = rgba(c, a); cp.beginPath(); L.trace(cp, q, true); cp.fill();
    ct.fillStyle = thk(h, 60, a); ct.beginPath(); L.trace(ct, q, true); ct.fill();
    if (h < 100) {   // the hot core, thinner still, and a knife ridge along one side
      const cx = w.x + w.w * (0.35 + r() * 0.3), cy = w.y + w.h * 0.45;
      cp.fillStyle = rgba(mixc(c, [255, 250, 230], 0.5), a * 0.8); cp.beginPath(); cp.ellipse(cx, cy, w.w * 0.28, w.h * 0.3, 0, 0, 7); cp.fill();
      ct.fillStyle = thk(h - 26, 60, a * 0.8); ct.beginPath(); ct.ellipse(cx, cy, w.w * 0.28, w.h * 0.3, 0, 0, 7); ct.fill();
      ct.fillStyle = thk(170, 160, 0.7); ct.fillRect(w.x + w.w - 2, w.y, 2.2, w.h);
    }
  }
  // ------------------------------------------------------------------ static background (cached per mode)
  function buildBG(M) {
    const cam = M.cam, Z = cam.zoom, F = S.at(0);
    const vx0 = cam.cx - 960 / Z - 30, vx1 = cam.cx + 960 / Z + 30, vy0 = cam.cy - 540 / Z - 30, vy1 = cam.cy + 540 / Z + 30;
    const vis = bb => !(bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1);
    const [rsC, rs] = mkc(), [rfC, rf] = mkc(), [raC, ra] = mkc(), [rmC, rm] = mkc();
    drawRef(rs, cam, 0); drawRef(ra, cam, 1); drawRef(rm, cam, 2); drawRef(rf, cam, 3);
    const dSky = rs.getImageData(0, 0, W, H).data, dFull = rf.getImageData(0, 0, W, H).data, dFar = ra.getImageData(0, 0, W, H).data, dMid = rm.getImageData(0, 0, W, H).data;
    const [rbC, rb] = mkc(); rb.filter = `blur(${(16 * Z).toFixed(0)}px)`; rb.drawImage(rfC, 0, 0); const dBlur = rb.getImageData(0, 0, W, H).data;
    const toS = (x, y) => [(x - cam.cx) * Z + 960, (y - cam.cy) * Z + 540];
    const samp = (d, x, y) => { let [sx, sy] = toS(x, y); sx = clamp(Math.round(sx), 0, W - 1); sy = clamp(Math.round(sy), 0, H - 1); const i = (sy * W + sx) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const covered = (x, y) => { const a = samp(dSky, x, y), b = samp(dFull, x, y); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 18; };

    const [bpC, bp] = mkc(), [btC, bt] = mkc();
    setupCtx(bp); setupCtx(bt);
    // underpainting: the layout, softened, laid in thin
    bp.drawImage(rfC, 0, 0); bp.filter = `blur(${(6 * Math.sqrt(Z)).toFixed(1)}px)`; bp.drawImage(rfC, 0, 0); bp.filter = 'none';
    bt.fillStyle = 'rgb(118,100,0)'; bt.fillRect(0, 0, W, H);
    GP = bp; GT = bt; S.applyCam(bp, cam); S.applyCam(bt, cam);
    const st = (pts, s) => paint(pts, s);
    const zw = v => v / Z;

    // --- sky: long horizontal sweeps arcing gently over the glow, wet-into-wet in three sizes
    const skyTh = (x, y) => { const dx = x - 1180, dy = y - 1350; const gx = dx / (2300 * 2300), gy = dy / (950 * 950); return Math.atan2(-gx, gy) + (L.fbm(x / 340, y / 210, 5, 2) - 0.5) * 0.22; };
    const rS = L.rng('sky');
    const skyLv = [
      { w: 64, len: [260, 460], a: 0.9, d: 0.75 },
      { w: 34, len: [120, 240], a: 0.72, d: 1.1 },
      { w: 16, len: [50, 110], a: 0.6, d: 1.6, ymin: 440 },
    ];
    for (const lv of skyLv) {
      const w = zw(lv.w), sp = Math.sqrt(w * zw((lv.len[0] + lv.len[1]) / 2) * lv.d);
      for (const [x, y] of seeds([vx0, Math.max(vy0, lv.ymin || -50), vx1, Math.min(vy1, 800)], sp, rS, (x, y) => !covered(x, y) || rS() < 0.12)) {
        const pts = trace(x, y, zw(lv.len[0] + rS() * (lv.len[1] - lv.len[0])), 4, skyTh, (px, py) => py < 812, rS);
        let c = jit(samp(dSky, x, y), rS, 0.018, 0.9);
        const lum = (c[0] + c[1] + c[2]) / 765;
        st(pts, mkStroke(rS, w, c, { a: lv.a, h: 132 - lum * 26, gl: 70, tip: 0.6 + rS() * 0.35, fade: 0.25 + rS() * 0.3, td: 0.2 + rS() * 0.2 }));
      }
    }
    // the first star is scraped (live); here just a thin spot in the film so it glows
    // --- far city: vertical strokes, cut-in edges
    const rC = L.rng('city');
    const blockPaint = (b, wBig, wSmall, darkEdge, far) => {
      const dRef = far ? dFar : dMid, cRef = far ? raC : rmC;
      const poly = b.poly, bb = L.bbox(poly); if (!vis(bb)) return;
      // base coat: the layout colour inside the block
      const jp = L.jitter(L.resample(poly, zw(6), true), zw(1.6), (b.x * 7) | 0, 0.08 * Z);
      bp.save(); bp.beginPath(); L.trace(bp, jp, true); bp.clip(); bp.setTransform(1, 0, 0, 1, 0, 0); bp.drawImage(cRef, 0, 0); bp.restore();
      bt.save(); bt.beginPath(); L.trace(bt, jp, true); bt.fillStyle = 'rgb(134,100,0)'; bt.fill(); bt.restore();
      const body = b.kind === 'spire' ? poly.filter(q => q[1] >= b.top - 0.5) : poly;
      const inner = (x, y, m) => L.inside([x, y], body) && distPoly(x, y, body) > m;
      const bcol = samp(dRef, b.x + b.w / 2, Math.min(778, b.top + 40));
      const th = (x, y) => Math.PI / 2 + (L.vnoise(x / 60, y / 90, 3) - 0.5) * 0.16;
      for (const [wv, l0, l1, d, a] of [[wBig, 60, 150, 0.8, 0.9], [wSmall, 26, 60, 1.3, 0.75]]) {
        const w = zw(wv), sp = Math.sqrt(w * zw((l0 + l1) / 2) * d);
        const keep = (x, y) => inner(x, y, w * 0.32);
        for (const [x, y] of seeds(bb, sp, rC, (x, y) => inner(x, y, w * 0.4) && y >= vy0 && y <= vy1)) {
          const pts = trace(x, y, zw(l0 + rC() * (l1 - l0)), 3, th, keep, rC);
          st(pts, mkStroke(rC, w, jit(samp(dRef, x, y), rC, 0.035), { a, h: 132, gl: 90 }));
        }
      }
      // cut-in edges: roof line and sides, painted along the edge
      if (b.kind === 'spire') {   // the spire: one loaded stroke pulled up to a point
        const m = b.x + b.w / 2, sc = mixc(bcol, skyCol(b.top - 40), 0.12);
        st([[m, b.top + zw(14)], [m + zw(0.5), b.top - 50], [m, b.top - 93]], mkStroke(rC, zw(13), sc, { a: 0.97, h: 134, tip: 0.95, bodyEnd: 0.96, fade: 0.05, td: 0.9 }));
        st([[m - zw(2), b.top - 20], [m - zw(1.5), b.top - 70]], mkStroke(rC, zw(2.5), mixc(sc, skyCol(b.top), 0.5), { a: 0.7, h: 96, tip: 0.8, fade: 0.2 }));
      }
      const n = poly.length;
      for (let i = 0; i < n - 1; i++) {
        const a = poly[i], c2 = poly[i + 1]; if (a[1] >= 760 && c2[1] >= 760) continue;
        if (b.kind === 'spire' && Math.min(a[1], c2[1]) < b.top - 1) continue;
        const el = Math.hypot(c2[0] - a[0], c2[1] - a[1]); const pieces = Math.max(1, Math.ceil(el / zw(110)));
        const tx = (c2[0] - a[0]) / el, ty = (c2[1] - a[1]) / el; const sg = inwardSign(poly); const nx = -ty * sg, ny = tx * sg;
        const we = zw(wSmall * 0.75);
        for (let k = 0; k < pieces; k++) {
          const u0 = k / pieces - 0.03, u1 = (k + 1) / pieces + 0.03;
          const p0 = [a[0] + (c2[0] - a[0]) * u0 + nx * we * 0.45, a[1] + (c2[1] - a[1]) * u0 + ny * we * 0.45], p1 = [a[0] + (c2[0] - a[0]) * u1 + nx * we * 0.45, a[1] + (c2[1] - a[1]) * u1 + ny * we * 0.45];
          const m = [(p0[0] + p1[0]) / 2 + nx * we, (p0[1] + p1[1]) / 2 + ny * we];
          let c = L.inside(m, body) ? samp(dRef, m[0], m[1]) : bcol; if (darkEdge) c = mulc(c, 0.92);
          st(rC() < 0.5 ? [p0, p1] : [p1, p0], mkStroke(rC, we, jit(c, rC, 0.03), { a: 0.95, h: 136, tip: 0.3, bodyEnd: 0.92, fade: 0.15, td: 0.7 }));
        }
      }
    };
    for (const b of F.city.layers[0].blocks) blockPaint(b, 26, 13, false, true);
    for (const b of F.city.layers[1].blocks) {
      blockPaint(b, 22, 11, false);
      if (b.antenna && vis(L.bbox(b.antenna))) st(b.antenna.map(p => p.slice()), mkStroke(rC, zw(3.4), hex('cityMid'), { a: 1, h: 150, tip: 0.85, bodyEnd: 0.95 }));
    }
    const T = F.tower;
    if (T && vis(L.bbox(T.roof.concat(T.tank)))) {
      const tc = mulc(hex('cityMid'), 1.02);
      for (const l of T.legs) st(l, mkStroke(rC, zw(5), tc, { a: 1, h: 150, tip: 0.4 }));
      const tb = L.bbox(T.tank);
      for (let x = tb[0] + zw(4); x < tb[2]; x += zw(7)) st([[x, tb[1] + zw(1)], [x + zw(rC() * 2 - 1), tb[3]]], mkStroke(rC, zw(9), jit(tc, rC, 0.06), { a: 0.95, h: 140, tip: 0.3 }));
      st([[tb[0] - zw(2), tb[3] - zw(10)], [tb[2] + zw(2), tb[3] - zw(10)]], mkStroke(rC, zw(4), mulc(tc, 0.8), { a: 0.9, h: 150 }));
      const R = T.roof;
      for (let k = 0; k < 4; k++) { const u = k / 4; st([[lerp(R[0][0], R[1][0], u) + zw(2), lerp(R[0][1], R[1][1], u) + zw(3)], [lerp(R[2][0], R[1][0], u) - zw(2), lerp(R[2][1], R[1][1], u) + zw(3)]], mkStroke(rC, zw(9), jit(tc, rC, 0.05), { a: 0.95, h: 140 })); }
      st([R[0], R[1]], mkStroke(rC, zw(5), mixc(tc, skyCol(R[1][1] + 60), 0.35), { a: 0.9, h: 96 }));
      st([R[1], R[2]], mkStroke(rC, zw(5), mixc(tc, skyCol(R[1][1] + 60), 0.25), { a: 0.9, h: 100 }));
    }
    // --- windows: dabs; lit ones are scraped thin, so the lightbox burns through
    const rW = L.rng('wins');
    for (const w of F.wins) {
      const r1 = rW(), r2 = rW(), r3 = rW();
      if (w.hero) continue; if (!vis([w.x, w.y, w.x + w.w, w.y + w.h])) continue;
      const lit = w.on > 0;
      const c = lit ? mixc(hex('windowOn'), r1 < 0.2 ? [255, 238, 205] : r1 < 0.32 ? [255, 168, 92] : hex('windowOn'), 0.6) : jit(hex('windowOff'), rW, 0.07);
      winMark(bp, bt, w, c, lit ? 56 : 126, lit ? 1 : 0.55, (w.x * 13 + w.y) | 0, Z);
    }
    // --- neighbour roof, chimney, pole, line
    const Ld = F.laundry, rR = L.rng('roof');
    const roof = [[1150, 700], [1960, 690], [1960, 800], [1150, 800]];
    if (vis(L.bbox(roof))) {
      bp.save(); bp.beginPath(); L.trace(bp, roof, true); bp.clip(); bp.setTransform(1, 0, 0, 1, 0, 0); bp.drawImage(rfC, 0, 0); bp.restore();
      for (const [x, y] of seeds([1150, 694, 1960, 800], Math.sqrt(zw(16) * zw(120) * 0.5), rR, (x, y) => L.inside([x, y], roof)))
        st(trace(x, y, zw(80 + rR() * 120), 3, () => -0.012 + (rR() - 0.5) * 0.04, (px, py) => px > 1146, rR), mkStroke(rR, zw(16), jit(hex('roofR'), rR, 0.08), { a: 0.95, h: 138 }));
      st([[1150, 698], [1960, 688]], mkStroke(rR, zw(5), mixc(hex('roofR'), skyCol(700), 0.3), { a: 0.85, h: 100 }));
      const ch = Ld.chimney;
      bp.save(); bp.beginPath(); L.trace(bp, ch, true); bp.clip(); bp.setTransform(1, 0, 0, 1, 0, 0); bp.drawImage(rfC, 0, 0); bp.restore();
      for (let x = 1744; x < 1806; x += zw(9)) st([[x, 538], [x + rR() * 3 - 1.5, 700]], mkStroke(rR, zw(11), jit(hex('chimney'), rR, 0.07), { a: 0.95, h: 136 }));
      st([[1742, 540], [1742, 700]], mkStroke(rR, zw(5), mixc(hex('chimney'), skyCol(640), 0.35), { a: 0.9, h: 96 }));
      st([[1730, 529], [1818, 529]], mkStroke(rR, zw(14), hex('#4a3858'), { a: 0.95, h: 136, tip: 0.2 }));
      st([[1730, 523], [1818, 523]], mkStroke(rR, zw(4), mixc(hex('#4a3858'), skyCol(560), 0.45), { a: 0.9, h: 90, tip: 0.3 }));
      st([[1252, 704], [1250, 628], [1252, 552]], mkStroke(rR, zw(8), hex('pole'), { a: 1, h: 150, tip: 0.3 }));
      st([[1248, 700], [1248, 556]], mkStroke(rR, zw(2.5), mixc(hex('pole'), skyCol(660), 0.5), { a: 0.8, h: 100, tip: 0.5 }));
      const ln = Ld.line, lc = [0, 4, 8, 12, 16, 20, 24].map(i => ln[i]);
      st(lc, mkStroke(rR, zw(2.6), hex('line'), { a: 0.95, h: 150, tip: 0.2, bodyEnd: 0.98 }));
      for (const p of Ld.pins) st([[p[0], p[1] - 3], [p[0], p[1] + 9]], mkStroke(rR, zw(5), [214, 190, 160], { a: 1, h: 100, tip: 0.2 }));
    }
    // --- ledge: wall in shadow, bricks suggested by horizontal strokes, cap and top
    const Le = F.ledge, rL = L.rng('ledge');
    if (vy1 > 778) {
      const wallBB = [vx0, 828, vx1, 1090];
      for (const [x, y] of seeds(wallBB, Math.sqrt(zw(44) * zw(320) * 0.8), rL, null))
        st(trace(x, y, zw(300 + rL() * 300), 3, () => (rL() - 0.5) * 0.02, null, rL), mkStroke(rL, zw(40), jit(samp(dBlur, x, y), rL, 0.025), { a: 0.8, h: 132, fade: 0.45, td: 0.25 }));
      for (const b of Le.bricks) {
        if (!vis([b.x, b.y, b.x + b.w, b.y + b.h])) continue;
        const cy = b.y + b.h / 2, c = jit(mixc(samp(dFull, b.x + b.w / 2, cy), samp(dBlur, b.x + b.w / 2, cy), 0.45), rL, 0.04);
        const row = Math.round((b.y - 839) / 38), keepP = [1, 0.9, 0.7, 0.45, 0.3, 0.2, 0.15][row] ?? 0.1;
        if (rL() > keepP) continue;
        const sh = (rL() - 0.5) * 3;
        st([[b.x + 4, cy + sh], [b.x + b.w * 0.5, cy + sh * 0.5 + (rL() - 0.5) * 2], [b.x + b.w - 3, cy - sh * 0.4]], mkStroke(rL, zw(Math.min(30, b.h * 0.9 * Z)), c, { a: 0.9 * keepP + 0.1, h: 136, tip: 0.2, bodyEnd: 0.94, fade: 0.12, td: 0.85 }));
        if (rL() < 0.5) st([[b.x + 6, cy - b.h * 0.22], [b.x + b.w * (0.4 + rL() * 0.5), cy - b.h * 0.25]], mkStroke(rL, zw(7), mixc(c, [210, 150, 140], 0.14), { a: 0.6, h: 112 }));
      }
      // mortar lines: a palette knife dragged through the wet paint
      for (let row = 0; row <= 4; row++) {
        const y = 835 + row * 38;
        for (let x = vx0 - 40; x < vx1; x += zw(180 + rL() * 160)) if (rL() < 0.75 - row * 0.12) st([[x, y + (rL() - 0.5) * 2], [x + zw(120 + rL() * 160), y + (rL() - 0.5) * 2]], mkStroke(rL, zw(3), mixc(samp(dBlur, x + 60, y), [150, 120, 125], 0.3), { a: 0.4 - row * 0.06, h: 108, tip: 0.6 }));
      }
      // cap (front face) and top
      for (let x = vx0 - 60; x < vx1; x += zw(150)) {
        st([[x, 810 + (rL() - 0.5) * 4], [x + zw(230 + rL() * 80), 810 + (rL() - 0.5) * 4]], mkStroke(rL, zw(34), jit(mulc(hex('ledgeFace'), 0.86), rL, 0.022), { a: 0.9, h: 132, tip: 0.3, fade: 0.3 }));
        st([[x + zw(40), 785], [x + zw(260 + rL() * 60), 785 + (rL() - 0.5) * 2]], mkStroke(rL, zw(15), jit(hex('ledgeTop'), rL, 0.025), { a: 0.9, h: 126, tip: 0.3, fade: 0.3 }));
      }
      for (let x = vx0 - 60; x < vx1; x += zw(110)) {
        st([[x, 779.5], [x + zw(150), 779.5 + (rL() - 0.5) * 1.5]], mkStroke(rL, zw(4), mixc(hex('ledgeTop'), skyCol(760), 0.45), { a: 0.85, h: 86, tip: 0.6 }));
        st([[x, 826], [x + zw(140), 826 + (rL() - 0.5) * 2]], mkStroke(rL, zw(5), [70, 48, 60], { a: 0.7, h: 150, tip: 0.5 }));
      }
    }
    GP = PG; GT = TG;
    // wet-into-wet: the colours of the cached glass soften into each other; the relief (thickness) keeps every stroke
    const [wbC, wb] = mkc(); wb.filter = `blur(${(1.3).toFixed(1)}px)`; wb.drawImage(bpC, 0, 0); wb.filter = 'none';
    bp.setTransform(1, 0, 0, 1, 0, 0); bp.globalAlpha = 0.7; bp.drawImage(wbC, 0, 0); bp.globalAlpha = 1;
    M.bgP = bpC; M.bgT = btC; M.refFull = rfC;
    M.skyClip = (() => {   // clip path for live glazes: the sky above the skyline
      const p = new Path2D(); const top = new Float32Array(1922).fill(812);
      for (const lr of F.city.layers) for (const b of lr.blocks) for (let x = Math.max(0, Math.floor(b.x)); x <= Math.min(1921, Math.ceil(b.x + b.w)); x++) top[x] = Math.min(top[x], b.top - 4);
      if (F.tower) { const tb = L.bbox(F.tower.roof.concat(F.tower.tank)); for (let x = Math.floor(tb[0]); x <= tb[2]; x++) top[x] = Math.min(top[x], tb[1] - 4); }
      p.moveTo(-10, -400); p.lineTo(1930, -400); for (let x = 1921; x >= 0; x -= 2) p.lineTo(x, top[x]); p.closePath(); return p;
    })();
  }

  // ------------------------------------------------------------------ the figure (anchored strokes)
  // per-part brush plan: sizes in screen px. cross = strokes run across the form (knit ribs).
  const WSPEC = {
    scarfTail: { lv: [[11, 14, 24, 0.7]], cross: true, edge: [7, 34], rim: 0.85, gl: 60 },
    legFar: { lv: [[20, 50, 100, 0.7], [11, 22, 40, 1.1]], edge: [8, 50], rim: 0.45 },
    shoeFar: { lv: [[8, 12, 22, 0.7]], edge: [5, 22], rim: 0.5, gl: 80 },
    armFar: { lv: [[14, 30, 50, 0.7]], edge: [6, 32], rim: 0.4 },
    handFar: { lv: [[6, 9, 15, 0.7]], rim: 0.2 },
    neck: { lv: [[11, 16, 28, 0.7], [6, 9, 15, 1.1]], edge: [5, 24], rim: 0.35, gl: 120 },
    torso: { lv: [[21, 50, 96, 0.7], [11, 22, 40, 1.1]], edge: [8, 50], rim: 0.95 },
    torsoShade: { lv: [[16, 36, 70, 0.8]], a: 0.66, nobase: true, rim: 0 },
    head: { lv: [[12, 16, 28, 0.7], [7, 9, 16, 1.0]], edge: [5, 22], rim: 1.0, gl: 130, around: true },
    ear: { lv: [[5, 7, 12, 0.7]], rim: 0.2, gl: 120 },
    hair: { lv: [[14, 20, 36, 0.7]], rim: 0.3, gl: 150 },
    scarf: { lv: [[10, 16, 30, 0.7], [6, 9, 16, 1.0]], edge: [6, 26], rim: 0.7, gl: 60 },
    thigh: { lv: [[21, 50, 96, 0.7], [11, 22, 40, 1.1]], edge: [8, 50], rim: 0.5 },
    shin: { lv: [[19, 44, 84, 0.7], [10, 20, 36, 1.1]], edge: [8, 44], rim: 0.42 },
    shoe: { lv: [[8, 12, 22, 0.7]], edge: [5, 24], rim: 0.5, gl: 80 },
    sole: { lv: [[5, 14, 26, 0.7]], rim: 0 },
    mug: { lv: [[8, 12, 24, 0.7]], edge: [5, 20], rim: 0.5, gl: 220 },
    arm: { lv: [[14, 30, 52, 0.7], [8, 14, 24, 1.1]], edge: [6, 32], rim: 0.8 },
    cuff: { lv: [[9, 12, 22, 0.7]], rim: 0.3 },
    hand: { lv: [[6, 8, 15, 0.7], [4, 5, 9, 1.0]], edge: [4, 15], rim: 0.6, gl: 120 },
  };
  function rimMask(F0, Z) {
    const [mC, m] = mkc(), [bC, b] = mkc();
    m.fillStyle = '#fff';
    for (const p of F0.woman.parts) {
      if (p.poly) L.fillPoly(m, p.poly, '#fff');
      if (p.blobs) for (const q of p.blobs) { m.beginPath(); m.arc(q.x, q.y, q.r, 0, 7); m.fill(); }
    }
    b.filter = `blur(${(7 / Math.sqrt(Z)).toFixed(1)}px)`; b.drawImage(mC, 0, 0);
    const d = b.getImageData(0, 0, W, H).data, d0 = m.getImageData(0, 0, W, H).data;
    const at = (dd, x, y) => { x = clamp(Math.round(x), 0, W - 1); y = clamp(Math.round(y), 0, H - 1); return dd[(y * W + x) * 4 + 3] / 255; };
    return { blur: (x, y) => at(d, x, y), hard: (x, y) => at(d0, x, y) };
  }
  const LIGHT = [-0.78, -0.62];
  function shadeW(mat, p, mask, rnd, rimK, Z) {
    const base = hex(mat);
    const off = 9 / Math.sqrt(Z);
    const m0 = mask.blur(p[0], p[1]), m1 = mask.blur(p[0] + LIGHT[0] * off, p[1] + LIGHT[1] * off), m2 = mask.blur(p[0] + 0.88 * off, p[1] - 0.48 * off);
    let rim = Math.max(clamp((0.93 - m1) / 0.42), clamp((0.93 - m2) / 0.42) * 0.5, clamp((0.75 - m0) / 0.4) * 0.45) * sstep(792, 745, p[1]);
    rim = rim * rim * (3 - 2 * rim);
    // backlit body: lit only by the cool sky in front of her, so a little darker and cooler than the palette
    const core = clamp(m0 * 1.2 - 0.2);
    let c = [base[0] * (0.92 - 0.06 * core), base[1] * (0.88 - 0.06 * core), base[2] * (0.98 - 0.02 * core)];
    const sky = mixc(mulc(skyCol(Math.min(800, p[1] + 180)), 1.18), [255, 214, 160], 0.35);
    const mx = Math.max(base[0], base[1], base[2], 1), hot = mulc(base, Math.max(1.05, 218 / mx));   // the material's own hue, lit from behind
    const lc = mixc(sky, hot, 0.6);
    c = mixc(c, lc, rim * rimK);
    c = jit(c, rnd, 0.05, 0.8);
    return { col: c, h: 132 - rim * rimK * 80, rim };
  }
  function buildWoman(M) {
    const Z = M.cam.zoom, F0 = S.at(0), mask = rimMask(F0, Z), out = {}, pm = partMap(F0);
    const zw = v => v / Z;
    for (const part of F0.woman.parts) {
      const id = part.id, sp = WSPEC[id]; if (!sp || !part.poly) continue;
      const rnd = L.rng('w-' + id + '-' + M.mode), poly = part.poly, bb = L.bbox(poly), ef = edgeField(poly);
      const C0 = F0.woman.head.C;
      let theta = ef;
      if (sp.cross) theta = (x, y) => ef(x, y) + Math.PI / 2;
      if (sp.around) theta = (x, y) => { const e = ef(x, y), d = distPoly(x, y, poly), r = Math.atan2(y - C0[1], x - C0[0]) + Math.PI / 2; const k = sstep(zw(10), zw(30), d); const vx = lerp(Math.cos(2 * e), Math.cos(2 * r), k), vy = lerp(Math.sin(2 * e), Math.sin(2 * r), k); return Math.atan2(vy, vx) / 2; };
      const set = { id, base: !sp.nobase, strokes: [], mat: part.mat, sg: inwardSign(poly) };
      set.baseCol = mulc(hex(part.mat), 0.86); set.baseH = 132; set.jit = zw(sp.edge ? 1.6 : 0.6); set.seed = L.hash(id) % 997;
      for (const [wv, l0, l1, dens] of sp.lv) {
        const w = zw(wv), spc = Math.sqrt(w * zw((l0 + l1) / 2) * dens), mi = zw(0.8);
        // every control point stays inside the shape (mean-value coords are only well-behaved there);
        // the brush's own width carries the paint over the edge
        const keep = (x, y) => L.inside([x, y], poly) && distPoly(x, y, poly) > mi;
        for (const [x, y] of seeds(bb, spc, rnd, (x, y) => keep(x, y))) {
          const pts = trace(x, y, zw(l0 + rnd() * (l1 - l0)), 4, theta, keep, rnd), m = pts[(pts.length / 2) | 0];
          const sh = shadeW(part.mat, m, mask, rnd, sp.rim, Z);
          const s = mkStroke(rnd, w, sh.col, { a: sp.a ?? 0.93, h: sh.h, gl: sp.gl ?? 100 });
          if (!pts.every(p => keep(p[0], p[1]))) continue;
          s.anc = { k: 'mvc', part: id, W: pts.map(p => mvc(poly, p[0], p[1])) };
          s.len0 = plen(pts); set.strokes.push(s);
        }
      }
      if (sp.edge) {   // cut-in strokes along the contour; on the light side they become the glowing rim
        const [ew, el] = sp.edge, we = zw(ew), runL = zw(el), n = poly.length;
        const cum = [0]; for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(poly[i % n][0] - poly[i - 1][0], poly[i % n][1] - poly[i - 1][1]));
        const per = cum[n], step = runL * 0.62;
        const idxAt = s => { s = ((s % per) + per) % per; let lo = 0, hi = n; while (hi - lo > 1) { const mI = (lo + hi) >> 1; if (cum[mI] <= s) lo = mI; else hi = mI; } return lo % n; };
        for (let s0 = rnd() * step; s0 < per; s0 += step * (0.8 + rnd() * 0.4)) {
          const idx = []; for (let k = 0; k < 4; k++) idx.push(idxAt(s0 + runL * k / 3));
          if (new Set(idx).size < 3) continue;
          const anc = { k: 'edge', part: id, idx: rnd() < 0.5 ? idx : idx.reverse(), sg: set.sg, ins: we * 0.32 };
          const pts = resolve({ anc }, F0, pm), m = pts[1];
          const sh = shadeW(part.mat, m, mask, rnd, sp.rim * 1.25, Z);
          const s = mkStroke(rnd, we, sh.col, { a: 0.95, h: sh.h - 8, gl: sp.gl ?? 100, tip: 0.55, bodyEnd: 0.86 });
          s.anc = anc; s.len0 = plen(pts); set.strokes.push(s);
        }
      }
      out[id] = set;
    }
    // hair: curls anchored on blobs, each an arc; the outer curls catch the sky
    const hp = pm.hair, C = F0.woman.head.C, rH = L.rng('curls-' + M.mode), curls = [];
    hp.blobs.forEach((b, i) => {
      const outward = Math.atan2(b.y - C[1], b.x - C[0]);
      const sh = shadeW('hair', [b.x, b.y], mask, rH, 0.0, Z);
      for (let k = 0; k < 3; k++) {
        const a0 = rH() * 6.283, span = (2.0 + rH() * 1.8) * (rH() < 0.5 ? 1 : -1);
        const s = mkStroke(rH, b.r * (0.5 - k * 0.1), jit(mulc(hex('hair'), 1.25 + k * 0.18), rH, 0.12), { a: 0.95, h: 150 - k * 8, gl: 150, tip: 0.7 });
        s.anc = { k: 'blob', i, a0, a1: a0 + span, rf: 0.42 + k * 0.16 + rH() * 0.1, sp: -0.25, K: 5 };
        curls.push(s);
      }
      const rimAmt = shadeW('hair', [b.x + Math.cos(outward) * b.r * 0.9, b.y + Math.sin(outward) * b.r * 0.9], mask, rH, 1, Z).rim;
      if (rimAmt > 0.15) {
        const lc = mixc(mulc(hex('hair'), 1.6), mixc(mulc(skyCol(Math.min(800, b.y + 160)), 1.1), [240, 170, 120], 0.4), 0.5 * rimAmt + 0.12);
        const s = mkStroke(rH, b.r * 0.24, lc, { a: 0.9, h: 100 - rimAmt * 30, gl: 200, tip: 0.8 });
        s.anc = { k: 'blob', i, a0: outward - 0.9, a1: outward + 0.9, rf: 0.78, sp: 0, K: 4 };
        curls.push(s);
      }
    });
    out.curls = curls;
    // features (drawn from the current geometry each frame, with fixed bristles)
    const rF = L.rng('feat-' + M.mode), z = Math.sqrt(Z);
    out.feat = {
      brow: mkStroke(rF, 4.6, [32, 22, 20], { a: 0.95, h: 160, tip: 0.8, bodyEnd: 0.9 }),
      lash: mkStroke(rF, 2.6, [24, 16, 14], { a: 0.95, h: 160, tip: 0.6, bodyEnd: 0.95 }),
      mouth: mkStroke(rF, 3.8, [92, 36, 30], { a: 0.95, h: 140, tip: 0.55, bodyEnd: 0.92, fade: 0.1 }),
      lipHi: mkStroke(rF, 1.8, [176, 104, 84], { a: 0.7, h: 96, tip: 0.8 }),
      nostril: mkStroke(rF, 2.4, [70, 38, 26], { a: 0.8, h: 150, tip: 0.6 }),
      fold: mkStroke(rF, 4, hex('scarfShade'), { a: 0.7, h: 140, tip: 0.6 }),
      handle: mkStroke(rF, 7, hex('mug'), { a: 1, h: 140, gl: 220, tip: 0.25, bodyEnd: 0.95 }),
      handleHi: mkStroke(rF, 2.2, [150, 230, 214], { a: 0.75, h: 80, gl: 220, tip: 0.6 }),
      rim: mkStroke(rF, 3, [170, 236, 224], { a: 0.9, h: 70, gl: 220, tip: 0.4, bodyEnd: 0.95 }),
      mugHi: mkStroke(rF, 3.2, [120, 205, 196], { a: 0.7, h: 86, gl: 220, tip: 0.7 }),
      fringe: [0, 1, 2, 3, 4].map(() => mkStroke(rF, 3.4, jit(hex('scarf'), rF, 0.08), { a: 0.95, h: 120, tip: 0.8 })),
      fingers: [0, 1, 2].map(() => mkStroke(rF, 1.5, [62, 34, 24], { a: 0.75, h: 150, tip: 0.6, fade: 0.2 })),
      fingerS: [0, 1, 2, 3].map(k => mkStroke(rF, 6.4 - k * 0.5, jit(mixc(hex('skin'), [200, 130, 96], 0.12 + (3 - k) * 0.05), rF, 0.04), { a: 0.95, h: 120, gl: 120, tip: 0.5, fade: 0.1, td: 0.7 })),
      knuckle: mkStroke(rF, 3, [176, 110, 76], { a: 0.75, h: 100, tip: 0.7 }),
      planes: [
        [[0.36, 0.1], [0.64, 0.2], mkStroke(rF, 7, [196, 128, 88], { a: 0.42, h: 104, tip: 0.8, fade: 0.6 })],       // cheekbone catching the sky
        [[0.05, 0.56], [0.48, 0.8], mkStroke(rF, 7.5, [92, 54, 36], { a: 0.4, h: 140, tip: 0.8, fade: 0.5 })],        // under the jaw
        [[0.34, -0.3], [0.5, -0.18], mkStroke(rF, 5.5, [96, 58, 40], { a: 0.32, h: 138, tip: 0.8, fade: 0.5 })],       // temple / eye socket
        [[0.84, -0.06], [0.97, 0.15], mkStroke(rF, 2.6, [222, 160, 118], { a: 0.6, h: 92, tip: 0.7, fade: 0.3 })],     // light down the nose
        [[0.52, -0.64], [0.8, -0.34], mkStroke(rF, 5, [204, 140, 100], { a: 0.42, h: 100, tip: 0.8, fade: 0.5 })],     // forehead
        [[0.7, 0.62], [0.86, 0.66], mkStroke(rF, 3.4, [200, 136, 98], { a: 0.45, h: 100, tip: 0.8, fade: 0.4 })],      // chin light
      ],
    };
    return out;
  }

  // ------------------------------------------------------------------ other live elements
  function buildLive(M) {
    const Z = M.cam.zoom, F0 = S.at(0), zw = v => v / Z;
    // laundry: strokes in the cloth's (u,v); the sheet is thin and glows with the sky behind it
    const rL = L.rng('laundry-' + M.mode), cloth = [];
    F0.laundry.cloths.forEach((cl, ci) => {
      const isSheet = cl.mat === 'sheet';
      const base = isSheet ? mixc(hex('sheet'), [255, 196, 158], 0.28) : mixc(hex('shirt'), [255, 120, 90], 0.12);
      const nu = isSheet ? 9 : 7;
      for (let k = 0; k < nu; k++) {
        for (let r = 0; r < 2; r++) {
          const u = (k + 0.5) / nu + (rL() - 0.5) * 0.06, v0 = r ? 0.42 + rL() * 0.1 : 0.0 + rL() * 0.05, v1 = r ? 1.02 : 0.55 + rL() * 0.15;
          const s = mkStroke(rL, zw(isSheet ? 15 : 13), jit(base, rL, 0.05), { a: 0.93, h: isSheet ? 96 : 104, gl: 50, tip: 0.5 });
          s.anc = { k: 'grid', c: ci, uv: [[u, v0], [u + (rL() - 0.5) * 0.06, (v0 + v1) / 2], [u + (rL() - 0.5) * 0.08, v1]] };
          s.uv = [u, (v0 + v1) / 2]; s.base = s.col; s.sheet = isSheet; cloth.push(s);
        }
      }
      // hem along the top and a few cross-folds
      const bc = { baseCloth: true, c: ci, col: mulc(base, 0.95), h: isSheet ? 92 : 104 }; cloth.unshift(bc);
      const hem = mkStroke(rL, zw(7), mulc(base, 0.86), { a: 0.9, h: 120, tip: 0.3, bodyEnd: 0.95 });
      hem.anc = { k: 'grid', c: ci, uv: [[0.0, 0.03], [0.33, 0.03], [0.66, 0.03], [1.0, 0.03]] }; hem.uv = [0.5, 0.03]; hem.base = hem.col; hem.sheet = isSheet; cloth.push(hem);
    });
    // plant leaves: strokes along the vein; edges glow (thin, backlit)
    const rP = L.rng('plant-' + M.mode), leaves = [];
    F0.plant.leaves.forEach((lf, i) => {
      const hw = 13 + (i % 3) * 3, base = hex(lf.dark ? 'leafDark' : 'leaf');
      const defs = [[0, zw(11), 1.0, 128], [-0.5, zw(8), 1.08, 118], [0.5, zw(8), 0.92, 132], [-0.82, zw(4), 1.5, 84]];
      for (const [v, w, k, h] of defs) {
        const c = k > 1.3 ? mixc(base, [214, 220, 120], 0.55) : jit(mulc(base, k), rP, 0.06);
        const s = mkStroke(rP, w, c, { a: 0.93, h, gl: 140, tip: 0.85 });
        s.anc = { k: 'leaf', i, hw, uv: [[0.02, v * 0.2], [0.35, v], [0.7, v * 0.9], [0.98, v * 0.1]] };
        leaves.push(s);
      }
    });
    // pot: static strokes drawn on top of the leaf bases
    const rT = L.rng('pot-' + M.mode), pot = [], Pl = F0.plant;
    const pc = hex('pot');
    for (let y = 714; y < 782; y += zw(9)) {
      const u = (y - 708) / 76, x0 = 190 - 46 + u * 10, x1 = 190 + 46 - u * 10;
      const sh = (x) => mixc(pc, x < 190 ? mixc(pc, skyCol(760), 0.3) : mulc(pc, 0.62), Math.abs(x - 190) / 46);
      const jx = 190 + (rT() - 0.5) * 50;
      for (const [a, b] of [[x0, jx + 8 + rT() * 6], [jx - 8 - rT() * 6, x1]]) {
        const s = mkStroke(rT, zw(11), jit(sh((a + b) / 2), rT, 0.05), { a: 0.95, h: 132, tip: 0.3, bodyEnd: 0.9 });
        s.anc = { k: 'w', pts: [[a, y], [(a + b) / 2, y + 2.5], [b, y]] }; pot.push(s);
      }
    }
    for (const [y, w, c, h] of [[706, 15, mulc(hex('potDark'), 1.05), 136], [700, 4, mixc(hex('pot'), skyCol(740), 0.5), 84]]) {
      const s = mkStroke(rT, zw(w), c, { a: 0.95, h, tip: 0.3, bodyEnd: 0.92 }); s.anc = { k: 'w', pts: [[134, y], [190, y + 1], [246, y]] }; pot.push(s);
    }
    { const s = mkStroke(rT, zw(5), mixc(pc, skyCol(760), 0.45), { a: 0.85, h: 90, tip: 0.6 }); s.anc = { k: 'w', pts: [[146, 716], [149, 750], [154, 780]] }; pot.push(s); }
    // steam: wiped thin with a fingertip — the light comes through
    const rS = L.rng('steam-' + M.mode), steam = [];
    for (let i = 0; i < 3; i++) for (const [u0, u1, off, wk] of [[0.0, 0.62, -1.5, 1.5], [0.3, 1.0, 1.5, 1.2], [0.05, 0.85, 0, 0.7]]) {
      const s = mkStroke(rS, 1, [255, 240, 226], { a: 1, h: 52, gl: 40, tip: 0.85, bodyEnd: 0.8 });
      s.anc = { k: 'wisp', i, u0, u1, off: off, K: 5 }; s.wk = wk; steam.push(s);
    }
    // birds: dark flicks of a fine brush
    const rB = L.rng('birds-' + M.mode), birds = [];
    for (let k = 0; k < 3; k++) birds.push([0, 1].map(() => mkStroke(rB, 1, [34, 26, 46], { a: 1, h: 160, tip: 0.9, bodyEnd: 0.8 })));
    // hero windows (switch on), the star, live sky glazes
    const rW = L.rng('herowin'), hero = F0.wins.filter(w => w.hero).map(w => ({ w, s: mkStroke(rW, w.w * 1.02, hex('windowOff'), { a: 0.97, h: 124, gl: 60, tip: 0.25, bodyEnd: 0.95 }) }));
    const rG = L.rng('glaze-' + M.mode), glaze = [];
    for (let i = 0; i < 60; i++) {
      const y = 60 + rG() * 540, len = zw(200 + rG() * 320), x = -200 + rG() * 2300;
      const s = mkStroke(rG, zw(12 + rG() * 18), [0, 0, 0], { a: 1, h: 100, gl: 50, tip: 0.8, fade: 0.5 });
      glaze.push({ s, x, y, len, v: 6 + rG() * 10, life: 2.6 + rG() * 3, ph: rG() * 6, bow: (rG() - 0.5) * 12 });
    }
    return { cloth, leaves, pot, steam, birds, hero, glaze };
  }

  // ------------------------------------------------------------------ compositing: light through paint
  let OUT = null, LUT = null, LBX = null, LBY = null;
  const SENS_THIN = 0.8, SENS_THICK = 0.32;   // thin paint lets the lamp through strongly; piled paint darkens gently
  function initCombine() {
    OUT = g.createImageData(W, H);
    LUT = new Uint8ClampedArray(65536);
    for (let x = 0; x < 256; x++) for (let r = 0; r < 256; r++) {
      let e = 1 + (r < 128 ? SENS_THIN : SENS_THICK) * (r / 128 - 1); e = e < 0.22 ? 0.22 : e > 2.4 ? 2.4 : e;
      LUT[(x << 8) | r] = 255 * Math.pow(x / 255, e);
    }
    LBX = new Float32Array(W); LBY = new Float32Array(H);
    for (let x = 0; x < W; x++) { const u = (x - 1040) / 1150; LBX[x] = 1.04 - 0.14 * u * u; }
    for (let y = 0; y < H; y++) { const v = (y - 600) / 720; LBY[y] = 1.0 - 0.2 * v * v; }
  }
  function combine(t) {
    const dim = 0.055 * sstep(0, 6, t);
    const Pd = PG.getImageData(0, 0, W, H).data, Td = TG.getImageData(0, 0, W, H).data, O = OUT.data, W4 = W * 4;
    const KD = 0.0026, S0 = 8, KS = 0.0019;
    for (let y = 0; y < H; y++) {
      const ly = LBY[y] * (1 - dim * clamp(1 - y / 700)), up = y > 2 ? -3 * W4 : 0, dn = y < H - 3 ? 3 * W4 : 0, up1 = y > 0 ? -W4 : 0, dn1 = y < H - 1 ? W4 : 0, row = y * W4;
      for (let x = 0; x < W; x++) {
        const j = row + x * 4, r = Td[j];
        const xr = x < W - 3 ? 12 : 0, xl = x > 2 ? 12 : 0, xr1 = x < W - 1 ? 4 : 0, xl1 = x > 0 ? 4 : 0;
        // sheen from the slope of the paint film (a wide stencil: a soft swell, not an outline)
        const dx = (Td[j + xr] + Td[j + xr1]) - (Td[j - xl] + Td[j - xl1]), dy = (Td[j + dn] + Td[j + dn1]) - (Td[j + up] + Td[j + up1]);
        const d = (dx * 0.62 + dy * 0.78) * 0.5;
        const lb = LBX[x] * ly, dif = (1 + d * KD) * lb;
        let sp = d > S0 ? (d - S0) * (d - S0) * KS * Td[j + 1] / 255 : 0; if (sp > 40) sp = 40;
        // the warm lamp shows through where the film is thin
        const tn = r < 104 ? (104 - r) * lb : 0;
        O[j] = LUT[(Pd[j] << 8) | r] * dif + sp + tn * 0.3;
        O[j + 1] = LUT[(Pd[j + 1] << 8) | r] * dif + sp * 0.94 + tn * 0.19;
        O[j + 2] = LUT[(Pd[j + 2] << 8) | r] * dif + sp * 0.86 + tn * 0.05;
        O[j + 3] = 255;
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
    g.putImageData(OUT, 0, 0);
  }
  // halation: light spilling round the bright, thin places in the paint (the lightbox glowing)
  const [smC, sm] = mkc(240, 135), [sbC, sb] = mkc(240, 135);
  function halation(F, cam) {
    sm.setTransform(1, 0, 0, 1, 0, 0); sm.filter = 'brightness(0.62) contrast(3.2)'; sm.clearRect(0, 0, 240, 135); sm.drawImage(cv, 0, 0, 240, 135); sm.filter = 'none';
    sb.setTransform(1, 0, 0, 1, 0, 0); sb.clearRect(0, 0, 240, 135); sb.filter = 'blur(3px)'; sb.drawImage(smC, 0, 0); sb.filter = 'none';
    g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.42; g.imageSmoothingQuality = 'high'; g.drawImage(sbC, 0, 0, W, H);
    g.globalAlpha = 1;
    // window and star glows on top (light, so additive)
    S.applyCam(g, cam); g.globalCompositeOperation = 'lighter';
    for (const w of F.wins) if (w.hero && w.on > 0) {
      const cx = w.x + w.w / 2, cy = w.y + w.h / 2, rg = g.createRadialGradient(cx, cy, 2, cx, cy, 34);
      rg.addColorStop(0, `rgba(255,200,120,${0.38 * w.on})`); rg.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = rg; g.fillRect(cx - 40, cy - 40, 80, 80);
    }
    const st = F.star, rg = g.createRadialGradient(st.x, st.y, 0.5, st.x, st.y, 22);
    rg.addColorStop(0, `rgba(255,246,220,${0.5 * st.a})`); rg.addColorStop(0.25, `rgba(255,230,200,${0.16 * st.a})`); rg.addColorStop(1, 'rgba(255,230,200,0)');
    g.fillStyle = rg; g.fillRect(st.x - 24, st.y - 24, 48, 48);
    g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ------------------------------------------------------------------ per-mode build
  const MODES = {};
  function getMode(mode) {
    if (MODES[mode]) return MODES[mode];
    const cam = S.CAMS[mode] || S.CAMS.wide, M = { mode, cam };
    ZOOM = cam.zoom;
    buildBG(M);
    M.W = buildWoman(M);
    M.live = buildLive(M);
    MODES[mode] = M; return M;
  }

  // ------------------------------------------------------------------ drawing one frame
  function drawWoman(M, F, Fp, Fq, t, Z) {
    const pm = partMap(F), pmp = partMap(Fp), pmq = partMap(Fq), WS = M.W, drift = 0.9 / Z;
    // residue: where the moving paint was a few frames ago — a thin smear left on the glass
    for (const part of F.woman.parts) {
      const set = WS[part.id]; if (!set) continue;
      for (const s of set.strokes) {
        const c0 = resolve(s, F, pm), c2 = resolve(s, Fq, pmq);
        if (s.len0 && (plen(c0) > s.len0 * 2.2 + 4 || plen(c2) > s.len0 * 2.2 + 4)) continue;
        let d = 0; for (let k = 0; k < c0.length; k++) d = Math.max(d, Math.hypot(c0[k][0] - c2[k][0], c0[k][1] - c2[k][1]));
        if (d > s.w * 0.6) paint(c2, s, 0.2 * clamp((d - s.w * 0.6) / (s.w * 2.5)), true, -24);
      }
    }
    for (const part of F.woman.parts) {
      const id = part.id, set = WS[id];
      if (id === 'hair') {
        // the mass first, then the curls
        if (set) { baseCoat(part, set); for (const s of set.strokes) paint(liveCtrl(s, F, pm, Fp, pmp, t, drift), s); }
        GP.fillStyle = rgba(mulc(hex('hair'), 1.05), 1); GT.fillStyle = thk(150, 150, 1);
        for (const b of part.blobs) { GP.beginPath(); GP.arc(b.x, b.y, b.r * 0.82, 0, 7); GP.fill(); GT.beginPath(); GT.arc(b.x, b.y, b.r * 0.82, 0, 7); GT.fill(); }
        for (const s of WS.curls) paint(liveCtrl(s, F, pm, Fp, pmp, t, drift * 0.6), s);
        continue;
      }
      if (set) {
        if (set.base) baseCoat(part, set);
        for (const s of set.strokes) { const c = liveCtrl(s, F, pm, Fp, pmp, t, drift); if (!s.len0 || plen(c) < s.len0 * 2.6 + 6) paint(c, s); }
      }
      feature(part, F, WS.feat, Z);
    }
  }
  // base coat: the part's polygon pulled in a little and roughened per vertex (stable: the roughness belongs to the vertex)
  function baseCoat(part, set) {
    const poly = part.poly, n = poly.length, q = new Array(n), amp = set.jit, sg = set.sg;
    for (let i = 0; i < n; i++) {
      const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n], p = poly[i]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const o = amp * (0.9 + 1.1 * (L.vnoise(i * 0.37, 3.3, set.seed) - 0.5) * 2);
      q[i] = [p[0] - ty * sg * o, p[1] + tx * sg * o];
    }
    GP.fillStyle = rgba(set.baseCol, 1); GP.beginPath(); L.trace(GP, q, true); GP.fill();
    GT.fillStyle = thk(set.baseH, 100, 1); GT.beginPath(); L.trace(GT, q, true); GT.fill();
  }
  function feature(p, F, f, Z) {
    const hd = F.woman.head, rot = hd.rot, Hh = (x, y) => L.rot([hd.C[0] + x * hd.r, hd.C[1] + y * hd.r], hd.C, rot);
    switch (p.id) {
      case 'eye': {
        GP.fillStyle = rgba([26, 16, 14], 0.95); GP.beginPath(); L.trace(GP, p.poly, true); GP.fill();
        GT.fillStyle = thk(165, 200, 1); GT.beginPath(); L.trace(GT, p.poly, true); GT.fill();
        if (p.open > 0.45) {   // a catch-light, scratched through with the wrong end of the brush
          const q = Hh(0.6, -0.11), r = 1.3 * (p.open - 0.4);
          GP.fillStyle = 'rgba(255,236,214,0.9)'; GP.beginPath(); GP.arc(q[0], q[1], r, 0, 7); GP.fill();
          GT.fillStyle = thk(40, 220, 1); GT.beginPath(); GT.arc(q[0], q[1], r, 0, 7); GT.fill();
        }
        break;
      }
      case 'lash': paint(p.line, f.lash); break;
      case 'brow': paint(p.line, f.brow); break;
      case 'mouth': {
        if (p.purse > 0.3) {
          const m = p.line[1], c = [(p.line[0][0] + p.line[2][0]) / 2, (p.line[0][1] + p.line[2][1]) / 2];
          paint([[c[0] - 2.4, c[1] - 3.6], [m[0], m[1]], [c[0] - 2.4, c[1] + 3.6]], f.mouth);
        } else { paint(p.line, f.mouth); const q = p.line; paint([[q[0][0] + 1, q[0][1] - 2.6], [q[1][0], q[1][1] - 2.4], [q[2][0] - 1, q[2][1] - 2.8]], f.lipHi, 0.8); }
        break;
      }
      case 'nostril': {
        paint(p.line, f.nostril);
        // planes of the face, painted in head space so they turn with the head
        for (const [a, b2, s] of f.planes) paint([Hh(a[0], a[1]), Hh((a[0] + b2[0]) / 2 + 0.02, (a[1] + b2[1]) / 2 - 0.02), Hh(b2[0], b2[1])], s, 0.9);
        break;
      }
      case 'cheek': {
        const [x, y, r] = p.circle, rg = GP.createRadialGradient(x, y, 0, x, y, r * 1.3);
        rg.addColorStop(0, 'rgba(176,76,60,0.5)'); rg.addColorStop(1, 'rgba(176,76,60,0)'); GP.fillStyle = rg; GP.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8);
        break;
      }
      case 'earring': {
        const [x, y, r] = p.circle;
        GP.fillStyle = rgba(hex('earring'), 1); GP.beginPath(); GP.arc(x, y, r, 0, 7); GP.fill();
        GT.fillStyle = thk(110, 255, 1); GT.beginPath(); GT.arc(x, y, r, 0, 7); GT.fill();
        GP.fillStyle = 'rgba(255,250,220,0.95)'; GP.beginPath(); GP.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, 7); GP.fill();
        GT.fillStyle = thk(36, 255, 1); GT.beginPath(); GT.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, 7); GT.fill();
        GP.strokeStyle = 'rgba(120,80,30,0.7)'; GP.lineWidth = r * 0.3; GP.beginPath(); GP.arc(x, y, r * 0.85, 0.2, 2.2); GP.stroke();
        break;
      }
      case 'scarfFold': paint(p.line, f.fold); break;
      case 'scarfFringe': p.lines.forEach((l, k) => paint(l, f.fringe[k % 5])); break;
      case 'mug': {
        paint(p.handle, f.handle);
        paint(p.handle.slice(0, 5).map(q => [q[0] + 1.2, q[1] - 1.5]), f.handleHi, 0.8);
        paint([[p.rim[0][0] + 1, p.rim[0][1] + 1], [p.rim[1][0] - 1, p.rim[1][1] + 1]], f.rim);
        const a = p.poly; paint([[lerp(a[0][0], a[1][0], 0.18), a[0][1] + 7], [lerp(a[3][0], a[2][0], 0.2), a[3][1] - 6]], f.mugHi, 0.8);
        break;
      }
      case 'hand': {   // fingers wrapped round the mug: four curled strokes, dark between them, light on the knuckles
        const b = L.bbox(p.poly), x0 = b[0], y0 = b[1], w = b[2] - b[0], h = b[3] - b[1];
        for (let k = 0; k < 4; k++) {
          const y = y0 + h * (0.2 + k * 0.2), s = f.fingerS[k];
          paint([[x0 + w * 0.38, y - h * 0.04], [x0 + w * 0.72, y - h * 0.07], [x0 + w * 0.95, y + h * 0.03]], s);
          if (k) paint([[x0 + w * 0.5, y - h * 0.11], [x0 + w * 0.78, y - h * 0.13], [x0 + w * 0.96, y - h * 0.06]], f.fingers[k - 1], 0.9);
        }
        paint([[x0 + w * 0.12, y0 + h * 0.26], [x0 + w * 0.42, y0 + h * 0.1]], f.knuckle, 0.9);
        break;
      }
    }
  }
  function drawLive(M, F, Fp, Fq, t, Z) {
    const Lv = M.live, drift = 0.8 / Z;
    // sky glazes: thinned paint drifting with the breeze (right to left), clipped to the sky
    GP.save(); GT.save(); GP.clip(M.skyClip); GT.clip(M.skyClip);
    for (const gz of Lv.glaze) {
      const life = gz.life, ph = (t + gz.ph * life / 6.283) / life, k = ph - Math.floor(ph);
      const env = Math.sin(Math.PI * k) ** 2; if (env < 0.02) continue;
      const cycle = Math.floor(ph), x = gz.x - gz.v * t - cycle * 37 % 300, y = gz.y + (cycle * 53 % 90) - 45;
      const c = mixc(skyCol(y), [255, 236, 214], 0.18);
      setCol(gz.s, c);
      paint([[x, y], [x + gz.len / 2, y + gz.bow], [x + gz.len, y + gz.bow * 0.3]], gz.s, 0.3 * env, false, -30);
    }
    GP.restore(); GT.restore();
    // the star: scratched through the film
    const st = F.star;
    GP.fillStyle = `rgba(255,248,226,${0.6 + 0.4 * st.a})`; GP.beginPath(); GP.arc(st.x, st.y, 2.6, 0, 7); GP.fill();
    GT.fillStyle = thk(30, 60, 1); GT.beginPath(); GT.arc(st.x, st.y, 2.6, 0, 7); GT.fill();
    // hero windows switching on
    for (const hw of Lv.hero) {
      const w = F.wins.find(q => q.x === hw.w.x && q.y === hw.w.y), on = w ? w.on : 0;
      winMark(GP, GT, hw.w, mixc(hex('windowOff'), hex('windowOn'), on), lerp(126, 56, on), lerp(0.55, 1, on), (hw.w.x * 13 + hw.w.y) | 0, Z);
    }
    // birds
    F.birds.forEach((b, k) => {
      const s = Lv.birds[k]; if (!s) return; const sz = b.s;
      for (const sg of [-1, 1]) {
        const st2 = s[sg < 0 ? 0 : 1]; st2.w = sz * 0.2;
        paint([[b.x, b.y], [b.x + sg * sz * 0.42, b.y - sz * 0.22 - b.wing * sz * 0.08], [b.x + sg * sz, b.y - b.wing * sz * 0.5]], st2);
      }
    });
    // laundry: fold shading from how the cloth is bunched right now
    for (const s of Lv.cloth) {
      if (s.baseCloth) { const poly = F.laundry.cloths[s.c].poly; GP.fillStyle = rgba(s.col, 1); GP.beginPath(); L.trace(GP, poly, true); GP.fill(); GT.fillStyle = thk(s.h, 50, 1); GT.beginPath(); L.trace(GT, poly, true); GT.fill(); continue; }
      const gr = F.laundry.cloths[s.anc.c].grid, [u, v] = s.uv;
      const a = gridAt(gr, u - 0.06, v), b = gridAt(gr, u + 0.06, v), a0 = gridAt(gr, u - 0.06, 0), b0 = gridAt(gr, u + 0.06, 0);
      const ratio = (b[0] - a[0]) / Math.max(1, b0[0] - a0[0]);
      const slope = (gridAt(gr, u, Math.min(1, v + 0.1))[0] - gridAt(gr, u, Math.max(0, v - 0.1))[0]) / 30;
      const lit = clamp(0.9 + (ratio - 1) * 0.5 - slope * 0.25, 0.62, 1.12);
      setCol(s, mulc(s.base, lit)); s.h = (s.sheet ? 96 : 104) + (1 - lit) * 60;
      paint(liveCtrl(s, F, null, Fp, null, t, drift), s);
    }
    // plant
    for (const s of Lv.leaves) paint(liveCtrl(s, F, null, Fp, null, t, drift * 0.5), s);
    for (const s of Lv.pot) paint(s.anc.pts, s);
  }
  function drawSteam(M, F, t, Z) {
    for (const s of M.live.steam) {
      const wsp = F.steam[s.anc.i]; s.w = wsp.width * s.wk;
      paint(resolve(s, F, null), s, wsp.alpha * 0.85, false);
    }
  }

  window.draw = function (mode, t) {
    const cam = S.CAMS[mode] || S.CAMS.wide; if (mode === 'cu') t = cam.t;
    const M = getMode(mode), Z = cam.zoom; ZOOM = Z;
    const F = S.at(t), Fp = S.at(Math.max(0, t - DT)), Fq = S.at(Math.max(0, t - 2.2 * DT));
    for (const c of [PG, TG]) { c.setTransform(1, 0, 0, 1, 0, 0); setupCtx(c); }
    PG.drawImage(M.bgP, 0, 0); TG.drawImage(M.bgT, 0, 0);
    S.applyCam(PG, cam); S.applyCam(TG, cam);
    drawLive(M, F, Fp, Fq, t, Z);
    drawWoman(M, F, Fp, Fq, t, Z);
    drawSteam(M, F, t, Z);
    combine(t);
    halation(F, cam);
  };
  initCombine();
  getMode('wide');
  window.READY = true;
})();
