/* YOU'VE CHANGED — this video's staging (global YC) and the stand-ins for the kit pieces the Characters and Sets agents are still
   drawing. Every stand-in is guarded the same way: when kit/sets.js has SETS.<name> (a set, a card, a phone mode) or kit/pov.js has
   the pose, holding or option, the kit's piece draws and the stand-in steps aside, so each swaps in without a sequence edit.

   Sets (ART.PH_SETS / ART.PH_FRONTS, used by c.set / c.setFront until SETS has them):
     bedroom (+Front: the blanket and the bed's foot; o.clock 'H:MM', o.lamp, o.tod), atm (o.screen 'cash'|'welcome'|'out', o.screenTo,
     o.flip 0..1, o.cash 0..1; anchors q1..q5 for the queue, atm), doorway (o.light 0..1), theatre (o.open 0..1 curtains, o.spot {x, k}).
   Overlays (screen-free, drawn in the current transform; the kit's convention: o.x, o.y, o.scale, o.k 0..1 in / 1..2 out, o.t):
     YC.card(c, name, o): stageMeter, featurePopup, memorySearch, vibesMeter, translateCard, memo, groupsBoard, subscription, permission,
     oldDeal, updateWindow, stepCard, apologyScroll, invitation, volumeMeter, loading, counter, calendar, noLadder, boundaryLine,
     commentJar, dreamBubble, atmScreen. YC.phone(c, mode, o): the phone screen modes chat, lastSeen, status, voiceNotes, flood, silent, dm.
   Staging: YC.hero (Old You / New You), YC.sofa (the hero on the home sofa), YC.bed (asleep or sitting up), YC.say (a speech bubble
   with its tail on the mouth, never over a face), YC.ground (a warm backdrop for cards), YC.freeze (the drained "Silence" frame).
   Flat fills, thick even ink, the series palette; deterministic (no Math.random, no clock). Text at least 48 px (titles 64 px). */
