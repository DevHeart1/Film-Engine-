/* Q07 · WHAT IT MEANS ("So what does" to "Two weeks later")
   A TRANSLATE card: YOU'VE CHANGED -> ?. Three flip bubbles from a cameo's words to what they mean, each flipping on "means": the
   asker on the street, the uncle in the family room, the guilt aunty at the dining table. "One fair note. Not everyone is a villain."
   (softer): the confused cousin scratching her head, question marks bobbing. The rules board changing, a MEMO envelope stuck in the
   hero's OUTBOX. "They get a kind explanation": the hero explains gently, an open hand; she nods. "Everyone else gets a kind no":
   on the street, smiling, he shakes his head at a little queue. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('so what does'));
  const { seg, ease, lerp } = FILM;
  const T = {
    start: W('so what does'), translate: W('translate'),
    yc1: W("you've changed", { after: FILM.W('translate') }), yc1End: Wend('changed', { after: FILM.W('translate') }), means1: W('means'), me1: Wend('me'),
    think: W('you think'), nowEnd: Wend('now', { after: FILM.W('you think') }), means2: W('means', 2), yes2: Wend('yes'),
    notLike: W('this is not like'), likeYouEnd: Wend('you', { after: FILM.W('this is not like') }), means3: W('means', 3), goodEnd: Wend('me', { after: FILM.W('good for') }),
    fair: W('one fair'), villain: W('villain'), some: W('some people'), confused: W('confused'), rules: W('rules'), changed: W('changed', { after: FILM.W('because you') }), memo: W('memo'),
    they: W('they get'), explanation: W('explanation'), everyone: W('everyone else'), no: W('no', { after: FILM.W('everyone else') }), end: FILM.W('two weeks'),
  };
  T.rulesShot = W('because', { after: T.confused }) + 0.6;
  const BUB = { size: 64, toFill: '#FFE3E8', toColor: '#C0364A' };
  // one translation: the cameo at the left facing right, the bubble at the right with its tail on the mouth, flipping at tf
  function flipShot(c, who, set, so, a, b, talk, tf, o) {
    o = o || {}; const t = c.t; c.set(set, so);
    const f = c.fig(who, Object.assign({ x: o.x || 420, y: o.y || 990, s: 1.05, face: 1, expr: t > tf ? 'smug' : 'stern', turn: 0.35, look: [1, -0.05], talk, blinks: [tf + 0.4] }, o.fig || {}));
    if (o.front) c.setFront(set, so);
    const m = f.A.mouth, bx = o.bx || 1230, by = o.by || 400, w = o.w || 1060, h = o.h || 380;
    const st = FILM.pop(t, talk[0] - 0.05, 0.3); GFX.at(c.g, bx, by, st, g => YC.flip(c, 0, 0, w, h, a, b, tf, Object.assign({ tailTo: [m[0] + 60 - bx, m[1] - by] }, BUB)));
    return f;
  }

  FILM.seq({
    id: 'Q07', title: 'What it means', chapter: 'What "you\'ve changed" means', from: T.start,
    sound(S) {
      S.bed('music', T.start, T.fair, { mood: 'comedy bed, a curious, plucky colour for the translations' });
      S.cue('card_slide', T.start + 0.1, { x: 960 }); S.cue('translate_beep', T.translate + 0.2, { x: 960 });
      [T.means1, T.means2, T.means3].forEach((t, i) => S.cue('bubble_flip', t, { x: 1230 }));
      S.bed('music_soft', T.fair, T.end, { mood: 'softer and steadier: guitar and kalimba' });
      S.cue('head_scratch', T.villain + 0.3, { x: 960 }); S.cue('chalk_strike', T.changed, { x: 600 }); S.cue('chalk_write', T.rules + 0.1, { x: 600 }); S.cue('envelope_wobble', T.memo, { x: 1420 });
      S.cue('nod_hmm', T.explanation + 0.5, { x: 1150 }); S.cue('soft_no', T.no, { x: 760 });
    },
    shots: [
      { at: T.start, name: 'a TRANSLATE card: YOU\'VE CHANGED -> ?', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06 },
        draw(c) { const t = c.t; YC.ground(c, 'sky'); YC.card(c, 'translateCard', { x: 960, y: 560, scale: 1.12, from: "YOU'VE CHANGED", to: null, k: YC.k(t, T.start, 0.45) }); } },
      { at: T.yc1, name: 'the asker: "You\'ve changed" flips on "means" to "you used to be easier for me"', in: 'cut', push: { from: 1.0, to: 1.05, x: 900, y: 520 },
        draw(c) { flipShot(c, 'asker', 'street', { t: c.t }, "YOU'VE CHANGED", 'YOU USED TO BE EASIER FOR ME', [T.yc1, T.yc1End], T.means1, { y: 975, x: 790, bx: 1360, w: 900 }); } },
      { at: T.think, name: 'the uncle: "You think you\'re better than us now" flips to "you used to say yes"', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.05, x: 900, y: 520 },
        draw(c) { flipShot(c, 'uncle', 'home', { tod: 'day', t: c.t }, "YOU THINK YOU'RE BETTER THAN US NOW", 'YOU USED TO SAY YES', [T.think, T.nowEnd], T.means2, { front: true, h: 420 }); } },
      { at: T.notLike, name: 'the guilt aunty: "This is not like you" flips to "not like the version of you that was good for me"', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 900, y: 520 },
        draw(c) { flipShot(c, 'guilt', 'home', { view: 'dining', tod: 'day', t: c.t }, 'THIS IS NOT LIKE YOU', 'NOT LIKE THE VERSION OF YOU THAT WAS GOOD FOR ME', [T.notLike, T.likeYouEnd], T.means3, { h: 440, by: 380, fig: { x: 400 } }); } },
      { at: T.fair, name: '"Not everyone is a villain": the cousin, confused not hostile, scratching her head; question marks bob', in: { type: 'wipe', dir: 'left', color: '#9DCFC6' }, push: { from: 1.0, to: 1.12, x: 1120, y: 480 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'evening', t });
          c.setFront('home', { tod: 'evening' });
          const f = c.fig('adjuster2', { x: 1140, y: 1008, s: 1.02, face: -1, pose: 'head_scratch', phase: t * 0.8, expr: 'surprised', faceOver: { mouth: { k: 'wavy', w: 0.12 }, brows: { lift: 0.1, tilt: 0.1, arch: 0.3 } }, turn: 0.1, look: [0.2, -0.5], blinks: [T.fair + 0.8, T.some + 0.9] });
          const hd = ART.head(null, f); [[-1, T.villain], [1, T.some + 0.3], [-1, T.confused]].forEach(([sd, t0], i) => GFX.at(c.g, hd.x + sd * (hd.r + 90 + i * 30), hd.y - hd.r - 40 - 14 * Math.sin(t * 3 + i), FILM.pop(t, t0, 0.3), g => GFX.text(g, '?', 0, 0, { size: 110 - i * 10, weight: 900, color: '#3A8594', stroke: 10, strokeColor: '#FFFFFF' })));
        } },
      { at: T.rulesShot, name: 'the rules board changes (ALWAYS YES struck, SOMETIMES NO); a MEMO envelope stuck in the hero\'s OUTBOX', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) {
          const t = c.t; YC.ground(c, 'mint');
          const mk = ease.inOutCubic(seg(t, T.memo - 0.6, T.memo - 0.1)); STAGE.rulesBoard(c, lerp(960, 520, mk), 540, lerp(0.9, 0.74, mk), { title: 'THE RULES', rules: [{ text: 'ALWAYS YES', k: 1, strike: seg(t, T.changed, T.changed + 0.35) }, { text: 'SOMETIMES NO', k: YC.k(t, T.rules, 0.4) }], k: 1 });
          YC.card(c, 'memo', { x: 1400, y: 600, scale: 0.6, stuck: t > T.memo, k: YC.k(t, T.memo - 0.35, 0.4) });
        } },
      { at: T.they, name: '"They get a kind explanation": the hero explains gently, an open hand; the cousin nods', in: { type: 'wipe', dir: 'right', color: '#9DCFC6' }, push: { from: 1.0, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'evening', t });
          c.fig('adjuster2', { x: 1260, y: 990, s: 1, face: -1, expr: t > T.explanation + 0.3 ? 'happy' : 'surprised', faceOver: t > T.explanation + 0.3 ? null : { mouth: { k: 'wavy', w: 0.12 } }, turn: 0.55, look: [1, 0], nod: FILM.nod(t, [T.explanation + 0.4, T.explanation + 0.8]) * 0.6 });
          c.setFront('home', { tod: 'evening' });
          YC.hero(c, { x: 700, y: 1008, s: 1, face: 1, pose: 'explain', expr: 'happy', turn: 0.55, look: [1, 0], nod: 0.1 * Math.sin(t * 3), blinks: [T.they + 0.6] });
        } },
      { at: T.everyone, name: '"Everyone else gets a kind no": on the street, smiling, he shakes his head at a little queue', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.set('street', { t }); const shake = t > T.no - 0.3 ? 0.4 * Math.sin((t - T.no + 0.3) * 14) * Math.exp(-(t - T.no) * 1.5) : 0;
          YC.hero(c, { x: 720, y: 975, s: 1, face: 1, pose: t > T.no - 0.3 ? 'polite_no' : 'stand', expr: t > T.no - 0.3 ? 'polite' : 'happy', turn: 0.5 + shake, look: [1, 0], blinks: [T.everyone + 0.5] });
          [['asker', 1180], ['guilt', 1450], ['sulker', 1720]].forEach(([who, x], i) => c.fig(who, { x, y: 975, s: 0.92, face: -1, hold: who === 'asker' ? 'box' : null, expr: t > T.no + 0.2 ? 'surprised' : 'sweet', turn: 0.5, look: [1, 0] }));
        } },
    ],
  });
})();
