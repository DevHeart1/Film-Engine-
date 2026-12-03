/* I TOLD ONE PERSON — this video's staging (global TOLD) and the stand-ins for the kit pieces the Characters and Sets agents are
   drawing now. Every stand-in is guarded the same way as You've Changed's (film/yc.js): when kit/pov.js has POV.<name> or the pose
   or holding, or kit/sets.js has SETS.<name>, the kit's piece draws and the stand-in steps aside, so each lands without a sequence
   edit. strip.js lists the stand-ins still drawing (ART.report()).

   "You": TOLD.you(c, opts) draws the role 'you' (film/art.js, ART.YOU: the hero until the author chooses).
   Figures: TOLD.fig(c, who, opts) is c.fig with stand-ins for the new poses (whisper, finger_lips, thumb_ride) and holdings
     (parcel {heavy}, number_board {number}, crate). Returns c.fig's result (A = the anchors).
   Characters' new pieces: TOLD.parcel(g, x, y, s, {expr, legs, phase, suitcase, badge, grow 0..4, label, wave, look, blink, mouth, t})
     (x, y) = the bottom centre (the feet when it has legs); s = 1 a box about 200 px wide. TOLD.bird(g, x, y, s, {phase, flying, look,
     face}). TOLD.ring(g, x, y, s, o).
   Sets' new pieces (c.set / c.setFront fall back to ART.PH_SETS here): mirror (anchors.glass {x, y, w, h}, you), church (front, row1..3,
     aisle; churchFront: the lectern), mapRoute ({t unroll, stops 0..5, route 0..1, arrows 0..1, lit}; returns pins, start, at(u)).
     TOLD.street(c, {open, lit, night, peek(g, win, i)}) (the kit's street when it opens windows, else a row of houses);
     TOLD.shop(c, {sign, mine, ...}) and TOLD.shopFront(c, o) (the kit's shop, its sign drawn here until the kit has o.sign).
   Cards: TOLD.card(c, name, o): SETS[name](g, o) or the stand-in, in the current transform, o.x/o.y/o.scale, o.k 0..1 in, 1..2 out,
     o.time the clock: tracking {lit 0..5, labels, subs, seal, sealK, stamp, stampK, empty}, vault {open, spin}, lineup (a full-frame
     wall), busStop {label} ((x, y) the foot of the pole), newspaper {headline, picture}, scales {tilt, left, right}, drawer {open, lock,
     inside(g, x, y)}, van {doors, spin, face, label}, scooter {spin, face} (returns seat), warningSign {swing}, nameSign {name, swing}.
   Staging: TOLD.track(c, {lit, litAt, seal, sealAt, stamp, stampAt, empty, emptyAt, left(c)}): the running gag, the same entrance each
     time. TOLD.call(c, left, right, o) (YC's split call). Small graphics: shopIcon, tumbleweed, halo, ticks, beam, note, planScroll,
     papers, sparkleEyes, speech.
   Flat fills, thick even ink, the series palette; deterministic (no Math.random, no clock). Text at least 48 px (titles 64 px). */
