/* Q06 · STAGE 4: THE VERDICT ("And now, stage four" to "So what does")
   The theatre: the meter lights 4: VERDICT, flashing red, the stage washed red. The courtroom: the guilt aunty as judge raises the
   gavel and brings it down on "changed"; the hero calm in the dock. A scroll unrolls from her hand: THE VERDICT, CHARGED WITH: SAYING
   NO. "But notice something": the frame freezes and drains, the camera pulls back. Flashbacks in a memory frame: Old You handing over
   money, Old You at a kiosk counter in someone else's apron, Old You in bed at 2:00, phone at his ear. "Only when you said no": back
   to New You in the dock; "You did not change": close, calm. "The ATM went offline": the cash machine, no face, its screen flips from
   CASH to OUT OF SERVICE; the family queue in front of it groans and slumps. */
(function () {
  'use strict';
  const S0 = FILM.W('and now', { after: FILM.W('stage three') });
  const { W, Wend } = FILM.from(S0);
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    start: S0, four: W('four'), verdict: W('the verdict'), yc: W("you've changed"), changedEnd: Wend('changed'), set: W('set like'), judge: W('judge'), sentence: W('sentence'),
    but: W('but notice'), nobody: W('nobody'), lending: W('lending'), money: W('money'), covering: W('covering'), shifts: W('shifts'), answering: W('answering'), two: W('two in the'), morning: W('morning'),
    only: W('only when'), saidNo: W('no', { after: FILM.W('only when') }), didNot: W('you did not'), change: W('change', { after: FILM.W('you did not') }), atm: W('the atm'), offline: W('offline'), offEnd: Wend('offline'),
    end: FILM.W('so what does'),
  };
  const COURT = { tod: 'day' };
  const strike = W('changed', { after: T.yc }) + 0.06;   // on "changed" itself
  // the courtroom with the judge behind the bench and the hero in the dock; o.ft freezes the figures at that time
  function court(c, o) {
    o = o || {}; const t = o.ft || c.t; c.set('courtroom', { t });
    const j = c.anchor('courtroom', 'judge', [960, 905, 1]), d = c.anchor('courtroom', 'accused', [395, 985, 1]);
    // the gavel rests half down with a little bob, lifts high on "You've" (the anticipation), and comes down on "changed"
    const ph = t < T.yc - 0.05 ? 0.45 + 0.06 * Math.sin(t * 3) : t < strike - 0.1 ? 0.45 * (1 - ease.outCubic(seg(t, T.yc - 0.05, T.yc + 0.25))) : ease.inCubic(seg(t, strike - 0.1, strike));
    const frz = o.ft ? { blink: 0, breath: false } : {};
    const judge = c.fig('guilt', Object.assign({ x: j.x + 110, y: j.y, s: j.s || 1, face: -1, pose: o.scroll ? 'stand' : 'gavel', phase: ph, expr: 'stern', turn: 0.4, look: [1, 0.1], talk: o.talk }, frz));
    const hero = YC.hero(c, Object.assign({ x: d.x, y: d.y, s: d.s || 1, face: 1, expr: o.heroExpr || 'neutral', turn: 0.4, look: [1, -0.2], blinks: o.heroBlinks, nod: o.heroNod || 0 }, frz));
    c.setFront('courtroom', COURT);
    YC.dockBase(c);
    return { judge, hero, j };
  }
  // a flashback inside the memory frame (sepia veil, cream border): fn draws the scene in world space
  function memory(c, fn) { YC.ground(c, 'cream'); GFX.memory(c.g, 110, 70, 1700, 940, () => fn(), { puffs: false }); }

  FILM.seq({
    id: 'Q06', title: 'Stage 4: the verdict', chapter: 'Stage 4: the verdict', from: T.start,
    sound(S) {
      S.bed('music', T.start, T.but, { mood: 'mock-courtroom drama: timpani, a solemn brass line' });
      S.cue('meter_lamp', T.four, { x: 1480 }); S.cue('alarm', T.four + 0.2, { x: 1480 });
      S.cue('gavel', strike, { x: 1000 }); S.cue('scroll_unroll', T.set + 0.2, { x: 1300 });
      S.silence(T.but, T.nobody - 0.1); S.cue('freeze_whoosh', T.but, { x: 960 });
      S.bed('music_memory', T.nobody, T.only, { mood: 'a soft, wistful flashback colour' });
      S.cue('cash_hand', T.money, { x: 1000 }); S.cue('till_beep', T.shifts, { x: 1150 }); S.cue('phone_buzz', T.answering, { x: 400 }); S.cue('clock_tick', T.two, { x: 1060 });
      S.cue('whoosh', T.only - 0.05, { x: 960 }); S.bed('music', T.only, T.end, { mood: 'comedy bed returns, lighter' });
      S.cue('atm_beep', T.atm, { x: 1470 }); S.cue('atm_offline', T.offline + 0.05, { x: 1470 }); S.cue('crowd_groan', T.offEnd, { x: 650 });
    },
    shots: [
      { at: T.start, name: 'theatre: the meter lights 4: VERDICT, flashing red; the stage washed red', in: 'cut', push: { from: 1.0, to: 1.1, x: 960, y: 420 },
        draw(c) {
          const t = c.t; YC.theatre(c, { open: 1 }); c.setFront('theatre', {});
          const red = t > T.four ? 0.18 + 0.12 * Math.sin((t - T.four) * 12) : 0; if (red > 0) { c.g.save(); c.g.fillStyle = `rgba(220,40,40,${red})`; c.g.fillRect(-20, -20, 1960, 1120); c.g.restore(); }
          YC.card(c, 'stageMeter', { x: 960, y: 420, scale: 1.0, lit: 3 + seg(t, T.four - 0.05, T.four + 0.2), flash: t > T.four ? 1 : 0 });
        } },
      { at: T.verdict, name: 'the courtroom: the guilt aunty as judge raises the gavel and brings it down on "changed"; the hero calm in the dock', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 900, y: 520 },
        draw(c) { const t = c.t; if (t > strike) c.impact(strike, 0.32, 14); c.camera({ x: 900, y: 620, zoom: 1.25 }); court(c, { talk: [T.yc, T.changedEnd], heroBlinks: [T.verdict + 0.4, strike + 0.2] }); } },
      { at: T.set, name: 'closer: a scroll unrolls from her hand: THE VERDICT, CHARGED WITH: SAYING NO', in: 'cut', push: { from: 1.0, to: 1.05, x: 1100, y: 480 },
        draw(c) {
          const t = c.t; c.camera({ x: 1240, y: 500, zoom: 1.4 }); const r = court(c, { scroll: true, talk: [T.judge, Wend('sentence')] });
          YC.scroll(c.g, 1430, 330, 0.85, seg(t, T.set + 0.1, T.sentence + 0.3), [{ text: 'THE VERDICT', size: 60, color: '#B03A48' }, { text: 'CHARGED WITH:', size: 50 }, { text: 'SAYING NO', size: 72, color: '#1c1c1c' }, { text: '(once, politely)', size: 48 }]);
        } },
      { at: T.but, name: '"But notice something": the frame freezes and drains; the camera pulls back', in: 'cut',
        draw(c) {
          const t = c.t, k = ease.inOutCubic(seg(t, T.but + 0.1, T.nobody - 0.1));
          c.camera({ x: lerp(1240, 960, k), y: lerp(500, 540, k), zoom: lerp(1.4, 1.0, k) });
          const r = court(c, { scroll: true, ft: T.but });
          YC.scroll(c.g, 1430, 330, 0.85, 1, [{ text: 'THE VERDICT', size: 60, color: '#B03A48' }, { text: 'CHARGED WITH:', size: 50 }, { text: 'SAYING NO', size: 72, color: '#1c1c1c' }, { text: '(once, politely)', size: 48 }]);
          YC.drain(c, seg(t, T.but, T.but + 0.3));
        } },
      { at: T.nobody, name: 'flashback: Old You hands over money to the asker', in: { type: 'iris', x: 960, y: 540 }, push: { from: 1.0, to: 1.05 },
        draw(c) {
          const t = c.t; memory(c, () => { c.set('street', { t });
            YC.fig(c, 'hero', Object.assign({}, YC.OLD, { x: 760, y: 975, s: 0.95, face: 1, hold: t > T.lending ? 'money_out' : null, turn: 0.5, look: [1, 0], glow: 0 }));
            c.fig('asker', { x: 1240, y: 975, s: 0.95, face: -1, pose: 'stand', expr: t > T.money ? 'happy' : 'sweet', turn: 0.5, look: [1, 0.1] }); });
        } },
      { at: T.covering, name: 'flashback: Old You at a kiosk counter in someone else\'s apron', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) {
          const t = c.t; memory(c, () => { c.set('shop', { t }); const a = c.anchor('shop', 'seller', [1150, 940, 0.95]);
            YC.fig(c, 'hero', Object.assign({}, YC.OLD, { x: a.x, y: 948, s: 0.68, face: -1, outfit: 'apron', apronName: 'TUNDE', hold: null, glow: 0, turn: 0.3, look: [0.6, 0] }));
            c.setFront('shop', {}); });
        } },
      { at: T.answering, name: 'flashback: Old You in bed at 2:00, bleary, phone at his ear', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { memory(c, () => { YC.bed(c, { tod: 'night', clock: '2:00', lamp: true, phone: false, t: c.t }, { sit: true, old: true, fig: { hold: 'phone_ear', glow: 0.7, expr: 'tired_closed', turn: 0.2, look: [0.3, 0] } }); }); } },
      { at: T.only, name: '"Only when you said no": back to New You in the dock, calm', in: { type: 'iris', x: 400, y: 600 }, push: { from: 1.0, to: 1.08, x: 520, y: 520 },
        draw(c) { const t = c.t; c.camera({ x: 640, y: 560, zoom: 1.3 }); court(c, { scroll: true, heroExpr: 'neutral', heroBlinks: [T.saidNo + 0.3] }); } },
      { at: T.didNot, name: '"You did not change": close on the hero, calm, a small nod', in: 'cut', push: { from: 1.0, to: 1.08, x: 400, y: 420 },
        draw(c) { const t = c.t; c.camera({ x: 420, y: 470, zoom: 2.0 }); court(c, { scroll: true, heroExpr: 'neutral', heroNod: FILM.nod(t, [T.change + 0.1]) * 0.5, heroBlinks: [T.didNot + 0.9] }); } },
      { at: T.atm, name: 'the ATM: no face, its screen flips from CASH to OUT OF SERVICE; the family queue groans and slumps', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 1000, y: 560 },
        draw(c) {
          const t = c.t, off = seg(t, T.offline - 0.12, T.offline + 0.12), slump = ease.outCubic(seg(t, T.offline + 0.2, T.offline + 0.65));
          c.set('atm', { t, from: 'cash', screen: 'out', flip: off, cash: t < T.offline ? 0.6 + 0.2 * Math.sin(t * 5) : 0 });
          [['mum', 'queue1'], ['uncle', 'queue2'], ['auntie', 'queue3'], ['asker', 'queue4'], ['sulker', 'queue5']].forEach(([who, q], i) => {
            const a = c.anchor('atm', q, [1080 - i * 210, 990, 1]);
            c.fig(who, { x: a.x, y: a.y, s: 0.9, face: 1, pose: slump > 0.3 ? 'slouch' : 'stand', expr: slump > 0.2 ? 'sad' : 'happy', faceOver: slump > 0.2 ? { tears: 0 } : null, turn: 0.3, look: [1, -0.2], dy: 18 * slump, nod: 0.4 * slump });
          });
          c.setFront('atm', {});
        } },
    ],
  });
})();
