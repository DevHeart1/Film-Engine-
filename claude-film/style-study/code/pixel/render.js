// render.js: "First Lights" as HD pixel art. Native 480x270 indexed buffer, x4 nearest upscale,
// then a modern light pass (glows, bloom, rim) at full resolution on top.
(function () {
  const L = LIB, S = SCENE, X = PX, P = PX.P, W = PX.W, H = PX.H, B = PX.B, LB = PX.LB, Wm = WOMAN;
  const cv = document.getElementById('c'), g = cv.getContext('2d');
  const VIEWS = { wide: X.view('wide'), cu: X.view('cu') };
  const fl = Math.floor, rnd = Math.round;
  const nI = (V, p) => [fl((p[0] - V.ox) / V.k), fl((p[1] - V.oy) / V.k)];
  const sz = (V, f) => Math.max(1, rnd(f / V.k));          // a frame-px size in native px (>=1)

  // ================================================================ SKY (cached per view)
  const SKY = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11'].map(n => P[n]);
  const SKY_Y = [0, 90, 170, 245, 312, 378, 440, 496, 550, 604, 662, 740];   // band centres (frame y)
  function skyLayer(V) {
    return L.cached('sky' + V.mode, () => {
      const out = new Uint8Array(W * H), bnd = [];
      for (let a = 0; a < SKY.length - 1; a++) bnd.push(((SKY_Y[a] + SKY_Y[a + 1]) / 2 - V.oy) / V.k);
      const Z = 4;   // dither zone, native rows, same at every scale
      for (let y = 0; y < H; y++) {
        const yc = y + 0.5;
        let a = 0; while (a < bnd.length && yc > bnd[a]) a++;
        for (let x = 0; x < W; x++) {
          let c = SKY[a];
          // nearest boundary above / below
          if (a < bnd.length && bnd[a] - yc < Z / 2) { const f = (yc - bnd[a]) / Z + 0.5; c = X.dither3(f, x, y) ? SKY[a + 1] : SKY[a]; }
          else if (a > 0 && yc - bnd[a - 1] < Z / 2) { const f = (yc - bnd[a - 1]) / Z + 0.5; c = X.dither3(f, x, y) ? SKY[a] : SKY[a - 1]; }
          out[y * W + x] = c;
        }
      }
      return out;
    });
  }
  const skyIdxAt = (V, y) => { const fy = V.oy + (y + 0.5) * V.k; let a = 0; while (a < SKY_Y.length - 1 && fy > (SKY_Y[a] + SKY_Y[a + 1]) / 2) a++; return a; };

  // ================================================================ CLOUDS (thin dusk streaks, drift 1 px at a time)
  const CLOUDS = [
    { y: 300, x: 120, parts: [[0, 0, 150, 9], [90, -9, 90, 9], [190, 3, 120, 6], [-110, 4, 70, 5]], v: 7 },
    { y: 372, x: 980, parts: [[0, 0, 210, 11], [140, -10, 110, 10], [-120, 4, 120, 6], [280, 4, 90, 5], [40, -14, 60, 8]], v: 9 },
    { y: 232, x: 1320, parts: [[0, 0, 120, 6], [80, -5, 70, 6]], v: 6 },
    { y: 440, x: 300, parts: [[0, 0, 170, 7], [120, 4, 120, 6]], v: 10 },
    { y: 186, x: 560, parts: [[0, 0, 90, 4], [60, -3, 50, 4]], v: 5 },
    { y: 470, x: 1560, parts: [[0, 0, 140, 7], [-90, 3, 80, 5], [70, -6, 60, 6]], v: 8 },
  ];
  function drawClouds(V, t) {
    for (const c of CLOUDS) {
      const m = X.mask(), drift = fl(t * c.v / 4) * 4;   // frame px, in whole wide-pixels -> 1 native px steps
      for (const [dx, dy, rx, ry] of c.parts) {
        const cx = X.nx(V, c.x + dx + drift), cy = X.ny(V, c.y + dy), Rx = rx / V.k, Ry = Math.max(1.2, ry / V.k);
        for (let y = fl(cy - Ry); y <= Math.ceil(cy + Ry); y++) for (let x = fl(cx - Rx); x <= Math.ceil(cx + Rx); x++) {
          const u = (x + 0.5 - cx) / Rx, w = (y + 0.5 - cy) / Ry;
          // flat-bottomed lens: dusk stratus
          if (u * u + (w < 0 ? w * w : w * w * 2.2) <= 1) X.mset(m, x, y);
        }
      }
      X.clean(m, 1);
      X.each(m, (x, y) => {
        const a = skyIdxAt(V, y);
        const below = X.mget(m, x, y + 1), above = X.mget(m, x, y - 1);
        let c = SKY[Math.min(11, a + 1)];
        if (!below) c = SKY[Math.min(11, a + 3)];
        else if (!X.mget(m, x, y + 2)) c = SKY[Math.min(11, a + 2)];
        else if (!above) c = SKY[Math.max(0, a - 1)];
        B[y * W + x] = c;
      });
      X.free(m);
    }
  }

  function closeGaps(m) {
    for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) {
      if (m.d[y * W + x]) continue;
      if (X.mget(m, x - 1, y) && (X.mget(m, x + 1, y) || X.mget(m, x + 2, y))) X.mset(m, x, y);
    }
  }
  // ================================================================ CITY (cached per view, 255 = transparent)
  function cityLayer(V) {
    return L.cached('city' + V.mode, () => {
      const save = B.slice(); B.fill(255);
      const C = S.CITY;
      // --- far layer: atmospheric violet, a few warm far windows, needle spires
      const mf = X.mask();
      for (const b of C.layers[0].blocks) X.fill(mf, V, b.poly);
      closeGaps(mf); X.clean(mf, 1); X.paint(mf, P.farD);
      // atmospheric haze: the far city lightens toward the horizon glow (a deliberate 3-step dither band)
      const hz0 = X.ny(V, 640), hz1 = X.ny(V, 720);
      X.each(mf, (x, y) => { const f = (y + 0.5 - hz0) / (hz1 - hz0); if (f > 0 && X.dither3(Math.min(1, f), x, y)) B[y * W + x] = P.farL; });
      // upper rim where the far city meets the sky (sky light on roof edges)
      X.each(mf, (x, y) => { if (!X.mget(mf, x, y - 1)) B[y * W + x] = P.farL; });
      for (const b of C.layers[0].blocks) {
        if (b.kind === 'spire') { const m = b.x + b.w / 2; X.stroke([X.toN(V, [m, b.top - 40]), X.toN(V, [m, b.top - 96])], P.farD); }
        // far windows: sparse, dim, deliberate
        const r = L.rng('farwin' + fl(b.x)), sp = 28;
        for (let yy = b.top + 26; yy < 700; yy += 34) for (let xx = b.x + 12; xx < b.x + b.w - 10; xx += sp) {
          if (r() < 0.12) { const p = nI(V, [xx, yy]), s = sz(V, 5), h = sz(V, 8), col = r() < 0.7 ? P.s6 : P.r3; for (let j = 0; j < h; j++) for (let i = 0; i < s; i++) if (X.mget(mf, p[0] + i, p[1] + j) && B[(p[1] + j) * W + p[0] + i] === P.farD) X.set(p[0] + i, p[1] + j, col); }
        }
      }
      X.free(mf);
      // --- mid layer: deep violet blocks, roof rim, roof clutter, antennas
      const mm = X.mask();
      for (const b of C.layers[1].blocks) X.fill(mm, V, b.poly);
      closeGaps(mm); X.clean(mm, 1); X.paint(mm, P.cityM);
      X.each(mm, (x, y) => { if (!X.mget(mm, x, y - 1)) B[y * W + x] = P.cityL; });
      for (const b of C.layers[1].blocks) {
        const r = L.rng('roof' + fl(b.x));
        // roof clutter: vents, a box, a railing
        if (!b.tower && r() < 0.6) {
          const bx = b.x + 10 + r() * (b.w - 40), bw = 10 + r() * 16, bh = 6 + r() * 8;
          const m = X.mask(); X.fill(m, V, [[bx, b.top - bh], [bx + bw, b.top - bh], [bx + bw, b.top], [bx, b.top]]);
          X.each(m, (x, y) => { B[y * W + x] = X.mget(m, x, y - 1) ? P.cityM : P.cityL; }); X.free(m);
        }
        if (r() < 0.35) { // railing: posts every other pixel
          const y0 = fl(X.ny(V, b.top)) - sz(V, 6), xa = fl(X.nx(V, b.x + 4)), xb = fl(X.nx(V, b.x + b.w - 4));
          for (let x = xa; x <= xb; x++) { X.set(x, y0, P.cityM); if ((x - xa) % 3 === 0) for (let y = y0; y < y0 + sz(V, 6); y++) X.set(x, y, P.cityM); }
        }
        if (b.antenna) { const a = b.antenna.map(p => X.toN(V, p)); X.stroke(a, P.cityM); const tip = nI(V, b.antenna[1]); X.set(tip[0], tip[1] + 1, P.cityM); }
      }
      // --- water tower: tank with staves, cone roof, legs and brace
      const T = C.tower;
      if (T) {
        const m = X.mask(); X.fill(m, V, T.tank); X.clean(m, 1);
        const [x0, , x1] = [m.x0, 0, m.x1], stave = Math.max(2, rnd(10 / V.k));
        X.each(m, (x, y) => {
          let c = P.cityM;
          if ((x - x0) % stave === stave - 1) c = P.roof;
          if (x === x1) c = P.cityL;
          if (y === m.y0) c = P.cityL;
          B[y * W + x] = c;
        });
        // hoops
        for (const fy of [0.33, 0.72]) { const y = fl(m.y0 + (m.y1 - m.y0) * fy); for (let x = x0; x <= x1; x++) X.set(x, y, P.roof); }
        X.free(m);
        const mr = X.mask(); X.fill(mr, V, T.roof); X.clean(mr, 1);
        X.each(mr, (x, y) => { B[y * W + x] = (!X.mget(mr, x, y - 1) && x >= (mr.x0 + mr.x1) / 2) ? P.cityL : (!X.mget(mr, x, y - 1) ? P.farD : P.cityM); });
        X.free(mr);
        const lw = sz(V, 5);
        for (const l of T.legs) for (let o = 0; o < lw; o++) X.stroke(l.map(p => { const q = X.toN(V, p); return [q[0] + o, q[1]]; }), P.cityM);
        // finial
        const tp = nI(V, [T.roof[1][0], T.roof[1][1]]); X.set(tp[0], tp[1] - 1, P.cityM);
      }
      X.free(mm);
      const out = B.slice(); B.set(save); return out;
    });
  }

  // windows: regular grid per building, recovered from the shared layout so lit/hero flags match
  function windowList(V) {
    return L.cached('wins' + V.mode, () => {
      const C = S.CITY, list = [];
      const ww = Math.max(2, rnd(12 / V.k)), wh = Math.max(3, rnd(17 / V.k)), spx = rnd(26 / V.k), spy = rnd(34 / V.k);
      for (const w of C.wins) {
        const b = C.layers[1].blocks.find(b => w.x >= b.x && w.x < b.x + b.w);
        if (!b) continue;
        const cols = Math.max(1, fl((b.w - 16) / 26)), ox = b.x + (b.w - cols * 26) / 2 + 6;
        const cI = rnd((w.x - ox) / 26), rI = rnd((w.y - b.top - 18) / 34);
        const bx0 = Math.ceil(X.nx(V, b.x)), bx1 = fl(X.nx(V, b.x + b.w)) - 1, bw = bx1 - bx0 + 1;
        const tot = cols * spx - (spx - ww), x0 = bx0 + fl((bw - tot) / 2) + cI * spx;
        const y0 = Math.ceil(X.ny(V, b.top + 16)) + rI * spy;
        const h = L.h2(fl(w.x), fl(w.y), 7);
        list.push({ x: x0, y: y0, w: ww, h: wh, lit: w.lit, hero: w.hero, on: w.on, type: fl(h * 4), hs: h, fx: w.x + 6, fy: w.y + 9 });
      }
      // the hero windows' switch-on times (shared scene)
      const heroes = C.wins.filter(w => w.hero);
      let k = 0; for (const w of list) if (w.hero) w.at = heroes[k++].on;
      return list;
    });
  }
  // window state at frame f: 0 off, 1 on. one-frame flicker: on, off, on.
  function winState(w, f) {
    if (!w.hero) return w.lit ? 1 : 0;
    const N = rnd(w.at * 24);
    if (f < N) return 0; if (f === N + 1) return 0; if (f === N) return 2; return 1;
  }
  function drawWindow(V, w, st) {
    const big = w.w >= 5;
    for (let j = 0; j < w.h; j++) for (let i = 0; i < w.w; i++) {
      let c = P.cityL;
      if (st) {
        c = P.s10;
        if (w.type === 1 && j >= w.h - (big ? 3 : 1)) c = P.r3;                       // sill / lamp shade
        if (w.type === 2) c = P.y3;
        if (w.type === 3) c = j < w.h / 2 ? P.s10 : P.s9;
        if (i === 0 && j === 0) c = P.s11;
        if (big) { // cutscene scale: mullion, curtain, hot core
          if (i === (w.w >> 1)) c = P.r3;
          if (w.type === 0 && i >= w.w - 2) c = P.r2;
          if (j < 2 && i < 3 && i !== (w.w >> 1)) c = P.s11;
        }
        if (st === 2) c = (i + j) % 2 ? P.s11 : P.y3;      // the switch-on flash frame
      } else if (big) { if (j === 0 || i === 0) c = P.cityM; }
      X.set(w.x + i, w.y + j, c);
    }
    w.probe = [w.x + (w.w >> 1), w.y + (w.h >> 1)]; w.probeC = B[w.probe[1] * W + w.probe[0]];
  }

  // ================================================================ NEAR ROOF + LAUNDRY
  const ROOF = [[1150, 700], [1960, 690], [1960, 800], [1150, 800]];
  function nearRoofLayer(V) {
    return L.cached('roof' + V.mode, () => {
      const save = B.slice(); B.fill(255);
      const m = X.mask(); X.fill(m, V, ROOF);
      X.each(m, (x, y) => { B[y * W + x] = !X.mget(m, x, y - 1) ? P.cityL : (!X.mget(m, x, y - 2) ? P.nite : P.roof); });
      X.free(m);
      const Ld = S.at(0).laundry;
      const mc = X.mask(); X.fill(mc, V, Ld.chimney);
      const brick = Math.max(3, rnd(14 / V.k));
      X.each(mc, (x, y) => {
        let c = P.roof;
        const row = fl((y - mc.y0) / brick), off = row % 2 ? brick : 0;
        if ((y - mc.y0) % brick === 0 || (x - mc.x0 + off) % (brick * 2) === 0) c = P.nite;
        if (x === mc.x1) c = P.cityM;
        B[y * W + x] = c;
      });
      X.free(mc);
      const mk = X.mask(); X.fill(mk, V, Ld.chimneyCap);
      X.each(mk, (x, y) => { B[y * W + x] = y === mk.y0 ? P.farD : P.cityM; }); X.free(mk);
      // pole
      const pw = sz(V, 7), p0 = X.toN(V, Ld.pole[0]), p1 = X.toN(V, Ld.pole[1]);
      for (let o = 0; o < pw; o++) X.stroke([[p0[0] + o - pw / 2, p0[1]], [p1[0] + o - pw / 2, p1[1]]], o === pw - 1 && pw > 1 ? P.cityM : P.nite);
      const out = B.slice(); B.set(save); return out;
    });
  }
  // laundry as a looping cycle: 12 drawings at 8 fps (1.5 s)
  function laundry(fr) {
    const th = (fr % 12) / 12 * Math.PI * 2;
    const A = [1252, 568], Bp = [1772, 548], sag = u => Math.sin(Math.PI * u) * 46;
    const lineAt = u => [L.lerp(A[0], Bp[0], u), L.lerp(A[1], Bp[1], u) + sag(u)];
    const line = []; for (let i = 0; i <= 32; i++) line.push(lineAt(i / 32));
    const cloth = (u0, u1, len, seed, mat) => {
      const cols = 7, rows = 6, grid = [];
      for (let j = 0; j <= rows; j++) {
        const row = [];
        for (let i = 0; i <= cols; i++) {
          const u = L.lerp(u0, u1, i / cols), p = lineAt(u), v = j / rows;
          const gust = Math.sin(th + seed + i * 0.6 - v * 2.2) * 26 * v + Math.sin(2 * th + seed * 2 + i - v * 4) * 7 * v;
          row.push([p[0] - v * v * 30 + gust * 0.9, p[1] + v * len - Math.abs(gust) * 0.18 * v, gust]);
        }
        grid.push(row);
      }
      return { grid, mat, cols, rows };
    };
    return { line, cloths: [cloth(0.16, 0.42, 150, 1, 'sheet'), cloth(0.58, 0.76, 108, 4, 'shirt')], pins: [0.16, 0.29, 0.42, 0.58, 0.76].map(lineAt) };
  }
  const CLOTH_RAMP = { sheet: [P.farL, P.lg2, P.w1, P.w0], shirt: [P.r0, P.r1, P.red, P.s8] };
  function drawLaundry(V, t) {
    const Ld = laundry(fl(t * 8 + 1e-6));
    X.stroke(Ld.line.map(p => X.toN(V, p)), P.ink);
    for (const c of Ld.cloths) {
      const R = CLOTH_RAMP[c.mat], lvl = X.mask(), m = X.mask(), G = c.grid, n = c.cols;
      if (c.mat === 'shirt') { // sleeves: separate hanging pieces, outlined so they read against the body
        for (const [col, sg] of [[0, -1], [n, 1]]) {
          const a = G[0][col], s3 = G[3][col], gs = G[3][col][2] * 0.35;
          const poly = [[a[0] - sg * 2, a[1] + 1], [a[0] + sg * 9, a[1] + 4], [s3[0] + sg * 8 + gs, s3[1] + 2], [s3[0] - sg * 2 + gs, s3[1] + 1]];
          const sm = X.mask(); X.fill(sm, V, poly); X.clean(sm, 1);
          X.each(sm, (x, y) => { const out = (dx, dy) => !X.mget(sm, x + dx, y + dy); B[y * W + x] = (out(0, 1) || out(sg, 0)) ? R[0] : out(-sg, 0) ? R[1] : (sg > 0 ? R[2] : R[1]); });
          X.free(sm);
        }
      }
      // fold field: how much the cloth turns toward / away from the light at each node,
      // interpolated over a 3x3 subdivision so the fold bands follow the cloth smoothly
      const T = (j, i) => { const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1); return (G[j][i1][2] - G[j][i0][2]) / (i1 - i0); };
      const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      const SUB = 3;
      for (let j = 0; j < c.rows; j++) for (let i = 0; i < n; i++) {
        const p00 = G[j][i], p10 = G[j][i + 1], p01 = G[j + 1][i], p11 = G[j + 1][i + 1];
        const t00 = T(j, i), t10 = T(j, i + 1), t01 = T(j + 1, i), t11 = T(j + 1, i + 1);
        const at = (u, v) => lerp2(lerp2(p00, p10, u), lerp2(p01, p11, u), v);
        for (let sj = 0; sj < SUB; sj++) for (let si = 0; si < SUB; si++) {
          const u0 = si / SUB, u1 = (si + 1) / SUB, v0 = sj / SUB, v1 = (sj + 1) / SUB, uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
          const turn = L.lerp(L.lerp(t00, t10, uc), L.lerp(t01, t11, uc), vc);
          const tone = turn > 2.6 ? 3 : turn < -2.6 ? 1 : 2;
          const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
          X.fill(lvl, V, q, tone); X.fill(m, V, q, 1);
        }
      }
      X.clean(m, 2);
      // majority clean of the tones so no orphan pixels
      const tone = (x, y) => X.mget(lvl, x, y) || 2;
      X.each(m, (x, y) => {
        const n = [tone(x - 1, y), tone(x + 1, y), tone(x, y - 1), tone(x, y + 1)], me = tone(x, y);
        let c2 = me; if (n[0] === n[1] && n[0] !== me) c2 = n[0]; else if (n[2] === n[3] && n[2] !== me && n[0] !== me && n[1] !== me) c2 = n[2];
        let col = R[c2];
        const out = (dx, dy) => !X.mget(m, x + dx, y + dy);
        if (out(-1, 0) || out(0, 1)) col = R[0];          // sel-out: shadow side dark
        else if (out(1, 0)) col = R[3];                    // lit side light
        else if (out(0, -1)) col = R[2];                   // hung edge
        B[y * W + x] = col;
      });
      if (c.mat === 'shirt') { // collar and placket
        const t0 = X.toN(V, [(c.grid[0][3][0] + c.grid[0][4][0]) / 2, (c.grid[0][3][1] + c.grid[0][4][1]) / 2]), cx = fl(t0[0]), cy = fl(t0[1]);
        X.set(cx - 1, cy + 1, P.r0); X.set(cx, cy + 2, P.r0); X.set(cx + 1, cy + 1, P.r0); X.set(cx - 2, cy, P.r3); X.set(cx + 2, cy, P.r3);
        const bot = X.toN(V, c.grid[c.rows][4]);
        for (const q of X.polyPts([[cx + 0.5, cy + 3.5], [bot[0], bot[1] - 2]])) if (X.mget(m, q[0], q[1]) && X.mget(m, q[0], q[1] + 1)) B[q[1] * W + q[0]] = (q[1] - cy) % 4 === 1 ? P.r3 : P.r1;
      }
      X.free(lvl); X.free(m);
    }
    // pins
    for (const p of Ld.pins) { const q = nI(V, p); X.set(q[0], q[1], P.lg2); X.set(q[0], q[1] + 1, P.lg1); if (V.k < 3) X.set(q[0], q[1] + 2, P.lg1); }
  }

  // ================================================================ BIRDS
  const BIRD = {
    up: X.sprite(['k.......k', '.k.....k.', '..k...k..', '...kkk...'], { k: 'ink' }),
    mid: X.sprite(['.........', 'kk.....kk', '..kkkkk..', '....k....'], { k: 'ink' }),
    down: X.sprite(['...kkk...', '..k...k..', '.k.....k.', '.........'], { k: 'ink' }),
    upS: X.sprite(['k.....k', '.k...k.', '..kkk..'], { k: 'nite' }),
    midS: X.sprite(['kk...kk', '..kkk..', '...k...'], { k: 'nite' }),
    downS: X.sprite(['..kkk..', '.k...k.', 'k.....k'], { k: 'nite' }),
  };
  function drawBirds(V, t) {
    const F = S.at(L.step(t, 2));
    for (const [k, b] of F.birds.entries()) {
      const fr = b.wing > 0.35 ? 'up' : b.wing < -0.35 ? 'down' : 'mid';
      if (V.k > 3) { const s = BIRD[fr + (k === 2 ? 'S' : '')]; const p = nI(V, [b.x, b.y]); X.blit(s, p[0] - (s.w >> 1), p[1] - 2); }
      else { // close-up: draw the bird's wing curves at this scale
        const s = b.s, wy = b.wing * s * 0.5, pts = [];
        for (let i = 0; i <= 12; i++) { const u = i / 12, x = b.x - s + u * 2 * s, y = b.y - wy * Math.pow(Math.abs(1 - u * 2), 1.4) - Math.sin(u * Math.PI) * s * 0.18 * (1 - b.wing * 0.3); pts.push(X.toN(V, [x, y])); }
        X.stroke(pts, P.ink); X.stroke(pts.map(p => [p[0], p[1] + 1]), P.ink);
      }
    }
  }

  // ================================================================ LEDGE (cached)
  function ledgeLayer(V) {
    return L.cached('ledge' + V.mode, () => {
      const save = B.slice(); B.fill(255);
      const yTop = rnd(X.ny(V, 778)), yCap = rnd(X.ny(V, 792)), yWall = rnd(X.ny(V, 828));
      for (let y = Math.max(0, yTop); y < H; y++) for (let x = 0; x < W; x++) {
        let c;
        if (y < yCap) c = y === yTop ? P.lg2 : P.lg2;
        else if (y < yWall) c = y === yCap ? P.s9 : y === yCap + 1 ? P.lg2 : y >= yWall - 1 ? P.cityL : P.lg1;
        else c = null;
        if (c !== null) B[y * W + x] = c;
      }
      // the ledge top: stone with a few joints and pits
      for (let x = 0; x < W; x++) { const h = L.h2(x, 3, 11); if (h < 0.05) X.set(x, yTop + 1, P.lg1); if (x % 60 === 17) for (let y = yTop; y < yCap; y++) X.set(x, y, P.lg1); }
      for (let x = 0; x < W; x++) if (x % 60 === 17) for (let y = yCap + 2; y < yWall - 1; y++) X.set(x, y, P.farD);
      // bricks: 3-tone bricks (lit lip, body, shadowed underside), recessed mortar, wear marks
      // locked to each brick, and a deliberate falloff toward the bottom of frame.
      const bh = Math.max(4, rnd(28 / V.k)), bw = Math.max(8, rnd(84 / V.k));
      const RAMPB = [P.nite, P.sk0, P.b1, P.b2, P.r1];
      for (let y = yWall; y < H; y++) {
        const row = fl((y - yWall) / bh), yy = (y - yWall) % bh, off = ((row * 7) % 3) * fl(bw / 3) + 5;
        const fall = (y - yWall) / (H - yWall);          // 0 top of wall .. 1 bottom of frame
        for (let x = 0; x < W; x++) {
          const xx = (x + off) % bw, bi = fl((x + off) / bw);
          const v = L.h2(bi, row, 5);
          let k = v < 0.16 ? 1 : v > 0.88 ? 3 : 2;      // brick tone index into RAMPB
          let c;
          if (yy === 0) c = P.mort;                       // bed joint (lit)
          else if (xx === 0) c = P.lg1;                   // head joint (in shade)
          else {
            let kk = k;
            if (yy === 1) kk = Math.min(3, k + 1);        // lit top lip
            else if (yy === bh - 1 || xx === bw - 1) kk = k - 1;   // underside / right edge in shade
            // wear: a short pit or a chipped corner, per brick
            const w1 = L.h2(bi, row, 41), px = 2 + fl(w1 * (bw - 6)), py = 2 + fl(L.h2(bi, row, 42) * (bh - 3));
            if (w1 < 0.55 && yy === py && (xx === px || xx === px + 1 || (w1 < 0.2 && xx === px + 2))) kk = k - 1;
            if (L.h2(bi, row, 43) < 0.25 && yy === 1 && xx <= 2) kk = k - 1;
            // falloff: bottom rows step down one tone through a two-row checker
            const drop = (fall > 0.58 && k > 1) ? 1 : 0;
            c = RAMPB[Math.max(1, kk - drop)];
          }
          if (row === 0 && yy === 0) c = P.nite;          // shadow under the cap
          if (row === 0 && yy === 1 && xx !== 0) c = P.sk0;
          if (fall > 0.58 && (c === P.mort || c === P.lg1)) c = c === P.mort ? P.lg1 : P.farD;
          // rain stains running down from the cap joints: one tone darker, ragged ends
          const sx = (x + 9) % 61, sk = fl((x + 9) / 61), sl = 6 + fl(L.h2(sk, 0, 61) * 22), sw = 2 + fl(L.h2(sk, 1, 61) * 3);
          if (sx < sw && (y - yWall) < sl - (sx === 0 || sx === sw - 1 ? 3 : 0) - fl(L.h2(sk, x, 62) * 2)) {
            c = c === P.b2 ? P.b1 : c === P.b1 ? P.sk0 : c === P.r1 ? P.b2 : c === P.mort ? P.lg1 : c;
          }
          B[y * W + x] = c;
        }
      }
      const out = B.slice(); B.set(save); return out;
    });
  }

  // ================================================================ PLANT
  function drawPlant(V, t) {
    const Pl = S.at(L.step(t, 3)).plant;     // on threes (8 fps)
    // leaves (behind the pot rim)
    Pl.leaves.forEach((lf, i) => {
      const m = X.mask(); X.fill(m, V, lf.poly); X.clean(m, 1);
      const base = lf.dark ? P.g1 : P.g2, shade = lf.dark ? P.g0 : P.g1;
      X.each(m, (x, y) => {
        const out = (dx, dy) => !X.mget(m, x + dx, y + dy);
        let c = base;
        if (out(-1, 0) || out(0, 1) || out(-1, 1)) c = P.g0;
        else if (out(1, 0) || out(0, -1)) c = P.g2;
        else if (out(-2, 0)) c = shade;
        B[y * W + x] = c;
      });
      // highlight on the lit edge of light leaves
      if (!lf.dark) X.each(m, (x, y) => { if (!X.mget(m, x + 1, y) && X.mget(m, x - 1, y) && L.h2(x, y, i) < 0.5) B[y * W + x] = P.g2; });
      // vein
      const a = X.toN(V, lf.vein[0]), b = X.toN(V, lf.vein[1]), mid = [L.lerp(a[0], b[0], 0.2), L.lerp(a[1], b[1], 0.2)], end = [L.lerp(a[0], b[0], 0.75), L.lerp(a[1], b[1], 0.75)];
      for (const p of X.polyPts([mid, end])) if (X.mget(m, p[0], p[1]) && X.mget(m, p[0] + 1, p[1]) && X.mget(m, p[0] - 1, p[1])) X.set(p[0], p[1], shade);
      X.free(m);
    });
    // pot: cylinder bands, rim, soil
    const mp = X.mask(); X.fill(mp, V, Pl.pot); X.clean(mp, 1);
    X.each(mp, (x, y) => {
      let x0 = x, x1 = x; while (X.mget(mp, x0 - 1, y)) x0--; while (X.mget(mp, x1 + 1, y)) x1++;
      const f = (x - x0) / Math.max(1, x1 - x0);
      let c = f < 0.12 ? P.r0 : f < 0.35 ? P.r1 : f < 0.8 ? P.r2 : f < 0.93 ? P.r3 : P.s9;
      if (y === mp.y1) c = P.r0;
      if (y === mp.y0) c = P.sk0;
      B[y * W + x] = c;
    });
    X.free(mp);
    const mr = X.mask(); X.fill(mr, V, Pl.rim); X.clean(mr, 1);
    X.each(mr, (x, y) => {
      const f = (x - mr.x0) / Math.max(1, mr.x1 - mr.x0);
      let c = f < 0.1 ? P.r0 : f < 0.3 ? P.r1 : f < 0.85 ? P.r2 : P.r3;
      if (y === mr.y0) c = f > 0.6 ? P.s9 : P.r3;
      if (y === mr.y1) c = P.r0;
      B[y * W + x] = c;
    });
    X.free(mr);
    // contact shadow on the ledge, falling left (light from the right horizon)
    const yTop = rnd(X.ny(V, 778));
    for (let x = mp.x0 - 3; x <= mp.x1; x++) X.set(x, yTop, P.lg1);
    for (let x = mp.x0 - 5; x <= mp.x1 - 2; x++) X.set(x, yTop + 1, P.lg1);
  }

  // ================================================================ THE WOMAN
  // ramps: [outline, shade, base, light, rim]
  const RAMP = {
    skin: [P.sk0, P.sk1, P.sk2, P.sk3, P.s9],
    skinShade: [P.sk0, P.sk0, P.sk1, P.sk2, P.sk3],
    jacket: [P.r0, P.r1, P.r2, P.r3, P.s9],
    jacketShade: [P.r0, P.r0, P.r1, P.r2, P.r2],
    scarf: [P.y0, P.y1, P.y2, P.y3, P.s11],
    trousers: [P.nite, P.n1, P.n2, P.farD, P.farL],
    trousersShade: [P.nite, P.nite, P.n1, P.n2, P.n2],
    shoe: [P.farD, P.farL, P.w1, P.w0, P.w0],
    hair: [P.ink, P.hair, P.hair, P.cityM, P.r0],
  };
  // per-part lighting: s = shade band (frame px), sd = direction toward the shadow side,
  // dl = lit band (frame px) toward the warm horizon light (from the right)
  const LIGHT = {
    head: { s: 9, sd: [-1, 0.25], dl: 6 },
    neck: { s: 40, sd: [-1, 0.6], dl: 4 },
    torso: { s: 16, sd: [-0.85, 0.5], dl: 7 },
    arm: { s: 11, sd: [-0.45, 0.9], dl: 6 },
    armFar: { s: 8, sd: [-0.45, 0.9], dl: 4 },
    thigh: { s: 13, sd: [-0.35, 0.95], dl: 6 },
    shin: { s: 11, sd: [-1, 0.15], dl: 6 },
    legFar: { s: 9, sd: [0, 1], dl: 4, lit: [0, -1] },
    scarf: { s: 7, sd: [-0.5, 0.85], dl: 5 },
    scarfTail: { s: 7, sd: [0.2, 1], dl: 5, lit: [0.2, -1] },
    shoe: { s: 6, sd: [-0.3, 1], dl: 5 },
    shoeFar: { s: 6, sd: [-0.3, 1], dl: 5 },
    hand: { s: 6, sd: [-0.5, 0.85], dl: 5 },
    handFar: { s: 4, sd: [-0.5, 0.85], dl: 4 },
    ear: { s: 4, sd: [-1, 0.3], dl: 2 },
  };
  const LW = [1, -0.12];   // warm light direction (toward the horizon on the right)

  function partMask(V, p, Wn) {
    const m = X.mask();
    if (p.id === 'hair') {
      X.fill(m, V, p.poly);
      const fl8 = Wn.Q.hairF;
      p.blobs.forEach((b, i) => {
        // hair flutter: the back curls lift one native pixel in a 4-drawing loop
        let dx = 0, dy = 0;
        if (b.u < -0.5 && b.v < 0.2) { const s = [0, 1, 1, 0][(fl8 + i) % 4]; dx = -s * V.k; dy = (i % 2 ? -1 : 0) * s * V.k; }
        const c = X.toN(V, [b.x + dx, b.y + dy]); X.disc(m, c[0], c[1], b.r / V.k);
      });
      // hairline: keep the curls off the face (forehead fringe, temple, behind the ear)
      const hd = Wn.head, cs = Math.cos(-hd.rot), sn = Math.sin(-hd.rot);
      X.each(m, (x, y) => {
        const fx = V.ox + (x + 0.5) * V.k - hd.C[0], fy = V.oy + (y + 0.5) * V.k - hd.C[1];
        const u = (fx * cs - fy * sn) / hd.r, v = (fx * sn + fy * cs) / hd.r;
        const ok = (v < -0.52 - Math.max(0, u - 0.3) * 0.55 + 0.05 * Math.sin(u * 23 + 1)) || (u < 0.2 - Math.max(0, v + 0.32) * 0.8 + 0.05 * Math.sin(v * 21));
        if (!ok) m.d[y * W + x] = 0;
      });
      X.clean(m, 2);
      return m;
    }
    if (p.id === 'mug') return mugMask(V, p, m);
    X.fill(m, V, p.poly); X.clean(m, 2);
    return m;
  }
  // mug: a cylinder in profile with a ring handle, built in native space so it stays crisp
  function mugGeom(V, p) {
    const c = X.toN(V, p.c), hw = 22 / V.k, hh = 26 / V.k;
    const x0 = rnd(c[0] - hw), x1 = rnd(c[0] + hw) - 1, y0 = rnd(c[1] - hh), y1 = rnd(c[1] + hh) - 1;
    return { x0, x1, y0, y1, hc: [x1 + 7 / V.k, (y0 + y1) / 2 - 1 / V.k], hrx: 11 / V.k, hry: 12 / V.k, th: Math.max(1.4, 7 / V.k) };
  }
  function mugMask(V, p, m) {
    const G = mugGeom(V, p);
    for (let y = G.y0; y <= G.y1; y++) for (let x = G.x0; x <= G.x1; x++) {
      const taper = (y - G.y0) / (G.y1 - G.y0) > 0.85 && (x === G.x0 || x === G.x1) && V.k > 3 ? 0 : 1; // tiny base taper
      if (taper) X.mset(m, x, y);
    }
    // handle ring (right half only)
    for (let y = fl(G.hc[1] - G.hry - 1); y <= Math.ceil(G.hc[1] + G.hry + 1); y++) for (let x = G.x1 + 1; x <= Math.ceil(G.hc[0] + G.hrx + 1); x++) {
      const dx = (x + 0.5 - G.hc[0]) / G.hrx, dy = (y + 0.5 - G.hc[1]) / G.hry, d = Math.sqrt(dx * dx + dy * dy);
      const t = G.th / Math.min(G.hrx, G.hry);
      if (d <= 1 && d >= 1 - t) X.mset(m, x, y, 2);
    }
    p.G = G; return m;
  }
  function mugColour(V, p, m, x, y) {
    const G = p.G;
    if (m.d[y * W + x] === 2) { // handle
      const out = !X.mget(m, x + 1, y) || !X.mget(m, x, y - 1);
      return out ? (x > G.hc[0] ? P.t3 : P.t2) : (y > G.hc[1] ? P.t0 : P.t1);
    }
    const f = (x - G.x0) / Math.max(1, G.x1 - G.x0);
    if (y === G.y0) return f > 0.15 ? P.t3 : P.t2;              // rim catching the sky
    if (y === G.y0 + 1 && V.k < 3) return P.t0;                // inner rim shadow (close-up)
    if (y === G.y1) return P.t0;
    if (x === G.x0) return P.t0;
    if (x === G.x1) return P.t3;               // warm-lit edge
    let c = f < 0.28 ? P.t1 : f < 0.72 ? P.t2 : f < 0.86 ? P.t3 : P.t2;
    if (y >= G.y1 - (V.k < 3 ? 2 : 1) && c !== P.t0) c = c === P.t3 ? P.t2 : P.t1;   // foot shadow
    return c;
  }

  function drawWoman(V, Wn) {
    const order = Object.values(Wn.parts).filter(p => p.poly || p.id === 'mug').sort((a, b) => a.z - b.z);
    const masks = order.map(p => partMask(V, p, Wn));
    // label buffer: topmost part per pixel
    LB.fill(0);
    let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
    order.forEach((p, i) => { const m = masks[i]; X.each(m, (x, y) => { LB[y * W + x] = i + 1; }); bx0 = Math.min(bx0, m.x0); by0 = Math.min(by0, m.y0); bx1 = Math.max(bx1, m.x1); by1 = Math.max(by1, m.y1); });
    const zOf = l => l ? order[l - 1].z : -1;
    const shadeOff = Math.max(1, rnd(5 / V.k)), castN = Math.max(1, rnd(7 / V.k));
    order.forEach((p, i) => {
      const m = masks[i], id = i + 1, Rm = RAMP[p.mat] || RAMP.skin, lt = LIGHT[p.id] || { s: 8, sd: [-0.6, 0.8], dl: 5 };
      const sN = Math.max(1, rnd(lt.s / V.k)), dlN = Math.max(1, rnd(lt.dl / V.k));
      const lw = lt.lit || LW, ll = Math.hypot(lw[0], lw[1]), lx = lw[0] / ll, ly = lw[1] / ll;
      const sl = Math.hypot(lt.sd[0], lt.sd[1]), sx = lt.sd[0] / sl, sy = lt.sd[1] / sl;
      X.each(m, (x, y) => {
        if (LB[y * W + x] !== id) return;
        let c;
        if (p.id === 'mug') c = mugColour(V, p, m, x, y);
        else {
          // outline test: a 4-neighbour outside this part that shows something behind it
          let edge = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const qx = x + dx, qy = y + dy;
            if (X.mget(m, qx, qy)) continue;
            const l = (qx >= 0 && qy >= 0 && qx < W && qy < H) ? LB[qy * W + qx] : 0;
            if (zOf(l) < p.z) { edge = true; break; }
          }
          if (edge) {
            let nx = 0, ny = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && !X.mget(m, x + dx, y + dy)) { nx += dx; ny += dy; }
            const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
            const dot = nx * lx + ny * ly;
            c = (dot > 0.5 && ny < 0.3) ? Rm[4] : (dot > 0.1 && ny < 0.45) ? Rm[3] : (ny < -0.7 ? Rm[1] : Rm[0]);
          } else {
            c = Rm[2];
            let lit = false, cast = false;
            for (let d = 1; d <= dlN; d++) {
              const qx = x + rnd(lx * d), qy = y + rnd(ly * d), l = LB[qy * W + qx];
              if (l && l !== id && zOf(l) > p.z) { cast = true; break; }
              if (!X.mget(m, qx, qy)) { lit = true; break; }
            }
            for (let d = 1; d <= castN && !cast; d++) { const l = LB[y * W + x + d]; if (l && l !== id && zOf(l) > p.z && order[l - 1].id !== 'scarfFringe') cast = true; }
            let sh = false;
            for (let d = 1; d <= sN; d++) if (!X.mget(m, x + rnd(sx * d), y + rnd(sy * d))) { sh = true; break; }
            if (cast) c = Rm[1]; else if (lit) c = Rm[3]; else if (sh) c = Rm[1];
            // contact shadow under anything in front
            for (let d = 1; d <= shadeOff; d++) { const l = LB[(y - d) * W + x - (d > 1 ? 1 : 0)]; if (l && l !== id && zOf(l) > p.z && !X.mget(m, x, y - d) === false) { c = Rm[1]; break; } }
          }
        }
        B[y * W + x] = c;
      });
    });
    // orphan clean on shading tones (outlines and features are kept)
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const l = LB[y * W + x]; if (!l) continue;
      const c = B[y * W + x], a = B[y * W + x - 1], b = B[y * W + x + 1], u = B[(y - 1) * W + x], d = B[(y + 1) * W + x];
      if (a === b && u === d && a === u && a !== c && LB[y * W + x - 1] === l && LB[y * W + x + 1] === l && LB[(y - 1) * W + x] === l && LB[(y + 1) * W + x] === l) B[y * W + x] = a;
    }
    // manual anti-aliasing on the silhouette: an in-between tone in the notch at the end of a
    // long stair step (run >= 3). 1:1 diagonals and short steps stay hard, as a pixel artist would.
    const aa = [];
    const isC = (x, y) => x >= 0 && y >= 0 && x < W && y < H && LB[y * W + x] !== 0;
    for (let y = Math.max(1, by0 - 1); y <= Math.min(H - 2, by1 + 1); y++) for (let x = Math.max(1, bx0 - 1); x <= Math.min(W - 2, bx1 + 1); x++) {
      if (LB[y * W + x]) continue;
      for (const [hx, vy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        if (!isC(x + hx, y) || !isC(x, y + vy) || !isC(x + hx, y + vy)) continue;
        if (isC(x - hx, y) || isC(x, y - vy)) continue;
        const longH = isC(x - hx, y + vy) && isC(x - 2 * hx, y + vy) && !isC(x + hx, y - vy);
        const longV = isC(x + hx, y - vy) && isC(x + hx, y - 2 * vy) && !isC(x - hx, y + vy);
        if (!longH && !longV) continue;
        const edge = longH ? B[(y + vy) * W + x] : B[y * W + x + hx];
        const mix = L.mix(PX.RGB[B[y * W + x]], PX.RGB[edge], 0.5);
        aa.push([y * W + x, PX.nearest(mix)]);
        break;
      }
    }
    for (const [i, c] of aa) B[i] = c;
    // ---------------- details per part
    const idx = id => order.findIndex(p => p.id === id) + 1;
    hairDetail(V, Wn, masks[idx('hair') - 1], idx('hair'));
    scarfDetail(V, Wn, masks[idx('scarfTail') - 1], idx('scarfTail'), masks[idx('scarf') - 1], idx('scarf'));
    bodyDetail(V, Wn, idx);
    faceDetail(V, Wn, idx('head'));
    // contact shadow on the ledge top under her
    const yTop = rnd(X.ny(V, 778));
    if (yTop >= 0 && yTop < H) for (let x = bx0 - 4; x <= bx1; x++) {
      let touch = false; for (let k = 1; k <= 3; k++) { const l = LB[(yTop - k) * W + x + 2]; if (l) touch = true; }
      if (touch && !LB[yTop * W + x]) B[yTop * W + x] = P.lg1;
      if (touch && !LB[(yTop + 1) * W + x] && x < bx1 - 6) B[(yTop + 1) * W + x] = P.lg1;
    }
    masks.forEach(m => X.free(m));
  }

  function hairDetail(V, Wn, m, id) {
    const p = Wn.parts.hair, hd = Wn.head;
    // curl highlights: a small "c" of sky-violet on each curl's upper-right, locked to the curl
    const blobs = p.blobs.slice().sort((a, b) => a.y - b.y);
    for (const [bi, b] of blobs.entries()) {
      const c = X.toN(V, [b.x, b.y]), rr = b.r / V.k * (V.k > 3 ? 0.55 : 0.62);
      const steps = V.k > 3 ? 2 + (bi % 2) : Math.max(3, rnd(rr * 1.7));
      const thick = V.k < 3 && rr > 3.5 ? 2 : 1;
      for (let k = 0; k < steps * thick; k++) {
        const kk = k % steps, layer = (k / steps) | 0;
        const a = -2.05 + kk / (steps - 1) * 1.25, r2 = rr - layer;
        const x = fl(c[0] + Math.cos(a) * r2), y = fl(c[1] + Math.sin(a) * r2);
        if (LB[y * W + x] !== id) continue;
        // keep the silhouette edge dark-or-rim, highlight only inside
        if (!X.mget(m, x + 1, y) || !X.mget(m, x, y - 1) || !X.mget(m, x - 1, y)) continue;
        if (V.k > 3 && L.h2(bi, 9, 21) > 0.3 && X.mget(m, x + 2, y - 2) && X.mget(m, x + 3, y - 1) && X.mget(m, x + 1, y - 3)) continue;
        B[y * W + x] = P.cityM;
      }
      if (V.k < 3) { // close-up: a darker core under each curl for depth
        const x = fl(c[0] - rr * 0.3), y = fl(c[1] + rr * 0.45);
        if (LB[y * W + x] === id && X.mget(m, x, y + 1)) B[y * W + x] = P.ink;
      }
    }
    // no orphan highlight pixels: a highlight must touch another highlight
    X.each(m, (x, y) => {
      if (B[y * W + x] !== P.cityM || LB[y * W + x] !== id) return;
      let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && B[(y + dy) * W + x + dx] === P.cityM) n++;
      if (!n) B[y * W + x] = P.hair;
    });
    // warm rim on the front/top curls facing the horizon light
    X.each(m, (x, y) => {
      if (LB[y * W + x] !== id) return;
      if (V.k < 3 && !X.mget(m, x + 1, y) && LB[y * W + x + 1] === 0 && y < fl(X.ny(V, hd.C[1]))) B[y * W + x] = (L.h2(x >> 1, y >> 1, 3) < 0.6) ? P.r0 : P.cityM;
    });
  }

  function scarfDetail(V, Wn, mt, idT, mw, idW) {
    const tail = Wn.parts.scarfTail.spine.map(p => X.toN(V, p));
    // knit ribs across the tail: every few pixels along the spine, locked to the cloth
    const per = Math.max(3, rnd(16 / V.k));
    let acc = 0;
    const lens = [0]; for (let i = 1; i < tail.length; i++) { acc += Math.hypot(tail[i][0] - tail[i - 1][0], tail[i][1] - tail[i - 1][1]); lens.push(acc); }
    X.each(mt, (x, y) => {
      if (LB[y * W + x] !== idT) return;
      const c = B[y * W + x]; if (c !== P.y2 && c !== P.y1 && c !== P.y3) return;
      // nearest spine segment parameter
      let best = 1e9, s = 0;
      for (let i = 1; i < tail.length; i++) {
        const a = tail[i - 1], b = tail[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
        let u = ((x + 0.5 - a[0]) * dx + (y + 0.5 - a[1]) * dy) / l2; u = Math.max(0, Math.min(1, u));
        const px = a[0] + dx * u, py = a[1] + dy * u, d = (px - x - 0.5) ** 2 + (py - y - 0.5) ** 2;
        if (d < best) { best = d; s = lens[i - 1] + u * Math.sqrt(l2); }
      }
      // two dark stripes across the end of the scarf (a knitted border), so the end reads as cloth, not a hand
      const fe = acc - s; if (fl(fe) === 2 || fl(fe) === 5) { B[y * W + x] = P.y0; return; }
      if (c !== P.y2) return;
      if (fl(s) % per === 0 && s > 2) B[y * W + x] = P.y1;
    });
    // fringe: 1 px strands, light and dark alternating
    // (close-up only: at the wide's 480 px a 1 px fringe reads as fingers, so the wide ends on the striped border)
    if (V.k < 2.5) Wn.parts.scarfFringe.lines.forEach((l, k) => X.stroke(l.map(p => X.toN(V, p)), k % 2 ? P.y1 : P.y2));
    // fold across the wrap
    const nk = Wn.neck;
    const fold = [[nk[0] - 22, nk[1] + 8], [nk[0] + 10, nk[1] + 2], [nk[0] + 34, nk[1] + 10]].map(p => X.toN(V, p));
    for (const q of X.polyPts(fold)) if (LB[q[1] * W + q[0]] === idW && X.mget(mw, q[0], q[1] - 1) && X.mget(mw, q[0], q[1] + 1)) B[q[1] * W + q[0]] = P.y1;
    if (V.k < 3) { const f2 = [[nk[0] - 18, nk[1] + 22], [nk[0] + 8, nk[1] + 18], [nk[0] + 28, nk[1] + 24]].map(p => X.toN(V, p)); for (const q of X.polyPts(f2)) if (LB[q[1] * W + q[0]] === idW && X.mget(mw, q[0], q[1] + 1)) B[q[1] * W + q[0]] = P.y1; }
  }

  function bodyDetail(V, Wn, idx) {
    const Pt = Wn.parts;
    const own = (id, q) => LB[q[1] * W + q[0]] === idx(id);
    // hand: finger lines wrapped round the mug
    const hc = X.toN(V, Pt.hand.c);
    const nf = V.k < 3 ? 3 : 2;
    for (let k = 1; k <= nf; k++) {
      const yy = hc[1] - 12 / V.k + k * (26 / V.k) / (nf + 1);
      for (const q of X.polyPts([[hc[0] + 4 / V.k, yy], [hc[0] + 22 / V.k, yy - 1 / V.k]])) if (own('hand', q) && own('hand', [q[0], q[1] - 1]) && own('hand', [q[0], q[1] + 1])) B[q[1] * W + q[0]] = P.sk1;
    }
    // thumb knuckle highlight
    const th = [fl(hc[0] + 8 / V.k), fl(hc[1] - 12 / V.k)]; if (own('hand', th) && own('hand', [th[0], th[1] + 1])) B[th[1] * W + th[0]] = P.sk3;
    // shoe laces and sole line
    for (const id of ['shoe', 'shoeFar']) {
      const s = Pt[id], a = s.ankle, near = id === 'shoe';
      const lace = near ? [[a[0] + 6, a[1] - 14], [a[0] + 30, a[1] - 8]] : [[a[0] + 4, a[1] - 26], [a[0] + 20, a[1] - 34]];
      const pts = X.polyPts(lace.map(p => X.toN(V, p)));
      pts.forEach((q, i) => { if (own(id, q) && i % 2 === 0) B[q[1] * W + q[0]] = P.farL; });
      if (near) { // sole band
        for (let x = 0; x < W; x++) for (const yy of [9, 13]) { const q = nI(V, [0, a[1] + yy]); const xx = x; if (own(id, [xx, q[1]]) && X.nx(V, a[0] - 22) <= xx) B[q[1] * W + xx] = yy === 9 ? P.lg2 : P.lg1; }
      }
    }
    // jacket: cuff band and a hem line
    const arm = Pt.arm.joints.map(p => X.toN(V, p));
    const hand = arm[2], el = arm[1];
    const cuffA = [L.lerp(hand[0], el[0], 0.2), L.lerp(hand[1], el[1], 0.2)];
    const dx = hand[0] - el[0], dy = hand[1] - el[1], dl = Math.hypot(dx, dy), nx = -dy / dl, ny = dx / dl, wdt = 20 / V.k;
    for (const q of X.polyPts([[cuffA[0] - nx * wdt, cuffA[1] - ny * wdt], [cuffA[0] + nx * wdt, cuffA[1] + ny * wdt]])) if (own('arm', q)) B[q[1] * W + q[0]] = P.r1;
    // elbow crease
    const ec = [fl(el[0] + 4 / V.k), fl(el[1] - 10 / V.k)]; if (own('arm', ec)) B[ec[1] * W + ec[0]] = P.r1;
    // cloth folds: a shade line with a one-pixel light lip above, only on base-tone pixels of the part
    const crease = (id, pts, hl = true) => {
      const Rm = RAMP[Pt[id].mat], q = X.polyPts(L.smooth(pts.map(p => X.toN(V, p)), false, 3));
      q.forEach((a, i) => {
        if (!own(id, a) || B[a[1] * W + a[0]] !== Rm[2]) return;
        B[a[1] * W + a[0]] = Rm[1];
        if (hl && i > 0 && i < q.length - 1 && own(id, [a[0], a[1] - 1]) && B[(a[1] - 1) * W + a[0]] === Rm[2]) B[(a[1] - 1) * W + a[0]] = Rm[3];
      });
    };
    const ax = (a, b, u, off) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]); return [a[0] + d[0] * u + d[1] / l * off, a[1] + d[1] * u - d[0] / l * off]; };
    const hip = [516, 782], knee = [662, 606], ankle = [706, 784];
    crease('thigh', [ax(hip, knee, 0.7, 8), ax(hip, knee, 0.76, -6), ax(hip, knee, 0.74, -20)]);
    crease('thigh', [ax(hip, knee, 0.84, 4), ax(hip, knee, 0.88, -10)]);
    crease('thigh', [ax(hip, knee, 0.3, -6), ax(hip, knee, 0.4, -22)], false);
    crease('shin', [ax(knee, ankle, 0.8, 12), ax(knee, ankle, 0.84, -2)]);
    crease('shin', [ax(knee, ankle, 0.9, 10), ax(knee, ankle, 0.93, -6)], false);
    crease('legFar', [[884, 768], [880, 790]], false); crease('legFar', [[902, 766], [898, 788]], false); crease('legFar', [[700, 772], [690, 794]], false);
    const sx = Pt.torso.sx, sy = Pt.torso.sy;
    crease('torso', [[sx - 40, sy + 150], [sx - 18, sy + 160], [sx + 4, sy + 158]]);
    crease('torso', [[sx - 34, sy + 172], [sx - 10, sy + 180]]);
    crease('torso', [[sx - 22, sy + 40], [sx - 14, sy + 90]], false);
    const armJ = Pt.arm.joints;
    crease('arm', [ax(armJ[1], armJ[2], 0.45, 8), ax(armJ[1], armJ[2], 0.5, -6)]);
    crease('arm', [ax(armJ[0], armJ[1], 0.75, 9), ax(armJ[0], armJ[1], 0.82, -4)], false);
    // knee: a crease where the shin meets the thigh
    const kn = nI(V, [652, 618]); for (let k = 0; k < sz(V, 10); k++) { const q = [kn[0] - k, kn[1] + k]; if (own('shin', q) || own('thigh', q)) B[q[1] * W + q[0]] = P.n1; }
  }

  // face: drawn pixel by pixel from the head's own frame, so a tilted head carries its features
  function faceDetail(V, Wn, idHead) {
    const hd = Wn.head, Q = Wn.Q, Po = Wn.pose, Hn = (u, v) => X.toN(V, hd.H([u, v]));
    const at = (u, v) => { const p = Hn(u, v); return [fl(p[0]), fl(p[1])]; };
    const onHead = q => LB[q[1] * W + q[0]] === idHead;
    const put = (q, c) => { if (onHead(q)) B[q[1] * W + q[0]] = c; };
    const lid = Math.max(Po.lid, Q.blink);
    const smile = Po.smile, purse = Po.purse;
    if (V.k > 3) {
      // ---------- WIDE: a 28-pixel head; every feature is 1-3 hand-placed pixels
      const e = at(0.6, -0.12);
      const up = Po.wLook > 0.5 ? 1 : 0;
      if (lid >= 0.9) { put([e[0] - 1, e[1]], P.sk0); put([e[0], e[1] + 1], P.ink); put([e[0] + 1, e[1] + 1], P.ink); put([e[0] + 2, e[1]], P.ink); }
      else if (lid >= 0.3) { put([e[0], e[1]], P.ink); put([e[0] + 1, e[1]], P.ink); put([e[0] + 2, e[1] - 1], P.ink); put([e[0], e[1] - 1], P.sk1); put([e[0] + 1, e[1] - 1], P.sk1); }
      else {
        put([e[0], e[1]], P.w1); put([e[0] + 1, e[1]], P.ink);                       // white, iris (front)
        put([e[0], e[1] - 1], P.ink); put([e[0] + 1, e[1] - 1], P.ink); put([e[0] + 2, e[1] - 1 - up], P.ink); // lid line + lash flick
        if (up) put([e[0] + 1, e[1]], P.ink), put([e[0] + 1, e[1] + 1], P.sk1);
      }
      // brow (soft dark brown at this size so the eye stays the darkest mark)
      const bl = Po.wLook * 0.06 - Po.wBlow * 0.02;
      for (const q of X.polyPts([Hn(0.46, -0.38 - bl), Hn(0.7, -0.38 - bl)])) put(q, P.sk0);
      // nostril
      put(at(0.86, 0.2), P.sk1);
      // mouth
      const mo = at(0.84, 0.48);
      if (purse > 0.5) { put([mo[0], mo[1]], P.sk0); put([mo[0] + 1, mo[1]], P.r0); }
      else { put([mo[0], mo[1]], P.sk0); put([mo[0] - 1, mo[1] - (smile > 0.4 ? 1 : 0)], P.sk0); if (smile > 0.4) put([mo[0] - 1, mo[1] + 1], P.sk3); }
      // cheek: warm blush, bigger when puffed
      const ck = at(0.5, 0.2);
      put(ck, P.r1); put([ck[0] + 1, ck[1]], P.r1); if (Po.puff > 0.5) { put([ck[0], ck[1] + 1], P.r1); put([ck[0] + 1, ck[1] + 1], P.r1); }
      // earring: a 3x3 gold hoop
      const er = at(-0.06, 0.44);
      X.set(er[0], er[1] - 1, P.y2); X.set(er[0] - 1, er[1], P.y1); X.set(er[0] + 1, er[1], P.y3); X.set(er[0], er[1] + 1, P.y0);
    } else {
      // ---------- CLOSE-UP: a 64-pixel head; features are drawn shapes, cleaned
      const open = 1 - lid;
      // eye: almond, dark iris at the front, one catch-light, upper lash line with a flick
      const em = X.mask();
      X.fillN(em, L.smooth([Hn(0.47, -0.1), Hn(0.58, -0.17 * open - 0.035), Hn(0.69, -0.085), Hn(0.58, -0.045)], true, 5));
      X.each(em, (x, y) => { if (onHead([x, y])) B[y * W + x] = (x < em.x0 + (em.x1 - em.x0) * 0.35) ? P.w1 : P.ink; });
      if (open > 0.5) { const cl = Hn(0.62, -0.13); put([fl(cl[0]), fl(cl[1])], P.w0); }
      X.free(em);
      const lash = [Hn(0.44, -0.12), Hn(0.52, -0.18 * open - 0.07), Hn(0.6, -0.2 * open - 0.065), Hn(0.7, -0.095)];
      for (const q of X.polyPts(L.smooth(lash, false, 4))) put(q, P.ink);
      const fl1 = Hn(0.71, -0.12), fl2 = Hn(0.75, -0.15); put([fl(fl1[0]), fl(fl1[1])], P.ink); put([fl(fl2[0]), fl(fl2[1])], P.ink);
      // lid crease
      for (const q of X.polyPts(L.smooth([Hn(0.48, -0.2), Hn(0.58, -0.25), Hn(0.66, -0.21)], false, 3))) if (B[q[1] * W + q[0]] !== P.ink) put(q, P.sk1);
      // brow: a tapered stroke
      const bl = Po.wLook * 0.06 - Po.wBlow * 0.02;
      const bm = X.mask(); X.fillN(bm, L.limb([Hn(0.41, -0.33 - bl), Hn(0.56, -0.39 - bl), Hn(0.72, -0.345 - bl)], [5.5 / V.k * 0.9, 6.5 / V.k * 0.8, 2.6 / V.k * 0.8]));
      X.clean(bm, 1); X.each(bm, (x, y) => put([x, y], P.hair)); X.free(bm);
      // nostril and nose-wing
      for (const q of X.polyPts([Hn(0.84, 0.215), Hn(0.9, 0.245)])) put(q, P.sk1);
      put(at(0.8, 0.17), P.sk1);
      // lips: upper lip tone, mouth line, lower-lip light
      const sm = smile;
      const mouth = purse > 0.3 ? [Hn(0.86, 0.44), Hn(0.94, 0.47), Hn(0.86, 0.51)] : [Hn(0.77, 0.47 - sm * 0.04), Hn(0.83, 0.49 + sm * 0.03), Hn(0.91, 0.455)];
      for (const q of X.polyPts(L.smooth(mouth, false, 4))) put(q, P.sk0);
      const ul = [Hn(0.84, 0.43), Hn(0.88, 0.44)]; for (const q of X.polyPts(ul)) if (B[q[1] * W + q[0]] === P.sk2 || B[q[1] * W + q[0]] === P.sk3) put(q, P.r1);
      for (const q of X.polyPts([Hn(0.82, 0.53), Hn(0.87, 0.53)])) if (B[q[1] * W + q[0]] === P.sk2 || B[q[1] * W + q[0]] === P.sk1) put(q, P.sk3);
      const cn = at(0.77, 0.45 - sm * 0.05); put(cn, P.sk0); // smile corner
      // cheekbone light (sk3 arc) and a small warm blush under it, no dither on the face
      for (const q of X.polyPts(L.smooth([Hn(0.36, 0.08), Hn(0.48, 0.04), Hn(0.6, 0.08)], false, 3))) if (B[q[1] * W + q[0]] === P.sk2) put(q, P.sk3);
      const bm2 = X.mask(); X.fillN(bm2, L.smooth([Hn(0.4, 0.17), Hn(0.52, 0.14), Hn(0.62, 0.19), Hn(0.52, 0.26)], true, 4));
      X.each(bm2, (x, y) => { if (B[y * W + x] === P.sk2) put([x, y], P.r1); }); X.free(bm2);
      // ear inner line
      const ear = [Hn(-0.08, 0.04), Hn(-0.02, 0.14), Hn(-0.08, 0.26)];
      for (const q of X.polyPts(L.smooth(ear, false, 4))) if (B[q[1] * W + q[0]] === P.sk1 || B[q[1] * W + q[0]] === P.sk2) B[q[1] * W + q[0]] = P.sk0;
      // earring: a pixel hoop, light top-right
      const ec = Hn(-0.06, 0.48), R = 6.5 / V.k;
      const ring = [];
      for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; ring.push([fl(ec[0] + Math.cos(a) * R), fl(ec[1] + Math.sin(a) * R)]); }
      const seen = new Set();
      for (const q of ring) { const key = q[0] + ',' + q[1]; if (seen.has(key)) continue; seen.add(key); const a = Math.atan2(q[1] + 0.5 - ec[1], q[0] + 0.5 - ec[0]); X.set(q[0], q[1], a < -0.3 && a > -2 ? P.y3 : a > 0.6 && a < 2.6 ? P.y0 : P.y2); }
    }
  }

  // ================================================================ STEAM: pixel particles, palette-blended
  const STEAM_CANDS = [P.w0, P.w1, P.lg2, P.farL, P.s4, P.s5, P.s6, P.s7, P.s8, P.cityL, P.farD, P.mort];
  const steamCol = {};
  function steamPix(x, y, a) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const bg = B[y * W + x], key = bg * 16 + rnd(a * 15);
    if (steamCol[key] === undefined) { const c0 = PX.RGB[bg], c1 = PX.RGB[P.w0]; steamCol[key] = PX.nearest(L.mix(c0, c1, rnd(a * 15) / 15), STEAM_CANDS.concat([bg])); }
    B[y * W + x] = steamCol[key];
  }
  const SA = new Float32Array(W * H);
  // a deterministic particle plume: one puff born every 1/12 s, each with its own hashed spread,
  // rise speed and sway; it grows and thins as it climbs; the breath (wBlow) bends it right.
  function drawSteam(V, Wn, t) {
    const t12 = L.step(t, 2), blow = Wn.pose.wBlow, top = Wn.mugTop, touched = [];
    const life = 1.7, dt = 1 / 24, cu = V.k < 3;
    for (let n = Math.floor((t12 - life) / dt) - 1; n <= Math.floor(t12 / dt + 1e-6); n++) {
      const age = t12 - n * dt; if (age < 0 || age > life) continue;
      const r1 = L.h2(n, 1, 77), r2 = L.h2(n, 2, 77), r3 = L.h2(n, 3, 77), u = age / life;
      if (r3 < 0.12) continue;                                   // gaps: a plume, not a pipe
      const rise = age * (62 + r2 * 34);
      const sway = Math.sin(age * 3.1 + r3 * 6.283) * (3 + 15 * u) + Math.sin(age * 5.3 + r1 * 9) * 3 * u;
      const drift = u * u * 22 * (1 - blow) + rise * 0.95 * blow;
      const x = top[0] + (r1 - 0.5) * 24 * (1 - 0.3 * u) + sway + drift, y = top[1] - 2 - rise * (1 - blow * 0.5);
      const p = X.toN(V, [x, y]);
      const rad = (cu ? 2.0 : 1.0) + u * (cu ? 3.6 : 1.7);
      const alpha = Math.pow(1 - u, 1.05) * Math.min(1, age * 8) * (0.78 + 0.22 * r2);
      for (let yy = fl(p[1] - rad); yy <= p[1] + rad; yy++) for (let xx = fl(p[0] - rad); xx <= p[0] + rad; xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const d = Math.hypot(xx + 0.5 - p[0], yy + 0.5 - p[1]) / rad; if (d > 1) continue;
        const av = alpha * (d < 0.5 ? 1 : 0.6), q = yy * W + xx;
        if (!SA[q]) touched.push(q);
        if (av > SA[q]) SA[q] = av;
      }
    }
    for (const q of touched) {
      const a = SA[q]; SA[q] = 0;
      const lv = a > 0.52 ? 0.8 : a > 0.27 ? 0.5 : a > 0.1 ? 0.25 : 0;
      if (lv) steamPix(q % W, (q / W) | 0, lv);
    }
  }

  // ================================================================ STAR
  function drawStar(V, t) {
    const p = nI(V, [1548, 146]); if (p[0] < 0 || p[0] >= W || p[1] < 0) return 0;
    const a = 0.75 + 0.25 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1);
    X.set(p[0], p[1], P.w0);
    if (a > 0.72) { X.set(p[0] - 1, p[1], P.s10); X.set(p[0] + 1, p[1], P.s10); X.set(p[0], p[1] - 1, P.s10); X.set(p[0], p[1] + 1, P.s10); }
    if (a > 0.9) { X.set(p[0] - 2, p[1], P.s6); X.set(p[0] + 2, p[1], P.s6); X.set(p[0], p[1] - 2, P.s6); X.set(p[0], p[1] + 2, P.s6); }
    return a;
  }

  // ================================================================ HD LIGHT PASS (full resolution, on ones)
  const BRIGHT = new Set([P.s10, P.s11, P.w0, P.y3, P.s9]);
  const em = L.canvas(W, H), eg = em.getContext('2d'), eimg = eg.createImageData(W, H);
  const blurC = L.canvas(240, 135), bg2 = blurC.getContext('2d');
  function glowAt(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.35, `rgba(${col},${a * 0.45})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function lightPass(V, t, f, starA, Wn, wins) {
    const toS = (fx, fy) => [(fx - V.ox) / V.k * 4, (fy - V.oy) / V.k * 4];
    const z = 4 / V.k;
    // 1) bloom from the bright palette entries (windows, horizon, steam, rims)
    const d = eimg.data, yL = X.ny(V, 776);
    for (let i = 0; i < W * H; i++) {
      const c = B[i], y = (i / W) | 0; let k = 0;
      if (!LB[i] && y < yL) k = (c === P.s11 || c === P.y3) ? 1 : c === P.s10 ? 0.8 : c === P.s9 ? 0.3 : 0;
      else if (LB[i] && c === P.s9) k = 0.55;
      const rgb = PX.RGB[c]; d[i * 4] = rgb[0] * k; d[i * 4 + 1] = rgb[1] * k; d[i * 4 + 2] = rgb[2] * k; d[i * 4 + 3] = 255;
    }
    eg.putImageData(eimg, 0, 0);
    bg2.globalCompositeOperation = 'copy'; bg2.filter = 'blur(3px)'; bg2.drawImage(em, 0, 0, 240, 135); bg2.filter = 'none';
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.42; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(blurC, 0, 0, 1920, 1080); g.restore();
    // 2) window halos (warm, soft); hero windows breathe in after their flicker
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const w of wins) {
      const st = winState(w, f); if (!st) continue;
      if (w.probe[0] < 0 || w.probe[0] >= W || w.probe[1] < 0 || w.probe[1] >= H || B[w.probe[1] * W + w.probe[0]] !== w.probeC) continue;   // hidden: no halo
      let a = 0.16;
      if (w.hero) { const N = rnd(w.at * 24), age = f - N; a = st === 2 ? 0.42 : Math.min(0.32, 0.12 + age * 0.03) * (age < 6 ? 1.25 : 1); }
      const s = [(w.x + w.w / 2) * 4, (w.y + w.h / 2) * 4];
      glowAt(s[0], s[1], (w.hero ? 46 : 26) * Math.sqrt(z), '255,176,96', a);
    }
    // 3) the star: halo + a thin cross flare, twinkling on ones
    if (starA) {
      const s = toS(1548, 146); glowAt(s[0] + 2, s[1] + 2, 38, '255,236,200', 0.22 * starA);
      const fl2 = (dx, dy, len) => { const gr = g.createLinearGradient(s[0] + 2, s[1] + 2, s[0] + 2 + dx * len, s[1] + 2 + dy * len); gr.addColorStop(0, `rgba(255,240,210,${0.5 * starA})`); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(s[0] + 2, s[1] + 2); g.lineTo(s[0] + 2 + dx * len, s[1] + 2 + dy * len); g.stroke(); };
      const len = 26 + 22 * Math.max(0, starA - 0.7) / 0.3; fl2(1, 0, len); fl2(-1, 0, len); fl2(0, 1, len * 0.7); fl2(0, -1, len * 0.7);
    }
    // 4) antenna beacons: slow red pulse
    for (const b of S.CITY.layers[1].blocks) if (b.antenna && b.r > 0.8 && !b.tower) {
      const on = Math.sin(t * Math.PI * 2 * 0.7 + b.r * 9) > 0.35;
      const p = nI(V, b.antenna[1]);
      if (on) { X.set(p[0], p[1], P.red); }
      const s = [(p[0] + 0.5) * 4, (p[1] + 0.5) * 4];
      if (on) glowAt(s[0], s[1], 22 * z, '255,90,70', 0.35);
    }
    g.restore();
    // 5) rim of horizon light on her profile + warm spill on mug and steam (soft, low)
    const hd = Wn.head;
    g.save(); g.globalCompositeOperation = 'screen';
    const face = toS(hd.C[0] + hd.r * 1.15, hd.C[1] + hd.r * 0.2);
    glowAt(face[0], face[1], 120 * z, '255,150,90', 0.1);
    const mug = toS(Wn.mugTop[0] + 10, Wn.mugTop[1] - 40);
    glowAt(mug[0], mug[1], 90 * z, '255,190,150', 0.06);
    // horizon breath: the warm band behind the city glows a touch
    const hz = toS(1400, 700);
    glowAt(hz[0], hz[1], 700 * z, '255,170,110', 0.07);
    g.restore();
    // 6) vignette
    g.save(); const vg = g.createRadialGradient(960, 560, 380, 960, 540, 1250);
    vg.addColorStop(0, 'rgba(16,12,32,0)'); vg.addColorStop(1, 'rgba(16,12,32,0.42)'); g.fillStyle = vg; g.globalCompositeOperation = 'multiply'; g.fillRect(0, 0, 1920, 1080); g.restore();
  }

  // ================================================================ FRAME
  function overlay(layer) { for (let i = 0; i < W * H; i++) { const c = layer[i]; if (c !== 255) B[i] = c; } }
  window.draw = function (mode, t) {
    const V = VIEWS[mode] || VIEWS.wide; if (mode === 'cu') t = S.CAMS.cu.t;
    const f = rnd(t * 24);
    B.set(skyLayer(V));
    drawClouds(V, t);
    const starA = drawStar(V, t);
    overlay(cityLayer(V));
    const wins = windowList(V);
    for (const w of wins) drawWindow(V, w, winState(w, f));
    drawBirds(V, t);
    overlay(nearRoofLayer(V));
    drawLaundry(V, t);
    overlay(ledgeLayer(V));
    drawPlant(V, t);
    const Q = Wm.sheet(t), Wn = Wm.build(Q, V.k);
    drawWoman(V, Wn);
    drawSteam(V, Wn, t);
    // antenna beacons are drawn into the pixel buffer inside lightPass, so flush after a dry run
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    for (const b of S.CITY.layers[1].blocks) if (b.antenna && b.r > 0.8 && !b.tower) { const on = Math.sin(t * Math.PI * 2 * 0.7 + b.r * 9) > 0.35; const p = nI(V, b.antenna[1]); if (on) X.set(p[0], p[1], P.red); }
    g.drawImage(X.flush(), 0, 0, 1920, 1080);
    lightPass(V, t, f, starA, Wn, wins);
  };
  window.PX_INFO = { colours: PX.NCOL };
  window.PX_STATS = function (mode, t) {
    const t0 = performance.now(); for (let i = 0; i < 24; i++) draw(mode, t + i / 24); const ms = (performance.now() - t0) / 24;
    const used = new Set(); for (let i = 0; i < W * H; i++) used.add(B[i]);
    return { ms, used: used.size, unused: Object.keys(P).filter(n => !used.has(P[n])) };
  };
  window.READY = true;
})();
