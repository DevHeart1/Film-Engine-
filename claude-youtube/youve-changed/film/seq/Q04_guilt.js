/* Q04 · STAGE 2: GUILT ("Stage two" to "Stage three")
   The theatre: the meter lights 2: GUILT; the guilt aunty sweeps on into the spotlight. Close: hand on her chest, dramatic ("After
   everything I did for you"); on "chai, everything" she sways, about to faint. The hero, deadpan, phone at his ear ("abeg, which
   everything"). A memory search over his head: the bar types, a loading bar, one result: a little car photo stamped 2016 ("one
   lift"). He shrinks a little anyway ("you still feel guilty"). The courtroom: an empty EVIDENCE tray beside a VIBES meter in the red. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('stage two'));
  const { seg, ease, lerp } = FILM;
  const T = {
    stage: W('stage two'), guilt: W('guilt'), after: W('after everything'), forYou: Wend('you', { after: FILM.W('after everything') }), chai: W('chai'), every2: Wend('everything', 2),
    abeg: W('abeg'), every3: Wend('everything', 3), search: W('you search'), memory: W('memory'), there: W('there is one'), one: W('one', { after: FILM.W('there is') }), lift: W('lift'), y2016: W('2016'),
    still: W('you still'), guilty: W('guilty'), because: W('because guilt'), vibes: W('vibes'), evidence: W('evidence'),
    end: FILM.W('stage three'),
  };
  const ROOM = { tod: 'day' };

  FILM.seq({
    id: 'Q04', title: 'Stage 2: guilt', chapter: 'Stage 2: guilt', from: T.stage,
    sound(S) {
      S.bed('music', T.stage, T.end, { mood: 'comedy bed with a mock-tragic violin for the aunty' });
      S.cue('meter_lamp', T.guilt, { x: 860 }); S.cue('spotlight_on', T.stage + 0.5, { x: 1100 }); S.cue('footsteps_heels', T.stage + 0.2, { x: 1300, n: 4, gap: 0.3 });
      S.cue('dramatic_sting', T.after + 0.1, { x: 960 }); S.cue('swoon_wobble', T.chai, { x: 960 });
      S.cue('deadpan_blink', T.abeg + 0.3, { x: 900 });
      S.cue('typing', T.search + 0.1, { x: 1150, n: 14 }); S.cue('loading', T.memory + 0.6, { x: 1150 }); S.cue('result_ding', T.one, { x: 1150 }); S.cue('stamp', T.y2016, { x: 1000 });
      S.cue('shrink', T.guilty, { x: 960 }); S.cue('meter_rise', T.vibes - 0.2, { x: 620 }); S.cue('buzzer', T.vibes + 0.4, { x: 620 }); S.cue('empty_clunk', T.evidence, { x: 1480 });
    },
    shots: [
      { at: T.stage, name: 'theatre: the meter lights 2: GUILT; the guilt aunty sweeps into the spotlight', in: 'cut', push: { from: 1.0, to: 1.08, x: 1000, y: 560 },
        draw(c) {
          const t = c.t, w = FILM.walk(t, T.stage + 0.1, T.guilt + 0.3, 1420, 1000, { s: 0.72, stride: 130 });
          const th = YC.theatre(c, { open: 1, lit: 1 + seg(t, T.guilt - 0.05, T.guilt + 0.2) }); const a = c.anchor('theatre', 'stage', [960, 760, 0.72]);
          c.fig('guilt', { x: w.x, y: a.y, s: a.s, face: -1, pose: w.moving ? 'walk' : 'hand_chest', walk: w.walk, expr: w.moving ? 'stern' : 'wounded', turn: 0.2 });
          c.setFront('theatre', {}); th.meter();
        } },
      { at: T.after, name: 'close: hand on her chest, dramatic: "After everything I did for you"; on "chai, everything" she sways, about to faint', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 420 },
        draw(c) {
          const t = c.t; const a = c.anchor('theatre', 'stage', [960, 760, 0.72]); c.camera({ x: 1000, y: a.y - 350, zoom: 1.55 }); YC.theatre(c, { open: 1 });
          const sw = seg(t, T.chai, T.chai + 0.6), sway = t > T.chai ? 0.07 * Math.sin((t - T.chai) * 4) : 0;
          c.fig('guilt', { x: 1000, y: a.y, s: a.s, face: -1, pose: t > T.chai ? 'swoon' : 'hand_chest', phase: 0.55 * sw, rot: sway, expr: t > T.chai ? 'faint' : 'wounded', talk: [[T.after, T.forYou], [T.chai, T.every2]], turn: 0.15, look: [0.2, -0.3] });
        } },
      { at: T.abeg, name: 'the hero, deadpan, phone at his ear: "abeg, which everything"', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.08, x: 960, y: 400 },
        draw(c) {
          const t = c.t; c.camera({ x: 935, y: 430, zoom: 1.9 }); c.set('home', ROOM);
          YC.hero(c, { x: 935, y: 990, s: 1, face: 1, hold: 'phone_ear', expr: 'deadpan', turn: 0, look: [0, 0], talk: [T.abeg, T.every3], blinks: [T.abeg + 1.1] });
        } },
      { at: T.search, name: 'a memory search over his head: it types, loads, finds one result: a little car photo stamped 2016', in: 'cut', push: { from: 1.0, to: 1.06, x: 900, y: 540 },
        draw(c) {
          const t = c.t; c.camera({ x: 900, y: 560, zoom: 1.2 }); c.set('home', ROOM);
          const h = YC.hero(c, { x: 480, y: 1120, s: 1.05, face: 1, expr: 'confused', turn: 0.35, look: [0.8, -0.9], blinks: [T.search + 1.6], shadow: false });
          const hd = ART.head('hero', h); [[0.3, 16], [0.55, 22], [0.78, 28]].forEach(([u, r], i) => { const x = lerp(hd.x + 90, 900, u), y = lerp(hd.y - 140, 420, u); if (t > T.search + 0.1 * i) { c.g.beginPath(); c.g.arc(x, y, r, 0, Math.PI * 2); GFX.inked(c.g, '#FFFFFF', 4); } });
          // the card's own timeline: typing, loading, the clean photo on "one lift", and its single 2016 stamp slamming on the word "2016"
          const kt = t < T.memory + 0.5 ? 0.35 * seg(t, T.search + 0.15, T.memory + 0.5) : t < T.one - 0.1 ? 0.35 + 0.3 * seg(t, T.memory + 0.5, T.one - 0.1) : t < T.y2016 - 0.05 ? 0.65 + 0.149 * seg(t, T.one - 0.1, T.one + 0.3) : 0.8 + 0.2 * seg(t, T.y2016 - 0.05, T.y2016 + 0.25);
          YC.card(c, 'memorySearch', { x: 1250, y: 470, scale: 0.72, query: 'everything she did for me', kitT: kt, typed: seg(t, T.search + 0.15, T.memory + 0.5), loading: seg(t, T.memory + 0.5, T.one - 0.1), result: seg(t, T.one - 0.1, T.one + 0.2), resultText: 'ONE LIFT', year: '2016', k: YC.k(t, T.search, 0.4) });
          if (!YC.SK('memorySearch') && t > T.y2016) STAGE.stamp(c, 1060, 600, T.y2016, '2016', { size: 70, rot: -0.18 });
        } },
      { at: T.still, name: 'he shrinks a little anyway ("you still feel guilty")', in: 'cut', push: { from: 1.04, to: 1.1, x: 935, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', ROOM); const k = ease.inOutCubic(seg(t, T.guilty - 0.1, T.guilty + 0.6));
          c.setFront('home', ROOM);
          YC.hero(c, { x: 935, y: 1008, s: lerp(1.0, 0.78, k), face: 1, expr: 'guilty', pose: 'slouch', turn: 0.2, look: [0.3, 0.7], blinks: [T.still + 0.3] });
        } },
      { at: T.because, name: 'the courtroom: an empty EVIDENCE tray beside a VIBES meter rising into the red', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 1100, y: 500 },
        draw(c) {
          const t = c.t; c.set('courtroom', { t });
          // the kit's vibes card carries its own empty EVIDENCE tray; the stand-in meter gets the tray beside it
          const kitVibes = !!YC.SK('vibesMeter'); c.setFront('courtroom', kitVibes ? {} : { evidence: { k: YC.k(t, T.evidence - 0.25, 0.4), x: 1480, y: 470 } });
          YC.card(c, 'vibesMeter', { x: kitVibes ? 960 : 600, y: kitVibes ? 540 : 520, scale: kitVibes ? 0.8 : 0.95, level: seg(t, T.because + 0.15, T.because + 0.5), count: '0', k: YC.k(t, T.because - 0.1, 0.3) });
        } },
    ],
  });
})();