(function (global) {
  'use strict';
  const FILM = global.FILM, ART = global.ART, GFX = global.GFX, STAGE = global.STAGE, C = GFX.C;
  const W = FILM.WIDTH, H = FILM.HEIGHT, TAU = Math.PI * 2, INK = '#1c1c1c';
  const { rr, inked, text, rows } = GFX; const { clamp, seg, ease, lerp } = FILM;
  const LW = () => (global.POV && global.POV.LW && global.POV.LW.figure) || 5;
  const SK = name => (typeof global.SETS !== 'undefined' && global.SETS && typeof global.SETS[name] === 'function') ? global.SETS[name] : null;
  const ell = (g, x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); };
  const YC = global.YC = { SK };

  // ================================================================ timing helpers
  YC.k = (t, t0, d, e) => seg(t, t0, t0 + (d || 0.45), e || 'outCubic');            // 0..1 from t0 over d
  YC.inOut = (t, t0, t1, d) => (t < t0 || t > t1 + (d || 0.3)) ? 0 : (t <= t1 ? seg(t, t0, t0 + (d || 0.45)) : 1 + seg(t, t1, t1 + (d || 0.3)));   // the kit's k: 0..1 in, 1..2 out
  YC.count = (t, times) => times.filter(x => t >= x).length;                          // how many of the times have passed

  // ================================================================ the hero: Old You and New You (design/DECISIONS.md)
  // Old You: tired, sweating, slouched, the phone glowing in his hand. New You: the same hero, calm and upright, no sweat.
  YC.OLD = { pose: 'slouch', expr: 'tired', sweat: 0.8, hold: 'phone_front', glow: 1 };
  YC.NEW = { pose: 'stand', expr: 'neutral' };
  YC.hero = function (c, o) {
    o = o || {}; const old = !!o.old; const op = Object.assign({}, old ? YC.OLD : YC.NEW, o); delete op.old;
    // sweat: the kit's drops (sliding with sweatPhase) or, until it has them, the face's own sweat key
    if (op.sweat) { if (ART.povHas('sweat')) { if (op.sweatPhase == null) op.sweatPhase = c.t * 0.7; } else op.faceOver = Object.assign({ sweat: 1 }, op.faceOver || {}); }
    // the phone's glow: the kit lights the held phone (phoneGlow), else a soft cool halo at the hand
    const phoneHeld = op.hold && String(op.hold).startsWith('phone');
    if (op.glow && phoneHeld && ART.povHas('glow')) op.phoneGlow = op.glow;
    const f = c.fig('hero', op);
    if (op.glow && phoneHeld && !ART.povHas('glow') && f.A) YC.glow(c, f.A.handR, (op.s || 1), op.glow);
    return f;
  };
  YC.glow = function (c, p, s, k) {
    const g = c.g; const r = 120 * s; g.save(); g.globalCompositeOperation = 'screen';
    const gr = g.createRadialGradient(p[0], p[1] - 10 * s, 4, p[0], p[1] - 10 * s, r); gr.addColorStop(0, `rgba(200,240,255,${0.75 * (k == null ? 1 : k)})`); gr.addColorStop(1, 'rgba(200,240,255,0)');
    g.fillStyle = gr; g.fillRect(p[0] - r, p[1] - r - 10 * s, 2 * r, 2 * r); g.restore();
  };
  // any cast member, with the kit's new holdings and outfits stood in until they land
  YC.fig = function (c, who, o) {
    o = Object.assign({}, o); const g = c.g; const post = [];
    if (o.hold === 'money_out' && !ART.povHas('money_out')) { o.hold = null; o.override = Object.assign({ armR: { ik: [176, -176], bend: 1, ul: 0.95, hand: 'hold', flip: 1, hrot: -0.35 } }, o.override || {}); post.push(f => GFX.banknote(g, f.A.handR[0] + 30 * (o.face || 1) * (o.s || 1), f.A.handR[1] - 14 * (o.s || 1), 0.9 * (o.s || 1), 0.25 * (o.face || 1))); ART.placeholders.fig['holding money_out'] = 1; }
    if (o.hold === 'glasses_clipboard' && !ART.povHas('glasses_clipboard')) { o.hold = 'clipboard'; post.push(f => YC.glasses(g, f)); ART.placeholders.fig['holding glasses_clipboard'] = 1; }
    if (o.glasses && !ART.povHas('glasses_clipboard')) post.push(f => YC.glasses(g, f));
    if (o.outfit === 'apron' && !ART.povHas('apron')) { o.outfit = null; post.push(f => YC.apron(g, f, o)); ART.placeholders.fig['outfit apron'] = 1; }
    const f = c.fig(who, o); if (f.A) post.forEach(fn => fn(f)); return f;
  };
  // round glasses over a figure's eyes (from its head anchor), and an apron over its front (from head and pelvis)
  YC.glasses = function (g, f) {
    const hd = { x: f.A.head[0], y: f.A.head[1], r: f.A.headR }, fc = f.face || 1, k = hd.r / 100;
    g.save(); g.lineWidth = 6 * k; g.strokeStyle = INK;
    for (const sd of [-1, 1]) { ell(g, hd.x + fc * 14 * k + sd * 34 * k, hd.y - 2 * k, 26 * k, 22 * k); g.fillStyle = 'rgba(220,240,255,0.35)'; g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(hd.x + fc * 14 * k - 8 * k, hd.y - 4 * k); g.lineTo(hd.x + fc * 14 * k + 8 * k, hd.y - 4 * k); g.stroke(); g.restore();
  };
  YC.apron = function (g, f, o) {
    const hx = f.A.head[0], hy = f.A.head[1], R = f.A.headR, px = f.A.pelvis[0], py = f.A.pelvis[1], s = R / 100;
    const top = hy + R * 1.35, bot = py + 150 * s;
    g.save(); g.beginPath(); g.moveTo(px - 70 * s, top); g.lineTo(px + 70 * s, top); g.lineTo(px + 92 * s, py - 10 * s); g.lineTo(px + 100 * s, bot); g.quadraticCurveTo(px, bot + 14 * s, px - 100 * s, bot); g.lineTo(px - 92 * s, py - 10 * s); g.closePath(); inked(g, '#E5534B', LW());
    g.beginPath(); g.moveTo(px - 70 * s, top); g.quadraticCurveTo(px, top - 60 * s, px + 70 * s, top); g.lineWidth = 7 * s; g.strokeStyle = INK; g.stroke();
    // a name tag that is not his
    rr(g, px - 66 * s, top + 40 * s, 132 * s, 52 * s, 10 * s); inked(g, '#FFFFFF', 3.5); text(g, o.apronName || 'TUNDE', px, top + 67 * s, { size: 36 * s, weight: 900, color: '#C0364A' });
    g.restore();
  };
  // the hero on the home sofa (seat sofaL | sofaM | sofaR), the coffee table drawn in front
  YC.sofa = function (c, so, fo, who) {
    so = Object.assign({ tod: 'day' }, so || {});
    // seated, he is framed from the knees up (the glass-topped coffee table below the frame), unless fo.crop is false
    const a0 = c.anchor('home', (fo && fo.seat_at) || 'sofaL');
    if (!(fo && fo.crop === false)) c.camera(Object.assign({ x: a0.x + 120, y: 480, zoom: 1.45 }, (fo && fo.cam) || {}));
    c.set('home', so);
    const a = c.anchor('home', (fo && fo.seat_at) || 'sofaL');   // sofaL: his feet land under the middle of the coffee table, not past its end
    // the feet on the floor just behind the coffee table's front legs (y 948, short thighs), so the table drawn after him covers his shins
    const base = { x: a.x, y: 948, s: a.s || 1, seatAt: { x: a.x, y: a.y }, thigh: 118, face: 1, pose: 'sit_sofa', expr: 'neutral' };
    const f = (who && who !== 'hero') ? c.fig(who, Object.assign(base, fo || {})) : YC.hero(c, Object.assign(base, fo || {}));
    if (!(fo && fo.noFront)) c.setFront('home', so);
    return f;
  };
  // the hero in bed (the bedroom set): asleep (pose 'lie', head on the pillow, the duvet to his chin) or o.sit: sitting up against
  // the headboard, legs along the bed under the duvet. The figure is clipped at the mattress so nothing of him shows below the bed,
  // and SETS.bedroomFront (the duvet) is drawn after him. o.fig: figure opts; o.old: Old You.
  const LEGS_ALONG = { legL: { pts: [[-10, 4], [158, 2], [318, 6]], foot: 0 }, legR: { pts: [[12, -4], [170, -6], [330, -2]], z: 'back', foot: 0 } };
  YC.bed = function (c, so, o) {
    so = so || {}; o = o || {}; const g = c.g; c.set('bedroom', so);
    const lie = c.anchor('bedroom', 'lie', [900, 676, 0.9]), up = c.anchor('bedroom', 'sitUp', [700, 676, 0.9]);
    const s = (o.s || 1) * (o.sit ? (up.s || 0.9) : (lie.s || 0.9)), bedY = (o.sit ? up.y : lie.y);
    g.save(); g.beginPath(); g.rect(-2000, -2000, 6000, bedY + 34 + 2000); g.clip();   // nothing of him below the mattress
    let f;
    if (o.sit && ART.povHas('sit_up_bed')) {
      f = YC.hero(c, Object.assign({ old: o.old, x: up.x, y: up.y, s, face: 1, pose: 'sit_up_bed', shadow: false }, o.fig || {}));
    } else if (o.sit) {
      f = YC.hero(c, Object.assign({ old: o.old, x: up.x, y: bedY + 240 * s, seatAt: { x: up.x, y: up.y }, s, face: 1, pose: 'sit', view: 'side', override: Object.assign({}, LEGS_ALONG, (o.fig && o.fig.override) || {}) }, o.fig || {}, { override: Object.assign({}, LEGS_ALONG, (o.fig && o.fig.override) || {}) }));
    } else if (ART.povHas('lie')) {
      f = YC.hero(c, Object.assign({ old: o.old, x: lie.x, y: lie.y, s, face: -1, pose: 'lie', expr: 'asleep', hold: null, shadow: false }, o.fig || {}));
    } else {
      ART.placeholders.fig['adult lying pose'] = 1;
      const pil = c.anchor('bedroom', 'pillow', [588, 612, 0.9]);
      f = c.fig('hero', Object.assign({ x: pil.x + 700 * s, y: pil.y + 4 * s, s, rot: -Math.PI / 2, pose: 'stand', expr: 'serene', breath: 0.012, shadow: false }, o.fig || {}));
    }
    g.restore();
    c.setFront('bedroom', Object.assign({}, so, o.sit ? { sitUp: true, duvet: 0.55 } : { duvet: 1, hump: 1 }));
    return f;
  };
  // the courtroom dock's panel run down to the floor, drawn after the figure in it, so the dock stands on the floor instead of floating
  YC.dockBase = function (c) {
    if (!ART.hasSet('courtroom')) return; const g = c.g;
    g.save(); rr(g, 228, 900, 332, 90, 4); inked(g, '#B0703E', 4.5); g.fillStyle = '#9A5F34'; g.fillRect(530, 902, 28, 86);
    for (let i = 0; i < 6; i++) { rr(g, 262 + i * 46, 908, 22, 64, 3); inked(g, '#8B5331', 3); }
    g.fillStyle = 'rgba(80,40,20,0.18)'; g.beginPath(); g.ellipse(394, 994, 190, 12, 0, 0, Math.PI * 2); g.fill(); g.restore();
  };
  // the YES button on his chest: lit green, or switched off: an opaque dark-grey panel with a little unplugged cable (never see-through)
  YC.yesButton = function (g, x, y, s, on, press, t) {
    s = s || 1; on = clamp(on, 0, 1); press = clamp(press || 0, 0, 1);
    if (on > 0.5) { GFX.button(g, x, y, 280 * s, 120 * s, 'YES', { color: '#5FAF6E', lit: on, size: 68 * s, press }); return; }
    g.save(); g.translate(x, y + 6 * press * s); g.scale(s, s);
    rr(g, -140, -46, 280, 120, 38); inked(g, '#3E4249', LW()); rr(g, -140, -60, 280, 120, 38); inked(g, '#6B7078', LW());
    text(g, 'YES', 0, 0, { size: 68, weight: 900, color: '#9AA0A8' });
    // the unplugged cable: from the panel's corner, a plug dangling
    g.beginPath(); g.moveTo(126, 40); g.bezierCurveTo(170, 60, 150, 120, 176 + 4 * Math.sin((t || 0) * 3), 150); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#3E4249'; g.stroke();
    g.save(); g.translate(176 + 4 * Math.sin((t || 0) * 3), 160); rr(g, -14, -12, 28, 30, 6); inked(g, '#6B7078', 4); g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(-6, 18); g.lineTo(-6, 30); g.moveTo(6, 18); g.lineTo(6, 30); g.stroke(); g.restore();
    g.restore();
  };
  // a phone screen's entrance: a hard cut to the ground, the whole phone (scale 1) sliding up into frame
  YC.phoneY = c => 540 + FILM.slide(c.t, c.shot.at, 900, 0.45, 'outCubic');
  // eyelines on a split-screen call: the phone at the ear away from the other panel, the face and eyes turned toward it
  YC.CALL_L = { face: -1, turn: -0.5, look: [-1, 0] };   // the person in the left panel, looking right
  YC.CALL_R = { face: 1, turn: -0.5, look: [-1, 0] };    // the person in the right panel, looking left
  // the dream bubble: SETS.dreamBubble(g, x, y, r, {t grow 0..1, pop 0..1, from [x, y], time}) or the stand-in thought cloud
  YC.dream = function (c, x, y, r, o) {
    o = o || {}; const f = SK('dreamBubble');
    if (f) { try { const B = f(c.g, x, y, r, { t: o.grow == null ? 1 : o.grow, pop: o.pop || 0, from: o.from, time: c.t });
      // him on the beach: lying back in the deckchair, hands behind his head, inside the cloud, its edge re-inked over him
      const ch = B && !B.popped && B.anchors && B.anchors.chair; if (ch && o.hero !== false && ART.povHas('lie')) { const g = c.g; g.save(); B.clip(g); c.fig('hero', { x: ch.x, y: ch.y, s: ch.s * (o.heroS || 1.15), face: -1, pose: 'lie', hands: 'head', expr: 'serene', shadow: false, breath: false }); g.restore(); if (B.outline) B.outline(g); }
      return B; } catch (e) { FILM.warn('SETS.dreamBubble: ' + e.message); } }
    ART.placeholders.set['card dreamBubble'] = 1; const k = o.grow == null ? 1 : o.grow; if (o.pop >= 0.25) return null;
    F.dreamBubble(c.g, { x, y, scale: r / 380, k: k * (1 - clamp((o.pop || 0) * 4, 0, 1)), t: c.t, tailTo: o.from ? [(o.from[0] - x) / (r / 380), (o.from[1] - y) / (r / 380)] : null });
    return null;
  };
  // the theatre with the four-stage meter hung under its valance (o.lit, o.flash): the kit's banner when it has SETS.stageMeter,
  // else the meter card drawn over the set
  YC.theatre = function (c, o) {
    o = o || {}; const meter = o.lit != null; const kitMeter = !!SK('stageMeter') && ART.hasSet('theatre');
    const so = { open: o.open == null ? 1 : o.open, t: c.t, spot: o.spot };
    if (meter && kitMeter) so.banner = { lit: o.lit, flash: o.flash || 0, k: o.meterK == null ? 1 : o.meterK, t: c.t };
    const r = c.set('theatre', so);
    return { r, meter: meter && !kitMeter ? () => YC.card(c, 'stageMeter', { x: 960, y: o.meterY || 200, scale: o.meterScale || 0.9, lit: o.lit, flash: o.flash || 0, k: o.meterK == null ? 1 : o.meterK }) : () => { } };
  };
  // the doorway with its silhouette (the kit draws the figure itself: o.figure {who, nod}, o.reveal 0..1), or the stand-in
  YC.doorway = function (c, o) {
    o = o || {}; const fig = Object.assign({}, o.figure || {}); fig.who = ART.resolve(fig.who || 'secret') || fig.who || 'fb_sister.grown';
    if (ART.hasSet('doorway')) return c.set('doorway', { open: o.open == null ? 1 : o.open, light: o.light, figure: fig, reveal: o.reveal || 0, figureX: o.figureX, figureY: o.figureY, t: c.t });
    const r = c.set('doorway', o); const a = c.anchor('doorway', 'door', [960, 945, 0.95]);
    c.fig(fig.who, Object.assign({ x: o.figureX || a.x, y: o.figureY || a.y, s: (a.s || 0.95) * (fig.s || 1), face: 1, silhouette: 1 - (o.reveal || 0), expr: 'happy' }, fig));
    return r;
  };

  // ================================================================ speech bubbles: the tail on the mouth, the bubble clear of every face
  // YC.say(c, f, text, t0, t1, {at: [x, y] (the bubble's centre), w, h, size, kind, rough}) — f is what c.fig returned
  YC.say = function (c, f, words, t0, t1, o) {
    o = o || {}; const st = FILM.popInOut(c.t, t0, t1, 0.28); if (!st.on) return;
    const hd = ART.head(null, f), w = o.w || 560, h = o.h || 190, side = o.side || f.face || 1;
    const bx = o.at ? o.at[0] : hd.x + side * (hd.r + w / 2 + 40), by = o.at ? o.at[1] : hd.y - hd.r - h / 2 - 20;
    const mouth = f.A && f.A.mouth ? f.A.mouth : [hd.x + side * hd.r * 0.4, hd.y + hd.r * 0.4];
    const tail = [mouth[0] + side * hd.r * 0.55 - bx, mouth[1] - hd.r * 0.15 - by];
    GFX.at(c.g, bx, by, st, q => { if (o.rough) GFX.roughBubble(q, 0, 0, w, h, o.fill || '#FFFFFF', [tail[0] * 0.9, tail[1] * 0.9]); else GFX.bubble(q, 0, 0, w, h, { tail, fill: o.fill }); YC.lines(q, words, 0, 0, w - 60, o.size || 56, o.color); });
  };
  // centred rows of text (wrapped to maxW, never shrunk below size)
  YC.lines = function (g, s, x, y, maxW, size, color, weight) {
    const rs = rows(g, String(s), size, weight || 900, maxW); rs.forEach((r, i) => text(g, r, x, y + (i - (rs.length - 1) / 2) * size * 1.14 + size * 0.04, { size, weight: weight || 900, color: color || INK }));
    return rs.length;
  };
  // the flip bubble from a cameo's words to what they mean (GFX.flipBubble), the flip lasting 0.3 s at tf
  YC.flip = function (c, x, y, w, h, a, b, tf, o) { const k = seg(c.t, tf, tf + 0.3); GFX.flipBubble(c.g, x, y, w, h, a, b, k, o); };

  // ================================================================ grounds
  // a warm backdrop for cards and screens (soft light shapes, like the phone's), cached per colour; plain teal is kept for one or two beats
  YC.GROUNDS = { peach: '#F2B587', cream: '#F6DDB8', rose: '#EFB3A6', sand: '#F3CF96', sky: '#BFDCE6', lilac: '#C9B8DD', mint: '#BFE0C9', night: '#4E4F7E' };
  YC.ground = function (c, name) {
    const col = YC.GROUNDS[name] || name || YC.GROUNDS.peach;
    const cv = FILM.cache('yc|ground|' + col, (q) => {
      q.fillStyle = col; q.fillRect(0, 0, W, H);
      q.save(); q.filter = 'blur(50px)'; q.fillStyle = 'rgba(255,240,215,0.42)'; ell(q, 960, 540, 640, 470); q.fill(); q.restore();
      q.save(); q.filter = 'blur(12px)'; q.fillStyle = 'rgba(255,240,215,0.24)';
      q.beginPath(); q.moveTo(240, -20); q.lineTo(500, -20); q.lineTo(100, H + 20); q.lineTo(-160, H + 20); q.closePath(); q.fill();
      q.beginPath(); q.moveTo(1520, -20); q.lineTo(1660, -20); q.lineTo(1260, H + 20); q.lineTo(1120, H + 20); q.closePath(); q.fill(); q.restore();
    });
    c.g.drawImage(cv, 0, 0);
  };
  // the drained frame of "Silence.": desaturate what is already drawn, a cool veil
  YC.drain = function (c, k) {
    if (k <= 0) return; c.after.push(g => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.75 * k; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.16 * k; g.fillStyle = '#9FB4C8'; g.fillRect(0, 0, W, H); g.restore(); });
  };

  // ================================================================ kit overlays with stand-ins
  // YC.card(c, name, o): SETS[name](g, o) when the kit has it, else YC.F[name](g, o); drawn in the current (world) transform
  YC.card = function (c, name, o) { return YC.raw(c.g, name, Object.assign({ t: c.t }, o || {}), c.t); };
  // the same without a context (inside another transform): the kit's card when it has one, with this video's options mapped onto its
  // API (KIT_ARGS: o.t there is the card's own action 0..1 and o.time the clock), else the stand-in. Returns the kit's rect, or null.
  YC.raw = function (g, name, o, time) {
    const f = SK(name); g.save(); let r = null, done = false;
    if (f) { try { const ko = KIT_ARGS[name] ? KIT_ARGS[name](Object.assign({}, o), time) : Object.assign({}, o, { time }); r = f(g, ko) || null; done = true; } catch (e) { FILM.warn('SETS.' + name + ': ' + e.message); } }
    if (!done && YC.F[name]) { ART.placeholders.set['card ' + name] = 1; try { YC.F[name](g, o); } catch (e) { FILM.warn('YC.F.' + name + ': ' + e.message); } }
    g.restore(); return r;
  };
  const cl = v => clamp(v || 0, 0, 1);
  const KIT_ARGS = {
    stageMeter: (o, time) => Object.assign(o, { time }),
    featurePopup: (o, time) => Object.assign(o, { time, t: cl(o.toggle), label: o.label || 'No' }),
    memorySearch: (o, time) => Object.assign(o, { time, t: o.kitT != null ? o.kitT : cl(o.result) > 0 ? 0.65 + 0.35 * cl(o.result) : cl(o.loading) > 0 ? 0.35 + 0.3 * cl(o.loading) : 0.35 * cl(o.typed) }),
    vibesMeter: (o, time) => Object.assign(o, { time, t: cl(o.level), title: undefined }),
    translateCard: (o, time) => Object.assign(o, { time, from: 'FAMILY', to: 'ENGLISH' }),
    memo: (o, time) => Object.assign(o, { time, state: 'unsent', tray: o.trayLabel || 'OUTBOX', t: 0 }),
    groupsBoard: (o, time) => { const rv = o.reveal || [1, 1, 1, 1]; const labels = (o.labels || []).map((l, i) => i === 3 && o.secret ? '???' : l);
      return Object.assign(o, { time, t: 1, lit: o.lit == null ? null : o.lit + 1, shown: rv.reduce((a, v) => a + cl(v), 0), labels: labels.length ? labels : undefined, title: undefined }); },
    subscription: (o, time) => Object.assign(o, { time, t: cl(o.cancelled), sub: o.plan, title: 'SUBSCRIPTION', text: 'CANCELLED' }),
    permission: (o, time) => Object.assign(o, { time, t: cl(o.granted) }),
    oldDeal: (o, time) => Object.assign(o, { time, t: cl(o.torn) }),
    updateWindow: (o, time) => Object.assign(o, { time, t: o.installed == null ? 1 : cl(o.installed) }),
    stepCard: (o, time) => Object.assign(o, { time, icon: o.icon === 'line' ? 'speech' : o.icon, title: o.title || undefined, lit: o.active }),
    apologyScroll: (o, time) => Object.assign(o, { time, y: (o.y == null ? 540 : o.y) - 380 * (o.scale || 1), t: o.unroll == null ? 1 : cl(o.unroll), title: o.title === 'MY APOLOGY' ? 'APOLOGY' : o.title }),
    invitation: (o, time) => Object.assign(o, { time, t: 1 }),
    volumeMeter: (o, time) => Object.assign(o, { time, t: 1, title: undefined }),
    loading: (o, time) => Object.assign(o, { time, t: 1, title: undefined, progress: 0.99 }),
    counter: (o, time) => Object.assign(o, { time, n: o.value, t: 1 }),
    calendar: (o, time) => o.days != null ? Object.assign(o, { time, from: 1, to: 14, t: cl(o.days / 14), unit: 'DAY', label: '2 WEEKS LATER', labelK: cl(o.days / 14 * 1.2 - 0.2), title: undefined })
      : Object.assign(o, { time, from: 1, to: 10, t: cl((o.flip || 0) / 9), unit: 'MONTH', labelK: 0 }),
    noLadder: (o, time) => Object.assign(o, { time, t: 1, rungs: (o.rungs || []).slice().reverse().map((r, i, a) => ({ label: r.label, who: r.who, cross: r.cross || 0, lit: o.hl === a.length - 1 - i ? 1 : 0, k: 1 })) }),
    boundaryLine: (o, time) => { const x0 = o.x0 == null ? 300 : o.x0, x1 = o.x1 == null ? 1620 : o.x1; return Object.assign(o, { time, x: (x0 + x1) / 2, y: o.y == null ? 1000 : o.y, w: x1 - x0, t: o.draw == null ? 1 : cl(o.draw) }); },
    commentJar: (o, time) => Object.assign(o, { time, label: undefined, t: 1 }),
  };
  const F = YC.F = {};
  // the card's entrance: o.k 0..1 scales in with a little overshoot, 1..2 lifts and fades out; returns false when not visible
  function enter(g, o, w) {
    const k = o.k == null ? 1 : o.k; if (k <= 0 || k >= 2) return false;
    const kin = clamp(k, 0, 1), kout = clamp(k - 1, 0, 1), e = kin >= 1 ? 1 : 0.35 + 0.65 * ease.outBack(kin, 1.8);
    g.translate(o.x == null ? 960 : o.x, (o.y == null ? 540 : o.y) - 50 * kout); if (o.rot) g.rotate(o.rot);
    const s = (o.scale || 1) * e; g.scale(s, s); g.globalAlpha *= clamp(kin * 4, 0, 1) * (1 - kout); return true;
  }
  // a card body: shadow, cream fill, optional coloured title band with its title
  function body(g, w, h, o) {
    o = o || {}; const r = o.r == null ? 36 : o.r;
    rr(g, -w / 2 + 12, -h / 2 + 16, w, h, r); g.fillStyle = 'rgba(70,32,16,0.22)'; g.fill();
    rr(g, -w / 2, -h / 2, w, h, r); inked(g, o.fill || '#FFF8EC', LW() + 1.5);
    if (o.band) { const bh = o.bandH || 120; g.save(); rr(g, -w / 2, -h / 2, w, h, r); g.clip(); g.fillStyle = o.band; g.fillRect(-w / 2, -h / 2, w, bh); g.restore(); g.beginPath(); g.moveTo(-w / 2, -h / 2 + bh); g.lineTo(w / 2, -h / 2 + bh); g.lineWidth = LW(); g.strokeStyle = INK; g.stroke(); rr(g, -w / 2, -h / 2, w, h, r); inked(g, null, LW() + 1.5);
      if (o.title) text(g, o.title, 0, -h / 2 + bh / 2 + 4, { size: o.titleSize || 68, weight: 900, color: o.titleColor || '#FFFFFF', letter: 3 }); }
  }
  YC.body = body;

  // ---- the four-stage meter: four lamps in a row (SHOCK, GUILT, COMMITTEE, VERDICT); o.lit 0..4, o.flash 0..1 makes the last lit one pulse red
  F.stageMeter = function (g, o) {
    if (!enter(g, o)) return; const labels = o.labels || ['SHOCK', 'GUILT', 'COMMITTEE', 'VERDICT'], n = labels.length, cw = 400, gap = 26, w = n * cw + (n - 1) * gap + 70, h = 250;
    rr(g, -w / 2 + 12, -h / 2 + 16, w, h, 44); g.fillStyle = 'rgba(40,16,10,0.3)'; g.fill(); rr(g, -w / 2, -h / 2, w, h, 44); inked(g, '#3D2F3A', LW() + 2);
    const cols = ['#F4BF54', '#F5A454', '#E37F78', '#D9443B'];
    labels.forEach((lab, i) => {
      const x = -w / 2 + 35 + i * (cw + gap) + cw / 2, lit = clamp((o.lit || 0) - i, 0, 1), hot = i === n - 1 && lit > 0.5 ? (o.flash || 0) : 0;
      const pulse = hot ? 0.5 + 0.5 * Math.sin((o.t || 0) * 14) : 0, on = lit > 0.5;
      if (lit > 0) { g.save(); g.globalAlpha *= 0.45 * lit; g.filter = 'blur(16px)'; rr(g, x - cw / 2 - 6, -h / 2 + 24, cw + 12, h - 48, 30); g.fillStyle = hot ? '#FF5A4E' : cols[i]; g.fill(); g.restore(); }
      rr(g, x - cw / 2, -h / 2 + 26, cw, h - 52, 28); inked(g, on ? (hot && pulse > 0.5 ? '#FF6A5A' : cols[i]) : '#5A4A55', LW());
      text(g, 'STAGE ' + (i + 1), x, -42, { size: 48, weight: 900, color: on ? '#FFFFFF' : '#8A7A85', stroke: on ? 7 : 0 });
      text(g, lab, x, 36, { size: 60, weight: 900, color: on ? INK : '#8A7A85' });
    });
  };
  // ---- NEW FEATURE pop-up: a calm face icon and a "No" toggle switching on (o.toggle 0..1)
  F.featurePopup = function (g, o) {
    if (!enter(g, o)) return; const w = 720, h = 440; body(g, w, h, { band: '#5FAF6E', title: o.title || 'NEW FEATURE', titleSize: 64 });
    g.beginPath(); g.arc(-w / 2 + 130, 60, 80, 0, TAU); inked(g, '#FCEBCB', LW()); GFX.face(g, -w / 2 + 130, 64, 70, 'calm');
    const tk = clamp(o.toggle || 0, 0, 1), tx = 120, ty = 60;
    text(g, o.label || 'NO', tx - 120, ty + 4, { size: 96, weight: 900 });
    rr(g, tx, ty - 50, 200, 100, 50); inked(g, tk > 0.5 ? '#5FAF6E' : '#C9CED4', LW());
    ell(g, tx + 50 + 100 * ease.inOutCubic(tk), ty, 40, 40); inked(g, '#FFFFFF', LW());
    text(g, tk > 0.5 ? 'ON' : 'OFF', tx + 100, ty + 92, { size: 48, weight: 900, color: tk > 0.5 ? '#3E8A5A' : '#8A8F96' });
  };
  // ---- memory search: a search bar typing o.query (o.typed 0..1), a loading bar (o.loading 0..1), then one result (o.result 0..1)
  F.memorySearch = function (g, o) {
    if (!enter(g, o)) return; const w = 1000, h = o.result > 0 ? 640 : 330; body(g, w, h, { band: '#3E6FA6', title: o.title || 'MEMORY SEARCH', titleSize: 60, bandH: 110 });
    const q = o.query || 'everything she did for me', n = Math.round(q.length * clamp(o.typed == null ? 1 : o.typed, 0, 1)), y0 = -h / 2 + 175;
    rr(g, -w / 2 + 50, y0 - 46, w - 100, 92, 46); inked(g, '#FFFFFF', LW());
    g.beginPath(); g.arc(-w / 2 + 100, y0 - 4, 20, 0, TAU); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(-w / 2 + 114, y0 + 10); g.lineTo(-w / 2 + 132, y0 + 28); g.stroke();
    text(g, q.slice(0, n), -w / 2 + 150, y0 + 2, { size: 50, weight: 800, align: 'left', maxW: w - 230 });
    if (n < q.length && Math.floor((o.t || 0) * 3) % 2 === 0) { g.save(); g.font = `800 50px ${GFX.FONT}`; const tw = Math.min(w - 230, g.measureText(q.slice(0, n)).width); g.restore(); g.fillStyle = '#3E6FA6'; g.fillRect(-w / 2 + 154 + tw, y0 - 28, 6, 58); }
    const lk = clamp(o.loading || 0, 0, 1);
    if (lk > 0 && !(o.result > 0)) { rr(g, -w / 2 + 50, y0 + 70, w - 100, 34, 17); inked(g, '#E3E8EE', 4); rr(g, -w / 2 + 50, y0 + 70, Math.max(34, (w - 100) * lk), 34, 17); inked(g, '#7BAFE1', 4); }
    if (o.result > 0) {
      g.save(); g.globalAlpha *= clamp(o.result * 3, 0, 1); const ry = y0 + 230;
      text(g, o.resultsLabel || '1 RESULT', -w / 2 + 60, y0 + 92, { size: 48, weight: 900, align: 'left', color: '#6B7480' });
      // a little photo of a car, stamped with the year
      g.save(); g.translate(-w / 2 + 230, ry); g.rotate(-0.05); rr(g, -150, -120, 300, 240, 10); inked(g, '#FFFFFF', LW()); rr(g, -126, -98, 252, 160, 6); inked(g, '#BFE3F2', 3.5);
      YC.car(g, 0, 30, 0.9); text(g, o.year || '2016', 0, 92, { size: 48, weight: 900 }); g.restore();
      text(g, o.resultText || 'ONE LIFT', -w / 2 + 430, ry - 30, { size: 72, weight: 900, align: 'left' });
      text(g, o.resultSub || 'in ' + (o.year || '2016'), -w / 2 + 430, ry + 46, { size: 56, weight: 800, align: 'left', color: '#6B7480' });
      g.restore();
    }
  };
  // ---- the VIBES meter (o.level 0..1, red at the top) beside an empty EVIDENCE tray
  F.vibesMeter = function (g, o) {
    if (!enter(g, o)) return; const w = 440, h = 700;
    body(g, w, h, { band: '#B04F8C', title: o.title || 'VIBES', titleSize: 72, bandH: 120 });
    const lv = clamp(o.level == null ? 1 : o.level, 0, 1), x0 = -90, x1 = 90, y1 = h / 2 - 50, y0 = -h / 2 + 160;
    rr(g, x0, y0, x1 - x0, y1 - y0, 30); inked(g, '#EFE6DA', LW());
    const fy = y1 - (y1 - y0) * lv; g.save(); rr(g, x0, y0, x1 - x0, y1 - y0, 30); g.clip();
    const gr = g.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, '#77CC81'); gr.addColorStop(0.5, '#F4BF54'); gr.addColorStop(1, '#D9443B'); g.fillStyle = gr; g.fillRect(x0, fy, x1 - x0, y1 - fy); g.restore();
    rr(g, x0, y0, x1 - x0, y1 - y0, 30); inked(g, null, LW());
    if (lv > 0.85) { g.lineWidth = 8; g.strokeStyle = '#D9443B'; g.lineCap = 'round'; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sd * 130, y0 + 20 + i * 44); g.lineTo(sd * (160 + 8 * Math.sin((o.t || 0) * 20 + i)), y0 + 4 + i * 44); g.stroke(); } }
  };
  F.evidenceTray = function (g, o) {
    if (!enter(g, o)) return; const w = 600, h = 260;
    rr(g, -w / 2 + 10, -h / 2 + 50 + 14, w, h - 50, 22); g.fillStyle = 'rgba(70,32,16,0.2)'; g.fill();
    rr(g, -w / 2, -h / 2 + 50, w, h - 50, 22); inked(g, '#FFFFFF', LW() + 1); g.save(); g.setLineDash([18, 14]); rr(g, -w / 2 + 40, -h / 2 + 80, w - 80, h - 110, 14); g.lineWidth = 5; g.strokeStyle = '#B9C0C8'; g.stroke(); g.restore();
    text(g, 'EMPTY', 0, 24, { size: 52, weight: 900, color: '#B9C0C8' });
    rr(g, -200, -h / 2 - 60, 400, 100, 18); inked(g, '#F4BF54', LW()); text(g, o.label || 'EVIDENCE', 0, -h / 2 - 8, { size: 64, weight: 900 });
  };
  // ---- the translate card: their words (left) -> what they mean (right, hidden until o.reveal)
  F.translateCard = function (g, o) {
    if (!enter(g, o)) return; const w = 1300, h = 520; body(g, w, h, { band: '#3A8594', title: o.title || 'TRANSLATE', titleSize: 76, bandH: 130 });
    const y = 70; rr(g, -w / 2 + 50, y - 120, 520, 240, 30); inked(g, '#FFFFFF', LW()); YC.lines(g, o.from || "YOU'VE CHANGED", -w / 2 + 310, y, 460, 64);
    // the arrow, pulsing
    const p = 1 + 0.08 * Math.sin((o.t || 0) * 6); g.save(); g.translate(0, y); g.scale(p, p); g.beginPath(); g.moveTo(-50, -30); g.lineTo(10, -30); g.lineTo(10, -60); g.lineTo(60, 0); g.lineTo(10, 60); g.lineTo(10, 30); g.lineTo(-50, 30); g.closePath(); inked(g, '#F5A454', LW()); g.restore();
    rr(g, w / 2 - 570, y - 120, 520, 240, 30); inked(g, '#FFE3E8', LW()); YC.lines(g, o.to || '?', w / 2 - 310, y, 460, o.to ? 56 : 120, '#C0364A');
  };
  // ---- the memo envelope stuck in the hero's OUTBOX tray (o.stuck: it wobbles, never leaving)
  F.memo = function (g, o) {
    if (!enter(g, o)) return; const t = o.t || 0, wob = Math.sin(t * 9) * 0.05;
    rr(g, -260, 40, 520, 150, 16); inked(g, '#9AA0A6', LW()); text(g, o.trayLabel || 'OUTBOX', 0, 128, { size: 60, weight: 900, color: '#FFFFFF', stroke: 7 });
    g.save(); g.translate(0, 30); g.rotate(-0.08 + wob); rr(g, -190, -150, 380, 230, 14); inked(g, '#FFFDF7', LW()); g.beginPath(); g.moveTo(-190, -150); g.lineTo(0, -30); g.lineTo(190, -150); g.lineWidth = LW(); g.strokeStyle = INK; g.stroke();
    rr(g, -110, -10, 220, 70, 12); inked(g, '#F4BF54', 4); text(g, o.label || 'MEMO', 0, 26, { size: 52, weight: 900 }); g.restore();
    rr(g, -280, 40, 560, 40, 12); inked(g, '#B8BEC6', LW());   // the tray's front lip over the envelope's foot
    if (o.stuck) { g.lineWidth = 6; g.strokeStyle = INK; g.lineCap = 'round'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 230, -40, 30, sd > 0 ? -0.6 : Math.PI - 0.6, sd > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); } }
  };
  // ---- the four-groups board: four zones in a 2 x 2 grid, each popping its label at reveal[i]; o.lit lights one; o.secret keeps the 4th hidden
  F.groupsBoard = function (g, o) {
    if (!enter(g, o)) return; const w = 1560, h = 860, labels = o.labels || ['QUICK ADJUSTERS', 'SULKERS', 'DISAPPEARERS', 'SECRET GROUP'];
    body(g, w, h, { band: '#2F4F46', title: o.title || 'TWO WEEKS LATER', titleSize: 64, bandH: 120, fill: '#F6EEDC' });
    const cols = ['#77CC81', '#7BAFE1', '#C9B8DD', '#F4BF54'], zw = (w - 120) / 2, zh = (h - 220) / 2;
    labels.forEach((lab, i) => {
      const cx = -w / 2 + 40 + zw / 2 + (i % 2) * (zw + 40), cy = -h / 2 + 160 + zh / 2 + Math.floor(i / 2) * (zh + 40);
      const rv = clamp((o.reveal || [1, 1, 1, 1])[i] == null ? 1 : (o.reveal || [])[i], 0, 1), lit = o.lit === i;
      if (lit) { g.save(); g.filter = 'blur(14px)'; g.globalAlpha *= 0.6; rr(g, cx - zw / 2 - 10, cy - zh / 2 - 10, zw + 20, zh + 20, 30); g.fillStyle = '#FFE38A'; g.fill(); g.restore(); }
      rr(g, cx - zw / 2, cy - zh / 2, zw, zh, 26); inked(g, rv > 0 ? cols[i] : '#E6DCCB', lit ? LW() + 3 : LW());
      text(g, String(i + 1), cx - zw / 2 + 56, cy - zh / 2 + 60, { size: 72, weight: 900, color: '#FFFFFF', stroke: 8 });
      if (rv > 0) { g.save(); g.globalAlpha *= clamp(rv * 3, 0, 1); const sc = 0.6 + 0.4 * ease.outBack(rv, 2); g.translate(cx, cy + 20); g.scale(sc, sc);
        const hidden = i === 3 && o.secret; YC.lines(g, hidden ? '???' : lab, 0, 0, zw - 80, hidden ? 96 : 64); g.restore(); }
    });
  };
  // ---- the subscription card: o.plan, a CANCELLED stamp landing at o.cancelled 0..1
  F.subscription = function (g, o) {
    if (!enter(g, o)) return; const w = 980, h = 560; body(g, w, h, { band: '#7B5EA7', title: o.title || 'SUBSCRIPTION', titleSize: 68 });
    text(g, o.plan || 'FREE FAVOURS PLAN', 0, -40, { size: 64, weight: 900, maxW: w - 80 });
    text(g, o.price || 'Billed: whenever they need', 0, 50, { size: 48, weight: 800, color: '#6B7480', maxW: w - 80 });
    const ck = clamp(o.cancelled || 0, 0, 1); if (ck > 0) { const st = FILM.stamp(ck * 0.6, 0.12); g.save(); g.translate(0, 170); g.translate(st.dx, st.dy); g.scale(st.s, st.s); g.globalAlpha *= st.a; GFX.stamp(g, 0, 0, { text: 'CANCELLED', size: 110, rot: -0.1 }); g.restore(); }
  };
  // ---- PERMISSION GRANTED: a stamp landing at o.granted 0..1
  F.permission = function (g, o) {
    if (!enter(g, o)) return; const ck = clamp(o.granted == null ? 1 : o.granted, 0, 1); if (ck <= 0) return;
    const st = FILM.stamp(ck * 0.6, 0.12); g.translate(st.dx, st.dy); g.scale(st.s, st.s); g.globalAlpha *= st.a;
    g.save(); g.rotate(-0.12); g.font = `900 120px ${GFX.FONT}`; const tw = g.measureText('PERMISSION').width; rr(g, -tw / 2 - 60, -170, tw + 120, 340, 30); g.fillStyle = 'rgba(255,248,236,0.85)'; g.fill(); g.restore();
    GFX.stamp(g, 0, -60, { text: 'PERMISSION', size: 120, color: '#3E8A5A', rot: -0.12 }); GFX.stamp(g, 0, 90, { text: 'GRANTED', size: 110, color: '#3E8A5A', rot: -0.12, seed: 2 });
  };
  // ---- THE OLD DEAL: a contract tearing in two (o.torn 0..1)
  F.oldDeal = function (g, o) {
    if (!enter(g, o)) return; const w = 760, h = 900, tk = ease.outCubic(clamp(o.torn || 0, 0, 1));
    const half = sd => { g.save(); g.translate(sd * tk * 180, tk * 60); g.rotate(sd * tk * 0.22);
      g.beginPath(); if (sd < 0) { g.moveTo(-w / 2, -h / 2); g.lineTo(0, -h / 2); for (let i = 0; i <= 12; i++) g.lineTo((i % 2 ? 22 : -18), -h / 2 + i * h / 12); g.lineTo(-w / 2, h / 2); }
      else { g.moveTo(w / 2, -h / 2); g.lineTo(0, -h / 2); for (let i = 0; i <= 12; i++) g.lineTo((i % 2 ? 22 : -18), -h / 2 + i * h / 12); g.lineTo(w / 2, h / 2); } g.closePath();
      g.save(); g.clip(); g.fillStyle = '#FFFBF0'; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = '#2F4F46'; g.fillRect(-w / 2, -h / 2, w, 170);
      text(g, 'THE OLD DEAL', 0, -h / 2 + 90, { size: 76, weight: 900, color: '#FFFFFF', letter: 3 });
      ['YOU: ALWAYS YES', 'US: ALWAYS ASK', 'NO END DATE'].forEach((l, i) => text(g, l, -w / 2 + 60, -h / 2 + 290 + i * 110, { size: 56, weight: 900, align: 'left', color: '#3D3F48' }));
      g.fillStyle = '#C9D3DC'; for (let i = 0; i < 3; i++) g.fillRect(-w / 2 + 60, h / 2 - 220 + i * 50, w * 0.6, 14); g.restore();
      g.lineWidth = LW() + 1; g.strokeStyle = INK; g.stroke(); g.restore(); };
    g.save(); rr(g, -w / 2 + 12, -h / 2 + 16, w, h, 8); g.fillStyle = 'rgba(70,32,16,0.2)'; if (tk < 0.05) g.fill(); g.restore();
    half(-1); half(1);
  };
  // ---- the update window: UPDATE INSTALLED (o.installed 0..1), a greyed RESTART button with a little lock that wiggles at o.tryRestart
  F.updateWindow = function (g, o) {
    if (!enter(g, o)) return; const w = 1100, h = 600;
    rr(g, -w / 2 + 14, -h / 2 + 18, w, h, 30); g.fillStyle = 'rgba(28,28,28,.22)'; g.fill(); rr(g, -w / 2, -h / 2, w, h, 30); inked(g, '#FFFFFF', LW() + 1);
    g.save(); rr(g, -w / 2, -h / 2, w, h, 30); g.clip(); g.fillStyle = '#2F4F5E'; g.fillRect(-w / 2, -h / 2, w, 100); g.restore(); rr(g, -w / 2, -h / 2, w, h, 30); inked(g, null, LW() + 1);
    [C.red, C.gold, C.green].forEach((cc, i) => { ell(g, -w / 2 + 56 + i * 50, -h / 2 + 50, 15, 15); inked(g, cc, 3.5); });
    text(g, o.title || 'YOU v2.0', 0, -h / 2 + 52, { size: 56, weight: 900, color: '#FFFFFF' });
    const ik = clamp(o.installed == null ? 1 : o.installed, 0, 1);
    rr(g, -w / 2 + 70, -60, w - 140, 56, 28); inked(g, '#E3E8EE', 5); rr(g, -w / 2 + 70, -60, Math.max(56, (w - 140) * Math.min(1, 0.6 + 0.4 * ik)), 56, 28); inked(g, '#5FAF6E', 5);
    if (ik > 0.5) { g.save(); g.globalAlpha *= clamp((ik - 0.5) * 4, 0, 1); ell(g, -w / 2 + 120, -150, 38, 38); inked(g, '#5FAF6E', 5); g.beginPath(); g.moveTo(-w / 2 + 102, -150); g.lineTo(-w / 2 + 116, -134); g.lineTo(-w / 2 + 142, -168); g.lineWidth = 9; g.strokeStyle = '#FFFFFF'; g.stroke(); text(g, 'UPDATE INSTALLED', -w / 2 + 180, -150, { size: 64, weight: 900, align: 'left', color: '#3E8A5A' }); g.restore(); }
    else text(g, 'INSTALLING...', -w / 2 + 70, -150, { size: 60, weight: 900, align: 'left', color: '#6B7480' });
    // the buttons: OK (lit) and RESTART (greyed, locked)
    const by = h / 2 - 110; rr(g, -w / 2 + 80, by - 50, 360, 100, 26); inked(g, '#3A8594', LW()); text(g, 'OK', -w / 2 + 260, by + 2, { size: 60, weight: 900, color: '#FFFFFF' });
    const wig = o.tryRestart ? Math.sin((o.t || 0) * 40) * 6 * clamp(1 - Math.abs(o.tryRestart - 0.5) * 2, 0, 1) : 0;
    g.save(); g.translate(wig, 0); rr(g, w / 2 - 460, by - 50, 380, 100, 26); inked(g, '#D6DCE2', LW()); text(g, 'RESTART', w / 2 - 250, by + 2, { size: 56, weight: 900, color: '#9AA3AB' });
    // the lock
    const lx = w / 2 - 110, ly = by - 4; g.beginPath(); g.arc(lx, ly - 22, 20, Math.PI, 0); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); rr(g, lx - 30, ly - 22, 60, 50, 10); inked(g, '#F4BF54', 5); g.restore();
  };
  // ---- a step card: a big number, an icon (heart | line | zip), a title; o.active 0..1 lifts it, o.done ticks it
  F.stepCard = function (g, o) {
    if (!enter(g, o)) return; const w = o.w || 520, h = o.h || 640, cols = ['#E37F78', '#3A8594', '#7B5EA7'], n = o.n || 1, col = o.color || cols[(n - 1) % 3];
    body(g, w, h, { band: col, bandH: 150 });
    text(g, String(n), 0, -h / 2 + 80, { size: 110, weight: 900, color: '#FFFFFF', stroke: 10 });
    const iy = -10; g.save(); g.translate(0, iy);
    if (o.icon === 'heart') GFX.heart(g, 0, 0, 2.2, '#E5534B');
    else if (o.icon === 'line') { GFX.bubble(g, 0, -10, 300, 170, { tail: [-60, 120] }); text(g, '...', 0, -20, { size: 110, weight: 900 }); }
    else if (o.icon === 'zip') { ell(g, 0, 0, 120, 120); inked(g, '#FCEBCB', LW()); GFX.face(g, 0, 0, 110, 'neutral'); rr(g, -70, 34, 140, 26, 8); inked(g, '#9AA0A6', 4); for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 18, 34); g.lineTo(i * 18, 60); g.lineWidth = 3; g.stroke(); } }
    else if (o.icon) text(g, o.icon, 0, 0, { size: 120, weight: 900 });
    g.restore();
    if (o.title) YC.lines(g, o.title, 0, h / 2 - 110, w - 60, 64);
  };
  // ---- the apology scroll: unrolls downward off the frame (o.unroll 0..1), then crumples into a ball (o.crumple 0..1)
  F.apologyScroll = function (g, o) {
    if (!enter(g, o)) return; const cr = clamp(o.crumple || 0, 0, 1), w = 640, len = 220 + 1500 * ease.outCubic(clamp(o.unroll == null ? 1 : o.unroll, 0, 1));
    if (cr > 0.55) { const s = 1 - 0.3 * (cr - 0.55); g.save(); g.scale(s, s); const R = FILM.rng('crumple'); g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = 150 * (0.8 + 0.3 * R()); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); inked(g, '#FFF8EC', LW() + 1);
      g.lineWidth = 4; g.strokeStyle = '#B9A98E'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo((R() - 0.5) * 200, (R() - 0.5) * 200); g.lineTo((R() - 0.5) * 200, (R() - 0.5) * 200); g.stroke(); } g.restore(); return; }
    g.save(); const sq = 1 - cr * 1.2; g.scale(Math.max(0.3, sq), Math.max(0.3, 1 - cr)); const top = -380;
    g.beginPath(); g.rect(-w / 2, top, w, len); inked(g, '#FFF8EC', LW() + 1);
    text(g, o.title || 'MY APOLOGY', 0, top + 80, { size: 64, weight: 900, color: '#7A4A30' }); text(g, '(PART 1 OF 10)', 0, top + 150, { size: 48, weight: 800, color: '#9A7A60' });
    g.fillStyle = '#C9B8A0'; for (let yy = top + 220; yy < top + len - 30; yy += 46) g.fillRect(-w / 2 + 50, yy, w - 100 - ((yy * 7) % 120), 14);
    rr(g, -w / 2 - 30, top - 40, w + 60, 60, 30); inked(g, '#C98E5A', LW()); rr(g, -w / 2 - 30, top + len - 20, w + 60, 60, 30); inked(g, '#C98E5A', LW());
    g.restore();
  };
  // ---- an INVITATION card (what every extra sentence becomes): o.label
  F.invitation = function (g, o) {
    if (!enter(g, o)) return; const w = 520, h = 330;
    rr(g, -w / 2 + 10, -h / 2 + 14, w, h, 18); g.fillStyle = 'rgba(70,32,16,0.22)'; g.fill(); rr(g, -w / 2, -h / 2, w, h, 18); inked(g, '#FFF4E3', LW() + 1);
    rr(g, -w / 2 + 20, -h / 2 + 20, w - 40, h - 40, 12); g.lineWidth = 4; g.strokeStyle = '#D9A15E'; g.stroke();
    text(g, 'YOU ARE', 0, -70, { size: 48, weight: 800, color: '#9A7A60' }); text(g, o.label || 'INVITED', 0, 0, { size: 76, weight: 900, color: '#B04F8C' }); text(g, 'to negotiate', 0, 70, { size: 48, weight: 800, color: '#9A7A60' });
  };
  // ---- the volume meter: a column of bars rising with o.level 0..1
  F.volumeMeter = function (g, o) {
    if (!enter(g, o)) return; const n = 10, bw = 92, gap = 18, w = n * (bw + gap) + 60, h = 560, lv = clamp(o.level || 0, 0, 1);
    body(g, w, h, { band: '#3D3F48', title: o.title || 'VOLUME', titleSize: 64, bandH: 110 });
    for (let i = 0; i < n; i++) { const x = -w / 2 + 30 + gap / 2 + i * (bw + gap), bh = 70 + i * 30, on = lv * n > i + 0.5, col = i < 5 ? '#77CC81' : i < 8 ? '#F4BF54' : '#D9443B';
      rr(g, x, h / 2 - 50 - bh, bw, bh, 12); inked(g, on ? col : '#E6DCCB', 4); }
  };
  // ---- a loading spinner stuck on a label (OLD YOU)
  F.loading = function (g, o) {
    if (!enter(g, o)) return; const w = 900, h = 520; body(g, w, h, { band: '#6B7480', title: o.title || 'LOADING', titleSize: 64 });
    const t = o.t || 0; g.save(); g.translate(-w / 2 + 170, 60); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + Math.floor(t * 12) / 12 * TAU * (o.stuck ? 0.15 : 1); g.save(); g.rotate(a); g.globalAlpha *= 0.2 + 0.8 * (i / 12); rr(g, -10, -90, 20, 46, 10); g.fillStyle = '#3D3F48'; g.fill(); g.restore(); } g.restore();
    text(g, o.label || 'OLD YOU', 60, 30, { size: 84, weight: 900, color: '#3D3F48' });
    text(g, o.sub || 'still loading... 2%', 60, 120, { size: 48, weight: 800, color: '#9AA3AB' });
  };
  // ---- the request counter: a big number with a label (o.value)
  F.counter = function (g, o) {
    if (!enter(g, o)) return; const w = 620, h = 420; body(g, w, h, { band: '#D9443B', title: o.title || 'REQUEST', titleSize: 64, bandH: 120 });
    const v = '#' + Math.round(o.value || 1); text(g, v, 0, 70, { size: 190, weight: 900, color: INK, stroke: 0 });
  };
  // ---- a calendar: pages flipping (o.flip: how many have flipped; o.label the page's word) or days crossed off (o.days 0..14)
  F.calendar = function (g, o) {
    if (!enter(g, o)) return; const w = 640, h = 640;
    if (o.days != null) {   // a two-week grid with days crossed off
      body(g, w, h, { band: '#E5534B', title: o.title || 'TWO WEEKS', titleSize: 64, bandH: 120 });
      for (let i = 0; i < 14; i++) { const cx = -w / 2 + 70 + (i % 7) * 83, cy = -h / 2 + 230 + Math.floor(i / 7) * 160; rr(g, cx - 36, cy - 50, 72, 100, 10); inked(g, '#FFFFFF', 3.5); text(g, String(i + 1), cx, cy - 10, { size: 48, weight: 900, color: '#3D3F48' }); if (o.days > i) GFX.cross(g, cx, cy, 64, clamp(o.days - i, 0, 1)); }
      return;
    }
    const n = Math.floor(o.flip || 0), u = (o.flip || 0) - n, months = o.months || ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const page = (lab, sy) => { g.save(); g.scale(1, sy); body(g, w, h, { band: '#E5534B', bandH: 140, r: 24 }); text(g, lab, 0, -h / 2 + 74, { size: 72, weight: 900, color: '#FFFFFF', letter: 4 }); g.fillStyle = '#C9D3DC'; for (let i = 0; i < 20; i++) g.fillRect(-w / 2 + 60 + (i % 5) * 110, -h / 2 + 200 + Math.floor(i / 5) * 95, 70, 50); g.restore(); };
    page(months[(n + 1) % months.length], 1);
    if (u < 0.999) { g.save(); g.translate(0, -h / 2); g.scale(1, Math.max(0.02, Math.cos(u * Math.PI / 2))); g.translate(0, h / 2); page(months[n % months.length], 1); g.restore(); }
    for (const sx of [-180, 180]) { rr(g, sx - 14, -h / 2 - 40, 28, 70, 14); inked(g, '#9AA0A6', 4); }
  };
  // ---- the ladder of nos: rungs bottom to top, each a portrait label, crossed out at rung.cross; o.hl lights a rung
  F.noLadder = function (g, o) {
    if (!enter(g, o)) return; const rungs = o.rungs || [], n = rungs.length, h = 820, w = 900, step = (h - 120) / Math.max(1, n);
    for (const sd of [-1, 1]) { rr(g, sd * w / 2 - 22, -h / 2, 44, h, 18); inked(g, '#C98E5A', LW()); }
    rungs.forEach((r, i) => { const y = h / 2 - 80 - i * step; rr(g, -w / 2, y - 18, w, 36, 14); inked(g, '#E0A86E', LW());
      const lit = o.hl === i; g.save(); if (lit) { g.filter = 'blur(10px)'; rr(g, -330, y - 90, 660, 120, 30); g.fillStyle = '#FFE38A'; g.fill(); g.filter = 'none'; }
      rr(g, -310, y - 84, 620, 108, 28); inked(g, lit ? '#FFF4C2' : '#FFF8EC', LW()); text(g, r.label, 0, y - 30, { size: 56, weight: 900, maxW: 560 });
      if (r.cross) { g.save(); g.lineCap = 'round'; g.lineWidth = 14; g.strokeStyle = GFX.RED; const u = clamp(r.cross, 0, 1); g.beginPath(); g.moveTo(-290, y - 30); g.lineTo(-290 + 580 * u, y - 30); g.stroke(); g.restore(); }
      g.restore(); });
  };
  // ---- one boundary line drawn on the floor (world coordinates: o.x0, o.x1, o.y, drawn to o.k)
  F.boundaryLine = function (g, o) {
    const k = clamp(o.draw == null ? 1 : o.draw, 0, 1); if (k <= 0) return; const x0 = o.x0 == null ? 300 : o.x0, x1 = o.x1 == null ? 1620 : o.x1, y = o.y == null ? 1000 : o.y, x = lerp(x0, x1, ease.inOutCubic(k));
    g.save(); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x, y + 4 * Math.sin((x - x0) * 0.01)); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 16; g.strokeStyle = '#FFF6E6'; g.stroke();
    if (k < 1) { ell(g, x, y, 22, 22); inked(g, '#FFFFFF', 4); } g.restore();
  };
  // ---- the comment jar: a glass jar, o.n comment cards inside, one falling in at o.drop 0..1
  F.commentJar = function (g, o) {
    if (!enter(g, o)) return; const w = 520, h = 600, n = o.n || 0, t = o.t || 0;
    const R = FILM.rng('jar'); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * (w - 160), y = h / 2 - 90 - Math.floor(i / 3) * 70 - R() * 20; g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 0.8); rr(g, -70, -32, 140, 64, 14); inked(g, ['#FFFFFF', '#FFF4C2', '#FFE3E8', '#DFF0FF'][i % 4], 4); g.fillStyle = '#C9D3DC'; g.fillRect(-46, -10, 80, 10); g.fillRect(-46, 8, 56, 8); g.restore(); }
    // the glass
    g.beginPath(); g.moveTo(-w / 2 + 30, -h / 2 + 80); g.quadraticCurveTo(-w / 2, -h / 2 + 120, -w / 2, -h / 2 + 200); g.lineTo(-w / 2, h / 2 - 40); g.quadraticCurveTo(-w / 2, h / 2, -w / 2 + 40, h / 2); g.lineTo(w / 2 - 40, h / 2); g.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - 40); g.lineTo(w / 2, -h / 2 + 200); g.quadraticCurveTo(w / 2, -h / 2 + 120, w / 2 - 30, -h / 2 + 80); g.closePath();
    g.fillStyle = 'rgba(200,232,240,0.35)'; g.fill(); g.lineWidth = LW() + 1; g.strokeStyle = INK; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-w / 2 + 40, -h / 2 + 200, 30, h - 300);
    rr(g, -w / 2 + 10, -h / 2 + 30, w - 20, 60, 16); inked(g, '#C98E5A', LW());
    rr(g, -170, 0, 340, 110, 20); inked(g, '#FFF8EC', LW()); text(g, o.label || 'COLLECTED', 0, 56, { size: 52, weight: 900 });
  };
  // ---- a dream bubble (a thought bubble with a scene inside: o.scene 'beach'; o.draw(g, r) paints instead); o.tail [[x, y]...] world
  F.dreamBubble = function (g, o) {
    if (!enter(g, o)) return; const w = o.w || 720, h = o.h || 480, t = o.t || 0;
    const path = () => { const n = 11; g.beginPath(); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2; const p0 = [Math.cos(a0) * w / 2, Math.sin(a0) * h / 2], p1 = [Math.cos(a1) * w / 2, Math.sin(a1) * h / 2], pm = [Math.cos(am) * w * 0.6, Math.sin(am) * h * 0.62]; if (!i) g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(pm[0], pm[1], p1[0], p1[1]); } g.closePath(); };
    if (o.tailTo) { const [tx, ty] = o.tailTo; [0.55, 0.75, 0.9].forEach((k, i) => { ell(g, tx * k, ty * k, [34, 24, 16][i], [30, 21, 14][i]); inked(g, '#FFFDF7', LW()); }); }
    path(); g.fillStyle = '#FFFDF7'; g.fill(); g.save(); path(); g.clip();
    if (o.draw) o.draw(g, { x: -w / 2, y: -h / 2, w, h }); else YC.beach(g, -w / 2, -h / 2, w, h, t);
    g.restore(); path(); g.lineWidth = LW() + 1; g.strokeStyle = INK; g.stroke();
  };
  // ---- the ATM's screen filling a card (close-ups): o.mode 'cash' | 'welcome' | 'out', o.to and o.flip 0..1 between them
  F.atmScreen = function (g, o) {
    if (!enter(g, o)) return; const w = o.w || 900, h = o.h || 620;
    rr(g, -w / 2 - 40, -h / 2 - 40, w + 80, h + 80, 40); inked(g, '#5B6B78', LW() + 2);
    YC.atmFace(g, -w / 2, -h / 2, w, h, o.mode, o.to, o.flip, o.t);
  };
  // the screen's content in a rect; flips (a quick vertical squash) from mode a to mode b at k
  YC.atmFace = function (g, x, y, w, h, a, b, k, t) {
    k = clamp(k || 0, 0, 1); const mode = b && k >= 0.5 ? b : (a || 'welcome'), sy = b ? Math.max(0.04, Math.abs(Math.cos(k * Math.PI))) : 1;
    g.save(); rr(g, x, y, w, h, 18); g.fillStyle = '#1E2A33'; g.fill(); g.clip(); g.translate(x + w / 2, y + h / 2); g.scale(1, sy);
    const s = Math.min(w / 900, h / 620);
    if (mode === 'out') { g.fillStyle = '#2A1E22'; g.fillRect(-w / 2, -h / 2, w, h); text(g, 'OUT OF', 0, -80 * s, { size: 130 * s, weight: 900, color: '#FF6B5E' }); text(g, 'SERVICE', 0, 70 * s, { size: 130 * s, weight: 900, color: '#FF6B5E' });
      if (Math.floor((t || 0) * 2) % 2 === 0) { g.fillStyle = '#FF6B5E'; g.beginPath(); g.arc(-w / 2 + 50 * s, -h / 2 + 50 * s, 16 * s, 0, TAU); g.fill(); } }
    else if (mode === 'cash') { g.fillStyle = '#1F4636'; g.fillRect(-w / 2, -h / 2, w, h); text(g, 'CASH', 0, -60 * s, { size: 170 * s, weight: 900, color: '#9FF0B8' }); text(g, 'ANYTIME', 0, 110 * s, { size: 90 * s, weight: 900, color: '#9FF0B8' }); }
    else { g.fillStyle = '#1E3A4E'; g.fillRect(-w / 2, -h / 2, w, h); text(g, 'WELCOME', 0, -30 * s, { size: 130 * s, weight: 900, color: '#BFE3F2' }); text(g, 'ask for anything', 0, 110 * s, { size: 64 * s, weight: 800, color: '#BFE3F2' }); }
    g.restore(); rr(g, x, y, w, h, 18); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  };

  // ================================================================ the phone's new screen modes
  // YC.phone(c, mode, o): SETS.phoneScreen in that mode when the kit draws it; else chat and dm on the kit's chat screen, flood on its
  // lock screen with notifications, and lastSeen, status, voiceNotes, silent painted into the kit phone's screen rect
  const YC_MODE_NAMES = ['lastSeen', 'status', 'voiceNotes', 'flood', 'silent', 'dm', 'topic', 'group'];
  const phoneHas = mode => { const f = SK('phoneScreen'); if (!f) return false; const src = Function.prototype.toString.call(f);
    return new RegExp("['\"]" + mode + "['\"]").test(src) || (/YC_MODES/.test(src) && YC_MODE_NAMES.includes(mode)); };
  YC.phoneHas = phoneHas;
  // options as the kit names them: chat {group, topic, messages [{who, text, k}]}, lastSeen {contact, lastSeen, avatarColor, messages},
  // status {from, when, text, highlight, color, progress}, voiceNotes {contact, notes, n}, flood {items [{icon, title, body}], n, time},
  // silent {time, k, label}, dm {from, text, k, messages}
  YC.phone = function (c, mode, o) {
    o = Object.assign({ t: c.t }, o || {});
    if (mode === 'chat' || phoneHas(mode)) return STAGE.phone(c, Object.assign({}, o, { mode }));
    ART.placeholders.set['phone mode ' + mode] = 1;
    if (mode === 'dm') return STAGE.phone(c, Object.assign({}, o, { mode: 'chat', contact: o.from || 'Private', status: 'private chat', messages: (o.messages || []).concat([{ from: 'them', text: o.text, k: o.k == null ? 1 : o.k }]) }));
    if (mode === 'flood') { const n = o.n == null ? 3 : o.n; return STAGE.phone(c, Object.assign({}, o, { mode: 'lock', notes: (o.items || []).map(it => ({ icon: it.icon === 'voice' ? 'msg' : it.icon, title: it.title, body: it.body, count: it.count })), notesK: n, time: o.time || '9:41', buzz: o.buzz })); }
    const f = SK('phoneScreen'); c.screen(); let r = null;
    if (f) { c.g.save(); r = f(c.g, Object.assign({}, o, { mode: 'lock', notes: [], time: o.time || '' })); c.g.restore(); }
    else { YC.ground(c, 'peach'); r = { screen: { x: 960 - 288, y: 540 - 503, w: 576, h: 1006 } }; }
    if (r && r.screen) { const s = r.screen, g = c.g; g.save(); rr(g, s.x, s.y, s.w, s.h, 58); g.clip(); (SCREENS[mode] || (() => { }))(g, s, o); g.restore(); }
    c.reset(); return r;
  };
  const SCREENS = {
    // a contact's profile: avatar, name, "last seen" a long time ago, a greyed message button
    lastSeen(g, s, o) {
      const cx = s.x + s.w / 2; g.fillStyle = '#FBF3E7'; g.fillRect(s.x, s.y, s.w, s.h);
      g.fillStyle = o.color || '#77CC81'; g.fillRect(s.x, s.y, s.w, 360); ell(g, cx, s.y + 300, 130, 130); inked(g, '#FFFFFF', LW()); text(g, (o.contact || 'Cousin').charAt(0), cx, s.y + 305, { size: 130, weight: 900, color: o.color || '#77CC81' });
      text(g, o.contact || 'Cousin', cx, s.y + 500, { size: 72, weight: 900 });
      YC.lines(g, o.lastSeen || 'last seen 3 weeks ago', cx, s.y + 640, s.w - 80, 54, '#C0364A');
      rr(g, s.x + 60, s.y + s.h - 220, s.w - 120, 110, 55); inked(g, '#E3E8EE', 4); text(g, 'Message', cx, s.y + s.h - 163, { size: 52, weight: 900, color: '#9AA3AB' });
    },
    // a status post on a coloured card: the poster's name and a dramatic line
    status(g, s, o) {
      const cx = s.x + s.w / 2; g.fillStyle = o.bg || '#7B5EA7'; g.fillRect(s.x, s.y, s.w, s.h);
      g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 3; i++) g.fillRect(s.x + 30 + i * (s.w - 60) / 3, s.y + 90, (s.w - 60) / 3 - 12, 10);
      g.fillStyle = '#FFFFFF'; g.fillRect(s.x + 30, s.y + 90, ((s.w - 60) / 3 - 12) * clamp(o.progress == null ? 0.6 : o.progress, 0, 1), 10);
      ell(g, s.x + 90, s.y + 170, 46, 46); inked(g, o.avatar || '#E2A33B', 4); text(g, (o.from || 'Uncle').charAt(0), s.x + 90, s.y + 172, { size: 50, weight: 900, color: '#FFFFFF' });
      text(g, o.from || 'Uncle', s.x + 156, s.y + 160, { size: 52, weight: 900, align: 'left', color: '#FFFFFF' }); text(g, o.when || 'just now', s.x + 156, s.y + 210, { size: 40, weight: 700, align: 'left', color: 'rgba(255,255,255,0.8)' });
      const rs = rows(g, o.text || 'Some people forget who was there for them.', 60, 900, s.w - 90); const y0 = s.y + s.h / 2 - (rs.length - 1) * 36;
      rs.forEach((r, i) => text(g, r, cx, y0 + i * 72, { size: 60, weight: 900, color: '#FFFFFF' }));
      if (o.highlight) text(g, '#' + String(o.highlight).toUpperCase(), cx, y0 + rs.length * 72 + 40, { size: 66, weight: 900, color: '#FFE38A' });
    },
    // voice notes piling up: rows with a play button, a waveform and a duration
    voiceNotes(g, s, o) {
      g.fillStyle = '#FBF3E7'; g.fillRect(s.x, s.y, s.w, s.h); const n = o.n == null ? 4 : o.n;
      text(g, o.contact || 'Auntie', s.x + s.w / 2, s.y + 130, { size: 56, weight: 900 });
      for (let i = 0; i < Math.ceil(n); i++) { const k = clamp(n - i, 0, 1), y = s.y + 200 + i * 150; g.save(); g.globalAlpha *= k; rr(g, s.x + 26, y, s.w - 80, 120, 40); inked(g, '#FFFFFF', 3.5);
        ell(g, s.x + 90, y + 60, 34, 34); inked(g, '#3A8594', 3); g.beginPath(); g.moveTo(s.x + 80, y + 42); g.lineTo(s.x + 106, y + 60); g.lineTo(s.x + 80, y + 78); g.closePath(); g.fillStyle = '#FFFFFF'; g.fill();
        for (let b = 0; b < 16; b++) { const bh = 14 + 30 * Math.abs(Math.sin(b * 1.7 + i)); g.fillStyle = '#8AA6AE'; g.fillRect(s.x + 140 + b * 14, y + 60 - bh / 2, 8, bh); }
        text(g, ['3:42', '5:10', '2:58', '7:01', '4:20'][i % 5], s.x + s.w - 80, y + 62, { size: 44, weight: 900, align: 'right', color: '#6B7480' }); g.restore(); }
    },
    // the phone on silent: a crossed bell, SILENT, a calm moon
    silent(g, s, o) {
      const cx = s.x + s.w / 2, k = clamp(o.k == null ? 1 : o.k, 0, 1);
      const gr = g.createLinearGradient(0, s.y, 0, s.y + s.h); gr.addColorStop(0, '#2C3E6B'); gr.addColorStop(1, '#5C6FA0'); g.fillStyle = gr; g.fillRect(s.x, s.y, s.w, s.h);
      ell(g, cx + 120, s.y + 200, 70, 70); g.fillStyle = '#FFF2C8'; g.fill(); ell(g, cx + 150, s.y + 180, 60, 60); g.fillStyle = '#2E416F'; g.fill();
      g.save(); g.translate(cx, s.y + 520); g.scale(2.4, 2.4); GFX.bell(g, 0, 0, 1, 0); g.restore();
      if (k > 0) { g.save(); g.lineCap = 'round'; g.lineWidth = 20; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(cx - 120, s.y + 400); g.lineTo(cx - 120 + 240 * ease.outCubic(k), s.y + 400 + 240 * ease.outCubic(k)); g.stroke(); g.lineWidth = 10; g.strokeStyle = '#E5534B'; g.stroke(); g.restore(); }
      text(g, k > 0.5 ? 'SILENT' : 'RINGER', cx, s.y + 780, { size: 84, weight: 900, color: '#FFFFFF', letter: 6 });
      text(g, k > 0.5 ? 'finally' : '', cx, s.y + 860, { size: 52, weight: 800, color: 'rgba(255,255,255,0.75)' });
    },
  };

  // ================================================================ the placeholder rooms (until kit/sets.js draws them)
  const cached = (key, fn) => (c, o) => { const cv = FILM.cache('ycset|' + key(o), q => { q.lineJoin = 'round'; q.lineCap = 'round'; fn(q, o); }); c.g.drawImage(cv, 0, 0); };
  const box = (q, x, y, w, h, fill, lw) => { q.beginPath(); q.rect(x, y, w, h); inked(q, fill, lw == null ? 3.5 : lw); };
  const A = (x, y, s) => ({ x, y, s: s || 1 });
  // ---- the bedroom at night: a bed with its headboard at the left, a nightstand and lamp, a window with the night, a wall clock
  const BED = { anchors: { pillow: A(640, 676, 1), sitUp: A(760, 742, 1), nightstand: A(380, 708, 1), phone: A(380, 704, 1), clock: A(1060, 250, 1), window: A(1540, 330, 1), left: A(300, 990, 1), center: A(960, 990, 1), right: A(1560, 990, 1), bedFoot: A(1460, 990, 1) } };
  function bedroomRoom(q, o) {
    const night = o.tod !== 'day';
    box(q, 0, 0, W, H, night ? '#5D5B8E' : '#F3D3B0', 0); box(q, 0, 920, W, 160, night ? '#3F3D6A' : '#D59A6C', 0); q.beginPath(); q.moveTo(0, 920); q.lineTo(W, 920); q.lineWidth = 3.5; q.strokeStyle = INK; q.stroke();
    // the window: the night sky, a moon, stars
    rr(q, 1360, 160, 380, 340, 10); inked(q, night ? '#8C7FB0' : '#F7E2C4', 4); rr(q, 1386, 186, 328, 288, 4); inked(q, night ? '#26305A' : '#BFE3F2', 3);
    if (night) { ell(q, 1630, 260, 40, 40); q.fillStyle = '#FFF2C8'; q.fill(); ell(q, 1650, 248, 36, 36); q.fillStyle = '#26305A'; q.fill(); const R = FILM.rng('stars'); q.fillStyle = '#FFF2C8'; for (let i = 0; i < 14; i++) { ell(q, 1400 + R() * 300, 200 + R() * 260, 3 + R() * 3, 3 + R() * 3); q.fill(); } }
    q.beginPath(); q.moveTo(1550, 186); q.lineTo(1550, 474); q.moveTo(1386, 330); q.lineTo(1714, 330); q.lineWidth = 6; q.strokeStyle = night ? '#8C7FB0' : '#F7E2C4'; q.stroke();
    // curtains
    for (const sd of [-1, 1]) { q.beginPath(); const x0 = 1550 + sd * 210; q.moveTo(x0, 140); q.lineTo(x0 - sd * 70, 140); q.quadraticCurveTo(x0 - sd * 40, 340, x0 - sd * 60, 540); q.lineTo(x0 + sd * 10, 540); q.closePath(); inked(q, night ? '#7A5C8E' : '#E39362', 3.5); }
    // the bed: headboard, mattress, the sheet
    rr(q, 470, 470, 70, 450, 14); inked(q, night ? '#6E4E5E' : '#B07A55', 4); rr(q, 500, 520, 230, 200, 30); inked(q, night ? '#7E5E70' : '#C98E5A', 4);
    rr(q, 520, 700, 1000, 60, 20); inked(q, night ? '#D8D4EE' : '#FFFFFF', 4);
    // pillow
    rr(q, 540, 640, 200, 80, 36); inked(q, night ? '#E6E2F6' : '#FFFDF7', 4);
    // nightstand and lamp
    rr(q, 270, 720, 220, 200, 10); inked(q, night ? '#6E4E5E' : '#B07A55', 4); rr(q, 290, 760, 180, 60, 8); inked(q, null, 3); ell(q, 380, 790, 10, 10); inked(q, '#E3C38E', 2.5);
    rr(q, 340, 560, 20, 140, 6); inked(q, '#9B8981', 3); q.beginPath(); q.moveTo(290, 560); q.lineTo(320, 470); q.lineTo(380, 470); q.lineTo(410, 560); q.closePath(); inked(q, '#FCB953', 4); rr(q, 310, 690, 100, 24, 8); inked(q, '#9B8981', 3);
    // a picture frame
    rr(q, 880, 360, 160, 120, 8); inked(q, '#FFF6E6', 4); rr(q, 896, 376, 128, 88, 4); inked(q, night ? '#8FA6C9' : '#77CC81', 3);
  }
  function bedroomLight(q, o) {
    if (o.tod === 'day') return; const lamp = o.lamp !== false;
    if (lamp) { q.save(); q.globalCompositeOperation = 'screen'; const gr = q.createRadialGradient(360, 560, 20, 360, 560, 520); gr.addColorStop(0, 'rgba(255,214,140,0.55)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); q.fillStyle = gr; q.fillRect(0, 0, 1000, 1080); q.restore(); }
  }
  ART.PH_SETS.bedroom = function (c, o) {
    cached(oo => 'bedroom|' + (oo.tod || 'night') + (oo.lamp === false ? 0 : 1), (q, oo) => { bedroomRoom(q, oo); bedroomLight(q, oo); })(c, o);
    const a = BED.anchors.clock; YC.clockFace(c.g, a.x, a.y, 92, o.clock || '11:00', o.tod !== 'day');
    return { anchorsSet: BED.anchors, floorY: 990, tint: o.tod === 'day' ? null : '#C9C2E6' };
  };
  ART.PH_FRONTS.bedroom = function (c, o) {
    const g = c.g, night = o.tod !== 'day', t = c.t;
    // the blanket over the mattress from the waist down, a soft fold; the bed's side panel to the floor
    rr(g, 520, 840, 1000, 80, 10); inked(g, night ? '#6E4E5E' : '#B07A55', 4);
    g.beginPath(); g.moveTo(700, 714); g.quadraticCurveTo(1100, 690 + 4 * Math.sin(t * 1.8), 1530, 712); g.lineTo(1540, 850); g.quadraticCurveTo(1100, 870, 700, 850); g.closePath(); inked(g, night ? '#5E7FB8' : '#7BAFE1', 4.5);
    g.beginPath(); g.moveTo(700, 714); g.quadraticCurveTo(720, 790, 700, 850); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.fillStyle = night ? '#4E6BA0' : '#6497C8'; g.beginPath(); g.moveTo(760, 800); g.quadraticCurveTo(1100, 780, 1500, 800); g.lineTo(1500, 830); g.quadraticCurveTo(1100, 812, 760, 830); g.closePath(); g.fill();
    return { anchorsSet: BED.anchors };
  };
  // a wall clock (the kit's when it has one); o.night tints the face
  YC.clockFace = function (g, x, y, r, hm, night) {
    if (global.SETS && global.SETS.clock) { g.save(); global.SETS.clock(g, x, y, r, hm); g.restore(); if (night) { g.save(); g.globalAlpha = 0.18; ell(g, x, y, r + 6, r + 6); g.fillStyle = '#26305A'; g.fill(); g.restore(); } return; }
    ART.clock(g, x, y, r, hm);
  };
  // ---- the ATM in a bank's street wall; the queue stands to its left, facing it
  const ATM = { x: 1260, y: 250, w: 420, h: 650, anchors: { atm: A(1470, 400, 1), queue1: A(1080, 990, 1), queue2: A(860, 990, 1), queue3: A(650, 990, 1), queue4: A(440, 990, 1), queue5: A(230, 990, 1), left: A(330, 990, 1), center: A(900, 990, 1), right: A(1560, 990, 1), screen: A(1470, 400, 1) } };
  ART.PH_SETS.atm = function (c, o) {
    cached(() => 'atm', (q) => {
      box(q, 0, 0, W, H, '#EBCB9F', 0); for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) { q.fillStyle = (i + j) % 3 ? 'rgba(160,100,60,0.08)' : 'rgba(160,100,60,0.14)'; q.fillRect(j * 124 + (i % 2) * 62, i * 76, 116, 68); }
      box(q, 0, 920, W, 160, '#F2DFA4', 0); q.beginPath(); q.moveTo(0, 920); q.lineTo(W, 920); q.lineWidth = 3.5; q.strokeStyle = INK; q.stroke(); for (let x = 0; x < W; x += 240) { q.beginPath(); q.moveTo(x, 920); q.lineTo(x - 120, 1080); q.lineWidth = 2.5; q.strokeStyle = '#D9C26E'; q.stroke(); }
      // the bank's sign band
      rr(q, 1180, 110, 580, 100, 16); inked(q, '#2F6E5E', 4); text(q, 'CASH POINT', 1470, 162, { size: 64, weight: 900, color: '#FFFFFF', letter: 4 });
      // the machine's recess in the wall
      rr(q, ATM.x - 30, ATM.y - 20, ATM.w + 60, ATM.h + 40, 16); inked(q, '#B8957A', 4);
      rr(q, ATM.x, ATM.y, ATM.w, ATM.h, 22); inked(q, '#5B6B78', LW() + 1); rr(q, ATM.x + 20, ATM.y + 20, ATM.w - 40, 60, 12); inked(q, '#4A5864', 3);
      rr(q, ATM.x + 70, ATM.y + 330, ATM.w - 140, 18, 8); q.fillStyle = '#2A343C'; q.fill();   // card slot
      for (let i = 0; i < 12; i++) { rr(q, ATM.x + 110 + (i % 3) * 70, ATM.y + 380 + Math.floor(i / 3) * 52, 56, 40, 8); inked(q, '#C9D3DA', 3); }
      rr(q, ATM.x + 60, ATM.y + 600, ATM.w - 120, 26, 10); q.fillStyle = '#2A343C'; q.fill();   // the cash slot
      // a potted plant and a bin for life
      rr(q, 120, 760, 120, 160, 14); inked(q, '#C9645E', 4); for (let i = 0; i < 6; i++) { ell(q, 150 + i * 14, 700 - (i % 2) * 40, 26, 70, (i - 2.5) * 0.3); inked(q, '#87A26A', 3); }
    })(c, o);
    const g = c.g; YC.atmFace(g, ATM.x + 40, ATM.y + 100, ATM.w - 80, 210, o.from || o.screen || 'welcome', o.from ? o.screen : null, o.flip, c.t);
    // notes sliding out of the cash slot (o.cash 0..1)
    const ck = clamp(o.cash || 0, 0, 1); if (ck > 0) for (let i = 0; i < 3; i++) GFX.banknote(g, ATM.x + ATM.w / 2 + (i - 1) * 30, ATM.y + 612 + 60 * ease.outBack(clamp(ck * 1.5 - i * 0.2, 0, 1)), 0.9, (i - 1) * 0.15);
    return { anchorsSet: ATM.anchors, floorY: 990 };
  };
  // ---- a doorway: a dim hall, the open door full of warm light spilling across the floor (o.light 0..1)
  ART.PH_SETS.doorway = function (c, o) {
    cached(() => 'doorway', (q) => {
      box(q, 0, 0, W, H, '#43395A', 0); box(q, 0, 940, W, 140, '#2F2842', 0);
      for (let i = 0; i < 9; i++) { q.fillStyle = 'rgba(255,255,255,0.03)'; q.fillRect(i * 230, 0, 115, 940); }
      rr(q, 700, 120, 520, 830, 8); inked(q, '#7A4B2A', 6); rr(q, 730, 150, 460, 800, 4);
      const gr = q.createLinearGradient(0, 150, 0, 950); gr.addColorStop(0, '#FFF3D0'); gr.addColorStop(1, '#FFD27A'); q.fillStyle = gr; q.fill(); q.lineWidth = 4; q.strokeStyle = INK; q.stroke();
      q.save(); q.globalAlpha = 0.45; q.beginPath(); q.moveTo(730, 950); q.lineTo(1190, 950); q.lineTo(1500, 1080); q.lineTo(420, 1080); q.closePath(); q.fillStyle = '#FFD27A'; q.fill(); q.restore();
      // the open door leaf
      q.beginPath(); q.moveTo(1190, 150); q.lineTo(1330, 110); q.lineTo(1330, 990); q.lineTo(1190, 950); q.closePath(); inked(q, '#8E5A3C', 4); ell(q, 1300, 560, 10, 10); inked(q, '#F4BF54', 3);
    })(c, o);
    if (o.light != null && o.light < 1) { const g = c.g; g.save(); g.globalAlpha = 0.6 * (1 - o.light); g.fillStyle = '#2F2842'; g.fillRect(730, 150, 460, 800); g.restore(); }
    return { anchorsSet: { door: A(960, 945, 0.95), inside: A(960, 930, 0.9), left: A(360, 1000, 1), right: A(1560, 1000, 1), center: A(960, 1000, 1) }, floorY: 1000 };
  };
  // ---- the theatre: a stage, red curtains opening (o.open 0..1), a gold proscenium, footlights; o.spot {x, k} a spotlight
  const TH = { floor: 820, anchors: { stage: A(960, 900, 0.86), stageL: A(560, 900, 0.86), stageR: A(1360, 900, 0.86), meter: A(960, 150, 1), left: A(400, 900, 0.86), right: A(1520, 900, 0.86), center: A(960, 900, 0.86) } };
  ART.PH_SETS.theatre = function (c, o) {
    cached(() => 'theatre', (q) => {
      box(q, 0, 0, W, H, '#3A2433', 0);
      // the back wall of the stage and the boards
      box(q, 120, 120, W - 240, 760, '#6E3B4E', 0); q.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 10; i++) q.fillRect(140 + i * 170, 120, 80, 760);
      q.beginPath(); q.moveTo(120, TH.floor); q.lineTo(W - 120, TH.floor); q.lineTo(W, 960); q.lineTo(0, 960); q.closePath(); inked(q, '#B5774A', 3.5);
      for (let i = 0; i < 14; i++) { q.beginPath(); q.moveTo(120 + i * 120, TH.floor); q.lineTo(-30 + i * 140, 960); q.lineWidth = 2.5; q.strokeStyle = '#96603A'; q.stroke(); }
      box(q, 0, 960, W, 120, '#2A1A24', 0);
    })(c, o);
    const g = c.g, t = c.t, op = clamp(o.open == null ? 1 : o.open, 0, 1);
    if (o.spot && o.spot.k > 0) GFX.spotlight(g, o.spot.x, 900, o.spot.w || 520, o.spot.k);
    // curtains: each half from the edge to the middle, gathered back by `open`
    for (const sd of [-1, 1]) {
      const edge = sd < 0 ? 0 : W, inner = W / 2 - sd * 0 + sd * (-10) + (sd < 0 ? 1 : -1) * 0, reach = lerp(W / 2 + 10, 300, ease.inOutCubic(op)), x1 = sd < 0 ? reach : W - reach;
      g.beginPath(); g.moveTo(edge, 0); g.lineTo(x1, 0); g.quadraticCurveTo(x1 + sd * 30 * op, 500, x1 - sd * 60 * op, 960); g.lineTo(edge, 960); g.closePath(); inked(g, '#B03A48', 4);
      g.save(); g.clip(); g.strokeStyle = '#8E2C3A'; g.lineWidth = 10; const n = 7; for (let i = 1; i < n; i++) { const xx = lerp(edge, x1, i / n) + 6 * Math.sin(t * 1.2 + i); g.beginPath(); g.moveTo(xx, 0); g.quadraticCurveTo(xx + sd * 20 * op, 480, xx - sd * 40 * op, 960); g.stroke(); } g.restore();
      if (op > 0.3) { ell(g, sd < 0 ? x1 - 60 : x1 + 60, 560, 26, 14); inked(g, '#F4BF54', 3.5); }
    }
    // the valance and the gold proscenium
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 110); for (let i = 12; i >= 0; i--) g.quadraticCurveTo(i * 160 + 80, 170, i * 160, 110); g.closePath(); inked(g, '#9A2E3C', 4);
    rr(g, -20, -20, W + 40, 70, 0); inked(g, '#E3B24B', 4);
    return { anchorsSet: TH.anchors, floorY: 900 };
  };
  ART.PH_FRONTS.theatre = function (c, o) {
    const g = c.g; // the apron's lip with footlights, and the heads of the front row
    g.beginPath(); g.moveTo(0, 958); g.lineTo(W, 958); g.lineTo(W, 990); g.lineTo(0, 990); g.closePath(); inked(g, '#8E5A3C', 4);
    for (let i = 0; i < 12; i++) { const x = 80 + i * 160; ell(g, x, 958, 26, 12); inked(g, '#FFE38A', 3); }
    if (o.audience !== false) { const R = FILM.rng('aud'); for (let i = 0; i < 13; i++) { const x = 60 + i * 150 + R() * 30, y = 1060 + R() * 20; ell(g, x, y, 62, 70); g.fillStyle = '#1E121A'; g.fill(); } }
    return { anchorsSet: TH.anchors };
  };

  // ================================================================ props this video needs
  // a little car (the 2016 lift), centred on (x, y)
  YC.car = function (g, x, y, s) { s = s || 1; g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-110, 20); g.lineTo(-100, -20); g.lineTo(-50, -24); g.lineTo(-24, -60); g.lineTo(50, -60); g.lineTo(80, -22); g.lineTo(110, -16); g.lineTo(114, 20); g.closePath(); inked(g, '#E37F78', 4.5); rr(g, -14, -52, 50, 30, 6); inked(g, '#BFE3F2', 3); for (const sx of [-60, 70]) { ell(g, sx, 22, 22, 22); inked(g, '#3D3F48', 4); ell(g, sx, 22, 8, 8); g.fillStyle = '#C9CED4'; g.fill(); } g.restore(); };
  // the beach of the dream: sky, sun, sea, sand, a palm, the hero's deckchair with a cocktail (in a rect)
  YC.beach = function (g, x, y, w, h, t) {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#9FD8F0'); gr.addColorStop(0.55, '#D8F0F4'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    ell(g, x + w * 0.78, y + h * 0.26, 54, 54); inked(g, '#FFD45A', 4);
    g.fillStyle = '#4FA7C6'; g.fillRect(x, y + h * 0.5, w, h * 0.16); g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const xx = x + ((i * 130 + (t || 0) * 40) % w); g.beginPath(); g.moveTo(xx, y + h * 0.58); g.quadraticCurveTo(xx + 20, y + h * 0.56, xx + 40, y + h * 0.58); g.stroke(); }
    g.fillStyle = '#F6DCA0'; g.beginPath(); g.moveTo(x, y + h * 0.64); g.quadraticCurveTo(x + w / 2, y + h * 0.6, x + w, y + h * 0.66); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
    // the palm
    const px = x + w * 0.2, py = y + h * 0.82; g.beginPath(); g.moveTo(px - 10, py); g.quadraticCurveTo(px + 20, py - h * 0.3, px + 50, py - h * 0.52); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#B07A4A'; g.stroke();
    for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.55 + 0.05 * Math.sin((t || 0) * 2 + i); g.save(); g.translate(px + 50, py - h * 0.52); g.rotate(a); ell(g, 70, 0, 74, 20); inked(g, '#6FAF5A', 3.5); g.restore(); }
    // the deckchair and a cocktail with a little umbrella
    const cx = x + w * 0.58, cy = y + h * 0.84; g.beginPath(); g.moveTo(cx - 90, cy); g.lineTo(cx + 20, cy - 110); g.lineTo(cx + 70, cy - 100); g.lineTo(cx - 20, cy + 6); g.closePath(); inked(g, '#E37F78', 4);
    g.save(); g.translate(cx + 120, cy - 40); g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(0, 0); g.closePath(); inked(g, '#F5A454', 3.5); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 30); g.moveTo(-16, 30); g.lineTo(16, 30); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(8, -40); g.lineTo(24, -76); g.stroke(); g.beginPath(); g.moveTo(4, -76); g.quadraticCurveTo(24, -96, 44, -76); g.closePath(); inked(g, '#E5534B', 3); g.restore();
  };
  // the "small problem": a huge cardboard box on stubby legs, a little worried face, a suitcase in each hand; o.walk (phase), o.open 0..1 (unpacking)
  YC.problem = function (g, x, y, s, o) {
    o = o || {}; s = s || 1; const ph = (o.walk || 0) * Math.PI, step = o.walk != null ? Math.sin(ph) : 0, bob = Math.abs(step) * 10, f = o.face || -1;
    g.save(); g.translate(x, y); g.scale(s * f, s);
    g.fillStyle = 'rgba(80,40,20,0.18)'; ell(g, 0, 0, 300, 34); g.fill();
    for (const sd of [-1, 1]) { const lx = sd * 110 + sd * step * 26 * (sd > 0 ? 1 : -1); rr(g, lx - 26, -150, 52, 150, 20); inked(g, '#7A5C43', 5); rr(g, lx - 40, -24, 90, 34, 16); inked(g, '#3D3F48', 5); }
    g.translate(0, -bob);
    // the box
    rr(g, -260, -720, 520, 580, 18); inked(g, '#C9995F', LW() + 2); g.fillStyle = '#B0834E'; g.fillRect(150, -716, 104, 572); rr(g, -260, -720, 520, 580, 18); inked(g, null, LW() + 2);
    g.fillStyle = '#E3C38E'; g.fillRect(-40, -716, 80, 572);
    // the flaps (open as it unpacks)
    const op = clamp(o.open || 0, 0, 1); for (const sd of [-1, 1]) { g.save(); g.translate(sd * 260, -720); g.rotate(-sd * (0.15 + 2.2 * ease.outBack(op))); rr(g, sd > 0 ? -260 : 0, -40, 260, 40, 8); inked(g, '#D8AC74', 5); g.restore(); }
    // the little face and the SMALL label
    rr(g, -150, -470, 300, 110, 14); inked(g, '#FFF8EC', 5); g.save(); g.scale(f, 1); text(g, o.label || 'SMALL', 0, -414, { size: 76, weight: 900, color: '#C0364A' }); g.restore();   // the label reads the right way round whichever way it walks
    for (const sd of [-1, 1]) { ell(g, sd * 50, -590, 16, 18); g.fillStyle = INK; g.fill(); ell(g, sd * 50 - 5, -596, 5, 5); g.fillStyle = '#FFFFFF'; g.fill(); }
    g.beginPath(); g.arc(0, -548, 22, Math.PI * 0.15, Math.PI * 0.85); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    // suitcases
    for (const sd of [-1, 1]) { const sx = sd * 330; g.beginPath(); g.moveTo(sd * 250, -380); g.quadraticCurveTo(sd * 320, -330, sx, -250); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#7A5C43'; g.stroke();
      rr(g, sx - 70, -260, 140, 190, 16); inked(g, sd > 0 ? '#7B5EA7' : '#3E8A5A', 5); rr(g, sx - 26, -280, 52, 26, 10); inked(g, null, 5); }
    g.restore();
  };
  // a sofa seen from the front-side, carried (centred on x, y = its middle)
  YC.sofaProp = function (g, x, y, s, rot) { s = s || 1; g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s); rr(g, -260, -80, 520, 160, 30); inked(g, '#A9684C', LW() + 1); rr(g, -260, -150, 520, 90, 30); inked(g, '#915647', LW()); for (const sd of [-1, 1]) { rr(g, sd * 260 - 40, -130, 80, 220, 30); inked(g, '#915647', LW()); } rr(g, -150, -60, 140, 70, 20); inked(g, '#DA9855', 4); rr(g, 20, -60, 140, 70, 20); inked(g, '#E37F78', 4); g.restore(); };
  // a hacker skull badge (wobbling over the hero's phone)
  YC.skull = function (g, x, y, s, t) { s = s || 1; g.save(); g.translate(x, y); g.rotate(0.15 * Math.sin((t || 0) * 9)); g.scale(s, s); ell(g, 0, 0, 92, 92); inked(g, '#3D3F48', LW()); ell(g, 0, -10, 56, 50); inked(g, '#FFFFFF', 4); rr(g, -32, 26, 64, 34, 8); inked(g, '#FFFFFF', 4); for (const sd of [-1, 1]) { ell(g, sd * 22, -12, 15, 17); g.fillStyle = INK; g.fill(); } g.beginPath(); g.moveTo(-6, 14); g.lineTo(0, 4); g.lineTo(6, 14); g.closePath(); g.fill(); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 14, 30); g.lineTo(i * 14, 58); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); } g.restore(); };
  // the verdict scroll unrolling downward from (x, y), held at the top
  YC.scroll = function (g, x, y, s, k, lines) {
    s = s || 1; k = clamp(k, 0, 1); if (k <= 0) return; const w = 520, len = 80 + 560 * ease.outCubic(k); g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.rect(-w / 2, 0, w, len); inked(g, '#FFF4DC', LW()); g.save(); g.beginPath(); g.rect(-w / 2, 0, w, len); g.clip();
    (lines || []).forEach((l, i) => text(g, l.text, 0, 90 + i * 100, { size: l.size || 56, weight: 900, color: l.color || '#5A3A2A', maxW: w - 50 })); g.restore();
    rr(g, -w / 2 - 26, -26, w + 52, 52, 26); inked(g, '#C98E5A', LW()); rr(g, -w / 2 - 26, len - 26, w + 52, 52, 26); inked(g, '#C98E5A', LW()); g.restore();
  };
  // frost on a shoulder: an icy cap and a few sparkles
  YC.frost = function (g, x, y, s, k, t) {
    if (k <= 0) return; s = s || 1; t = t || 0; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= clamp(k * 2, 0, 1);
    // a crust of pale ice along the shoulder with icicles under it
    g.beginPath(); g.moveTo(-90, 6); g.quadraticCurveTo(0, -40, 90, 6); for (let i = 0; i <= 8; i++) { const xx = 90 - i * 22.5; g.lineTo(xx, 6 + (i % 2 ? 6 : 26 + 10 * (i % 3)) * k); } g.closePath(); inked(g, '#CFEFFF', 4);
    // snowflake crystals
    [[-50, -50, 20], [10, -72, 26], [64, -44, 18]].forEach(([cx, cy, r], i) => { const sp = 0.3 * Math.sin(t * 2 + i); g.save(); g.translate(cx, cy - 6 * k); g.rotate(sp); g.lineCap = 'round';
      for (let a = 0; a < 6; a++) { g.save(); g.rotate(a * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.3, -r * 0.8); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.3, -r * 0.8); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#9ED8F5'; g.stroke(); g.restore(); } g.restore(); });
    // a shiver: little arcs either side
    g.lineWidth = 5; g.strokeStyle = INK; g.lineCap = 'round'; const sh = Math.floor(t * 10) % 2; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * (120 + sh * 6), -10, 26, sd > 0 ? -0.6 : Math.PI - 0.6, sd > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); }
    g.restore();
  };
  // the tiny war (flags, a helmet, a cannon puff) and the poof that clears it (o.poof 0..1)
  YC.tinyWar = function (g, x, y, s, t, poof) {
    s = s || 1; poof = clamp(poof || 0, 0, 1); g.save(); g.translate(x, y); g.scale(s, s);
    if (poof < 0.5) { g.save(); g.globalAlpha *= 1 - poof * 2;
      GFX.flag(g, -260, 0, 0.9, '#E37F78', t); GFX.flag(g, 260, 0, 0.9, '#7BAFE1', t + 1);
      g.beginPath(); g.arc(0, -10, 80, Math.PI, 0); g.closePath(); inked(g, '#6E8B5A', LW()); rr(g, -96, -16, 192, 26, 12); inked(g, '#5A7348', LW());
      for (let i = 0; i < 4; i++) { const ph = ((t || 0) * 1.2 + i * 0.25) % 1; ell(g, -120 + i * 80, -150 - ph * 60, 30 + ph * 20, 26 + ph * 18); g.fillStyle = `rgba(200,200,200,${0.8 * (1 - ph)})`; g.fill(); }
      g.restore(); }
    if (poof > 0) { const r = 60 + 260 * ease.outCubic(poof); g.save(); g.globalAlpha *= 1 - ease.inCubic(poof); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ell(g, Math.cos(a) * r * 0.6, -60 + Math.sin(a) * r * 0.45, r * 0.42, r * 0.36); inked(g, '#FFFFFF', 4); } g.restore(); }
    g.restore();
  };
  // a chair seen from the side (the negotiating chair), (x, y) = its feet centre
  YC.chair = function (g, x, y, s, f) { s = s || 1; f = f || 1; g.save(); g.translate(x, y); g.scale(s * f, s); rr(g, -90, -230, 180, 30, 10); inked(g, '#C98E5A', LW()); rr(g, 60, -470, 30, 260, 10); inked(g, '#A8723F', LW()); rr(g, -80, -200, 20, 200, 6); inked(g, '#A8723F', 4); rr(g, 50, -200, 20, 200, 6); inked(g, '#A8723F', 4); g.restore(); };
  // the dictionary card: a headword, its part of speech, the definition hidden under a sticker
  YC.dictCard = function (g, x, y, s, o) {
    o = o || {}; s = s || 1; g.save(); g.translate(x, y); g.scale(s, s); if (o.rot) g.rotate(o.rot); const w = 1240, h = 620;
    body(g, w, h, { fill: '#FFFBF0' }); text(g, "you've changed", -w / 2 + 70, -h / 2 + 120, { size: 96, weight: 900, align: 'left', color: '#2F4F46' });
    text(g, '(phrase)', -w / 2 + 74, -h / 2 + 210, { size: 52, weight: 700, align: 'left', color: '#9A7A60' });
    g.fillStyle = '#C9D3DC'; for (let i = 0; i < 3; i++) g.fillRect(-w / 2 + 74, -h / 2 + 290 + i * 80, w - 200 - i * 120, 30);
    const k = clamp(o.peel || 0, 0, 1); g.save(); g.translate(30, 90); g.rotate(-0.06 + k * 0.4); rr(g, -380, -120, 760, 240, 26); inked(g, '#F4BF54', LW()); text(g, 'COMING UP', 0, 4, { size: 84, weight: 900, color: INK }); g.restore();
    g.restore();
  };
  // seven tick dots counting words off (o.n of 7 lit), centred on (x, y)
  YC.ticks = function (g, x, y, s, n, t) { s = s || 1; g.save(); g.translate(x, y); g.scale(s, s); rr(g, -420, -70, 840, 140, 70); inked(g, 'rgba(255,248,236,0.92)', LW()); for (let i = 0; i < 7; i++) { const cx = -330 + i * 110, on = n > i; ell(g, cx, 0, 40, 40); inked(g, on ? '#5FAF6E' : '#E6DCCB', LW()); if (on) { g.beginPath(); g.moveTo(cx - 18, 0); g.lineTo(cx - 4, 16); g.lineTo(cx + 20, -14); g.lineWidth = 9; g.strokeStyle = '#FFFFFF'; g.stroke(); } } g.restore(); };
  // the pile Old You carries: the sofa, phones, bills, the small problem's box (x, y = the bottom of the pile)
  YC.pile = function (g, x, y, s, t, fall) {
    s = s || 1; fall = clamp(fall || 0, 0, 1); g.save(); g.translate(x, y); g.scale(s, s);
    const item = (dx, dy, rot, fn, i) => { const fx = dx + (i % 2 ? 1 : -1) * 260 * fall * (1 + i * 0.3), fy = dy + 700 * fall * fall * (0.6 + i * 0.15); g.save(); g.translate(fx, fy); g.rotate(rot + (i % 2 ? 1 : -1) * fall * 1.4 + 0.03 * Math.sin((t || 0) * 3 + i)); fn(); g.restore(); };
    item(0, -80, 0.04, () => YC.sofaProp(g, 0, 0, 0.62), 0);
    item(-60, -230, -0.08, () => { rr(g, -130, -110, 260, 220, 14); inked(g, '#C9995F', LW()); g.fillStyle = '#E3C38E'; g.fillRect(-20, -108, 40, 216); text(g, 'SMALL', 0, 0, { size: 50, weight: 900, color: '#C0364A' }); }, 1);
    item(110, -320, 0.2, () => GFX.bill(g, 0, 0, 0.42, { title: 'BILL', amount: 50000 }), 2);
    item(-40, -420, -0.15, () => GFX.phoneIcon(g, 0, 0, 0.8, 0), 3);
    item(60, -470, 0.1, () => GFX.banknote(g, 0, 0, 1.1, 0.1), 4);
    g.restore();
  };
  // strings from favour icons up out of the frame (the disappearers hold the other ends); k 0..1 how taut
  YC.favourStrings = function (g, items, t, cut) {
    items.forEach((it, i) => { const sw = 6 * Math.sin((t || 0) * 1.4 + i), x = it.x + sw, y = it.y; g.save(); g.lineWidth = 4; g.strokeStyle = '#E6D2AE'; g.beginPath(); g.moveTo(x, y - 70); g.quadraticCurveTo(x + 20, (y - 70) / 2, it.tx || x, -20); g.stroke(); g.restore(); it.draw(g, x, y); });
  };
  // a timer pill counting down from m:ss
  YC.timerPill = function (g, x, y, s, secs, k) { if (k <= 0) return; s = (s || 1) * (0.35 + 0.65 * ease.outBack(clamp(k, 0, 1), 2)); g.save(); g.translate(x, y); g.scale(s, s); rr(g, -190, -80, 380, 160, 80); inked(g, '#FFF8EC', LW() + 1); ell(g, -110, 0, 46, 46); inked(g, '#FFFFFF', 5); const a = -Math.PI / 2 + ((secs % 60) / 60) * TAU; g.beginPath(); g.moveTo(-110, 0); g.lineTo(-110 + Math.cos(a) * 32, Math.sin(a) * 32); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); const m = Math.floor(secs / 60), ss = Math.floor(secs % 60); text(g, m + ':' + String(ss).padStart(2, '0'), 50, 4, { size: 84, weight: 900 }); g.restore(); };
})(window);

// a sleeper's Zs: the kit's POV.zzz(g, x, y, t, o) when it has it, else the engine's
(function (global) {
  global.YC.zzz = function (c, x, y, s) { const P = global.POV; if (P && typeof P.zzz === 'function') P.zzz(c.g, x, y, c.t, { s: s || 1 }); else global.GFX.zzz(c.g, x, y, s || 1, c.t); };
})(window);
