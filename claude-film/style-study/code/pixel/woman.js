// woman.js: the shared scene's character, copied so the pixel renderer can drive it with
// QUANTISED inputs (sprite drawings), not continuous time:
//   - pose weights snap to a small set of drawings (rest / lift / blow / look in-betweens), on twos;
//   - breathing is a whole native pixel (two drawings), never a sub-pixel drift;
//   - scarf tail, fringe and hair flutter are looping frame cycles.
// Geometry and timings are the shared scene's (scene.js), unchanged.
(function () {
  const L = window.LIB;
  const POSE = {
    rest: { hand: [668, 592], elbow: [585, 662], headRot: 0, headDy: 0, smile: 0.15, lid: 0.0, mugTilt: 0 },
    blow: { hand: [652, 498], elbow: [598, 606], headRot: 0.07, headDy: 4, smile: -0.2, lid: 0.35, mugTilt: -0.05, purse: 1 },
    look: { hand: [664, 584], elbow: [586, 656], headRot: -0.24, headDy: -3, smile: 0.7, lid: 0.0, mugTilt: 0 },
  };
  const snap = (v, lv) => lv.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
  const W = {};
  // the "exposure sheet": which drawing is on screen at time t
  W.sheet = function (t) {
    const E = L.ease.io, t12 = L.step(t, 2);           // character on twos (12 fps)
    let wBlow = E(L.seg(t12, 0.85, 1.35)) * (1 - E(L.seg(t12, 1.95, 2.45)));
    let wLook = E(L.seg(t12, 2.35, 2.95)) * (1 - E(L.seg(t12, 4.2, 5.1)));
    wBlow = snap(wBlow, [0, 0.12, 0.42, 0.78, 1]);       // rest, lift1, lift2, near, blow
    wLook = snap(wLook, [0, 0.18, 0.48, 0.8, 1]);        // rest, tilt1, tilt2, tilt3, look
    let puff = E(L.seg(t12, 1.4, 1.55)) * (1 - E(L.seg(t12, 1.85, 2.0)));
    puff = puff > 0.5 ? 1 : 0;
    // blink: 3 drawings (open, half, shut) on twos
    const bl = tt => { const d = Math.abs(t12 - tt); return d < 0.17 ? 1 - d / 0.17 : 0; };
    const b = Math.max(bl(0.55), bl(4.62));
    const blink = b > 0.68 ? 1 : b > 0.15 ? 0.5 : 0;
    // breathing: one native pixel, held long (inhale/exhale), period 3 s
    const breath = Math.sin(L.step(t, 4) / 3.0 * Math.PI * 2) > 0.2 ? 1 : 0;
    // cycles
    const f12 = Math.floor(t * 12 + 1e-6);
    return { wBlow, wLook, puff, blink, breath, scarfF: f12 % 12, hairF: Math.floor(t * 6 + 1e-6) % 4, t12 };
  };

  function pose(Q) {
    const out = {};
    for (const k of Object.keys(POSE.rest)) {
      const a = POSE.rest[k];
      if (Array.isArray(a)) out[k] = [a[0] + (POSE.blow[k][0] - a[0]) * Q.wBlow + (POSE.look[k][0] - a[0]) * Q.wLook, a[1] + (POSE.blow[k][1] - a[1]) * Q.wBlow + (POSE.look[k][1] - a[1]) * Q.wLook];
      else out[k] = a + (POSE.blow[k] - a) * Q.wBlow + (POSE.look[k] - a) * Q.wLook;
    }
    out.purse = Q.wBlow; out.wBlow = Q.wBlow; out.wLook = Q.wLook; out.puff = Q.puff; out.blink = Q.blink;
    return out;
  }
  function headShape(C, r, rot) {
    const ctrl = [[0.05, -1.02], [0.6, -0.8], [0.84, -0.34], [0.86, -0.1], [1.02, 0.14], [1.03, 0.2], [0.88, 0.29], [0.92, 0.4], [0.86, 0.47], [0.9, 0.55], [0.82, 0.8], [0.56, 0.97], [0.2, 0.9], [-0.1, 0.7], [-0.45, 0.55], [-0.86, 0.12], [-0.8, -0.55], [-0.45, -0.92]];
    return L.smooth(ctrl.map(p => [C[0] + p[0] * r, C[1] + p[1] * r]), true, 6).map(p => L.rot(p, C, rot));
  }
  function hairBlobs(C, r, rot) {
    const rr = L.rng('curls'), spots = [];
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI * 0.05 - rr() * Math.PI * 1.25, d = 0.86 + rr() * 0.32;
      let x = Math.cos(a) * d, y = Math.sin(a) * d * 1.02 - 0.08;
      if (x > 0.62) x = 0.62 - rr() * 0.05; if (y > 0.45) y = 0.45;
      spots.push([x, y, 0.2 + rr() * 0.12, rr()]);
    }
    for (let i = 0; i < 14; i++) spots.push([-0.5 + rr() * 0.9, -0.62 + rr() * 0.5, 0.26 + rr() * 0.1, rr()]);
    return spots.map(([x, y, s, ph]) => { const p = L.rot([C[0] + x * r, C[1] + y * r], C, rot); return { x: p[0], y: p[1], r: s * r, ph, u: x, v: y }; });
  }
  function hairOutline(C, r, rot) {
    const ctrl = [[0.56, -0.62], [0.42, -1.12], [-0.2, -1.32], [-0.82, -1.1], [-1.18, -0.55], [-1.12, 0.12], [-0.9, 0.45], [-0.62, 0.42], [-0.62, 0.02], [-0.3, -0.35], [0.3, -0.62]];
    return L.smooth(ctrl.map(p => L.rot([C[0] + p[0] * r, C[1] + p[1] * r], C, rot)), true, 6);
  }

  // build the character for a sheet entry Q. bpx = size of one native pixel in frame px (for breathing).
  W.build = function (Q, bpx) {
    const P = pose(Q), br = Q.breath * bpx;
    P.headRot -= 0.12 * Q.wLook;   // the look-up tilts further than the shared pose: at 480 px her face is ~12 native px, so the beat needs a bigger move to read
    const hip = [520, 784], hipFar = [534, 788];
    const shoulder = [562, 540 - br], shoulderFar = [576, 546 - br];
    const neck = [572, 520 - br];
    const r = 55;
    const C = [590 + P.headRot * -18, 440 - br + P.headDy];
    const rot = P.headRot;
    const knee = [662, 606], ankle = [706, 784], kneeFar = [736, 778], ankleFar = [930, 780];
    const parts = {};
    const add = (id, mat, poly, z, extra) => { parts[id] = Object.assign({ id, mat, poly, z }, extra || {}); };

    // scarf tail: a 12-drawing loop (1 s at 12 fps). It hangs down her back and lifts a little in the breeze,
    // short and flat with a cut fringe edge, so it never reads as an arm (same layout as the shared scene, a touch wider for 480 px)
    const th = Q.scarfF / 12 * Math.PI * 2;
    const tail = [], tailBase = [neck[0] - 28, neck[1] + 24];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, wave = Math.sin(th - u * 5.5) * 8 * u + Math.sin(2 * th - u * 9) * 3 * u;
      tail.push([tailBase[0] - 56 * (1 - (1 - u) * (1 - u)) + wave, tailBase[1] + u * 110 + wave * 0.3]);
    }
    add('scarfTail', 'scarf', L.limb(tail, [24, 20, 24], false, false), 1, { spine: tail });
    const endP = tail[tail.length - 1], endA = tail[tail.length - 2], ang = Math.atan2(endP[1] - endA[1], endP[0] - endA[0]);
    const fr = [];
    for (let k = -3; k <= 3; k++) {   // dense, short, alternating strands: a ragged knit edge, not fingers
      const base = [endP[0] - Math.sin(ang) * k * 3.6, endP[1] + Math.cos(ang) * k * 3.6];
      const ln = 5 + (k & 1) * 3, wv = Math.sin(2 * th + k * 1.3) * 1;
      fr.push([base, [base[0] + Math.cos(ang) * ln - Math.sin(ang) * wv, base[1] + Math.sin(ang) * ln + Math.cos(ang) * wv]]);
    }
    add('scarfFringe', 'scarf', null, 1.1, { lines: fr });

    add('legFar', 'trousersShade', L.limb([hipFar, [620, 790], kneeFar, [840, 784], ankleFar], [70, 60, 50, 42, 36]), 2);
    add('shoeFar', 'shoe', L.smooth([[ankleFar[0] - 14, ankleFar[1] + 14], [ankleFar[0] - 10, ankleFar[1] - 18], [ankleFar[0] + 8, ankleFar[1] - 40], [ankleFar[0] + 28, ankleFar[1] - 40], [ankleFar[0] + 30, ankleFar[1] - 8], [ankleFar[0] + 22, ankleFar[1] + 14]], true, 5), 2.1, { ankle: ankleFar });

    const handF = [P.hand[0] + 20, P.hand[1] - 6], elbowF = [P.elbow[0] + 22, P.elbow[1] - 8];
    add('armFar', 'jacketShade', L.limb([shoulderFar, elbowF, handF], [40, 34, 28]), 3);
    add('handFar', 'skinShade', L.smooth([[handF[0] - 8, handF[1] - 12], [handF[0] + 16, handF[1] - 14], [handF[0] + 20, handF[1] + 6], [handF[0] - 4, handF[1] + 12]], true, 5), 3.1, { c: handF });

    add('neck', 'skin', L.limb([[neck[0] - 4, neck[1] + 26], [C[0] - 6, C[1] + r * 0.62]], [36, 34], true, true), 4);
    const sx = shoulder[0], sy = shoulder[1];
    add('torso', 'jacket', L.smooth([[sx - 26, sy - 14], [sx - 44, sy + 50], [sx - 58, sy + 150], [hip[0] - 40, hip[1] - 6], [hip[0] - 10, hip[1] + 18], [hip[0] + 60, hip[1] + 12], [sx + 56, sy + 190], [sx + 52, sy + 70], [sx + 30, sy - 12], [sx + 4, sy - 22]], true, 7), 5, { sx, sy });
    add('head', 'skin', headShape(C, r, rot), 6);
    const H = p => L.rot([C[0] + p[0] * r, C[1] + p[1] * r], C, rot);
    add('ear', 'skinShade', L.smooth([[-0.16, 0.0], [0.02, -0.04], [0.06, 0.18], [-0.06, 0.34], [-0.2, 0.26]].map(H), true, 5), 6.1);
    add('hair', 'hair', hairOutline(C, r, rot), 6.2, { blobs: hairBlobs(C, r, rot) });

    add('scarf', 'scarf', L.smooth([[neck[0] - 30, neck[1] - 4], [neck[0] + 8, neck[1] - 20], [neck[0] + 36, neck[1] - 6], [neck[0] + 38, neck[1] + 22], [neck[0] + 6, neck[1] + 38], [neck[0] - 30, neck[1] + 30]], true, 6), 10.05, { neck });   // over the top of the near arm, so the sleeve comes out from under it

    add('thigh', 'trousers', L.limb([[hip[0] - 4, hip[1] - 2], [600, 700], knee], [78, 66, 56]), 8);
    add('shin', 'trousers', L.limb([knee, [690, 700], ankle], [56, 46, 40]), 8.1);
    add('shoe', 'shoe', L.smooth([[ankle[0] - 22, ankle[1] - 12], [ankle[0] + 10, ankle[1] - 18], [ankle[0] + 40, ankle[1] - 6], [ankle[0] + 66, ankle[1] + 2], [ankle[0] + 66, ankle[1] + 14], [ankle[0] - 22, ankle[1] + 14]], true, 5), 8.2, { ankle });

    const mc = [P.hand[0] + 22, P.hand[1] - 16];
    add('mug', 'mug', null, 9, { c: mc, tilt: P.mugTilt });
    add('arm', 'jacket', L.limb([[shoulder[0] - 4, shoulder[1] + 8], P.elbow, P.hand], [46, 40, 32]), 10, { joints: [[shoulder[0] - 4, shoulder[1] + 8], P.elbow, P.hand] });
    const hd = [P.hand[0] + 2, P.hand[1] - 4];
    add('hand', 'skin', L.smooth([[hd[0] - 6, hd[1] - 14], [hd[0] + 22, hd[1] - 16], [hd[0] + 30, hd[1] - 2], [hd[0] + 24, hd[1] + 12], [hd[0] - 4, hd[1] + 14], [hd[0] - 12, hd[1]]], true, 5), 10.2, { c: hd });

    // steam source (mug rim centre)
    const mugTop = [mc[0], mc[1] - 27];
    return { parts, pose: P, head: { C, r, rot, H }, neck, shoulder, mugTop, Q };
  };
  window.WOMAN = W;
})();
