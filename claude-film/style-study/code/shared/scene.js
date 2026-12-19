// scene.js: THE MOMENT, described once, drawn by every style.
// "First Lights": dusk on a city rooftop. A young woman sits on the parapet in profile,
// facing right, a mug on her raised knee. She blows on her tea, birds cross, she looks up,
// three windows in the skyline switch on. 6.0 s, 1920x1080, 24 fps.
//
// SCENE.at(t) returns plain geometry in frame pixels (x right, y down). Every shape is a
// closed polygon (array of [x,y]) or a polyline, so a renderer can fill it, cut it,
// ink it, wash it, pixelate it or extrude it. Colours are the canonical palette; a style
// remaps them. Time is continuous; a style steps it (on twos, threes) itself.
//
// SCENE.CAMS.wide / SCENE.CAMS.cu are the two framings (centre + zoom).
(function () {
  const L = window.LIB;
  const S = {};
  S.DUR = 6.0;
  S.CAMS = {
    wide: { cx: 960, cy: 540, zoom: 1 },
    cu: { cx: 640, cy: 500, zoom: 2.35, t: 2.95 },   // close-up still: the look up, small smile
  };
  // canonical palette (materials). Styles map these to their own inks / papers / pixels.
  S.PAL = {
    skyTop: '#1d2150', skyMid: '#6b3f7a', skyLow: '#d9687a', skyGlow: '#f4a66a', horizon: '#ffd28a',
    star: '#fff6d8',
    cityFar: '#7c5a86', cityMid: '#3e2c55', cityNear: '#2a1f3d', windowOff: '#4b3a63', windowOn: '#ffd27a',
    roofR: '#2b2140', chimney: '#3a2a48', pole: '#1e1830', line: '#1a1426',
    sheet: '#f2ece4', shirt: '#c8443b',
    ledgeTop: '#a89aa0', ledgeFace: '#8a7c86', brick: '#7b4a48', brickDark: '#5e3637', mortar: '#9a7d7b',
    pot: '#c06a43', potDark: '#8d4b30', leaf: '#3f7a52', leafDark: '#2b5a3c',
    skin: '#8d5a3b', skinShade: '#6e432b', hair: '#1f1612', lips: '#6a3428',
    jacket: '#b5512f', jacketShade: '#8a3a22', scarf: '#e0a32a', scarfShade: '#b77f17',
    trousers: '#2f3a5e', trousersShade: '#232c49', shoe: '#efe9e0', sole: '#bdb3a6',
    mug: '#2f8f8a', mugShade: '#226a66', steam: '#fff4ea', earring: '#f0c55a', eye: '#1a120e', white: '#f6efe6',
    bird: '#1a1426',
  };

  const R = L.rng('first-lights-city');
  // ---------------------------------------------------------------- skyline
  // three depth layers of blocks; mid layer carries windows; three windows switch on.
  function buildCity() {
    const layers = [];
    const mk = (name, yBase, hMin, hMax, wMin, wMax, x0, x1, seed, roofs) => {
      const r = L.rng(seed), blocks = []; let x = x0;
      while (x < x1) {
        const w = wMin + r() * (wMax - wMin), h = hMin + r() * (hMax - hMin);
        blocks.push({ x, w, top: yBase - h, base: yBase, kind: roofs ? (r() < 0.25 ? 'step' : r() < 0.4 ? 'spire' : 'flat') : 'flat', r: r() });
        x += w + (r() < 0.3 ? r() * 14 : 0);
      }
      layers.push({ name, blocks });
    };
    mk('far', 760, 170, 360, 60, 150, -40, 1960, 'far', true);
    mk('mid', 780, 90, 250, 80, 190, -60, 1980, 'mid', true);
    // shape the mid layer: keep it low behind her head (x 420..760) so she reads against sky
    for (const b of layers[1].blocks) {
      const cx = b.x + b.w / 2;
      if (cx > 380 && cx < 800) b.top = Math.max(b.top, 640 + b.r * 30);
      if (cx > 960 && cx < 1120) { b.top = Math.min(b.top, 470); b.tower = true; }   // the water-tower building
    }
    for (const b of layers[0].blocks) { const cx = b.x + b.w / 2; if (cx > 400 && cx < 780) b.top = Math.max(b.top, 560 + b.r * 40); }
    // polygons
    for (const Lr of layers) for (const b of Lr.blocks) {
      const p = [];
      p.push([b.x, b.base]);
      if (b.kind === 'step' && b.w > 90) {
        const s = b.w * 0.22, d = 26;
        p.push([b.x, b.top + d], [b.x + s, b.top + d], [b.x + s, b.top], [b.x + b.w - s, b.top], [b.x + b.w - s, b.top + d], [b.x + b.w, b.top + d]);
      } else if (b.kind === 'spire' && Lr.name === 'far') {
        const m = b.x + b.w / 2;
        p.push([b.x, b.top], [m - 8, b.top], [m - 3, b.top - 60], [m, b.top - 95], [m + 3, b.top - 60], [m + 8, b.top], [b.x + b.w, b.top]);
      } else p.push([b.x, b.top], [b.x + b.w, b.top]);
      p.push([b.x + b.w, b.base]);
      b.poly = p;
      // antennas
      b.antenna = (Lr.name === 'mid' && b.r > 0.72) ? [[b.x + b.w * 0.7, b.top], [b.x + b.w * 0.7, b.top - 34 - b.r * 30]] : null;
    }
    // windows on the mid layer
    const wins = []; const wr = L.rng('windows');
    for (const b of layers[1].blocks) {
      const cols = Math.max(1, Math.floor((b.w - 16) / 26)), rows = Math.max(1, Math.floor((b.base - b.top - 30) / 34));
      const ox = b.x + (b.w - cols * 26) / 2 + 6;
      for (let rI = 0; rI < Math.min(rows, 6); rI++) for (let cI = 0; cI < cols; cI++) {
        const x = ox + cI * 26, y = b.top + 18 + rI * 34;
        if (y > 760) continue;
        if (wr() < 0.55) wins.push({ x, y, w: 13, h: 18, lit: wr() < 0.45, flick: wr() });
      }
    }
    // the three that switch on, in order, left to right across the frame
    const pick = (tx, ty) => { let best = null, bd = 1e9; for (const w of wins) { if (w.lit) continue; const d = Math.hypot(w.x - tx, w.y - ty); if (d < bd) { bd = d; best = w; } } return best; };
    const ons = [[870, 640, 1.2], [1180, 560, 2.4], [1460, 620, 3.6]];
    for (const [x, y, at] of ons) { const w = pick(x, y); if (w) { w.on = at; w.hero = true; } }
    // the water tower
    const tb = layers[1].blocks.find(b => b.tower);
    let tower = null;
    if (tb) {
      const cx = tb.x + tb.w * 0.55, top = tb.top;
      tower = {
        tank: [[cx - 34, top - 70], [cx + 34, top - 70], [cx + 34, top - 22], [cx - 34, top - 22]],
        roof: [[cx - 40, top - 70], [cx, top - 102], [cx + 40, top - 70]],
        legs: [[[cx - 28, top - 22], [cx - 34, top]], [[cx + 28, top - 22], [cx + 34, top]], [[cx - 30, top - 10], [cx + 30, top - 10]]],
      };
    }
    return { layers, wins, tower };
  }
  const CITY = buildCity();
  S.CITY = CITY;

  // ---------------------------------------------------------------- the woman
  // pose keys over the 6 s: rest -> blow (1.0-2.0) -> look up (2.4-3.6) -> rest
  const POSE = {
    rest: { hand: [668, 592], elbow: [585, 662], headRot: 0, headDy: 0, smile: 0.15, lid: 0.0, mugTilt: 0 },
    blow: { hand: [652, 498], elbow: [598, 606], headRot: 0.07, headDy: 4, smile: -0.2, lid: 0.35, mugTilt: -0.05, purse: 1 },
    look: { hand: [664, 584], elbow: [586, 656], headRot: -0.24, headDy: -3, smile: 0.7, lid: 0.0, mugTilt: 0 },
  };
  function poseAt(t) {
    const E = L.ease.io;
    const blowIn = E(L.seg(t, 0.85, 1.35)), blowOut = E(L.seg(t, 1.95, 2.45));
    const lookIn = E(L.seg(t, 2.35, 2.95)), lookOut = E(L.seg(t, 4.2, 5.1));
    const wBlow = blowIn * (1 - blowOut), wLook = lookIn * (1 - lookOut);
    const out = {};
    for (const k of Object.keys(POSE.rest)) {
      const a = POSE.rest[k];
      if (Array.isArray(a)) out[k] = [a[0] + (POSE.blow[k][0] - a[0]) * wBlow + (POSE.look[k][0] - a[0]) * wLook, a[1] + (POSE.blow[k][1] - a[1]) * wBlow + (POSE.look[k][1] - a[1]) * wLook];
      else out[k] = a + (POSE.blow[k] - a) * wBlow + (POSE.look[k] - a) * wLook;
    }
    out.purse = wBlow; out.wBlow = wBlow; out.wLook = wLook;
    // blowing: cheeks puff a touch at 1.45-1.9
    out.puff = E(L.seg(t, 1.4, 1.55)) * (1 - E(L.seg(t, 1.85, 2.0)));
    // breathing
    out.breath = Math.sin(t / 3.0 * Math.PI * 2) * 2.2;
    // a blink at 0.55 and 4.6
    const blink = tt => { const d = Math.abs(t - tt); return d < 0.09 ? 1 - d / 0.09 : 0; };
    out.blink = Math.max(blink(0.55), blink(4.62));
    return out;
  }

  function headShape(C, r, rot) {
    // profile facing right, unit = r. Control points, then smoothed.
    const ctrl = [[0.05, -1.02], [0.6, -0.8], [0.84, -0.34], [0.86, -0.1], [1.02, 0.14], [1.03, 0.2], [0.88, 0.29], [0.92, 0.4], [0.86, 0.47], [0.9, 0.55], [0.82, 0.8], [0.56, 0.97], [0.2, 0.9], [-0.1, 0.7], [-0.45, 0.55], [-0.86, 0.12], [-0.8, -0.55], [-0.45, -0.92]];
    const pts = L.smooth(ctrl.map(p => [C[0] + p[0] * r, C[1] + p[1] * r]), true, 6);
    return pts.map(p => L.rot(p, C, rot));
  }
  function hairBlobs(C, r, rot, t) {
    // short curly hair: a cloud of curls over crown and back; trembles in the breeze
    const rr = L.rng('curls'), out = [];
    const spots = [];
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI * 0.05 - rr() * Math.PI * 1.25; // from front-top round to back
      const d = 0.86 + rr() * 0.32;
      let x = Math.cos(a) * d, y = Math.sin(a) * d * 1.02 - 0.08;
      if (x > 0.62) x = 0.62 - rr() * 0.05; // keep off the forehead
      if (y > 0.45) y = 0.45;
      spots.push([x, y, 0.2 + rr() * 0.12, rr()]);
    }
    for (let i = 0; i < 14; i++) spots.push([-0.5 + rr() * 0.9, -0.62 + rr() * 0.5, 0.26 + rr() * 0.1, rr()]);
    for (const [x, y, s, ph] of spots) {
      const wob = Math.sin(t * 5.1 + ph * 9) * 0.012;
      const p = L.rot([C[0] + (x + wob) * r, C[1] + y * r], C, rot);
      out.push({ x: p[0], y: p[1], r: s * r, ph });
    }
    return out;
  }
  function hairOutline(C, r, rot) {
    const ctrl = [[0.56, -0.62], [0.42, -1.12], [-0.2, -1.32], [-0.82, -1.1], [-1.18, -0.55], [-1.12, 0.12], [-0.9, 0.45], [-0.62, 0.42], [-0.62, 0.02], [-0.3, -0.35], [0.3, -0.62]];
    return L.smooth(ctrl.map(p => L.rot([C[0] + p[0] * r, C[1] + p[1] * r], C, rot)), true, 6);
  }

  function woman(t) {
    const P = poseAt(t), br = P.breath;
    const hip = [520, 784], hipFar = [534, 788];
    const shoulder = [562, 540 - br], shoulderFar = [576, 546 - br];
    const neck = [572, 520 - br];
    const r = 55;
    const C = [590 + P.headRot * -18, 440 - br + P.headDy];
    const rot = P.headRot;
    const knee = [662, 606], ankle = [706, 784], kneeFar = [736, 778], ankleFar = [930, 780];
    const parts = [];
    const add = (id, mat, poly, z, extra) => parts.push(Object.assign({ id, mat, poly, z }, extra || {}));

    // scarf tail behind: hangs down her back and lifts a little to the left in the breeze from the city.
    // Kept short, flat and narrower than the arm, ending in a cut edge of fine fringe, so it never reads as a limb.
    const tail = [];
    const tailBase = [neck[0] - 28, neck[1] + 24];   // the back-lower corner of the wrap, so the tail visibly continues from it
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const wave = Math.sin(t * 6.2 - u * 5.5) * 7 * u + Math.sin(t * 11.3 - u * 9) * 2.5 * u;
      tail.push([tailBase[0] - 52 * (1 - (1 - u) * (1 - u)) + wave, tailBase[1] + u * 110 + wave * 0.25]);   // out from the back, then hanging
    }
    const tailPoly = L.limb(tail, [22, 19, 22], false, false);
    add('scarfTail', 'scarf', tailPoly, 1, { spine: tail });
    // fringe: seven short threads across the flat end
    const endP = tail[tail.length - 1], endA = tail[tail.length - 2];
    const ang = Math.atan2(endP[1] - endA[1], endP[0] - endA[0]);
    const fr = [];
    for (let k = -3; k <= 3; k++) {
      const base = [endP[0] - Math.sin(ang) * k * 3.1, endP[1] + Math.cos(ang) * k * 3.1];
      const ln = 6 + (k & 1) * 2.5, wv = Math.sin(t * 13 + k) * 1.2;
      fr.push([base, [base[0] + Math.cos(ang) * ln - Math.sin(ang) * wv, base[1] + Math.sin(ang) * ln + Math.cos(ang) * wv]]);
    }
    add('scarfFringe', 'scarf', null, 1.1, { lines: fr });

    // far leg, extended along the ledge, foot upright
    add('legFar', 'trousersShade', L.limb([hipFar, [620, 790], kneeFar, [840, 784], ankleFar], [70, 60, 50, 42, 36]), 2);
    add('shoeFar', 'shoe', L.smooth([[ankleFar[0] - 14, ankleFar[1] + 14], [ankleFar[0] - 10, ankleFar[1] - 18], [ankleFar[0] + 8, ankleFar[1] - 40], [ankleFar[0] + 28, ankleFar[1] - 40], [ankleFar[0] + 30, ankleFar[1] - 8], [ankleFar[0] + 22, ankleFar[1] + 14]], true, 5), 2.1);

    // far arm (mostly hidden): sleeve and hand on the far side of the mug
    const handF = [P.hand[0] + 20, P.hand[1] - 6], elbowF = [P.elbow[0] + 22, P.elbow[1] - 8];
    add('armFar', 'jacketShade', L.limb([shoulderFar, elbowF, handF], [40, 34, 28]), 3);
    add('handFar', 'skinShade', L.smooth([[handF[0] - 8, handF[1] - 12], [handF[0] + 16, handF[1] - 14], [handF[0] + 20, handF[1] + 6], [handF[0] - 4, handF[1] + 12]], true, 5), 3.1);

    // neck
    add('neck', 'skin', L.limb([[neck[0] - 4, neck[1] + 26], [C[0] - 6, C[1] + r * 0.62]], [36, 34], true, true), 4);
    // torso / jacket
    const sx = shoulder[0], sy = shoulder[1];
    const torso = L.smooth([[sx - 26, sy - 14], [sx - 44, sy + 50], [sx - 58, sy + 150], [hip[0] - 40, hip[1] - 6], [hip[0] - 10, hip[1] + 18], [hip[0] + 60, hip[1] + 12], [sx + 56, sy + 190], [sx + 52, sy + 70], [sx + 30, sy - 12], [sx + 4, sy - 22]], true, 7);
    add('torso', 'jacket', torso, 5);
    // jacket shading band along the back
    add('torsoShade', 'jacketShade', L.smooth([[sx - 30, sy - 4], [sx - 46, sy + 60], [sx - 56, sy + 150], [hip[0] - 36, hip[1] - 8], [hip[0] - 16, hip[1] - 4], [sx - 30, sy + 140], [sx - 22, sy + 50]], true, 6), 5.1);
    // head
    add('head', 'skin', headShape(C, r, rot), 6);
    add('ear', 'skinShade', L.smooth([[-0.16, 0.0], [0.02, -0.04], [0.06, 0.18], [-0.06, 0.34], [-0.2, 0.26]].map(p => L.rot([C[0] + p[0] * r, C[1] + p[1] * r], C, rot)), true, 5), 6.1);
    const earring = L.rot([C[0] - 0.06 * r, C[1] + 0.42 * r], C, rot);
    add('earring', 'earring', null, 6.15, { circle: [earring[0], earring[1], 6.5] });
    add('hair', 'hair', hairOutline(C, r, rot), 6.2, { blobs: hairBlobs(C, r, rot, t) });
    // face features (in head space, rotated)
    const H = p => L.rot([C[0] + p[0] * r, C[1] + p[1] * r], C, rot);
    const lid = Math.max(P.lid, P.blink);
    const eyeC = H([0.56, -0.1]);
    const eyeOpen = 1 - lid;
    // eye: almond in profile, points toward the nose; with a lid line
    const eye = [H([0.46, -0.1]), H([0.58, -0.17 * eyeOpen - 0.03]), H([0.68, -0.08]), H([0.58, -0.04])];
    add('eye', 'eye', L.smooth(eye, true, 4), 6.3, { centre: eyeC, open: eyeOpen });
    add('lash', 'eye', null, 6.31, { line: [H([0.44, -0.12]), H([0.56, -0.2 * eyeOpen - 0.06]), H([0.7, -0.09])] });
    const browLift = P.wLook * 0.06 - P.wBlow * 0.02;
    add('brow', 'hair', null, 6.32, { line: [H([0.42, -0.32 - browLift]), H([0.56, -0.38 - browLift]), H([0.72, -0.33 - browLift])], width: 6 });
    // mouth: purse when blowing, smile when looking up
    const sm = P.smile;
    const mouth = P.purse > 0.3 ? [H([0.86, 0.44]), H([0.94, 0.47]), H([0.86, 0.51])]
      : [H([0.78, 0.47 - sm * 0.04]), H([0.84, 0.49 + sm * 0.03]), H([0.9, 0.46])];
    add('mouth', 'lips', null, 6.33, { line: mouth, purse: P.purse });
    add('cheek', 'skinShade', null, 6.34, { circle: [...H([0.5, 0.22 - P.puff * 0.02]), 0.16 * r * (1 + P.puff * 0.25)], soft: true });
    add('nostril', 'skinShade', null, 6.35, { line: [H([0.86, 0.22]), H([0.92, 0.24])] });

    // scarf wrap round the neck: drawn over the top of the near arm (z 10.05) so the sleeve comes out from under it
    add('scarf', 'scarf', L.smooth([[neck[0] - 30, neck[1] - 4], [neck[0] + 8, neck[1] - 20], [neck[0] + 36, neck[1] - 6], [neck[0] + 38, neck[1] + 22], [neck[0] + 6, neck[1] + 38], [neck[0] - 30, neck[1] + 30]], true, 6), 10.05);
    add('scarfFold', 'scarfShade', null, 10.06, { line: [[neck[0] - 22, neck[1] + 8], [neck[0] + 10, neck[1] + 2], [neck[0] + 34, neck[1] + 10]] });

    // near leg, knee up
    add('thigh', 'trousers', L.limb([[hip[0] - 4, hip[1] - 2], [600, 700], knee], [78, 66, 56]), 8);
    add('shin', 'trousers', L.limb([knee, [690, 700], ankle], [56, 46, 40]), 8.1);
    add('shoe', 'shoe', L.smooth([[ankle[0] - 22, ankle[1] - 12], [ankle[0] + 10, ankle[1] - 18], [ankle[0] + 40, ankle[1] - 6], [ankle[0] + 66, ankle[1] + 2], [ankle[0] + 66, ankle[1] + 14], [ankle[0] - 22, ankle[1] + 14]], true, 5), 8.2);
    add('sole', 'sole', [[ankle[0] - 22, ankle[1] + 9], [ankle[0] + 66, ankle[1] + 9], [ankle[0] + 66, ankle[1] + 15], [ankle[0] - 22, ankle[1] + 15]], 8.3);

    // mug
    const mc = [P.hand[0] + 22, P.hand[1] - 16];
    const mt = P.mugTilt;
    const mug = [[-22, -27], [22, -27], [19, 25], [-19, 25]].map(p => L.rot([mc[0] + p[0], mc[1] + p[1]], mc, mt));
    const handle = L.smooth([[18, -14], [36, -14], [38, 10], [18, 12]].map(p => L.rot([mc[0] + p[0], mc[1] + p[1]], mc, mt)), false, 6);
    add('mug', 'mug', mug, 9, { centre: mc, rim: [L.rot([mc[0] - 22, mc[1] - 27], mc, mt), L.rot([mc[0] + 22, mc[1] - 27], mc, mt)], handle });

    // near arm and hand (in front)
    add('arm', 'jacket', L.limb([[shoulder[0] - 4, shoulder[1] + 8], P.elbow, P.hand], [46, 40, 32]), 10);
    add('cuff', 'jacketShade', L.limb([[P.hand[0] - (P.hand[0] - P.elbow[0]) * 0.12, P.hand[1] - (P.hand[1] - P.elbow[1]) * 0.12], P.hand], [34, 33], false, false), 10.1);
    const hd = [P.hand[0] + 2, P.hand[1] - 4];
    add('hand', 'skin', L.smooth([[hd[0] - 6, hd[1] - 14], [hd[0] + 22, hd[1] - 16], [hd[0] + 30, hd[1] - 2], [hd[0] + 24, hd[1] + 12], [hd[0] - 4, hd[1] + 14], [hd[0] - 12, hd[1]]], true, 5), 10.2);

    parts.sort((a, b) => a.z - b.z);
    return { parts, pose: P, head: { C, r, rot }, mug: { c: mc, tilt: mt } };
  }

  // ---------------------------------------------------------------- steam
  function steam(t, mugTop, blow) {
    const wisps = [];
    for (let k = 0; k < 3; k++) {
      const pts = [];
      const ph = k * 2.1, x0 = mugTop[0] - 10 + k * 10, y0 = mugTop[1] - 4;
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const rise = u * (130 + k * 18);
        // breeze pushes left; blowing pushes right and flattens
        const drift = u * u * 26 * (1 - blow) + u * 120 * blow;
        const sway = Math.sin(t * 2.4 + ph - u * 6) * 9 * u + Math.sin(t * 4.1 + ph * 3 - u * 11) * 4 * u;
        pts.push([x0 + drift + sway, y0 - rise * (1 - blow * 0.55)]);
      }
      wisps.push({ pts, width: 9 - k * 1.5, alpha: 0.55 - k * 0.1 });
    }
    return wisps;
  }

  // ---------------------------------------------------------------- laundry & breeze
  function laundry(t) {
    const A = [1252, 568], B = [1772, 548];
    const sag = u => Math.sin(Math.PI * u) * 46;
    const lineAt = u => [L.lerp(A[0], B[0], u), L.lerp(A[1], B[1], u) + sag(u)];
    const line = []; for (let i = 0; i <= 24; i++) line.push(lineAt(i / 24));
    const cloth = (u0, u1, len, seed, mat) => {
      const top = [], cols = 7, rows = 6, grid = [];
      for (let j = 0; j <= rows; j++) {
        const row = [];
        for (let i = 0; i <= cols; i++) {
          const u = L.lerp(u0, u1, i / cols), p = lineAt(u), v = j / rows;
          const gust = Math.sin(t * 3.0 + seed + i * 0.6 - v * 2.2) * 26 * v + Math.sin(t * 7.3 + seed * 2 + i - v * 4) * 7 * v;
          row.push([p[0] - v * v * 30 + gust * 0.9, p[1] + v * len - Math.abs(gust) * 0.18 * v]);
        }
        grid.push(row);
      }
      const poly = grid[0].concat(grid.map(r => r[cols]).slice(1), grid[rows].slice().reverse().slice(1), grid.map(r => r[0]).reverse().slice(1));
      return { poly, grid, mat };
    };
    return { line, pole: [[1252, 702], [1252, 552]], chimney: [[1740, 702], [1740, 536], [1808, 536], [1808, 702]], chimneyCap: [[1730, 536], [1818, 536], [1818, 522], [1730, 522]], cloths: [cloth(0.16, 0.42, 150, 1, 'sheet'), cloth(0.58, 0.76, 108, 4, 'shirt')], pins: [lineAt(0.16), lineAt(0.42), lineAt(0.58), lineAt(0.76)] };
  }

  // ---------------------------------------------------------------- birds
  function birds(t) {
    const out = [];
    for (let k = 0; k < 3; k++) {
      const t0 = 2.05 + k * 0.22, u = (t - t0) / 1.9;
      if (u < -0.02 || u > 1.05) continue;
      const x = L.lerp(-60, 1980, u) - k * 40, y = 250 + k * 26 - Math.sin(u * Math.PI) * 40 + Math.sin(u * 9 + k) * 6;
      const wing = Math.sin((t - t0) * 2 * Math.PI * 3.4 + k);
      out.push({ x, y, s: 22 - k * 3, wing });
    }
    return out;
  }

  // ---------------------------------------------------------------- the foreground
  function ledge() {
    const top = [[-20, 778], [1940, 778], [1940, 792], [-20, 792]];
    const cap = [[-20, 792], [1940, 792], [1940, 828], [-20, 828]];
    const wall = [[-20, 828], [1940, 828], [1940, 1100], [-20, 1100]];
    const bricks = []; const br = L.rng('bricks');
    for (let row = 0; row < 7; row++) {
      const y = 836 + row * 38, off = (row % 2) * 60;
      for (let x = -120 + off; x < 1960; x += 120) bricks.push({ x: x + 3, y: y + 3, w: 114, h: 32, v: br() });
    }
    return { top, cap, wall, bricks };
  }
  function plant(t) {
    const PX = 190; const pot = [[PX - 47, 708], [PX + 47, 708], [PX + 37, 784], [PX - 37, 784]], rim = [[PX - 55, 698], [PX + 55, 698], [PX + 55, 714], [PX - 55, 714]];
    const leaves = [];
    const defs = [[-0.9, 78], [-0.55, 98], [-0.22, 112], [0.1, 104], [0.42, 92], [0.75, 74], [-1.15, 56], [1.05, 60]];
    defs.forEach(([a, len], i) => {
      const base = [PX + a * 10, 700];
      const sway = Math.sin(t * 4.2 + i * 1.7) * 0.05 + Math.sin(t * 9.1 + i) * 0.015 - 0.04;
      const ang = -Math.PI / 2 + a * 0.9 + sway;
      const tip = [base[0] + Math.cos(ang) * len, base[1] + Math.sin(ang) * len];
      const mid = [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2], nx = -Math.sin(ang), ny = Math.cos(ang), w = 13 + (i % 3) * 3;
      leaves.push({ poly: L.smooth([base, [mid[0] + nx * w, mid[1] + ny * w], tip, [mid[0] - nx * w, mid[1] - ny * w]], true, 6), vein: [base, tip], dark: i % 2 === 1 });
    });
    return { pot, rim, leaves };
  }

  S.LEDGE = ledge();
  S.at = function (t) {
    t = L.clamp(t, 0, S.DUR);
    const W = woman(t);
    const m = W.parts.find(p => p.id === 'mug');
    const mugTop = [(m.rim[0][0] + m.rim[1][0]) / 2, (m.rim[0][1] + m.rim[1][1]) / 2];
    // windows: hero windows switch on with a flicker
    const wins = CITY.wins.map(w => {
      let on = w.lit ? 1 : 0;
      if (w.on !== undefined) { const d = t - w.on; on = d < 0 ? 0 : d < 0.06 ? 0.7 : d < 0.1 ? 0.15 : d < 0.22 ? 1 : 1; }
      return { x: w.x, y: w.y, w: w.w, h: w.h, on, hero: !!w.hero };
    });
    const star = { x: 1548, y: 146, a: 0.75 + 0.25 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1) };
    return {
      t, star, city: CITY, wins, tower: CITY.tower,
      laundry: laundry(t), ledge: S.LEDGE, plant: plant(t), woman: W,
      steam: steam(t, mugTop, W.pose.wBlow), birds: birds(t),
      breeze: 0.5 + 0.5 * Math.sin(t * 3.0),
    };
  };
  // camera helper: apply a framing to a context
  S.applyCam = function (g, cam, w = 1920, h = 1080) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(w / 2, h / 2); g.scale(cam.zoom * w / 1920, cam.zoom * w / 1920); g.translate(-cam.cx, -cam.cy);
  };
  window.SCENE = S;
})();
