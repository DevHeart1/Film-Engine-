/* Q02 · HOW A SECRET TRAVELS ("Let me show you how a secret travels" to "That night")
   A paper map unrolls on a table: a dotted route from your home through five pins, each a face. At the office you daydream at
   your desk; a thought cloud holds a little shop. The bathroom mirror: "Nobody knows", you check both ways; on "mirror" your
   reflection puts a finger to its lips. The secret appears as a parcel, heavy in your arms. A split-screen call to your best
   friend; close on you, earnest: "swear it stays with you". The friend, hand on heart ("I am a vault"), a huge vault door swinging
   shut behind him. Tracking update #1: the card slides up (ACCEPTED, the 100% seal), the parcel lands in the friend's arms. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('let me show'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    let: W('let me show'), secret: W('secret'), travels: W('travels'), thinking: W('thinking'), quitting: W('quitting'), job: W('job'), start: W('start something'), own: W('own'),
    nobody: W('nobody knows'), knows: W('knows'), have: W('you have not'), told: W('told'), mirror: W('mirror'), but: W('but it is heavy'), heavy: W('heavy'), so: W('so you call'), call: W('call'), friend: W('best friend'),
    wanna: W('i wanna'), something: W('something', { after: FILM.W('i wanna') }), swear: W('swear'), staysEnd: Wend('stays with you'),
    says: W('your friend says'), are: W('are you even'), asking: W('asking'), vault: W('vault'), vaultEnd: Wend('vault'),
    tracking: W('tracking update'), package: W('package'), accepted: W('accepted'), handler: W('handler'), pct: W('100'), end: FILM.W('that night'),
  };
  T.somethingEnd = Wend('something', { after: T.wanna });
  const EYE = { turn: 0.6, look: [1, 0] };

  FILM.seq({
    id: 'Q02', title: 'How a secret travels', chapter: 'How a secret travels', from: T.let,
    sound(S) {
      S.cue('unroll', T.let + 0.05, { x: 960 }); S.cue('pen_route', T.secret, { x: 960 }); [0, 1, 2, 3, 4].forEach(i => S.cue('pop', T.secret + 0.2 + i * 0.28, { x: [620, 930, 1200, 1450, 1660][i] }));
      S.cue('dream_in', T.start - 0.1, { x: 820 });
      S.cue('peek', T.nobody + 0.1, { x: 640 }); S.cue('shh', T.mirror + 0.05, { x: 1330 });
      S.cue('strain', T.heavy, { x: 960 }); S.cue('thud', T.heavy + 0.25, { x: 960 }); S.cue('phone_ring', T.call, { x: 1440 }); S.cue('pickup', T.friend + 0.3, { x: 1440 });
      S.cue('vault_swing', T.vault - 0.05, { x: 1200 }); S.cue('vault_shut', T.vault + 0.5, { x: 1200 });
      S.cue('track_slide', T.tracking, { x: 1260 }); S.cue('catch', T.package + 0.45, { x: 430 }); S.cue('track_ding', T.accepted, { x: 1260 }); S.cue('stamp', T.pct + 0.05, { x: 1600 });
    },
    shots: [
      { at: T.let, name: 'a paper map unrolls on the table: a dotted route from your home through five pins, each a face', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 600 },
        draw(c) {
          const t = c.t; TOLD.map(c, { t: seg(t, T.let, T.let + 0.9), route: seg(t, T.secret - 0.1, T.travels + 1.2), time: t });
        } },
      { at: T.thinking, name: 'the office: you daydream at your desk; a thought cloud holds a little shop of your own', in: 'cut', push: { from: 1.0, to: 1.06, x: 1200, y: 520 },
        draw(c) {
          const t = c.t; c.camera({ x: 1180, y: 530, zoom: 1.22 }); c.set('office', { clock: '9:40', t });
          const y = TOLD.you(c, { x: 1420, y: 962, s: 1, face: -1, pose: t > T.start - 0.2 ? 'think' : 'stand', hold: t > T.start - 0.2 ? null : 'mug', expr: t > T.start ? 'happy' : 'neutral', turn: 0.3, look: [0.6, -0.8], blinks: [T.thinking + 0.6] });
          c.setFront('office', {});
          const hd = ART.head('you', y), st = FILM.pop(t, T.start - 0.1, 0.4);
          GFX.at(c.g, 900, 360, st, q => { GFX.bubble(q, 0, 0, 560, 420, { kind: 'thought', tail: [hd.x - 120 - 900, hd.y - hd.r - 360] }); TOLD.shopIcon(q, 0, 150, 0.92, { sign: '' }); GFX.sparkles(q, 150, -110, 60, t, 5); });
        } },
      { at: T.nobody, name: 'the bathroom mirror: "Nobody knows" you check both ways; on "mirror" your reflection puts a finger to its lips', in: { type: 'wipe', dir: 'left' }, push: { from: 1.02, to: 1.08, x: 1000, y: 480 },
        draw(c) {
          const t = c.t, m = TOLD.mirror(c, { t }), g = c.g;
          const glance = t < T.have ? (Math.sin((t - T.nobody) * 5) > 0 ? -1 : 1) : 0, shh = t > T.mirror - 0.05;
          // the reflection, facing you in the glass: it mirrors you (a glance each way on "Nobody knows"), then on "mirror" it puts a
          // finger to its lips on its own, smug; the real you, seen from behind, jumps
          g.save(); m.clip(g);
          const RX = m.reflection.x - 150, YX = m.reflection.x + 210;   // you in front of the basin, just off centre; your reflection opposite
          TOLD.you(c, { x: RX, y: m.reflection.y, s: 0.9, face: 1, pose: shh ? 'finger_lips' : 'stand', expr: shh ? 'smug' : 'worried', turn: shh ? 0 : 0.35 * glance, look: shh ? [0, 0] : [glance, 0], shadow: false, blinks: [T.told, T.knows + 0.3] });
          g.restore(); c.setFront('mirror', { t });
          if (m.you) TOLD.you(c, { x: YX, y: m.you.y, s: m.you.s || 1.25, face: 1, view: 'back', dy: shh ? -16 * Math.sin(seg(t, T.mirror, T.mirror + 0.35) * Math.PI) : 0, turn: glance ? 1 - 0.1 * glance : 1 });
        } },
      { at: T.but, name: 'the secret as a parcel with a face, heavy in your arms; you stagger', in: 'cut', push: { from: 1.05, to: 1.12, x: 960, y: 560 },
        draw(c) {
          const t = c.t; c.camera({ x: 700, y: 560, zoom: 1.27 }); c.set('home', { tod: 'day', t });
          const drop = Math.max(0, Math.sin(seg(t, T.heavy, T.heavy + 0.5) * Math.PI)) * 26;
          TOLD.you(c, { x: 640, y: 1004, s: 1, face: 1, hold: 'parcel', heavy: true, expr: 'worried', sweat: 0.7, dy: drop, tremble: t > T.heavy ? 2.5 : 0, turn: 0.2, look: [0.3, 0.4], parcelS: 1.45, parcel: { expr: 'happy', look: [-0.6, -0.6] } });
        } },
      { at: T.call, name: 'split call: you, the parcel at your feet, phone to your ear; your best friend picks up on the street', in: 'cut',
        draw(c) {
          const t = c.t;
          TOLD.call(c, (cc, r) => { STAGE.fit(cc, r, { x: 760, y: 560, zoom: 1.3 }); cc.set('home', { tod: 'day', t });
            TOLD.parcel(cc.g, 900, 1004, 0.7, { expr: 'happy', look: [-0.5, -0.5], t });
            TOLD.you(cc, Object.assign({ x: 640, y: 1004, s: 1, hold: 'phone_ear', expr: 'worried', talk: [T.wanna, T.somethingEnd] }, TOLD.CALL_L)); },
          (cc, r) => { STAGE.fit(cc, r, { x: 1100, y: 560, zoom: 1.25 }); cc.set('street', { t }); const up = t > T.friend + 0.3;
            cc.fig('friend', Object.assign({ x: 1100, y: 975, s: 1, hold: up ? 'phone_ear' : 'phone_front', expr: up ? 'happy' : 'neutral' }, up ? TOLD.CALL_R : { face: -1, look: [0, 0.6], nod: 0.3 })); },
          { k: seg(t, T.call - 0.25, T.call + 0.35) });
        } },
      { at: T.swear, name: 'close on you, earnest: "swear it stays with you"', in: 'cut', push: { from: 1.0, to: 1.07, x: 900, y: 420 },
        draw(c) {
          const t = c.t; c.camera({ x: 760, y: 445, zoom: 1.78 }); c.set('home', { tod: 'day', t });
          TOLD.you(c, { x: 700, y: 1004, s: 1, face: 1, hold: 'phone_ear', expr: 'worried', turn: 0.15, look: [0.2, 0], talk: [T.swear, T.staysEnd], nod: FILM.nod(t, [T.swear + 0.1]) * 0.3, faceOver: { brows: { lift: 0.2 } } });
        } },
      { at: T.says, name: 'your friend, hand on heart: "I am a vault"; a huge vault door swings shut behind him', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.08, x: 960, y: 500 },
        draw(c) {
          const t = c.t; YC.ground(c, 'lilac');
          const shut = seg(t, T.vault - 0.1, T.vault + 0.5, 'inCubic'); if (t > T.vault + 0.5) c.impact(T.vault + 0.5, 0.35, 12);
          TOLD.card(c, 'vault', { x: 1200, y: 500, scale: 1.0, t: shut });
          c.fig('friend', { x: 600, y: 1050, s: 1.06, face: 1, pose: 'hand_chest', fling: 0, expr: t > T.asking ? 'proud' : 'happy', turn: 0.1, look: [0, 0], talk: [T.are, T.vaultEnd], nod: FILM.nod(t, [T.asking, T.vault]) * 0.4, blinks: [T.vaultEnd + 0.2] });
        } },
      { at: T.tracking, name: 'tracking update #1: the card slides up, ACCEPTED, the 100% seal; the parcel lands in your friend\'s arms', in: 'cut', push: { from: 1.0, to: 1.04, x: 960, y: 540 },
        draw(c) {
          const t = c.t;
          TOLD.track(c, { lit: 1, litAt: T.accepted, seal: '100%', sealAt: T.pct, left(cc) {
            const u = seg(t, T.package - 0.1, T.package + 0.45, 'inOutSine'), caught = u >= 1;
            TOLD.fig(cc, 'friend', { x: 360, y: 1000, s: 0.95, face: 1, pose: caught ? 'stand' : 'catch', hold: caught ? 'parcel' : null, expr: caught ? 'proud' : 'happy', turn: 0.3, look: caught ? [0.2, 0.3] : [-0.4, -0.6], parcel: { expr: 'happy', look: [0.5, -0.3] } });
            if (!caught && u > 0) TOLD.parcel(cc.g, lerp(-120, 370, u), lerp(260, 700, u) - Math.sin(u * Math.PI) * 220, 0.75, { expr: 'surprised', t, wave: 1 });
          } });
        } },
    ],
  });
})();
