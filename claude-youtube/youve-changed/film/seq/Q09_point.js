/* Q09 · YES, YOU CHANGED ("So yes, you changed" to "Now, how do you do it")
   The plain teal (one of its two moments): New You standing taller. Old You bent under a pile (a sofa, the SMALL box, bills, a phone,
   cash) on the street; on "growth looks like betrayal" the pile falls away and he stands up straight while the cameos gasp. A
   contract, THE OLD DEAL, tears in two. "Update installed. Please do not restart me.": an update window beside the hero, UPDATE
   INSTALLED, a cursor goes for the greyed RESTART button and its little lock wiggles. */
(function () {
  'use strict';
  const S0 = FILM.W('so yes');
  const { W, Wend } = FILM.from(S0);
  const { seg, ease, lerp } = FILM;
  const T = {
    start: S0, changed: W('changed'), point: W('point'), when: W('when you carry'), carry: W('carry'), growth: W('growth'), betrayal: W('betrayal'),
    anyone: W('to anyone'), deal: W('deal'), update: W('update'), installed: W('installed'), please: W('please'), restart: W('restart'), end: FILM.W('now', { after: FILM.W('restart') }),
  };
  // carrying the pile with the kit's arms and bend, the pile itself drawn here (so it can fall): the kit's carry_pile without its back prop
  const PILE_POSE = o => Object.assign(window.POV && POV.POSES.carry_pile ? POV.POSES.carry_pile(o) : POV.POSES.stand(o), { back: null });
  // the cursor arrow
  function cursor(g, x, y, press) { g.save(); g.translate(x, y); g.scale(1.6 * (1 - 0.15 * press), 1.6 * (1 - 0.15 * press)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(12, 35); g.lineTo(21, 54); g.lineTo(29, 50); g.lineTo(20, 32); g.lineTo(35, 31); g.closePath(); GFX.inked(g, '#FFFFFF', 3.5); g.restore(); }

  FILM.seq({
    id: 'Q09', title: 'Yes, you changed', chapter: 'Yes, you changed', from: T.start,
    sound(S) {
      S.bed('music_soft', T.start, T.end, { mood: 'warm and steady, a lift on "That is the point"' });
      S.cue('rise_chime', T.changed, { x: 960 }); S.cue('strain_creak', T.when + 0.2, { x: 760 }); S.cue('pile_crash', T.growth + 0.15, { x: 900 }); S.cue('crowd_gasp', T.betrayal, { x: 1450 });
      S.cue('paper_tear', T.deal, { x: 960 }); S.cue('install_chime', T.installed, { x: 1230 }); S.cue('mouse_click', T.restart + 0.05, { x: 1450 }); S.cue('lock_rattle', T.restart + 0.1, { x: 1450 });
    },
    shots: [
      { at: T.start, name: 'the plain teal: New You standing taller ("That is the point")', in: { type: 'wipe', dir: 'right', color: '#9DCFC6' }, push: { from: 1.0, to: 1.06, x: 960, y: 480 },
        draw(c) { const t = c.t, k = ease.outBack(seg(t, T.changed, T.changed + 0.6), 1.4); STAGE.plainHero(c, { expr: t > T.point ? 'happy' : 'neutral', s: 1.15 * (1 + 0.07 * k), dy: -30 * k, blinks: [T.start + 0.6, T.point + 0.5] }); } },
      { at: T.when, name: 'Old You bent under a pile: a sofa, the SMALL box, bills, a phone, cash', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 900, y: 500 },
        draw(c) {
          const t = c.t; c.set('street', { t });
          const f = YC.hero(c, { old: true, x: 900, y: 990, s: 0.74, face: 1, pose: PILE_POSE, hold: null, glow: 0, phase: t * 0.6, expr: 'tired', tremble: 1.5 });
          const hd = ART.head('hero', f); YC.pile(c.g, hd.x, hd.y - hd.r + 8, 0.74, t, 0);
        } },
      { at: T.growth, name: '"growth looks like betrayal": the pile falls away, he stands up straight; the cameos gasp', in: 'cut', push: { from: 1.0, to: 1.05, x: 960, y: 520 },
        draw(c) {
          const t = c.t, fall = seg(t, T.growth + 0.05, T.growth + 0.8), up = t > T.growth + 0.2; c.set('street', { t });
          [['asker', 640, 1], ['guilt', 1390, -1], ['mum', 1620, -1]].forEach(([who, x, f], i) => c.fig(who, { x, y: 990, s: 0.74, face: f, pose: t > T.betrayal ? 'hand_mouth' : 'stand', expr: t > T.betrayal - 0.1 ? 'surprised' : 'neutral', turn: 0.5, look: [1, -0.2] }));
          const f = YC.hero(c, up ? { x: 900, y: 990, s: 0.74 + 0.04 * ease.outBack(seg(t, T.growth + 0.2, T.growth + 0.6)), face: 1, expr: 'happy', turn: 0.1, look: [0, -0.1] } : { old: true, x: 900, y: 990, s: 0.74, face: 1, pose: PILE_POSE, hold: null, glow: 0, phase: t * 0.6 });
          const hd = ART.head('hero', f); YC.pile(c.g, 900, up ? hd.y - hd.r - 30 : hd.y - hd.r + 8, 0.74, t, fall);
          if (fall > 0.6 && fall < 1) GFX.sparkles(c.g, 900, 400, 300, t * 2, 8, '#FFE38A');
        } },
      { at: T.anyone, name: 'a contract, THE OLD DEAL, tears in two', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'rose'); YC.card(c, 'oldDeal', { x: 960, y: 560, scale: 1.05, torn: seg(t, T.deal - 0.05, T.deal + 0.5), k: YC.k(t, T.anyone, 0.4) }); } },
      { at: T.update, name: 'an update window beside the hero: UPDATE INSTALLED; a cursor goes for RESTART and its lock wiggles', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 1000, y: 500 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day', t });
          YC.hero(c, { x: 400, y: 990, s: 1, face: 1, expr: 'neutral', faceOver: { mouth: { k: 'smile', w: 0.26, c: 0.1 } }, turn: 0.5, look: [1, -0.2], blinks: [T.update + 0.6, T.restart + 0.8] });
          c.setFront('home', { tod: 'day' });
          const tryK = seg(t, T.restart, T.restart + 0.9);
          const r = YC.card(c, 'updateWindow', { x: 1210, y: 450, scale: 0.88, title: 'YOU v2.0', installed: seg(t, T.update + 0.1, T.installed + 0.4), tryRestart: tryK > 0 && tryK < 1 ? tryK : 0, k: YC.k(t, T.update - 0.05, 0.4) });
          const tx = r ? r.x + r.w * 0.5 : 1210 + 0.88 * 300, ty = r ? r.y + r.h * 0.84 : 450 + 0.88 * 190;
          const mk = ease.inOutCubic(seg(t, T.please, T.restart)); cursor(c.g, lerp(1700, tx, mk), lerp(1000, ty, mk), t > T.restart && t < T.restart + 0.15 ? 1 : 0);
        } },
    ],
  });
})();
