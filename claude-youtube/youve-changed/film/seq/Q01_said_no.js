/* Q01 · YOU SAID NO (0 to "First, meet the old you")
   The family room. The asker holds out a box; New You raises a polite palm with a small smile ("You said no once, politely").
   Wide: the cameos pop in around him one by one (the asker, the guilt aunty, Mum, the uncle), each with a typing bubble; on
   "You've changed." every bubble flips to it at once and he blinks. "Stay with me for five minutes": he drops onto the sofa, a 5:00
   timer pops. "stop being everybody's yes": a lit YES button on his chest flickers and goes dark. "What you've changed really
   means": a dictionary card, the definition under a COMING UP sticker. "three steps": three step tiles. "stage four. Stage four
   gets everyone.": the four-stage meter, the 4 flashing red, the cameos in a row nodding. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(0);
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    said: W('said'), no: W('no'), politely: W('politely'), and: W('and now'), everyone: W('everyone'), saying: W('saying'), same: W('same'), two: W('two'), words: W('words'),
    yc: W("you've changed"), changed: W('changed'), stay: W('stay'), five: W('five'), willSee: W('you will see'), stop: W('stop'), yes: W('yes'), yesEnd: Wend('yes'),
    what: W("what you've changed"), means: W('means'), three: W('three'), steps: W('steps'), keep: W('keep'), sane: W('sane'),
    stage4: W('and stage four'), four: W('four'), stage4b: W('stage four', 2), gets: W('gets'), everyone2: W('everyone', 2), end: FILM.W('first'),
  };
  const CAMEOS = [   // who, x, face, popping on
    ['asker', 300, 1, T.everyone], ['guilt', 640, 1, T.saying], ['mum', 1290, -1, T.same], ['sulker', 1630, -1, T.two],
  ];

  FILM.seq({
    id: 'Q01', title: 'You said no', chapter: 'You said no', from: 0,
    sound(S) {
      S.bed('music', 0, T.end, { mood: 'warm, playful comedy bed; light percussion, plucked strings' });
      S.cue('hand_up', T.no + 0.05, { x: 900 });
      CAMEOS.forEach(([, x, , t0]) => S.cue('pop', t0, { x }));
      S.cue('bubble_flip', T.yc, { x: 960 }); S.cue('blink', T.changed + 0.3, { x: 960 });
      S.cue('sofa_flop', T.stay + 0.1, { x: 935 }); S.cue('timer_tick', T.five, { x: 1420 });
      S.cue('power_down', T.stop + 0.1, { x: 960 }); S.cue('switch_off', T.yesEnd, { x: 960 });
      S.cue('card_slide', T.what, { x: 960 }); S.cue('tile', T.three, { x: 520 }); S.cue('tile', T.steps, { x: 960 }); S.cue('tile', T.keep, { x: 1400 });
      S.cue('meter_up', T.stage4 + 0.1, { x: 960 }); S.cue('alarm', T.stage4b, { x: 1480 });
    },
    shots: [
      { at: 0, name: 'family room: the asker holds out a box; New You raises a polite palm, a small smile', push: { from: 1.02, to: 1.1, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day', t });
          const ask = t > T.politely - 0.2;
          c.fig('asker', { x: 1290, y: 990, s: 1, face: -1, pose: 'hold_box', expr: t > T.no + 0.3 ? 'surprised' : 'sweet', turn: 0.5, look: [1, 0.05], blinks: [1.2, 2.9] });
          YC.hero(c, { x: 720, y: 990, s: 1, face: 1, pose: t > T.no - 0.05 ? 'polite_no' : 'stand', expr: 'neutral', turn: 0.55, look: [1, 0], blinks: [0.6, 2.6], nod: t > T.politely ? 0.15 * Math.sin((t - T.politely) * 5) * (1 - seg(t, T.politely + 0.8, T.politely + 1.2)) : 0 });
          c.setFront('home', { tod: 'day' });
        } },
      { at: T.and, name: 'wide: the cameos pop in around him one by one, each with a typing bubble; "You\'ve changed." every bubble flips to it; he blinks', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 560 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day', t });
          const look = CAMEOS.filter(q => t >= q[3]).pop(); const lx = look ? look[1] : 960;
          const h = YC.hero(c, { x: 960, y: 990, s: 0.86, face: lx < 960 ? -1 : 1, expr: t > T.changed ? 'surprised' : 'neutral', turn: 0.4, look: [1, 0], blinks: [T.changed + 0.25, T.changed + 0.55], dx: 0 });
          const figs = CAMEOS.map(([who, x, face, t0], i) => {
            const st = FILM.pop(t, t0, 0.34); if (!st.on) return null;
            c.g.save(); c.g.translate(x, 990); c.g.scale(st.sx, st.sy); c.g.translate(-x, -990);
            const talking = [T.yc, Wend('changed')];
            const f = c.fig(who, { x, y: 990, s: 0.82, face, pose: who === 'mum' ? 'akimbo' : who === 'guilt' ? 'hand_chest' : 'stand', expr: t > T.yc ? (who === 'guilt' ? 'sad' : 'stern') : 'neutral', turn: 0.5, look: [1, 0.1], talk: talking });
            c.g.restore(); return [f, t0, face];
          });
          c.setFront('home', { tod: 'day' });
          figs.forEach((q, i) => { if (!q) return; const [f, t0, face] = q, x = CAMEOS[i][1], hd = ART.head(null, f);
            const st = FILM.pop(t, t0 + 0.12, 0.3); GFX.at(c.g, x + face * 30, hd.y - hd.r - 140, st, g => {
              GFX.flipBubble(g, 0, 0, 340, 170, '...', "YOU'VE CHANGED", seg(t, T.yc - 0.05 + i * 0.03, T.yc + 0.25 + i * 0.03), { size: 52, tailTo: [hd.x - (x + face * 30), hd.y - hd.r * 0.2 - (hd.y - hd.r - 140)], toFill: '#FFE3E8' }); }); });
        } },
      { at: T.stay, name: 'he drops onto the sofa: "Stay with me for five minutes"; a 5:00 timer pops', in: 'cut', push: { from: 1.08, to: 1.16, x: 1000, y: 560 },
        draw(c) {
          const t = c.t, drop = (1 - ease.outBack(seg(t, T.stay, T.stay + 0.45), 2)) * -60;
          YC.sofa(c, { tod: 'day', t }, { seat_at: 'sofaM', expr: 'happy', dy: drop, look: [0.3, -0.1], turn: 0.2, blinks: [T.stay + 1.2] });
          const left = Math.max(0, 300 - Math.max(0, t - T.five) * 1);
          YC.timerPill(c.g, 1400, 420, 1, left, seg(t, T.five - 0.05, T.five + 0.35));
        } },
      { at: T.willSee, name: 'close on his chest: a lit YES button flickers on "stop" and goes dark on "yes"', in: 'cut', push: { from: 1.0, to: 1.08, x: 960, y: 600 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 470, zoom: 1.65 }); c.set('home', { tod: 'day', t });
          const h = YC.hero(c, { x: 960, y: 990, s: 1, face: 1, expr: t > T.yesEnd + 0.2 ? 'happy' : 'neutral', turn: 0.08 * Math.sin(t * 0.8), look: t > T.stop ? [0, 0.7] : [0.2, 0], nod: t > T.stop ? 0.35 : 0, blinks: [T.willSee + 0.8, T.yesEnd + 0.4] });
          const hd = ART.head('hero', h), x = hd.x + 6, y = hd.y + hd.r * 2.75;
          const off = seg(t, T.yesEnd - 0.05, T.yesEnd + 0.1), flick = t > T.stop && t < T.yesEnd ? (Math.floor(t * 9) % 3 === 0 ? 0.7 : 0) : 0;
          GFX.button(c.g, x, y, 280, 120, 'YES', { color: '#5FAF6E', lit: (1 - off) * (1 - flick), dim: Math.max(off, flick * 0.8), size: 68, press: off });
        } },
      { at: T.what, name: 'a dictionary card: "you\'ve changed (phrase)", the definition hidden under a COMING UP sticker', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06 },
        draw(c) { const t = c.t; YC.ground(c, 'cream'); YC.dictCard(c.g, 960, 560 + FILM.slide(t, T.what, 500, 0.5), 1.1, { rot: -0.02, peel: 0.15 + 0.1 * Math.sin(t * 3) }); } },
      { at: T.three - 0.3, name: 'three step tiles pop in, one per word: a heart, a line, a zip', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'sand');
          [[T.three, 'heart', 450], [T.steps, 'line', 960], [T.keep, 'zip', 1470]].forEach(([t0, icon, x], i) => YC.card(c, 'stepCard', { x, y: 560 + 12 * Math.sin(t * 2 + i), scale: 0.86, n: i + 1, icon, k: YC.k(t, t0 - 0.05, 0.4) })); } },
      { at: T.stage4, name: 'the four-stage meter lights to 4, the 4 flashing red; the cameos in a row nod on "gets everyone"', in: 'cut', push: { from: 1.02, to: 1.1, x: 960, y: 640 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'day', veil: 0.3 });
          [['asker', 230], ['guilt', 590], ['mum', 960], ['uncle', 1330], ['sulker', 1690]].forEach(([who, x], i) => {
            c.fig(who, { x, y: 1480, s: 1.05, face: x < 960 ? 1 : -1, expr: t > T.gets ? 'smug' : 'neutral', turn: 0.3, look: [0.6, -0.5], nod: FILM.nod(t, [T.gets + i * 0.05, T.everyone2 + i * 0.05], 0.4) * 0.8, shadow: false });
          });
          YC.card(c, 'stageMeter', { x: 960, y: 230, scale: 1.08, lit: 4 * seg(t, T.stage4 + 0.05, T.four + 0.25), flash: t > T.stage4b ? 1 : 0.4, k: YC.k(t, T.stage4 - 0.1, 0.35) });
        } },
    ],
  });
})();