(function (global) {
  'use strict';
  const FILM = global.FILM, ART = global.ART, GFX = global.GFX, STAGE = global.STAGE, YC = global.YC;
  const W = FILM.WIDTH, H = FILM.HEIGHT, TAU = Math.PI * 2, INK = '#1c1c1c';
  const { rr, inked, text, rows } = GFX; const { clamp, seg, ease, lerp } = FILM;
  const LW = () => (global.POV && global.POV.LW && global.POV.LW.figure) || 5;
  const SK = name => (typeof global.SETS !== 'undefined' && global.SETS && typeof global.SETS[name] === 'function') ? global.SETS[name] : null;
  const PV = name => (typeof global.POV !== 'undefined' && global.POV && typeof global.POV[name] === 'function') ? global.POV[name] : null;
  const ell = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); };
  const line = (g, x0, y0, x1, y1, w, col) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w || LW(); g.strokeStyle = col || INK; g.lineCap = 'round'; g.stroke(); };
  const TOLD = global.TOLD = { SK, PV };
  const stood = k => { ART.placeholders.fig[k] = 1; };
  const stoodSet = k => { ART.placeholders.set[k] = 1; };
  TOLD.C = { box: '#D9A066', boxSh: '#C48A52', tape: '#E9C690', teal: '#3A8594', red: '#D9443B', gold: '#F4BF54', cream: '#FFF8EC', sky: '#BFDCE6' };
  const C = TOLD.C;

  // ================================================================ "you" and the cast, with the new poses and holdings stood in
  const hasPose = p => !!(global.POV && global.POV.POSES && global.POV.POSES[p]);
  const hasHold = h => !!(global.POV && global.POV.HOLD && global.POV.HOLD[h]);
  // the pose stand-ins: the nearest pose the kit already draws, with a small override
  const POSE_SUB = {
    whisper: o => ({ pose: 'hand_mouth' }),                       // a hand cupped by the mouth
    finger_lips: o => ({ pose: 'hand_mouth', override: { armL: { ik: [-2, -262], bend: 1, ul: 0.6, hand: 'point', flip: -1, hrot: 1.5 } } }),
    thumb_ride: o => ({ pose: 'thumbs_up', override: { armR: { a: 1.5, e: 0.15, hand: 'thumb', flip: -1 } } }),
  };
  // arm gestures laid over any pose (o.gesture), e.g. a whisper while seated: the hand at the mouth, as the kit's hand_mouth
  const GESTURE = {
    whisper: { armL: { ik: [-2, -268], bend: 1, ul: 0.6, hand: 'flat', flip: -1, hrot: 0.15 } },
    finger_lips: { armL: { ik: [-2, -262], bend: 1, ul: 0.6, hand: 'point', flip: -1, hrot: 1.5 } },
  };
  TOLD.fig = function (c, who, o) {
    o = Object.assign({}, o || {}); const post = [];
    if (o.gesture && hasHold(o.gesture)) { o.hold = o.gesture; }   // the kit's arm-only holding (works seated)
    else if (o.gesture && GESTURE[o.gesture]) { stood('gesture ' + o.gesture + ' (stand-in)'); o.override = Object.assign({}, GESTURE[o.gesture], o.override || {}); }
    if (o.pose && POSE_SUB[o.pose] && !hasPose(o.pose)) { stood('pose ' + o.pose + ' (stand-in)'); const sub = POSE_SUB[o.pose](o); o.pose = sub.pose; if (sub.override) o.override = Object.assign({}, sub.override, o.override || {}); }
    const held = o.hold;
    if ((held === 'parcel' || held === 'number_board' || held === 'crate') && !hasHold(held)) {
      stood('holding ' + held + ' (stand-in)'); o.hold = null;
      if (!o.pose || o.pose === 'stand') o.pose = o.heavy ? 'carry' : 'hold_card';
      const s = o.s || 1, f = o.face || 1;
      post.push(A => {
        const hx = (A.handL[0] + A.handR[0]) / 2, hy = (A.handL[1] + A.handR[1]) / 2;
        if (held === 'parcel') TOLD.parcel(c.g, hx, hy + 70 * s, 0.82 * s * (o.parcelS || 1), Object.assign({ expr: o.heavy ? 'worried' : 'happy', t: c.t, look: [f * 0.4, 0] }, o.parcel || {}));
        else if (held === 'crate') crate(c.g, hx, hy + 60 * s, 0.85 * s);
        else numberBoard(c.g, hx, hy - 10 * s, s, o.number == null ? 1 : o.number);
      });
    }
    const r = c.fig(who, o); if (r.A) post.forEach(fn => fn(r.A)); return r;
  };
  TOLD.you = (c, o) => TOLD.fig(c, 'you', o);
  // a mugshot board held at chest height (the line-up)
  function numberBoard(g, x, y, s, n) {
    g.save(); g.translate(x, y); g.scale(s, s); rr(g, -120, -70, 240, 140, 12); inked(g, '#2E3440', LW()); text(g, String(n), 0, 6, { size: 96, weight: 900, color: '#FFFFFF' }); g.restore();
  }
  function crate(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); rr(g, -130, -150, 260, 150, 8); inked(g, '#C98A55', LW());
    for (let i = 1; i < 3; i++) line(g, -130, -150 + i * 50, 130, -150 + i * 50, 3);
    line(g, -120, -140, 120, -10, 6, '#A8703F'); rr(g, -130, -150, 260, 150, 8); inked(g, null, LW());
    // vegetables peeking over the top
    [[-70, '#E98A3C'], [0, '#77CC81'], [70, '#E5534B']].forEach(([px, col]) => { ell(g, px, -160, 40, 30); inked(g, col, 4); });
    g.restore();
  }
  TOLD.crate = crate;

  // ================================================================ the secret: a parcel with a face (POV.parcel when the kit has it)
  // the kit's options (expr neutral|worried|sly|proud|shocked|happy, legs {phase, mode 'walk'|'tiptoe'}, grow 0..1, facing); the
  // sequences may also say sneaky/smug (sly), surprised/scared (shocked), sad (worried), tiptoe: true, face
  const PEXPR = { sneaky: 'sly', smug: 'sly', surprised: 'shocked', scared: 'shocked', sad: 'worried', asleep: 'proud' };
  TOLD.parcel = function (g, x, y, s, o) {
    o = Object.assign({}, o || {}); const kit = PV('parcel');
    if (o.face && o.facing == null) o.facing = o.face;
    if (kit) {
      const ko = Object.assign({}, o, { expr: PEXPR[o.expr] || o.expr });
      if (o.legs && (o.tiptoe || o.phase != null)) ko.legs = { phase: o.phase || 0, mode: o.tiptoe ? 'tiptoe' : (o.legMode || 'walk') };
      try { return kit(g, x, y, s, ko) || parcelAnchors(x, y, s, o); } catch (e) { FILM.warn('POV.parcel: ' + e.message); }
    }
    stood('parcel (engine stand-in)'); o.grow = clamp(((o.grow || 0) - 0.1) / 0.24, 0, 4); return parcelStandIn(g, x, y, s, o);
  };
  function parcelAnchors(x, y, s, o) { const L = o.legs ? 66 : 0; return { top: [x, y - (L + 160) * s], center: [x, y - (L + 80) * s], face: [x - 20 * s, y - (L + 80) * s], w: 200 * s, h: 160 * s }; }
  function parcelStandIn(g, x, y, s, o) {
    const t = o.t || 0, L = o.legs ? 66 : 0, ph = (o.phase || 0) * TAU, lw = LW();
    const bob = o.legs ? Math.abs(Math.sin(ph)) * 7 : 0;
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    if (o.shadow !== false) { ell(g, 0, 2, 110, 14); g.fillStyle = 'rgba(80,40,20,0.16)'; g.fill(); }
    // legs: two little legs with round shoes, swinging with phase (tiptoe lifts the heels)
    if (o.legs) for (const sd of [-1, 1]) {
      const sw = Math.sin(ph) * sd * 26, lift = Math.max(0, Math.sin(ph) * sd) * 16 + (o.tiptoe ? 6 : 0);
      g.beginPath(); g.moveTo(sd * 46, -L); g.lineTo(sd * 46 + sw, -lift - 8); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#7A5A3C'; g.stroke();
      ell(g, sd * 46 + sw + 14, -lift - 6, 26, 13); inked(g, '#E5534B', 4);
    }
    g.translate(0, -L - bob);
    const by = -160;
    // a little suitcase in a stick hand at the right
    if (o.suitcase) { const sx = 150, sy = -40 + (o.legs ? 34 : 0); line(g, 96, -80, sx - 8, sy - 30, 9); rr(g, sx - 50, sy - 24, 100, 76, 12); inked(g, C.teal, lw); rr(g, sx - 18, sy - 40, 36, 18, 6); inked(g, null, 4); line(g, sx - 50, sy + 12, sx + 50, sy + 12, 3); }
    // a waving arm at the left
    if (o.wave) { const a = -2.2 + 0.55 * Math.sin(t * 9) * clamp(o.wave, 0, 1); const ex = -100 + Math.sin(a) * 70, ey = -100 + Math.cos(a) * 70; line(g, -96, -96, ex, ey, 9); ell(g, ex, ey, 17, 17); inked(g, '#FFFFFF', 4); }
    if (o.thumb) { line(g, 96, -90, 190, -110, 9); ell(g, 196, -112, 17, 15); inked(g, '#FFFFFF', 4); line(g, 196, -126, 196, -148, 8); }
    // grow: the pieces stuck on as it travels (1 a bow, 2 a second box, 3 a shop awning, 4 a ring)
    const gk = i => { const k = clamp((o.grow || 0) - (i - 1), 0, 1); return k <= 0 ? 0 : 0.35 + 0.65 * ease.outBack(k, 2); };
    if (gk(2) > 0) { g.save(); g.translate(-120, -60); g.scale(gk(2), gk(2)); g.rotate(-0.12); rr(g, -70, -60, 140, 110, 10); inked(g, '#C9995F', lw); g.fillStyle = C.tape; g.fillRect(-12, -58, 24, 106); rr(g, -70, -60, 140, 110, 10); inked(g, null, lw); g.restore(); }
    if (gk(3) > 0) { g.save(); g.translate(70, by - 6); g.scale(gk(3), gk(3)); g.rotate(0.12); TOLD.shopIcon(g, 0, 0, 0.42); g.restore(); }
    // the box itself: a body, a darker side, the tape, a label
    rr(g, -100, by, 200, 160, 16); inked(g, C.box, lw);
    g.save(); rr(g, -100, by, 200, 160, 16); g.clip(); g.fillStyle = C.boxSh; g.fillRect(64, by, 40, 160); g.fillStyle = C.tape; g.fillRect(-14, by, 28, 160); g.restore();
    line(g, -14, by, -14, 0, 2.5); line(g, 14, by, 14, 0, 2.5); rr(g, -100, by, 200, 160, 16); inked(g, null, lw);
    rr(g, 24, by + 16, 62, 40, 6); inked(g, '#FFFFFF', 3.5); if (o.label) text(g, o.label, 55, by + 37, { size: 22, weight: 900 }); else { g.fillStyle = INK; for (let i = 0; i < 6; i++) g.fillRect(31 + i * 8, by + 24, i % 2 ? 3 : 5, 24); }
    // the face (left of the tape): two dot eyes and a mouth; expressions
    const ex = -58, ex2 = -26, ey = by + 74, look = o.look || [0, 0], lx = look[0] * 5, ly = look[1] * 4, e = o.expr || 'happy';
    const closed = (o.blink || 0) > 0.5 || e === 'proud' || e === 'asleep';
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 5;
    for (const px of [ex, ex2]) {
      if (closed) { g.beginPath(); if (e === 'asleep') { g.moveTo(px - 9, ey); g.lineTo(px + 9, ey); } else g.arc(px, ey + 4, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else if (e === 'scared' || e === 'surprised') { ell(g, px, ey, 11, 13); g.fillStyle = '#FFFFFF'; g.fill(); g.stroke(); ell(g, px + lx, ey + ly, 5, 5); g.fillStyle = INK; g.fill(); }
      else { ell(g, px + lx, ey + ly, 7, 8); g.fill(); if (e === 'sneaky' || e === 'smug') { g.beginPath(); g.moveTo(px - 12, ey - 6); g.lineTo(px + 12, ey - 2); g.lineWidth = 5; g.stroke(); } }
    }
    if (e === 'worried' || e === 'sad') { for (const [px, sd] of [[ex, -1], [ex2, 1]]) { g.beginPath(); g.moveTo(px - 10, ey - 18 + sd * 3); g.lineTo(px + 10, ey - 18 - sd * 3); g.lineWidth = 4.5; g.stroke(); } }
    const mx = (ex + ex2) / 2, my = by + 104, m = clamp(o.mouth || 0, 0, 1);
    g.lineWidth = 5; g.beginPath();
    if (m > 0.1 || e === 'surprised' || e === 'scared') { ell(g, mx, my, 9 + m * 3, 6 + m * 9); g.fillStyle = '#5E2323'; g.fill(); g.stroke(); }
    else if (e === 'sad' || e === 'worried') { g.arc(mx, my + 10, 12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (e === 'sneaky' || e === 'smug') { g.moveTo(mx - 12, my); g.quadraticCurveTo(mx + 2, my + 8, mx + 14, my - 6); g.stroke(); }
    else if (e === 'neutral' || e === 'asleep') { g.moveTo(mx - 10, my + 2); g.lineTo(mx + 10, my + 2); g.stroke(); }
    else { g.arc(mx, my - 4, 13, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (e === 'worried' || o.sweat) { ell(g, -86, by + 40, 7, 11); inked(g, '#8FD3F0', 3); }
    // the badge pinned on its front: a gold rosette and a ribbon with the word
    if (o.badge) { const bk = o.badgeK == null ? 1 : clamp(o.badgeK, 0, 1); if (bk > 0) { g.save(); g.translate(-40, by + 150); const sc = 0.35 + 0.65 * ease.outBack(bk, 2); g.scale(sc, sc); g.rotate(-0.06);
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 10, 10); g.lineTo(sd * 30, 70); g.lineTo(sd * 14, 60); g.lineTo(0, 74); g.closePath(); inked(g, C.red, 4); }
      g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 34 : 42; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); inked(g, C.gold, 4); ell(g, 0, 0, 22, 22); inked(g, '#FFE38A', 3);
      g.font = `900 ${o.badgeSize || 34}px ${GFX.FONT}`; const tw = g.measureText(o.badge).width + 30; rr(g, -tw / 2, 44, tw, (o.badgeSize || 34) * 1.4, 10); inked(g, C.red, 4); text(g, o.badge, 0, 44 + (o.badgeSize || 34) * 0.72, { size: o.badgeSize || 34, weight: 900, color: '#FFFFFF' });
      g.restore(); } }
    if (gk(1) > 0) { g.save(); g.translate(-30, by - 4); g.scale(gk(1), gk(1)); for (const sd of [-1, 1]) { ell(g, sd * 34, -22, 34, 22, sd * 0.5); inked(g, '#E5534B', lw); } ell(g, 0, -8, 14, 14); inked(g, '#C0364A', lw); g.restore(); }
    if (gk(4) > 0) { g.save(); g.translate(-90, by + 10); g.scale(gk(4), gk(4)); TOLD.ring(g, 0, 0, 0.8, { t }); g.restore(); }
    g.restore();
    return parcelAnchors(x, y, s, o);
  }

  // ================================================================ the bird ("Nobody. A bird."): POV.bird or the stand-in
  TOLD.bird = function (g, x, y, s, o) {
    o = o || {}; const kit = PV('bird'); if (kit) { try { return kit(g, x, y, s, Object.assign({ facing: o.face || 1 }, o)); } catch (e) { FILM.warn('POV.bird: ' + e.message); } }
    stood('bird (engine stand-in)'); const f = o.face || 1, ph = (o.phase || 0) * TAU, lw = LW();
    g.save(); g.translate(x, y); g.scale(s * f, s); g.lineJoin = 'round';
    const flap = o.flying ? Math.sin(ph) : 0.2;
    ell(g, 0, 0, 70, 52); inked(g, '#7FB3D5', lw);
    g.beginPath(); g.moveTo(-60, -6); g.lineTo(-104, -24); g.lineTo(-96, 10); g.closePath(); inked(g, '#5F98BE', lw);
    ell(g, 54, -38, 34, 34); inked(g, '#7FB3D5', lw);
    g.beginPath(); g.moveTo(84, -44); g.lineTo(112, -36); g.lineTo(84, -26); g.closePath(); inked(g, '#F2B134', 4);
    const lk = o.look || [0.3, 0]; ell(g, 62 + lk[0] * 4, -46 + lk[1] * 4, 6, 6); g.fillStyle = INK; g.fill();
    // the wing over the body: up and down with phase
    g.save(); g.translate(-6, -12); g.rotate(-0.9 * flap); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-30, -60 * Math.max(0.3, Math.abs(flap) + 0.3), -70, -20); g.quadraticCurveTo(-40, 14, 0, 0); g.closePath(); inked(g, '#5F98BE', lw); g.restore();
    if (!o.flying) for (const sd of [-1, 1]) line(g, sd * 16, 48, sd * 16, 70, 5, '#E39A3C');
    g.restore();
  };
  // the wedding ring: a gold band and a sparkling stone. (x, y) = the band's centre
  TOLD.ring = function (g, x, y, s, o) {
    o = o || {}; const kit = PV('ring'); if (kit) { try { return kit(g, x, y, s, o); } catch (e) { FILM.warn('POV.ring: ' + e.message); } }
    stood('ring (engine stand-in)'); g.save(); g.translate(x, y); g.scale(s, s);
    ell(g, 0, 0, 60, 52); g.lineWidth = 28; g.strokeStyle = INK; g.stroke(); g.lineWidth = 18; g.strokeStyle = '#F4BF54'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#FFE38A'; g.beginPath(); g.ellipse(0, 0, 60, 52, 0, 3.6, 4.6); g.stroke();
    g.beginPath(); g.moveTo(-30, -58); g.lineTo(30, -58); g.lineTo(42, -76); g.lineTo(0, -116 + 0); g.lineTo(-42, -76); g.closePath(); g.save(); g.translate(0, 0); inked(g, '#CFF3FF', 5); g.restore();
    line(g, -42, -76, 42, -76, 3); const tw = (o.t || 0) * 3; GFX.sparkles(g, 0, -86, 52, tw, 4, '#FFFFFF');
    g.restore();
  };

  // ================================================================ small graphics
  // a little storefront: a striped awning, a window, a door, a blank sign. (x, y) = the bottom centre; s = 1 about 300 px wide
  TOLD.shopIcon = function (g, x, y, s, o) {
    o = o || {}; const lw = LW(); g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
    rr(g, -140, -220, 280, 220, 8); inked(g, '#FBE3B8', lw);
    rr(g, -150, -290, 300, 64, 10); inked(g, o.signColor || '#3A8594', lw); if (o.sign) text(g, o.sign, 0, -258, { size: 44, weight: 900, color: '#FFFFFF', maxW: 270 });
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-150 + i * 50, -226); g.lineTo(-100 + i * 50, -226); g.lineTo(-100 + i * 50, -186); g.arc(-125 + i * 50, -186, 25, 0, Math.PI); g.closePath(); inked(g, i % 2 ? '#FFFFFF' : '#E5534B', 4); }
    rr(g, -110, -150, 120, 100, 6); inked(g, '#BFE3F2', 4); line(g, -50, -150, -50, -50, 3); rr(g, 40, -150, 70, 150, 6); inked(g, '#935A47', 4); ell(g, 98, -76, 5, 5); g.fillStyle = INK; g.fill();
    g.restore();
  };
  TOLD.tumbleweed = function (g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s); g.lineCap = 'round'; const R = FILM.rng('tumble');
    ell(g, 0, 0, 90, 86); g.fillStyle = 'rgba(190,140,80,0.35)'; g.fill();
    for (let i = 0; i < 16; i++) { const a = R() * TAU, r0 = 30 + R() * 60; g.beginPath(); g.arc(Math.cos(a) * 18, Math.sin(a) * 18, r0, a, a + 1.6 + R() * 1.4); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#C08B4F'; g.stroke(); }
    g.restore();
  };
  // frozen stiff: a pale ice block around a drawn figure f (c.fig's result), k 0..1 as it forms, a glint sliding across
  TOLD.iceBlock = function (g, f, k, t) {
    // frozen stiff: a pale-blue ice block forming round a drawn figure f (c.fig's result), k 0..1: a frosted rim, frost creeping in
    // from the edges, two icicles on the top lip and a hard highlight; the figure shows through, tinted cold
    if (k <= 0 || !f.A) return; const hd = { x: f.A.head[0], y: f.A.head[1], r: f.A.headR }, s = hd.r / 100, top = hd.y - hd.r - 60 * s, bot = f.y + 14 * s, w = 440 * s, x = (f.x || hd.x) + (f.dx || 0);
    const u = ease.outCubic(clamp(k, 0, 1)), hgt = (bot - top), x0 = x - w / 2, R = 34 * s;
    g.save(); g.globalAlpha *= clamp(k * 3, 0, 1);
    // the block grows up from the floor (its top edge jagged with frost)
    const yTop = bot - hgt * u, P = new Path2D(); P.moveTo(x0, bot); P.lineTo(x0, yTop + R);
    for (let i = 0; i <= 8; i++) { const px = x0 + (w * i) / 8, py = yTop + (i % 2 ? 10 : -6) * s; P.lineTo(px, py); }
    P.lineTo(x0 + w, bot); P.closePath(); g.save(); g.clip(P);
    g.fillStyle = 'rgba(150,205,240,0.5)'; g.fillRect(x0, yTop - 20, w, hgt + 40);
    const fr = g.createLinearGradient(x0, 0, x0 + w, 0); fr.addColorStop(0, 'rgba(255,255,255,0.75)'); fr.addColorStop(0.18, 'rgba(255,255,255,0)'); fr.addColorStop(0.82, 'rgba(255,255,255,0)'); fr.addColorStop(1, 'rgba(255,255,255,0.75)'); g.fillStyle = fr; g.fillRect(x0, yTop - 20, w, hgt + 40);
    // the hard highlight: a bright diagonal band and a thin one beside it
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(x0 + w * 0.18, yTop); g.lineTo(x0 + w * 0.34, yTop); g.lineTo(x0 + w * 0.08, bot); g.lineTo(x0 - w * 0.08, bot); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(x0 + w * 0.42, yTop); g.lineTo(x0 + w * 0.47, yTop); g.lineTo(x0 + w * 0.21, bot); g.lineTo(x0 + w * 0.16, bot); g.closePath(); g.fill();
    // frost flakes in the corners
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4 * s; g.lineCap = 'round'; const fl = (cx, cy, r) => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); } };
    fl(x0 + 40 * s, bot - 60 * s, 18 * s); fl(x0 + w - 46 * s, yTop + 70 * s, 16 * s); fl(x0 + w - 60 * s, bot - 120 * s, 12 * s);
    g.restore();
    // the frosted rim inside the ink outline
    g.save(); g.clip(P); g.lineWidth = 14 * s; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.stroke(P); g.restore(); g.lineWidth = 6; g.strokeStyle = '#1c1c1c'; g.stroke(P);
    g.restore();
  };
  TOLD.halo = function (g, x, y, r, k) { if (k <= 0) return; g.save(); g.globalAlpha *= clamp(k * 2, 0, 1); const sc = 0.4 + 0.6 * ease.outBack(clamp(k, 0, 1), 2); g.translate(x, y); g.scale(sc, sc); ell(g, 0, 0, r, r * 0.3); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#FFE38A'; g.stroke(); g.restore(); };
  // n ticks in a pill, ticked one by one as `count` passes each
  TOLD.ticks = function (g, x, y, s, n, count, k) {
    if (k <= 0) return; g.save(); g.translate(x, y); const sc = s * (0.35 + 0.65 * ease.outBack(clamp(k, 0, 1), 2)); g.scale(sc, sc);
    const w = n * 120 + 60; rr(g, -w / 2, -80, w, 160, 80); inked(g, 'rgba(255,248,236,0.95)', LW());
    for (let i = 0; i < n; i++) { const cx = -w / 2 + 90 + i * 120, on = clamp(count - i, 0, 1); ell(g, cx, 0, 44, 44); inked(g, on > 0 ? '#5FAF6E' : '#FFFFFF', 5);
      if (on > 0) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#FFFFFF'; g.beginPath(); const u = ease.outCubic(on); g.moveTo(cx - 20, 2); g.lineTo(cx - 6, 18); if (u > 0.4) g.lineTo(cx - 6 + 30 * (u - 0.4) / 0.6, 18 - 38 * (u - 0.4) / 0.6); g.stroke(); g.restore(); } }
    g.restore();
  };
  // a warm beam of prayer from (x0, y0) to (x1, y1): a soft wedge, pulsing, with little lights travelling along it
  TOLD.beam = function (g, x0, y0, x1, y1, w0, w1, k, t) {
    if (k <= 0) return; const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), Lk = L * ease.outCubic(clamp(k, 0, 1));
    g.save(); g.translate(x0, y0); g.rotate(a); const pul = 0.88 + 0.12 * Math.sin(t * 4);
    const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, `rgba(255,214,110,${0.62 * pul})`); gr.addColorStop(1, `rgba(255,200,90,${0.42 * pul})`);
    g.filter = 'blur(8px)'; g.beginPath(); g.moveTo(0, -w0 / 2); g.lineTo(Lk, -w1 / 2); g.lineTo(Lk, w1 / 2); g.lineTo(0, w0 / 2); g.closePath(); g.fillStyle = gr; g.fill(); g.filter = 'none';
    // rays along the beam, and little stars drifting down it
    g.globalAlpha *= 0.7; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(20, i * w0 * 0.18); g.lineTo(Lk * 0.96, i * w1 * 0.18); g.lineWidth = 6; g.strokeStyle = 'rgba(255,246,214,0.8)'; g.lineCap = 'round'; g.stroke(); }
    g.globalAlpha /= 0.7; for (let i = 0; i < 6; i++) { const u = ((t * 0.45 + i / 6) % 1) * 0.8, px = u * Lk, py = Math.sin(i * 2.3 + t * 2) * lerp(w0, w1, u) * 0.3; star(g, px, py, 16 + 6 * Math.sin(t * 6 + i)); }
    g.restore();
    // the warm pool where it lands
    if (k > 0.6) { g.save(); g.globalCompositeOperation = 'screen'; const r = w1 * 0.5, gg = g.createRadialGradient(x1, y1, 10, x1, y1, r); gg.addColorStop(0, `rgba(255,220,140,${0.55 * (k - 0.6) / 0.4})`); gg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gg; g.fillRect(x1 - r, y1 - r, 2 * r, 2 * r); g.restore(); }
  };
  // a sticky note with a short label (QUIT JOB): (x, y) centre
  TOLD.note = function (g, x, y, s, label, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || -0.06); g.scale(s, s); rr(g, -150 + 10, -130 + 12, 300, 260, 8); g.fillStyle = 'rgba(28,28,28,.16)'; g.fill(); rr(g, -150, -130, 300, 260, 8); inked(g, '#F8E696', LW());
    g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(-150, -130, 300, 40); YC.lines(g, label, 0, 16, 260, 66); g.restore();
  };
  // the PLAN: a little scroll on legs, thumbing a ride. (x, y) feet; face +1 right
  TOLD.planScroll = function (g, x, y, s, o) {
    o = o || {}; const t = o.t || 0, f = o.face || 1, lw = LW(); g.save(); g.translate(x, y); g.scale(s * f, s); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const sd of [-1, 1]) { line(g, sd * 30, -70, sd * 34 + (o.walk ? Math.sin(t * 9) * sd * 16 : 0), -6, 12); ell(g, sd * 34 + 12 + (o.walk ? Math.sin(t * 9) * sd * 16 : 0), -6, 22, 11); inked(g, '#7A5A3C', 4); }
    rr(g, -80, -330, 160, 270, 14); inked(g, '#FFF4DC', lw);
    for (const yy of [-340, -70]) { rr(g, -100, yy - 16, 200, 34, 17); inked(g, '#E7C98F', lw); }
    // arm out, thumb up (the hitchhike), bobbing
    const bob = Math.sin(t * 3) * 6; line(g, 76, -200, 190, -228 + bob, 10); ell(g, 198, -230 + bob, 20, 17); inked(g, '#FFF4DC', 4); line(g, 198, -246 + bob, 198, -276 + bob, 9);
    g.scale(f, 1); text(g, o.label || 'PLAN', 0, -250, { size: 56, weight: 900, color: C.red }); g.scale(f, 1);
    // a hopeful face
    ell(g, -26, -160, 8, 9); g.fillStyle = INK; g.fill(); ell(g, 26, -160, 8, 9); g.fill(); g.beginPath(); g.arc(0, -138, 16, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.restore();
  };
  // papers flying out of an opening at (x, y), k 0..1 of the burst
  TOLD.papers = function (g, x, y, s, k, t) {
    if (k <= 0) return; const R = FILM.rng('papers');
    for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.6, sp = 380 + R() * 520, u = clamp(k * (0.6 + R() * 0.6), 0, 1.4);
      const px = x + Math.cos(a) * sp * u * s, py = y + Math.sin(a) * sp * u * s + 260 * u * u * s, rot = (R() - 0.5) * 6 * u + Math.sin(t * 5 + i) * 0.3;
      g.save(); g.translate(px, py); g.rotate(rot); g.scale(s, s); rr(g, -46, -60, 92, 120, 6); inked(g, '#FFFFFF', 4); for (let j = 0; j < 4; j++) line(g, -28, -34 + j * 22, 28, -34 + j * 22, 3, '#9AA3AB'); g.restore(); }
  };
  // gossip sparkling in a pair of eyes: little stars at the eye corners of head hd ({x, y, r}), k 0..1
  TOLD.sparkleEyes = function (g, hd, face, k, t) {
    if (k <= 0) return; const r = hd.r; g.save(); g.globalAlpha *= clamp(k * 2, 0, 1);
    for (const sd of [-1, 1]) { const px = hd.x + face * r * 0.2 + sd * r * 0.62, py = hd.y - r * 0.28; star(g, px, py, r * 0.16 * (0.8 + 0.3 * Math.sin(t * 10 + sd)) * ease.outBack(clamp(k, 0, 1), 2)); }
    g.restore();
  };
  function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, rr2 = i % 2 ? r * 0.38 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); inked(g, '#FFE38A', 4); }
  TOLD.star = star;
  // a speech bubble beside a head, the tail toward the mouth, never over a face (YC.say)
  TOLD.say = (c, f, words, t0, t1, o) => YC.say(c, f, words, t0, t1, o);

  // ================================================================ cards (the kit's when it has them, else these stand-ins)
  TOLD.card = function (c, name, o) { return TOLD.raw(c.g, name, Object.assign({}, o || {}), c.t); };   // o.t is the card's action (the kit's); the clock goes as o.time
  TOLD.raw = function (g, name, o, time) {
    const f = SK(name); g.save(); let r = null, done = false;
    if (f) { try { r = f(g, Object.assign({}, o, { time })) || null; done = true; } catch (e) { FILM.warn('SETS.' + name + ': ' + e.message); } }
    if (!done && F[name]) { stoodSet('card ' + name); try { r = F[name](g, Object.assign({ time }, o)) || null; } catch (e) { FILM.warn('TOLD.F.' + name + ': ' + e.message); } }
    g.restore(); return r;
  };
  const F = TOLD.F = {};
  // the card's entrance: o.k 0..1 scales in with a little overshoot, 1..2 lifts and fades; false when not visible
  function enter(g, o) {
    const k = o.k == null ? 1 : o.k; if (k <= 0 || k >= 2) return false;
    const kin = clamp(k, 0, 1), kout = clamp(k - 1, 0, 1), e = kin >= 1 ? 1 : 0.35 + 0.65 * ease.outBack(kin, 1.8);
    g.translate(o.x == null ? 960 : o.x, (o.y == null ? 540 : o.y) - 50 * kout); if (o.rot) g.rotate(o.rot);
    const s = (o.scale || 1) * e; g.scale(s, s); g.globalAlpha *= clamp(kin * 4, 0, 1) * (1 - kout); return true;
  }
  const body = (g, w, h, o) => YC.body(g, w, h, o);

  // ---- the tracking card: TRACKING UPDATE, five stops down a line; lit stops show their label, the newest highlighted and pulsing,
  // the rest grey bars (the future is unknown). o.seal ('100%') stamps a round seal at o.sealK; o.stamp ('CONTENTS CHANGED') a red stamp
  // across the card at o.stampK; o.empty: no stops, NOTHING TO TRACK.
  TOLD.STOPS = ['ACCEPTED', 'BEDROOM', 'DEPARTED', 'OUT FOR DELIVERY', 'DELIVERED'];
  TOLD.SUBS = ['', '10:40 PM', 'church', '', ''];
  TOLD.TIMES = ['', '10:40 PM', '', '', ''];
  F.tracking = function (g, o) {
    if (!enter(g, o)) return; const t = o.time || 0, w = 900, rowH = 108, n = 5, h = 140 + n * rowH + 40;
    body(g, w, h, { band: C.teal, title: o.title || 'TRACKING UPDATE', titleSize: 64, bandH: 130 });
    const x0 = -w / 2 + 80, y0 = -h / 2 + 130 + 30 + rowH / 2, labels = o.labels || TOLD.STOPS, subs = o.subs || TOLD.SUBS;
    if (o.empty) {
      g.save(); g.setLineDash([16, 18]); line(g, x0, y0, x0, y0 + (n - 1) * rowH, 6, '#C9D2D8'); g.restore();
      for (let i = 0; i < n; i++) { ell(g, x0, y0 + i * rowH, 18, 18); inked(g, '#FFFFFF', 4); }
      const ek = clamp(o.emptyK == null ? 1 : o.emptyK, 0, 1);
      if (ek > 0) { g.save(); g.globalAlpha *= clamp(ek * 3, 0, 1); const sc = 0.5 + 0.5 * ease.outBack(ek, 2); g.translate(60, y0 + 2 * rowH); g.scale(sc, sc);
        text(g, 'STATUS', 0, -110, { size: 52, weight: 900, color: '#8A949C', letter: 4 }); YC.lines(g, 'NOTHING TO TRACK', 0, 20, 620, 76, C.teal); g.restore(); }
      return;
    }
    const lit = clamp(o.lit || 0, 0, n), full = Math.floor(lit + 1e-6), newest = Math.ceil(lit - 1e-6) - 1;
    // the line: grey, then teal up to the newest lit stop
    line(g, x0, y0, x0, y0 + (n - 1) * rowH, 8, '#D5DCE1'); if (newest > 0) line(g, x0, y0, x0, y0 + Math.min(newest, n - 1) * rowH, 8, C.teal);
    for (let i = 0; i < n; i++) {
      const y = y0 + i * rowH, k = clamp(lit - i, 0, 1), isNew = i === newest && k > 0;
      if (isNew) { g.save(); g.globalAlpha *= clamp(k * 3, 0, 1); rr(g, x0 - 50, y - rowH / 2 + 8, w - 60, rowH - 16, 24); g.fillStyle = '#FFF0C2'; g.fill(); g.restore(); }
      if (k > 0) {
        const pul = isNew ? 1 + 0.18 * Math.sin(t * 7) : 1, sc = 0.4 + 0.6 * ease.outBack(k, 2.4);
        if (isNew) { ell(g, x0, y, 34 * pul, 34 * pul); g.fillStyle = 'rgba(58,133,148,0.25)'; g.fill(); }
        ell(g, x0, y, 24 * sc, 24 * sc); inked(g, i === n - 1 && o.stamp ? C.red : C.teal, 5);
        g.save(); g.globalAlpha *= clamp(k * 2.5, 0, 1); g.translate((1 - ease.outCubic(k)) * 40, 0);
        text(g, labels[i], x0 + 60, y + 2, { size: 54, weight: 900, align: 'left', maxW: subs[i] ? 470 : 700 });
        if (subs[i]) text(g, subs[i], w / 2 - 50, y + 2, { size: 48, weight: 800, align: 'right', color: '#6B7480' });
        g.restore();
      } else { ell(g, x0, y, 18, 18); inked(g, '#FFFFFF', 4); rr(g, x0 + 60, y - 14, 220 + 90 * ((i * 7) % 3), 28, 14); g.fillStyle = '#E3E8EC'; g.fill(); }
    }
    const sk = clamp(o.sealK == null ? (o.seal ? 1 : 0) : o.sealK, 0, 1);
    if (o.seal && sk > 0) { const st = FILM.stamp(sk * 0.6, 0.12); g.save(); g.translate(w / 2 - 110 + st.dx, -h / 2 + 230 + st.dy); g.scale(st.s, st.s); g.rotate(0.18); g.globalAlpha *= st.a;
      g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 98 : 110; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); inked(g, '#5FAF6E', 5); ell(g, 0, 0, 80, 80); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke();
      text(g, o.seal, 0, -4, { size: 64, weight: 900, color: '#FFFFFF' }); text(g, 'SWORN', 0, 46, { size: 30, weight: 900, color: '#FFFFFF', letter: 2 }); g.restore(); }
    const pk = clamp(o.stampK == null ? (o.stamp ? 1 : 0) : o.stampK, 0, 1);
    if (o.stamp && pk > 0) { const st = FILM.stamp(pk * 0.6, 0.12); g.save(); g.translate(st.dx + 210, 250 + st.dy); g.scale(st.s, st.s); g.globalAlpha *= st.a;
      g.save(); g.rotate(-0.16); g.fillStyle = 'rgba(255,248,236,0.9)'; rr(g, -250, -80, 500, 250, 26); g.fill(); g.restore();
      const sl = String(o.stamp).split('\n'); sl.forEach((ln, i) => GFX.stamp(g, i * 18, i * 96, { text: ln, size: 76, rot: -0.16, seed: i })); g.restore(); }
  };
  // ---- the vault door: a huge round steel door in its frame, o.open 0 shut .. 1 wide open (hinged at the left), o.spin turns the wheel
  F.vault = function (g, o) {
    if (!enter(g, o)) return; const R = 380, lw = LW() + 1, sp = clamp(o.spin || 0, 0, 1), open = sp > 0 ? ease.outBack(sp, 1.4) : clamp(o.open != null ? o.open : 1 - (o.t == null ? 1 : o.t), 0, 1), spin = sp * 9 + (o.time || 0) * 0.2;
    rr(g, -R - 70, -R - 70, 2 * R + 140, 2 * R + 140, 40); inked(g, '#6B7480', lw); rr(g, -R - 40, -R - 40, 2 * R + 80, 2 * R + 80, 30); inked(g, '#7E8892', 4);
    ell(g, 0, 0, R + 6, R + 6); inked(g, '#2B2F36', lw);
    if (open > 0.02) { // the dark inside: shelves with papers
      g.save(); ell(g, 0, 0, R, R); g.clip(); g.fillStyle = '#3B414B'; g.fillRect(-R, -R, 2 * R, 2 * R); for (let i = -1; i <= 1; i++) { g.fillStyle = '#59616C'; g.fillRect(-R, i * 200 + 60, 2 * R, 18); for (let j = -3; j <= 3; j++) { rr(g, j * 90 - 30, i * 200 - 40, 60, 100, 4); inked(g, '#FFFFFF', 3); } } g.restore(); }
    // the door: an ellipse narrowing toward the hinge (left) as it swings
    const sx = Math.cos(open * Math.PI * 0.5 * 1.05), cx = -R + R * Math.max(0.02, sx) - (1 - sx) * R * 0.25;
    g.save(); g.translate(cx, 0); g.scale(Math.max(0.03, sx), 1);
    ell(g, 0, 0, R, R); inked(g, '#A9B4BF', lw); ell(g, 0, 0, R * 0.86, R * 0.86); inked(g, '#C3CDD6', 4);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ell(g, Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, 12, 12); inked(g, '#8A949E', 3); }
    g.save(); g.rotate(spin); for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); rr(g, -14, -R * 0.55, 28, R * 1.1, 14); inked(g, '#6B7480', 5); g.restore(); } ell(g, 0, 0, 70, 70); inked(g, '#C9D2DA', 5); ell(g, 0, 0, 26, 26); inked(g, '#6B7480', 4); g.restore();
    g.restore();
    // the hinges
    for (const yy of [-R * 0.55, R * 0.55]) { rr(g, -R - 40, yy - 40, 60, 80, 10); inked(g, '#59616C', 4); }
    if (sp > 0.2) TOLD.papers(g, 60, -40, 1, (sp - 0.2) / 0.8, o.time || 0);
  };
  // ---- the line-up wall: a full-frame backdrop (dark wall, height lines and numbers); draw it like a set
  F.lineup = function (g, o) {
    g.fillStyle = '#4A5568'; g.fillRect(0, 0, W, H); g.fillStyle = '#3E4859'; g.fillRect(0, 900, W, 180);
    for (let i = 0; i < 8; i++) { const y = 860 - i * 100; line(g, 0, y, W, y, i % 2 ? 3 : 6, '#C9D2DA'); if (i % 2 === 0 && i) { text(g, String(150 + i * 10), 80, y - 30, { size: 48, weight: 900, color: '#C9D2DA' }); text(g, String(150 + i * 10), W - 80, y - 30, { size: 48, weight: 900, color: '#C9D2DA' }); } }
    line(g, 0, 900, W, 900, 5);
    g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(960, 300, 50, 960, 300, 1100); gr.addColorStop(0, 'rgba(255,240,200,0.32)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
  };
  // ---- a bus-stop sign: (x, y) = the foot of the pole; o.label (LAST STOP)
  F.busStop = function (g, o) {
    const s = o.scale || 1, k = o.k == null ? 1 : clamp(o.k, 0, 1); if (k <= 0) return; g.translate(o.x || 0, o.y || 0); g.scale(s, s * (0.35 + 0.65 * ease.outBack(k, 2))); g.globalAlpha *= clamp(k * 4, 0, 1);
    rr(g, -12, -560, 24, 560, 10); inked(g, '#9AA0A6', LW()); ell(g, 0, 0, 60, 12); g.fillStyle = 'rgba(80,40,20,0.2)'; g.fill();
    g.save(); g.translate(0, -560); g.rotate(Math.sin((o.time || 0) * 2.2) * 0.03);
    rr(g, -170, -150, 340, 230, 30); inked(g, '#E5534B', LW()); rr(g, -150, -132, 300, 194, 22); inked(g, '#FFFFFF', 4);
    const lab = String(o.text || o.label || 'LAST STOP').split(' '); lab.forEach((wd, i) => text(g, wd, 0, -80 + i * 68 + (lab.length === 1 ? 30 : 0), { size: 60, weight: 900, color: '#C0364A' }));
    g.restore();
  };
  // ---- the newspaper: masthead, a big headline, a picture (o.picture(g, x, y, w, h)) and column lines
  F.newspaper = function (g, o) {
    if (!enter(g, o)) return; const w = 720, h = 900; rr(g, -w / 2 + 14, -h / 2 + 16, w, h, 10); g.fillStyle = 'rgba(28,28,28,0.2)'; g.fill(); rr(g, -w / 2, -h / 2, w, h, 10); inked(g, '#F7F3EA', LW() + 1);
    text(g, o.masthead || 'THE DAILY', 0, -h / 2 + 70, { size: 64, weight: 900, letter: 4 }); line(g, -w / 2 + 30, -h / 2 + 118, w / 2 - 30, -h / 2 + 118, 5); line(g, -w / 2 + 30, -h / 2 + 130, w / 2 - 30, -h / 2 + 130, 2);
    YC.lines(g, o.headline || 'NEW SHOP OPENS', 0, -h / 2 + 220, w - 80, 72);
    const px = -w / 2 + 40, py = -h / 2 + 310, pw = w - 80, ph = 360; rr(g, px, py, pw, ph, 6); inked(g, '#E6EEF2', 4); if (o.picture) { g.save(); rr(g, px, py, pw, ph, 6); g.clip(); o.picture(g, px, py, pw, ph); g.restore(); rr(g, px, py, pw, ph, 6); inked(g, null, 4); }
    for (let c2 = 0; c2 < 2; c2++) for (let i = 0; i < 5; i++) { const xx = -w / 2 + 40 + c2 * (pw / 2 + 10); line(g, xx, py + ph + 50 + i * 36, xx + pw / 2 - 30 - (i === 4 ? 80 : 0), py + ph + 50 + i * 36, 7, '#B9C0C8'); }
  };
  // ---- the scales: a balance with GAIN and LOSE pans, a 0 in each, the beam level (o.tilt)
  F.scales = function (g, o) {
    if (!enter(g, o)) return; const tilt = o.tilt || 0, lw = LW() + 1;
    rr(g, -150, 300, 300, 50, 20); inked(g, '#B07A55', lw); rr(g, -18, -260, 36, 570, 12); inked(g, '#C98A55', lw);
    g.save(); g.translate(0, -240); g.rotate(tilt); rr(g, -440, -16, 880, 32, 16); inked(g, '#F4BF54', lw); ell(g, 0, 0, 30, 30); inked(g, '#DCA640', lw);
    [[-1, o.left || 'GAIN'], [1, o.right || 'LOSE']].forEach(([sd, lab]) => { g.save(); g.translate(sd * 400, 0); g.rotate(-tilt);
      line(g, 0, 0, -130, 230, 4); line(g, 0, 0, 130, 230, 4); g.beginPath(); g.moveTo(-170, 230); g.quadraticCurveTo(0, 330, 170, 230); g.closePath(); inked(g, '#F4BF54', lw);
      text(g, '0', 0, 140, { size: 110, weight: 900, color: C.teal }); rr(g, -130, 330, 260, 84, 20); inked(g, '#FFFFFF', 4); text(g, lab, 0, 373, { size: 56, weight: 900 }); g.restore(); });
    g.restore();
  };
  // ---- the drawer: a little chest; the top drawer slides out by o.open; o.inside(g, x, y) draws what sits in it; o.lock 0..1 clicks
  F.drawer = function (g, o) {
    if (!enter(g, o)) return; const lw = LW() + 1, tt = o.t == null ? null : clamp(o.t, 0, 1), op = tt == null ? clamp(o.open || 0, 0, 1) : 1 - seg(tt, 0, 0.55); if (o.content && !o.inside) o.inside = (g2, x, y) => o.content(g2, x, y, 1); if (tt != null) o.lock = seg(tt, 0.6, 0.8);
    rr(g, -330, -260, 660, 560, 16); inked(g, '#B07A55', lw); rr(g, -360, -290, 720, 50, 12); inked(g, '#C98A55', lw);
    for (let i = 1; i < 3; i++) { rr(g, -290, -220 + i * 170, 580, 140, 10); inked(g, '#C98A55', 4); rr(g, -50, -160 + i * 170, 100, 24, 12); inked(g, '#7A4E36', 3); }
    // the open drawer: the box comes forward (lower and bigger), with its inside visible
    const dy = op * 120, ds = 1 + op * 0.12; g.save(); g.translate(0, -150 + dy); g.scale(ds, ds);
    rr(g, -300, -100, 600, 170, 10); inked(g, '#6E4530', 4);
    if (o.inside) { g.save(); rr(g, -300, -400, 600, 470, 10); g.clip(); o.inside(g, 0, 40); g.restore(); }
    rr(g, -300, -10 * (1 - op) - 60 * 0, 600, 150, 10); g.save(); g.translate(0, -60 * op); g.restore();
    rr(g, -300, -70 + 70 * (1 - op), 600, 140 - 70 * (1 - op) + 70 * (1 - op), 10); inked(g, '#C98A55', 4); rr(g, -50, -10 + 30 * (1 - op), 100, 24, 12); inked(g, '#7A4E36', 3);
    g.restore();
    const lk = clamp(o.lock || 0, 0, 1); if (lk > 0) { g.save(); g.translate(0, -60); const sc = 0.4 + 0.6 * ease.outBack(lk, 2.4); g.scale(sc, sc); g.beginPath(); g.arc(0, -40, 42, Math.PI, 0); g.lineWidth = 18; g.strokeStyle = INK; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#B9C3CC'; g.stroke(); rr(g, -62, -44, 124, 104, 16); inked(g, '#F4BF54', lw); ell(g, 0, 0, 14, 14); g.fillStyle = INK; g.fill(); g.restore(); }
  };
  // ---- the delivery van (side view, facing o.face): EXPRESS on its side, back doors (o.doors 0..1 open), wheels turning (o.spin).
  // (x, y) = the ground under its middle; returns {back: [x, y]} (the back opening, in the card's space)
  F.van = function (g, o) {
    const s = o.scale || 1, f = o.facing || o.face || 1, lw = LW() + 1, sp = o.spin != null ? o.spin : (o.time || 0) * 12 * (o.speed || 0); if (o.door != null && o.doors == null) o.doors = o.door; g.translate(o.x || 960, o.y || 900); g.scale(s * f, s);
    ell(g, 0, 4, 470, 22); g.fillStyle = 'rgba(80,40,20,0.2)'; g.fill();
    rr(g, -440, -400, 640, 330, 26); inked(g, '#FFFFFF', lw); g.beginPath(); g.moveTo(200, -330); g.lineTo(330, -320); g.lineTo(430, -200); g.lineTo(440, -70); g.lineTo(200, -70); g.closePath(); inked(g, '#F5A454', lw);
    g.beginPath(); g.moveTo(230, -300); g.lineTo(320, -292); g.lineTo(396, -200); g.lineTo(230, -200); g.closePath(); inked(g, '#BFE3F2', 4);
    g.fillStyle = '#F5A454'; g.fillRect(-440 + 4, -150, 640 - 8, 40); line(g, -436, -150, 196, -150, 3); line(g, -436, -110, 196, -110, 3);
    g.save(); g.scale(f, 1); text(g, o.label || 'EXPRESS', f > 0 ? -120 : 120, -260, { size: 96, weight: 900, color: C.red, letter: 2 }); g.restore();
    // speed stripes
    for (let i = 0; i < 3; i++) line(g, -400 + i * 40, -200 + i * 0, -300 + i * 40, -200, 0.1);
    // the back doors at the rear (-440): swing open outward
    const dk = clamp(o.doors || 0, 0, 1); if (dk > 0 && o.content) o.content(g, -440, -150, 1); if (dk > 0) { rr(g, -440, -390, 40, 310, 6); g.fillStyle = '#3B414B'; g.fill(); g.save(); g.translate(-440, -235); g.scale(1, 1); rr(g, -150 * dk, -155, 150 * dk, 310, 8); inked(g, '#F2F2F2', 4); g.restore(); }
    for (const wx of [-300, 280]) { ell(g, wx, -60, 70, 70); inked(g, '#3D3F48', lw); ell(g, wx, -60, 32, 32); inked(g, '#C9CED4', 4); g.save(); g.translate(wx, -60); g.rotate(sp); line(g, -26, 0, 26, 0, 5); line(g, 0, -26, 0, 26, 5); g.restore(); }
    return { back: [-440, -240] };
  };
  // ---- the delivery scooter: (x, y) = the ground under it; returns {seat: [x, y]} in the caller's space
  F.scooter = function (g, o) {
    const s = o.scale || 1, f = o.facing || o.face || 1, lw = LW(), sp = o.spin != null ? o.spin : (o.time || 0) * 14; g.translate(o.x || 960, o.y || 900); g.scale(s * f, s);
    ell(g, 0, 4, 260, 16); g.fillStyle = 'rgba(80,40,20,0.2)'; g.fill();
    for (const wx of [-170, 180]) { ell(g, wx, -60, 60, 60); inked(g, '#3D3F48', lw); ell(g, wx, -60, 26, 26); inked(g, '#C9CED4', 4); g.save(); g.translate(wx, -60); g.rotate(sp); line(g, -22, 0, 22, 0, 4); line(g, 0, -22, 0, 22, 4); g.restore(); }
    g.beginPath(); g.moveTo(-230, -110); g.quadraticCurveTo(-200, -190, -60, -170); g.lineTo(60, -130); g.lineTo(120, -130); g.lineTo(150, -230); g.lineTo(190, -230); g.lineTo(200, -80); g.lineTo(-120, -70); g.closePath(); inked(g, '#E5534B', lw);
    line(g, 170, -230, 150, -330, 9); line(g, 120, -330, 190, -330, 9); rr(g, -250, -230, 150, 110, 14); inked(g, '#F4BF54', lw); g.save(); g.scale(f, 1); text(g, '→', f > 0 ? -175 : 175, -176, { size: 64, weight: 900, color: '#FFFFFF' }); g.restore();
    if (o.content) o.content(g, -175, -232, 1);
    const seat = [-60 * f * s + (o.x || 960), (o.y || 900) - 175 * s]; return { seat, rack: { x: (o.x || 960) - 175 * f * s, y: (o.y || 900) - 232 * s, s } };
  };
  // ---- the warning sign: a yellow triangle with "!" on a post, swinging (o.swing 0..1)
  F.warningSign = function (g, o) {
    if (!enter(g, o)) return; const sw = Math.sin((o.time || 0) * 5) * 0.06 * (o.swing == null ? 1 : o.swing);
    rr(g, -14, 100, 28, 420, 10); inked(g, '#9AA0A6', LW()); g.save(); g.translate(0, 120); g.rotate(sw); g.translate(0, -120);
    g.beginPath(); g.moveTo(0, -330); g.lineTo(330, 230); g.lineTo(-330, 230); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 56; g.strokeStyle = INK; g.stroke(); g.lineWidth = 44; g.strokeStyle = '#F4BF54'; g.stroke(); g.fillStyle = '#F4BF54'; g.fill();
    text(g, '!', 0, 30, { size: 300, weight: 900 }); g.restore();
  };
  // ---- the shop-name board: o.name ('' = blank, an empty line), hanging on two chains, swinging
  F.nameSign = function (g, o) {
    if (!enter(g, o)) return; const sw = Math.sin((o.time || 0) * 2.5) * 0.03 * (o.swing == null ? 1 : o.swing), w = 940, h = 230;
    for (const sd of [-1, 1]) line(g, sd * (w / 2 - 80), -h / 2 - 200, sd * (w / 2 - 80), -h / 2, 5, '#59616C');
    g.save(); g.rotate(sw); rr(g, -w / 2 + 10, -h / 2 + 14, w, h, 24); g.fillStyle = 'rgba(28,28,28,0.2)'; g.fill(); rr(g, -w / 2, -h / 2, w, h, 24); inked(g, '#C98A55', LW() + 1); rr(g, -w / 2 + 24, -h / 2 + 24, w - 48, h - 48, 14); inked(g, '#E8B47C', 4);
    const nm = o.text != null ? o.text : o.name; if (nm) YC.lines(g, nm, 0, 4, w - 100, 96, '#5A3A22'); else { g.save(); g.setLineDash([30, 22]); line(g, -300, 40, 300, 40, 9, '#8A5A35'); g.restore(); text(g, '?', 0, -10, { size: 110, weight: 900, color: 'rgba(90,58,34,0.35)' }); }
    g.restore();
    const tk = clamp(o.tumbleweed || 0, 0, 1); if (tk > 0 && tk < 1) { const gy = o.groundY == null ? 330 : o.groundY; TOLD.tumbleweed(g, lerp(-1300, 1300, tk), gy - 90 - Math.abs(Math.sin(tk * 12)) * 60, 1.2, tk * 16); }
  };

  // ================================================================ the running gag: every tracking update the same shot
  // A hard cut to the sky ground with a faint dotted route, the card sliding up from below (0.5 s) at the right, the newest stop lighting
  // at litAt (the ding: S.cue('track_ding', litAt)), o.left(c) the handler or the parcel at the left.
  TOLD.TRACK_X = 1255; TOLD.TRACK_S = 0.86;   // the wide card (constant width when the stamp lands), its right edge inside the frame
  TOLD.track = function (c, o) {
    const t = c.t, t0 = c.shot.at; YC.ground(c, o.ground || 'sky');
    const g = c.g; g.save(); g.setLineDash([22, 26]); g.lineDashOffset = -t * 60; line(g, -40, 900, 760, 900, 8, 'rgba(58,133,148,0.35)'); g.restore();
    if (o.left) o.left(c);
    const y = 545 + FILM.slide(t, t0, 1000, 0.5, 'outCubic');
    const lit = o.empty ? 0 : (o.lit - 1) + seg(t, o.litAt == null ? t0 + 0.55 : o.litAt, (o.litAt == null ? t0 + 0.55 : o.litAt) + 0.32);
    // the stops still to come stay blank (the gag: nobody knows the next stop until it lights)
    const stops = TOLD.STOPS.map((l, i) => i < (o.lit || 0) ? { label: l, time: TOLD.TIMES[i] } : { label: '', time: '' });
    const k = o.empty && o.emptyAt != null ? 0.55 + 0.45 * seg(t, o.emptyAt, o.emptyAt + 0.3) : 1;   // the empty card pops in on its word
    TOLD.card(c, 'tracking', { x: TOLD.TRACK_X, y, scale: o.scale || TOLD.TRACK_S, wide: true, k, lit, time: t, seal: o.seal, sealK: o.sealAt == null ? null : seg(t, o.sealAt - 0.05, o.sealAt + 0.4),
      stamp: o.stamp, stampK: o.stampAt == null ? null : seg(t, o.stampAt - 0.05, o.stampAt + 0.4), empty: !!o.empty, stops, emptyK: o.emptyAt == null ? 1 : seg(t, o.emptyAt, o.emptyAt + 0.4), labels: o.labels, subs: o.subs });
  };
  // the split-screen call, eyelines toward the other panel (YC's)
  TOLD.CALL_L = YC.CALL_L; TOLD.CALL_R = YC.CALL_R;
  TOLD.call = (c, left, right, o) => STAGE.call(c, left, right, o);

  // ================================================================ the stand-in sets (until kit/sets.js draws them)
  const cached = (key, fn) => (c, o) => { const cv = FILM.cache('toldset|' + key(o), q => { q.lineJoin = 'round'; q.lineCap = 'round'; fn(q, o); }); c.g.drawImage(cv, 0, 0); };
  const box = (q, x, y, w, h, fill, lw) => { q.beginPath(); q.rect(x, y, w, h); inked(q, fill, lw == null ? 3.5 : lw); };
  const A = (x, y, s, extra) => Object.assign({ x, y, s: s || 1 }, extra || {});
  const result = (anchors, floorY) => ({ floorY, anchors, anchorsSet: anchors, tint: null });
  function softLight(q, pts, a) { q.save(); q.filter = 'blur(16px)'; q.fillStyle = `rgba(255,240,215,${a || 0.28})`; q.beginPath(); pts.forEach((p, i) => i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1])); q.closePath(); q.fill(); q.restore(); }

  // ---- the bathroom mirror: tiles, a mirror above a basin at the right; anchors.glass = the glass rect (clip the reflection to it),
  // you (standing at the left, facing the mirror), reflection (where the reflection stands, clipped to the glass)
  const MIRROR = { glass: A(1080, 170, 1, { w: 470, h: 470 }), you: A(560, 1180, 1.3), reflection: A(1315, 1060, 0.9), basin: A(1315, 720), left: A(330, 990), center: A(960, 990), right: A(1560, 990) };
  const mirrorRoom = cached(o => 'mirror', (q) => {
    box(q, 0, 0, W, H, '#E9F1EC', 0);
    for (let x = 0; x < W; x += 96) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, 900); q.lineWidth = 2; q.strokeStyle = '#C9DAD2'; q.stroke(); }
    for (let y = 0; y < 900; y += 96) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.lineWidth = 2; q.strokeStyle = '#C9DAD2'; q.stroke(); }
    box(q, 0, 900, W, 180, '#BFD4E0', 0); q.beginPath(); q.moveTo(0, 900); q.lineTo(W, 900); q.lineWidth = 3.5; q.strokeStyle = INK; q.stroke();
    for (let x = -200; x < W + 200; x += 160) { q.beginPath(); q.moveTo(x, 900); q.lineTo(x + (x - 960) * 0.5, H); q.lineWidth = 2; q.strokeStyle = '#A9C1CF'; q.stroke(); }
    softLight(q, [[260, -20], [520, -20], [140, H + 20], [-120, H + 20]], 0.3);
    // a towel on a ring at the left, a little shelf with a cup and toothbrush
    q.beginPath(); q.arc(260, 300, 46, 0, TAU); q.lineWidth = 8; q.strokeStyle = '#9AA0A6'; q.stroke(); rr(q, 200, 330, 120, 220, 18); inked(q, '#F5A454', 4); q.fillStyle = '#E8934A'; q.fillRect(204, 470, 112, 22);
    // the mirror's frame and glass
    rr(q, 1050, 140, 530, 530, 30); inked(q, '#E7C98F', 5); rr(q, 1080, 170, 470, 470, 18); inked(q, '#D6ECF2', 4);
    // the basin cabinet under it
    rr(q, 1100, 700, 430, 40, 14); inked(q, '#FFFFFF', 4); rr(q, 1130, 740, 370, 200, 10); inked(q, '#7FC4C9', 4); line(q, 1315, 750, 1315, 930, 3); rr(q, 1260, 820, 20, 50, 8); inked(q, '#E7C98F', 3); rr(q, 1350, 820, 20, 50, 8); inked(q, '#E7C98F', 3);
    rr(q, 1295, 660, 40, 44, 8); inked(q, '#C9CED4', 4); rr(q, 1300, 646, 80, 18, 8); inked(q, '#C9CED4', 3);
    rr(q, 1560, 560, 110, 24, 6); inked(q, '#E7C98F', 3); rr(q, 1585, 490, 50, 70, 10); inked(q, '#77CC81', 3); line(q, 1600, 500, 1594, 440, 6, '#E5534B');
  });
  ART.PH_SETS.mirror = function (c, o) { stoodSet('mirror'); mirrorRoom(c, o); return result(MIRROR, 990); };
  // the sheen laid over the reflection (call after drawing the reflection inside the glass clip)
  TOLD.glassSheen = function (g, gl) { g.save(); rr(g, gl.x, gl.y, gl.w, gl.h, 18); g.clip(); g.fillStyle = 'rgba(214,236,242,0.28)'; g.fillRect(gl.x, gl.y, gl.w, gl.h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(gl.x + gl.w * 0.55, gl.y); g.lineTo(gl.x + gl.w * 0.75, gl.y); g.lineTo(gl.x + gl.w * 0.35, gl.y + gl.h); g.lineTo(gl.x + gl.w * 0.15, gl.y + gl.h); g.closePath(); g.fill(); g.restore(); rr(g, gl.x, gl.y, gl.w, gl.h, 18); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); };
  ART.PH_FRONTS.mirror = function (c, o) { TOLD.glassSheen(c.g, MIRROR.glass); };
  // the mirror set: {glass, clip(g) (the reflection's clip), reflection (its feet), you (the real you, from behind; may be null)}
  TOLD.mirror = function (c, o) {
    const r = c.set('mirror', o || {}), an = (r && r.anchors) || MIRROR, gl = (r && (r.glass || an.glass)) || MIRROR.glass;
    const glass = { x: gl.x, y: gl.y, w: gl.w || 470, h: gl.h || 470, r: gl.r == null ? 18 : gl.r };
    return { r, glass, clip: g => { if (r && r.clipGlass) r.clipGlass(g); else { g.beginPath(); g.roundRect(glass.x, glass.y, glass.w, glass.h, glass.r); g.clip(); } }, reflection: an.reflection || MIRROR.reflection, you: an.you || null };
  };

  // ---- the church hall: warm walls, three arched windows, a cross, a low stage at the right with a lectern (churchFront), rows of
  // folding chairs upstage at the left. Anchors front (on the stage, behind the lectern), row1..row3 (where the group stands), aisle.
  const CHURCH = { front: A(1480, 800, 0.92), row1: A(520, 990, 0.95), row2: A(760, 990, 0.95), row3: A(1000, 990, 0.95), aisle: A(300, 990, 0.95), door: A(140, 990, 0.95), left: A(330, 990), center: A(960, 990), right: A(1560, 990) };
  const churchRoom = cached(o => 'church', (q) => {
    box(q, 0, 0, W, H, '#F3DDB6', 0); box(q, 0, 560, W, 340, '#D9A26E', 0); line(q, 0, 560, W, 560, 3.5); for (let x = 0; x < W; x += 120) line(q, x, 566, x, 900, 2.5, '#B9814F');
    box(q, 0, 900, W, 180, '#C98E5A', 0); line(q, 0, 900, W, 900, 3.5); for (let i = 0; i < 5; i++) line(q, 0, 920 + i * 34, W, 920 + i * 34, 2, '#B07A4A');
    softLight(q, [[300, -20], [520, -20], [200, H + 20], [-20, H + 20]], 0.3); softLight(q, [[1100, -20], [1240, -20], [900, H + 20], [760, H + 20]], 0.22);
    // three tall arched windows with warm panes
    [[300, '#F4BF54'], [700, '#7FC4C9'], [1100, '#F5A454']].forEach(([x, col]) => { q.beginPath(); q.moveTo(x - 90, 500); q.lineTo(x - 90, 200); q.arc(x, 200, 90, Math.PI, 0); q.lineTo(x + 90, 500); q.closePath(); inked(q, '#F8E7C8', 5);
      q.beginPath(); q.moveTo(x - 70, 480); q.lineTo(x - 70, 205); q.arc(x, 205, 70, Math.PI, 0); q.lineTo(x + 70, 480); q.closePath(); inked(q, col, 4); line(q, x, 140, x, 480, 4); line(q, x - 70, 330, x + 70, 330, 4); });
    // the stage at the right: a raised platform with a skirt, a simple wooden cross on the back wall
    rr(q, 1490, 120, 26, 260, 6); inked(q, '#B07A55', 4); rr(q, 1418, 190, 170, 26, 6); inked(q, '#B07A55', 4);
    box(q, 1180, 800, 760, 30, '#B9814F', 4); box(q, 1180, 830, 760, 80, '#9A6640', 4); for (let x = 1200; x < W; x += 90) line(q, x, 836, x, 904, 2.5, '#7E5232');
    // a banner of bunting along the top
    for (let i = 0; i < 22; i++) { const x0 = i * 90 - 20, y0 = 60 + Math.sin(i * 0.8) * 6; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x0 + 70, y0); q.lineTo(x0 + 35, y0 + 54); q.closePath(); inked(q, ['#E37F78', '#77CC81', '#7BAFE1', '#F4BF54'][i % 4], 3); }
    // folding chairs upstage at the left, facing the stage (side view), two rows
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = 160 + i * 150 + r * 60, y = 760 + r * 50, s = 0.8 + r * 0.08; q.save(); q.translate(x, y); q.scale(s, s);
      rr(q, -50, -20, 100, 16, 5); inked(q, '#7FA2B8', 3.5); rr(q, -54, -120, 16, 100, 5); inked(q, '#7FA2B8', 3.5); line(q, -44, -4, -50, 70, 6, '#59616C'); line(q, 40, -4, 46, 70, 6, '#59616C'); line(q, -44, -4, 40, 70, 4, '#59616C'); q.restore(); }
  });
  ART.PH_SETS.church = function (c, o) { stoodSet('church'); churchRoom(c, o); return result(CHURCH, 990); };
  ART.PH_FRONTS.church = function (c, o) {   // the lectern in front of the pastor's wife, standing on the stage floor
    const g = c.g; g.save(); g.lineJoin = 'round'; g.beginPath(); g.moveTo(1400, 560); g.lineTo(1560, 560); g.lineTo(1540, 800); g.lineTo(1420, 800); g.closePath(); inked(g, '#B07A55', 5);
    rr(g, 1380, 540, 200, 34, 8); inked(g, '#C98A55', 5); rr(g, 1450, 620, 60, 120, 10); inked(g, '#9A6640', 3.5); g.restore();
  };

  // the church through the kit's views ('hall', 'front', 'group'), and its rows as seat lists: rows[0..2] (each [{x, y, s}], left to
  // right), rows.front (the pastor's wife), rows.aisle. The stand-in has one view; its seats are spread round its row anchors.
  TOLD.church = (c, o) => c.set('church', o || {}) || { anchors: CHURCH };
  TOLD.rows = function (r) {
    const an = (r && r.anchors) || CHURCH, out = [];
    for (let k = 1; k <= 3; k++) { const a = an['row' + k] || CHURCH['row' + k]; out.push(a.seats && a.seats.length ? a.seats.map(p => ({ x: p.x, y: p.y, s: p.s || a.s || 1 })) : [-2, -1, 0, 1, 2].map(i => ({ x: a.x + i * 170 * (a.s || 1), y: a.y, s: a.s || 1 }))); }
    out.front = an.front || CHURCH.front; out.aisle = an.aisle || CHURCH.aisle; return out;
  };

  // ---- the map: a paper map unrolling on a wooden table (o.t 0..1), a dotted route through five pins (YOU, FRIEND, BEDROOM, SISTER,
  // CHURCH: the kit's), each pin popping in as the route (o.route 0..1) reaches it, o.arrows 0..1 bursting out of the last pin, o.hl a
  // pin pulsing. TOLD.map(c, {cam, ...}) frames it (o.cam) and returns, in the shot's base space (after c.reset(), the push only):
  // {pins: [{x, y}], walk(k) -> {x, y} (k 0..4: pin k), zoom}. The kit's SETS.mapRoute when present, else this stand-in.
  TOLD.MAP = { pins: [[330, 760, 'you'], [640, 430, 'friend'], [980, 690, 'fb_auntie2'], [1300, 390, 'fb_cousin2'], [1590, 650, 'fb_auntie']] };
  function mapAt(k) {
    const P = TOLD.MAP.pins; k = clamp(k, 0, P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)), f = k - i;
    const a = P[i], b = P[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 60;
    return { x: (1 - f) * (1 - f) * a[0] + 2 * (1 - f) * f * mx + f * f * b[0], y: (1 - f) * (1 - f) * a[1] + 2 * (1 - f) * f * my + f * f * b[1] };
  }
  TOLD.mapAt = mapAt;
  const mapPaper = cached(o => 'map', (q) => {
    q.fillStyle = '#F4E4C1'; q.fillRect(0, 0, W, H);
    q.fillStyle = '#9CCBE0'; q.beginPath(); q.moveTo(-20, 230); q.bezierCurveTo(400, 130, 700, 330, 1000, 230); q.bezierCurveTo(1300, 130, 1600, 200, W + 20, 100); q.lineTo(W + 20, 160); q.bezierCurveTo(1600, 260, 1300, 190, 1000, 290); q.bezierCurveTo(700, 390, 400, 190, -20, 290); q.closePath(); q.fill();
    [[400, 980, 160, 90], [1100, 980, 220, 80], [1780, 640, 140, 160], [160, 520, 120, 100]].forEach(([x, y, rx, ry]) => { ell(q, x, y, rx, ry); q.fillStyle = '#BFDDA5'; q.fill(); });
    q.strokeStyle = '#FFFFFF'; q.lineCap = 'round'; for (let x = 120; x < W; x += 260) { q.lineWidth = 22; q.beginPath(); q.moveTo(x, -20); q.lineTo(x - 80, H + 20); q.stroke(); }
    for (let y = 150; y < H; y += 230) { q.lineWidth = 18; q.beginPath(); q.moveTo(-20, y); q.lineTo(W + 20, y + 60); q.stroke(); }
    const R = FILM.rng('mapblocks'); for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * H; rr(q, x, y, 40 + R() * 50, 30 + R() * 40, 6); q.fillStyle = 'rgba(214,190,150,0.55)'; q.fill(); }
    q.lineWidth = 3; q.strokeStyle = 'rgba(160,120,80,0.4)'; q.strokeRect(40, 40, W - 80, H - 80);
  });
  const deskWood = cached(o => 'mapdesk', (q) => { q.fillStyle = '#B9814F'; q.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 70) line(q, 0, y + 20 * Math.sin(y), W, y, 3, '#A06D41'); softLight(q, [[400, -20], [700, -20], [300, H + 20], [0, H + 20]], 0.2); });
  ART.PH_SETS.mapRoute = function (c, o) {
    stoodSet('mapRoute'); const g = c.g, t = c.t, un = clamp(o.t == null ? 1 : o.t, 0, 1), P = TOLD.MAP.pins, N = P.length - 1;
    deskWood(c, o); const edge = lerp(60, W, ease.inOutCubic(un));
    g.save(); g.beginPath(); g.rect(0, 0, edge, H); g.clip(); mapPaper(c, o); g.restore();
    if (un < 1) { rr(g, edge - 40, -10, 80, H + 20, 40); inked(g, '#EAD7AE', LW()); }
    const pins = P.map(p => ({ x: p[0], y: p[1], who: p[2] }));
    if (un >= 0.98) {
      const rt = clamp(o.route == null ? 1 : o.route, 0, 1), steps = 160; g.save(); g.setLineDash([4, 26]); g.lineCap = 'round'; g.lineWidth = 16; g.strokeStyle = '#C0364A'; g.beginPath();
      for (let i = 0; i <= steps * rt; i++) { const p = mapAt(i / steps * N); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.stroke(); g.restore();
      const ak = clamp(o.arrows || 0, 0, 1);
      if (ak > 0) { const src = pins[N], R = FILM.rng('arrows');
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + R() * 0.3, L = (420 + R() * 520) * ease.outCubic(clamp(ak * 1.4 - i * 0.03, 0, 1)); if (L < 20) continue; const ex = src.x + Math.cos(a) * L, ey = src.y + Math.sin(a) * L;
          g.save(); line(g, src.x, src.y, ex, ey, 18); line(g, src.x, src.y, ex, ey, 10, '#E5534B'); g.translate(ex, ey); g.rotate(a); g.beginPath(); g.moveTo(26, 0); g.lineTo(-18, -24); g.lineTo(-18, 24); g.closePath(); inked(g, '#E5534B', 5); g.restore(); } }
      pins.forEach((p, i) => { const k = clamp((rt * N - i) * 3 + 1, 0, 1); if (k <= 0) return; const sc = 0.35 + 0.65 * ease.outBack(k, 2.2);
        g.save(); g.translate(p.x, p.y); g.scale(sc, sc);
        if (o.hl === i) { ell(g, 0, -110, 92 + 6 * Math.sin(t * 7), 92 + 6 * Math.sin(t * 7)); g.fillStyle = 'rgba(255,227,138,0.7)'; g.fill(); }
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, -40, -78, -70, -78, -112); g.arc(0, -112, 78, Math.PI, 0); g.bezierCurveTo(78, -70, 30, -40, 0, 0); g.closePath(); inked(g, '#E5534B', LW());
        ell(g, 0, -112, 60, 60); inked(g, '#FFF4E3', 4); const S = SK('portrait'); if (S) { try { S(g, p.who === 'you' ? (ART.resolve('you') || 'hero') : p.who, 0, -112, 58, {}); } catch (e) { } } ell(g, 0, -112, 60, 60); inked(g, null, 4);
        g.restore(); });
    }
    return { floorY: H, anchors: {}, anchorsSet: {}, pins, at: u => mapAt(u * N), _world: true };
  };
  TOLD.map = function (c, o) {
    o = Object.assign({}, o || {}); const cam = o.cam; delete o.cam; if (cam) c.camera(cam);
    const r = c.set('mapRoute', o) || {}; const camNow = c._cam; c.reset();
    const N = 4, toBase = p => { if (r._world && camNow) return { x: (p.x - camNow.x) * camNow.zoom + W / 2, y: (p.y - camNow.y) * camNow.zoom + H / 2 }; return { x: p.x, y: p.y }; };
    const zoom = r._world ? (camNow ? camNow.zoom : 1) : (r.zoom || (camNow ? camNow.zoom : 1));
    const pins = (r.pins || TOLD.MAP.pins.map(p => ({ x: p[0], y: p[1] }))).map(toBase);
    const su = r.stopU || [0, 0.25, 0.5, 0.75, 1];
    const walk = k => { k = clamp(k, 0, N); const i = Math.min(N - 1, Math.floor(k)), f = k - i, u = lerp(su[i], su[i + 1], f); const p = r.at ? r.at(u) : mapAt(k); return toBase(p); };
    return { r, pins, walk, zoom };
  };

  // ---- the street of houses: four little houses, their windows opening (o.open(i) or an array, 0..1) for neighbours to peek out,
  // lit at night (o.lit). Anchors w0..w11 ({x, y, w, h} of each window, the top-left corner) and door0..door3. The kit's street draws
  // when it reports window anchors; else this stand-in.
  const HOUSES = (() => { const hs = [], cols = ['#F2B587', '#9DCFC6', '#F4D78A', '#E8A2A0']; for (let i = 0; i < 4; i++) { const x = 40 + i * 470, w = 430, top = 300 + (i % 2) * 50; hs.push({ x, w, top, col: cols[i] }); } return hs; })();
  const WINS = []; HOUSES.forEach((h, i) => { [[h.x + 50, h.top + 90], [h.x + h.w - 170, h.top + 90], [h.x + 50, h.top + 330]].forEach(([x, y]) => WINS.push({ x, y, w: 120, h: 140, house: i })); });
  const streetHouses = cached(o => 'houses' + (o.night ? 'n' : 'd'), (q, o) => {
    const night = !!o.night; const gr = q.createLinearGradient(0, 0, 0, 700); if (night) { gr.addColorStop(0, '#2C3E6B'); gr.addColorStop(1, '#5C6FA0'); } else { gr.addColorStop(0, '#FCE9A7'); gr.addColorStop(1, '#FDD9A0'); } q.fillStyle = gr; q.fillRect(0, 0, W, H);
    if (night) { ell(q, 1700, 130, 50, 50); q.fillStyle = '#FFF2C8'; q.fill(); const R = FILM.rng('nstars'); q.fillStyle = '#FFF2C8'; for (let i = 0; i < 40; i++) { ell(q, R() * W, R() * 260, 3, 3); q.fill(); } }
    box(q, 0, 860, W, 220, night ? '#5A5A78' : '#FBE689', 0); line(q, 0, 860, W, 860, 3.5); box(q, 0, 940, W, 140, night ? '#4A4A66' : '#E2C06A', 0); line(q, 0, 940, W, 940, 3.5);
    HOUSES.forEach((h, i) => { const wall = night ? GFX_mix(h.col, '#2C3E6B', 0.45) : h.col;
      q.beginPath(); q.moveTo(h.x - 20, h.top + 10); q.lineTo(h.x + h.w / 2, h.top - 150); q.lineTo(h.x + h.w + 20, h.top + 10); q.closePath(); inked(q, night ? '#6E4A52' : '#C9645E', 4.5);
      box(q, h.x, h.top, h.w, 860 - h.top, wall, 4.5);
      rr(q, h.x + h.w - 170, 860 - 230, 120, 230, 8); inked(q, night ? '#4E3A3A' : '#935A47', 4); ell(q, h.x + h.w - 70, 860 - 110, 6, 6); q.fillStyle = INK; q.fill(); });
    WINS.forEach(wn => { rr(q, wn.x - 10, wn.y - 10, wn.w + 20, wn.h + 20, 8); inked(q, night ? '#8C7FB0' : '#FFF6E6', 4); rr(q, wn.x, wn.y, wn.w, wn.h, 4); inked(q, night ? '#26305A' : '#6E4E3E', 3.5); });
  });
  function GFX_mix(a, b, k) { const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
  TOLD.WINS = WINS;
  // the kit's API: SETS.street(g, {view: 'houses', windows 0..1 (shutters pop open one by one), tod 'night', lit 0..1}) -> anchors
  // win1.., door1.. {x, y, s, k, clip}; draw a peeking neighbour clipped to a.clip at (a.x, a.y, a.s), then TOLD.streetFront.
  const ORDER = (() => { const R = FILM.rng('winorder'), idx = WINS.map((w, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const o = []; idx.forEach((v, r) => { o[v] = r; }); return o; })();
  const kitHouses = r => !!(r && r.anchors && Object.keys(r.anchors).some(k => /^win\d/.test(k)));
  TOLD.street = function (c, o) {
    o = Object.assign({ view: 'houses' }, o || {});
    if (SK('street')) { let r = null; try { r = c.set('street', o); } catch (e) { } if (kitHouses(r)) { TOLD._kitStreet = true; return r; } }
    TOLD._kitStreet = false; stoodSet('street of houses'); const g = c.g, night = o.tod === 'night', N = WINS.length;
    streetHouses(c, { night });
    const kOf = (v, i) => clamp((v || 0) * N - ORDER[i], 0, 1), anchors = {};
    WINS.forEach((wn, i) => {
      const k = ease.outBack(kOf(o.windows, i), 1.4), li = night ? kOf(o.lit == null ? 1 : o.lit, i) : 0;
      if (li > 0) { g.save(); g.globalAlpha = li; rr(g, wn.x, wn.y, wn.w, wn.h, 4); g.fillStyle = '#FFD98A'; g.fill(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.45 * li; g.filter = 'blur(18px)'; rr(g, wn.x - 20, wn.y - 20, wn.w + 40, wn.h + 40, 20); g.fill(); g.restore(); }
      anchors['win' + (i + 1)] = { x: wn.x + wn.w / 2, y: wn.y + 357, s: 0.42, k: clamp(k, 0, 1), clip: { x: wn.x, y: wn.y, w: wn.w, h: wn.h } };
    });
    HOUSES.forEach((h, i) => { anchors['door' + (i + 1)] = { x: h.x + h.w - 110, y: 860, s: 0.62, k: 0, clip: { x: h.x + h.w - 170, y: 630, w: 120, h: 230 } }; });
    anchors.left = A(330, 990); anchors.center = A(960, 990); anchors.right = A(1560, 990);
    const r = result(anchors, 860); r._o = o; c.sets.street = r; return r;
  };
  // the frames and shutters over the openings (the kit's streetFront; the stand-in's shutters)
  TOLD.streetFront = function (c, o) {
    o = Object.assign({ view: 'houses' }, o || {}); if (TOLD._kitStreet) return c.setFront('street', o);
    const g = c.g, night = o.tod === 'night', N = WINS.length;
    WINS.forEach((wn, i) => { const k = ease.outBack(clamp((o.windows || 0) * N - ORDER[i], 0, 1), 1.6), col = night ? '#7A6A9A' : '#3A8594';
      const sw = wn.w / 2 * (1 - clamp(k, 0, 1.05) * 0.98); for (const sd of [-1, 1]) { const ww = Math.max(4, sw), x0 = sd < 0 ? wn.x : wn.x + wn.w - ww; rr(g, x0, wn.y, ww, wn.h, 3); inked(g, col, 3.5); }
      if (k > 0.2) for (const sd of [-1, 1]) { const ow = wn.w / 2 * clamp(k, 0, 1) * 0.55, x0 = sd < 0 ? wn.x - 12 - ow : wn.x + wn.w + 12; rr(g, x0, wn.y + 4, ow, wn.h - 8, 3); inked(g, col, 3.5); } });
  };

  // ---- the shop with your sign: the kit's shop (Firstborn's kiosk); o.sign drawn here on a board over the awning until the kit has it
  TOLD.shop = function (c, o) {
    o = o || {}; const r = c.set('shop', o);
    const handled = r && (r.sign || (r.anchors && r.anchors.sign)) || (SK('shop') && /\bsign\b/.test(String(SK('shop'))));
    if (!handled && o.sign != null && r) { stoodSet('shop sign'); const g = c.g;
      g.save(); const sw = Math.sin(c.t * 2.2) * 0.012; g.translate(o.signX || 990, o.signY || 70); g.rotate(sw);
      for (const sd of [-1, 1]) line(g, sd * 220, -80, sd * 220, -10, 5, '#59616C');
      rr(g, -280, -20, 560, 120, 20); inked(g, '#C98A55', LW() + 1); rr(g, -262, -4, 524, 88, 12); inked(g, '#E8B47C', 3.5); YC.lines(g, o.sign, 0, 40, 500, 64, '#5A3A22');
      g.restore(); }
    return r;
  };
  TOLD.shopFront = (c, o) => c.setFront('shop', o || {});
  // your shop softened evenly (blurred, a cream veil) as a backdrop for cards and the end screen; cached
  TOLD.SHOP_MINE = { mine: true, sign: 'THE LITTLE SHOP', t: 0 };
  TOLD.softShop = function (c, veil) {
    const cv = FILM.cache('told|softshop|' + (veil == null ? 0.5 : veil), (q) => {
      const draw = g => { const S = SK('shop'); if (S) { try { S(g, TOLD.SHOP_MINE); const F2 = SK('shopFront'); if (F2) F2(g, TOLD.SHOP_MINE); return; } catch (e) { } } g.fillStyle = '#FCE9A7'; g.fillRect(0, 0, W, H); };
      q.filter = 'blur(14px)'; draw(q); q.filter = 'none'; q.fillStyle = `rgba(255,246,230,${veil == null ? 0.5 : veil})`; q.fillRect(0, 0, W, H);
    });
    c.g.drawImage(cv, 0, 0);
  };
})(window);
