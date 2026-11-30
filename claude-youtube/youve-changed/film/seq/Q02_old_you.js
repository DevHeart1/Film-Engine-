/* Q02 · THE OLD YOU ("First, meet the old you" to "Stage 1")
   The office: Old You (tired, sweating, slouched, the phone glowing), a stack of favours growing on the desk; an OLD YOU tag. The
   phone rings once on the desk and he has it at his ear before the ring ends; a weak smile ("Yeah, I can tell"). The bedroom at
   night, the clock at 11:00, the phone buzzing on the nightstand; asleep, a dream bubble of a beach and a cocktail that grows; he
   jolts upright, sweating, phone to ear, and the dream pops. The split call: the asker, "I have a small problem". The "small
   problem": a huge box on stubby legs with two suitcases walks in through the front door and starts unpacking. Months: the calendar
   flips, the request counter climbs and lands on 17. Slumped on the sofa at night. "Seven words": seven ticks; he stands up straight
   (New You for the first time), sweat gone, and says it into the phone, a tick per word. "Silence.": the call frozen, the asker
   mid-hope, crickets, the frame drained. "Now the show begins": the theatre's curtains open under the four-stage meter. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('first'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    first: W('first'), first2: W('first ring') - 0.05, oldYou: W('old you'), reliable: W('reliable'), quick: W('quick question'), ring: W('ring'), ringEnd: Wend('ring'), yeah: W('yeah'),
    eleven: W('eleven'), sleeping: W('were you sleeping'), wereYou: W('you were'), beach: W('beach'), dream: W('dream'), but: W('but you say'), no: W('no', { after: FILM.W('but you say') }), lying: W('lying'),
    great: W('great'), small: W('small problem'), problemEnd: Wend('problem'), small2: W('small problem', 2), thatIs: W('that is how'), big: W('big'), moving: W('moving'), house: W('house'),
    goes: W('this goes'), months: W('months'), request: W('request'), n17: W('17'), right: W('right when'), tired: W('tired'), sayIt: W('you say it'),
    seven: W('seven'), words: W('words'), i: W('i can\'t do'), sorry: W('sorry'), sorryEnd: Wend('sorry'), silence: W('silence'), now: W('now the show'), show: W('show'), begins: W('begins'),
    end: FILM.W('stage 1'),
  };
  T.line = [T.i, T.sorryEnd];
  const SEVEN = [T.i, W("can't"), W('do', { after: T.i }), W('that', { after: T.i }), W('this', { after: T.i }), W('time', { after: T.i }), T.sorry];
  const NIGHT = { tod: 'night', clock: '11:00', lamp: false };
  const NIGHT_HELD = Object.assign({}, NIGHT, { phone: false });
  // a stack of favour cards growing on the desk (n of them), each with its icon
  const KINDS = ['money', 'late', 'box', 'party', 'phone', 'mail', 'clip', 'plate'];
  function favourStack(c, x, y, n, s) { for (let i = 0; i < n; i++) GFX.taskCard(c.g, x + ((i * 37) % 23 - 11) * s, y - i * 44 * s, KINDS[i % KINDS.length], ((i * 53) % 13 - 6) * 0.012, 0.62 * s); }

  FILM.seq({
    id: 'Q02', title: 'The old you', chapter: 'The old you', from: T.first,
    sound(S) {
      S.bed('music', T.first, T.silence, { mood: 'the comedy bed, a little busier: Old You running around' });
      S.cue('tag_pop', T.oldYou + 0.1, { x: 820 }); S.cue('paper_stack', T.reliable, { x: 1180 });
      S.cue('ring', T.ring, { x: 1265 }); S.cue('phone_grab', T.ringEnd - 0.05, { x: 1150 });
      S.cue('clock_tick', T.eleven, { x: 1060 }); S.cue('phone_buzz', T.eleven + 0.6, { x: 380 }); S.cue('phone_buzz', T.sleeping + 0.4, { x: 380 });
      S.cue('dream_harp', T.sleeping + 0.15, { x: 1100 }); S.cue('dream_grow', T.wereYou + 1.0, { x: 1100 });
      S.cue('jolt', T.but, { x: 760 }); S.cue('bubble_pop', T.no, { x: 1100 });
      S.cue('call_connect', T.great, { x: 960 });
      S.cue('door_open', T.small2 + 0.1, { x: 1772 }); S.cue('big_footsteps', T.thatIs, { x: 1500, n: 6, gap: 0.36 }); S.cue('unpack', T.moving + 0.2, { x: 1250 });
      S.cue('calendar_flips', T.goes + 0.3, { x: 620 }); S.cue('counter_ticks', T.goes + 0.2, { x: 1340 }); S.cue('counter_ding', T.n17, { x: 1340 });
      S.cue('yawn', T.right + 0.3, { x: 935 });
      SEVEN.forEach(t => S.cue('tick', t + 0.05, { x: 960 })); S.cue('stand_up', T.i - 0.35, { x: 900 }); S.cue('sparkle', T.i - 0.25, { x: 900 });
      S.silence(T.silence - 0.05, T.now - 0.05); S.cue('crickets', T.silence + 0.15, { x: 960 });
      S.cue('curtain_open', T.show, { x: 960 }); S.cue('drum_roll', T.now, { x: 960 });
    },
    shots: [
      { at: T.first, name: 'office: Old You, tired and sweating, phone glowing; a stack of favours grows on the desk; an OLD YOU tag', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.08, x: 900, y: 560 },
        draw(c) {
          const t = c.t; c.set('office', { clock: '5:45', t });
          const d = c.anchor('office', 'desk', [1186, 617]);
          favourStack(c, d.x + 40, d.y - 40, 2 + Math.floor(seg(t, T.first, T.quick) * 8), 1);
          YC.hero(c, { old: true, x: 780, y: 962, s: 1, face: 1, turn: 0.3, look: [0.6, 0.6], blinks: [T.first + 1.1, T.reliable + 0.6] });
          c.setFront('office', {});
          STAGE.tag(c, 520, 200, 'OLD YOU', { t0: T.oldYou, size: 60 });
        } },
      { at: T.quick, name: 'the phone in his hand buzzes and shakes on "first ring"; it is at his ear before the ring ends', in: 'cut', push: { from: 1.0, to: 1.05, x: 1100, y: 520 },
        draw(c) {
          const t = c.t; c.camera({ x: 1040, y: 470, zoom: 1.4 }); c.set('office', { clock: '5:47', t });
          const d = c.anchor('office', 'deskPhone', [1265, 612]), got = t > T.ringEnd - 0.08, ringing = t > T.first2 && !got;
          favourStack(c, d.x - 150, d.y - 30, 7, 1);
          const shake = ringing ? Math.sin(t * 70) * 5 : 0;
          const h = YC.hero(c, { old: true, x: 800, y: 962, s: 1, face: 1, pose: 'slouch', hold: got ? 'phone_ear' : 'phone_front', glow: ringing ? 1 : 0.6, expr: ringing ? 'surprised' : 'tired', turn: 0.3, look: got ? [0.4, 0] : [0.3, 0.8], dx: got ? 0 : shake * 0.4, blinks: [T.quick + 0.5] });
          if (ringing && h.A) { const p = h.A.handR; c.prop('buzz', { x: p[0] + shake, y: p[1] - 18, s: 1.3, rx: 46, t }); GFX.sparkles(c.g, p[0], p[1] - 20, 70, t * 4, 4, '#BFE3F2'); }
          c.setFront('office', {});
        } },
      { at: T.yeah, name: 'close: phone at his ear, a weak smile ("Yeah, I can tell")', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 420 },
        draw(c) {
          const t = c.t; c.camera({ x: 900, y: 400, zoom: 1.9 }); c.set('office', { clock: '5:48', t });
          YC.hero(c, { old: true, x: 900, y: 962, s: 1, face: 1, hold: 'phone_ear', glow: 0.6, expr: 'tired', faceOver: { sweat: 1, mouth: { k: 'smile', w: 0.2, c: 0.05 } }, turn: 0.15, look: [0.2, 0.1], nod: 0.1 * Math.sin(t * 2), blinks: [T.yeah + 0.4, T.yeah + 1.5] });
        } },
      { at: T.eleven, name: 'the bedroom at night, the clock at 11:00; asleep; the phone buzzing on the nightstand', in: { type: 'wipe', dir: 'right', color: '#7B7AA6' }, push: { from: 1.0, to: 1.1, x: 900, y: 420 },
        draw(c) {
          const t = c.t, bz = t > T.eleven + 0.5; const f = YC.bed(c, Object.assign({}, NIGHT, { phoneGlow: bz ? 1 : 0, t }), { fig: { expr: 'asleep' } });
          const n = c.anchor('bedroom', 'phone', [380, 704]); if (bz) c.prop('buzz', { x: n.x, y: n.y - 6, s: 1.1, rx: 70, t });
          const hd = ART.head('hero', f); YC.zzz(c, hd.x + 40, hd.y - hd.r - 20, 1.1);
        } },
      { at: T.sleeping, name: 'asleep: a dream bubble of a beach and a cocktail pops in; it grows on "beach in your dream"', in: 'cut', push: { from: 1.0, to: 1.04, x: 900, y: 500 },
        draw(c) {
          const t = c.t; c.camera({ x: 900, y: 520, zoom: 1.3 }); const f = YC.bed(c, Object.assign({}, NIGHT, { phoneGlow: 1, t }), { fig: { expr: 'asleep', faceOver: { mouth: { k: 'smile', w: 0.2, c: 0.08 } } } });
          const n = c.anchor('bedroom', 'phone', [380, 704]); c.prop('buzz', { x: n.x, y: n.y - 6, s: 1.1, rx: 70, t });
          const hd = ART.head('hero', f), grow = ease.inOutCubic(seg(t, T.wereYou + 0.6, T.dream + 0.3));
          YC.dream(c, 1150 - 40 * grow, 330 + 10 * grow, 210 + 90 * grow, { grow: seg(t, T.sleeping + 0.1, T.sleeping + 0.7), from: [hd.x + 40, hd.y - hd.r] });
        } },
      { at: T.but, name: 'he jolts upright, sweating, phone to his ear; the dream bubble pops on "no, no"', in: 'cut', push: { from: 1.06, to: 1.1, x: 900, y: 480 },
        draw(c) {
          const t = c.t; if (t < T.but + 0.3) c.impact(T.but, 0.3, 12);
          c.camera({ x: 900, y: 520, zoom: 1.3 }); const f = YC.bed(c, Object.assign({}, NIGHT_HELD, { t }), { sit: true, old: true, fig: { hold: 'phone_ear', glow: 0.7, expr: t > T.no + 0.4 ? 'tired' : 'scared', turn: 0.3, look: [0.5, -0.1], talk: [T.no, Wend('down')], tremble: 2 } });
          YC.dream(c, 1250, 330, 290, { grow: 1, pop: seg(t, T.no, T.no + 0.6) });
        } },
      { at: T.great, name: 'split call: the asker, hopeful, "I have a small problem"; Old You in bed, sweating', in: 'cut',
        draw(c) {
          const t = c.t;
          STAGE.call(c, (cc, r) => { STAGE.fit(cc, r, { x: 1100, y: 560, zoom: 1.25 }); cc.set('street', { t }); cc.fig('asker', Object.assign({ x: 1100, y: 975, s: 1, hold: 'phone_ear', expr: 'sweet', talk: [T.great, T.problemEnd] }, YC.CALL_L)); },
            (cc, r) => { STAGE.fit(cc, r, { x: 900, y: 560, zoom: 1.3 }); YC.bed(cc, Object.assign({}, NIGHT_HELD, { t }), { sit: true, old: true, fig: Object.assign({ hold: 'phone_ear', glow: 0.7, expr: 'tired' }, YC.CALL_R) }); },
            { k: seg(t, T.great, T.great + 0.5) });
        } },
      { at: T.small2, name: '"Small problem": a huge box with two suitcases walks in through the front door and starts unpacking; Old You aghast', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 1100, y: 560 },
        draw(c) {
          const t = c.t, so = { tod: 'evening', doorOpen: true, t }; c.set('home', so);
          const w = FILM.walk(t, T.thatIs - 0.2, T.moving, 1820, 1400, { stride: 120 }); const sc = lerp(0.62, 0.8, seg(t, T.thatIs - 0.2, T.moving));
          YC.problem(c.g, w.x, lerp(960, 990, seg(t, T.thatIs, T.moving)), sc, { walk: w.moving ? w.walk : null, face: -1, open: seg(t, T.moving + 0.2, T.house + 0.4) });
          if (t > T.moving + 0.3) { const k = seg(t, T.moving + 0.3, T.goes); [['#E37F78', -1], ['#F4BF54', 0], ['#77CC81', 1]].forEach(([col, i], j) => { const u = clamp(k * 3 - j * 0.6, 0, 1); if (u <= 0) return; const px = 1400 + i * 160 * u, py = 990 - 560 * sc - Math.sin(u * Math.PI) * 220 + u * 360; c.g.save(); c.g.translate(px, py); c.g.rotate(u * 3 * (i || 1)); GFX.rr(c.g, -40, -30, 80, 60, 10); GFX.inked(c.g, col, 4); c.g.restore(); }); }
          YC.hero(c, { old: true, x: 420, y: 990, s: 1, face: 1, hold: 'phone_ear', glow: 0.6, expr: t > T.big ? 'scared' : 'tired', turn: 0.5, look: [1, -0.2], blinks: [T.small2 + 0.6] });
          c.setFront('home', so);
        } },
      { at: T.goes, name: 'months: the calendar flips, the request counter climbs (#3, #9, #14) and lands on 17', in: 'cut', push: { from: 1.0, to: 1.06 },
        draw(c) {
          const t = c.t; YC.ground(c, 'peach'); const u = seg(t, T.goes + 0.2, T.request + 0.3);
          YC.card(c, 'calendar', { x: 600, y: 560, scale: 0.95, flip: 9 * ease.inOutSine(u), k: YC.k(t, T.goes, 0.4) });
          const v = t >= T.n17 ? 17 : 1 + Math.floor(15 * ease.inQuad(seg(t, T.goes + 0.2, T.n17 - 0.15)));
          const bump = t >= T.n17 ? 1 + 0.12 * Math.exp(-(t - T.n17) * 8) * Math.cos((t - T.n17) * 30) : 1;
          YC.card(c, 'counter', { x: 1340, y: 560, scale: 1.05 * bump, value: v, title: 'REQUEST', k: YC.k(t, T.goes + 0.1, 0.4) });
        } },
      { at: T.right, name: 'slumped on the sofa at night, the phone glowing, a yawn ("right when you are tired")', in: { type: 'wipe', dir: 'right', color: '#7B7AA6' }, push: { from: 1.04, to: 1.12, x: 935, y: 560 },
        draw(c) {
          const t = c.t; YC.sofa(c, { tod: 'night', t }, { old: true, seat_at: 'sofaL', pose: 'sit_sofa', hold: 'phone_front', expr: t > T.sayIt ? 'tired' : 'tired_closed', faceOver: { sweat: 1 }, dy: 14, look: [0.2, 0.7], blinks: [T.right + 1.4] });
        } },
      { at: T.seven, name: '"Seven words": seven ticks; he stands up straight, New You for the first time, and says it into the phone, a tick per word', in: 'cut', push: { from: 1.04, to: 1.12, x: 935, y: 480 },
        draw(c) {
          const t = c.t, up = t > T.i - 0.4, so = { tod: 'night', t };
          if (!up) YC.sofa(c, so, { old: true, seat_at: 'sofaL', hold: 'phone_ear', expr: 'tired', faceOver: { sweat: 1 }, look: [0.3, -0.1] });
          else { c.camera({ x: 940, y: 480, zoom: 1.45 }); c.set('home', so); const lift = ease.outBack(seg(t, T.i - 0.4, T.i - 0.05), 1.6);
            c.setFront('home', so);
            YC.hero(c, { x: 935, y: 1008 + 30 * (1 - lift), s: 1.02, face: 1, hold: 'phone_ear', expr: 'firm', faceOver: { mouth: { k: 'smile', w: 0.18, c: 0.04 } }, turn: 0.25, look: [0.4, 0], talk: T.line, blinks: [T.sorryEnd + 0.3] });
            if (t < T.i + 0.4) GFX.sparkles(c.g, 935, 420, 200, (t - T.i) * 4, 8, '#FFE38A'); }
          c.reset(); YC.ticks(c.g, 1460, 96, 0.75, YC.count(t, SEVEN.map(x => x + 0.04)), t);
        } },
      { at: T.silence, name: '"Silence.": the call frozen, the asker mid-hope, the frame drained', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) {
          const t0 = T.silence, frozen = { blink: 0, breath: false, mouth: 0.55 };
          const cc0 = Object.assign({}, c);
          STAGE.call(c, (cc, r) => { STAGE.fit(cc, r, { x: 1100, y: 500, zoom: 1.5 }); cc.set('street', { t: t0 }); cc.fig('asker', Object.assign({ x: 1100, y: 975, s: 1, hold: 'phone_ear', expr: 'sweet' }, YC.CALL_L, frozen)); },
            (cc, r) => { STAGE.fit(cc, r, { x: 935, y: 520, zoom: 1.4 }); cc.set('home', { tod: 'night', t: t0 }); cc.setFront('home', { tod: 'night' }); YC.hero(cc, Object.assign({ x: 935, y: 1008, s: 1.02, hold: 'phone_ear', expr: 'neutral', blink: 0, breath: false }, YC.CALL_R)); },
            { k: 1, badge: false });
          YC.drain(c, seg(c.t, T.silence, T.silence + 0.25));
        } },
      { at: T.now, name: 'the theatre: the curtains open under the four-stage meter ("Now the show begins")', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; const th = YC.theatre(c, { open: ease.inOutSine(seg(t, T.show - 0.1, T.end - 0.2)), lit: 0, meterK: YC.k(t, T.now + 0.2, 0.4) });
          c.setFront('theatre', {}); th.meter();
        } },
    ],
  });
})();
