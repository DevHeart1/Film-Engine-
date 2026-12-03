/* Q11 · ONE BOUNDARY ("So, one boundary" to "See you in the next one")
   One line drawn on the floor in front of the hero. A curtain call: the cameos in a row on the stage, each mouthing "you've changed".
   The phone flips to silent. On the sofa he leans back, eyes closed, a contented sigh ("say finally"). A comment bubble with a sample
   comment writing itself in. Comment cards falling into a jar ("I am collecting them"). A wave. */
(function () {
  'use strict';
  const S0 = FILM.W('so one boundary');
  const { W, Wend } = FILM.from(S0);
  const { seg, ease, lerp } = FILM;
  const T = {
    start: S0, boundary: W('boundary'), everyone: W('everyone says'), says: W('says'), yc: W("you've changed"), ycEnd: Wend('changed'), andYou: W('and you'), phone: W('phone'), silent: W('silent'),
    say: W('say finally'), finally2: W('finally', 2), now: W('now tell'), funniest: W('funniest'), heard: W('heard'), drop: W('drop it'), collecting: W('collecting'), see: W('see you'), end: FILM.Wend('next one') + 0.3,
  };
  const ROOM = { tod: 'day' };

  FILM.seq({
    id: 'Q11', title: 'One boundary', chapter: 'One boundary', from: T.start,
    sound(S) {
      S.bed('music_closing', T.start, T.end, { mood: 'the closing theme: warm, resolved; its last chord lands on the end screen' });
      S.cue('chalk_line', T.start + 0.05, { x: 960 }); S.cue('curtain_call', T.says - 0.2, { x: 960 }); S.cue('switch_silent', T.silent + 0.05, { x: 960 });
      S.cue('sofa_settle', T.say, { x: 935 }); S.cue('content_sigh', T.finally2 + 0.2, { x: 935 });
      S.cue('typing', T.now + 0.6, { x: 960, n: 18 }); S.cue('heart_pop', T.heard + 0.2, { x: 1300 });
      S.cue('card_drop', T.drop + 0.3, { x: 1200 }); S.cue('card_drop', T.drop + 0.9, { x: 1200 }); S.cue('card_drop', T.collecting, { x: 1200 }); S.cue('jar_clink', T.collecting + 0.4, { x: 1200 });
      S.cue('wave_whoosh', T.see, { x: 960 });
    },
    shots: [
      { at: T.start, name: 'one line drawn on the floor in front of the hero', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 700 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 650, zoom: 1.1 }); c.set('home', ROOM); c.setFront('home', ROOM);
          YC.card(c, 'boundaryLine', { x0: 480, x1: 1440, y: 1030, draw: seg(t, T.start + 0.05, T.boundary + 0.1), k: 1 });
          YC.hero(c, { x: 960, y: 972, s: 0.96, face: 1, pose: 'stand', arms: 'folded', expr: 'neutral', faceOver: { mouth: { k: 'smile', w: 0.24, c: 0.09 } }, turn: 0.1 * Math.sin(t * 0.8), look: [0, 0.6 * (1 - seg(t, T.boundary + 0.4, T.boundary + 1.0))], nod: FILM.nod(t, [T.boundary + 0.5], 0.5) * 0.4, blinks: [T.start + 0.6] });
        } },
      { at: T.says - 0.2, name: 'a curtain call: the cameos in a row on the stage, each mouthing "you\'ve changed" from behind the same chalk line', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 500 },
        draw(c) {
          const t = c.t; YC.theatre(c, { open: 1 }); const a = c.anchor('theatre', 'stage', [960, 760, 0.72]);
          [['asker', 470], ['guilt', 715], ['mum', 960], ['uncle', 1205], ['sulker', 1450]].forEach(([who, x], i) => c.fig(who, { x, y: a.y, s: a.s, face: x < 960 ? 1 : -1, pose: who === 'guilt' ? 'hand_chest' : 'stand', fling: 0.4, expr: 'stern', turn: 0.15, look: [0.2, 0], talk: [T.says + i * 0.05, T.ycEnd + i * 0.06] }));
          YC.card(c, 'boundaryLine', { x0: 330, x1: 1590, y: a.y + 46, draw: 1, k: 1 });   // the same chalk line along the front of the stage
          c.setFront('theatre', {});
        } },
      { at: T.andYou, name: 'the phone flips to silent', in: 'cut',
        draw(c) { const t = c.t; YC.phone(c, 'silent', { scale: 1, y: YC.phoneY(c), time: '9:41', k: seg(t, T.silent - 0.05, T.silent + 0.5), label: 'Silent' }); } },
      { at: T.say, name: '"say finally": on the sofa he leans back, eyes closed, a contented sigh', in: { type: 'wipe', dir: 'left' }, push: { from: 1.04, to: 1.12, x: 935, y: 520 },
        draw(c) {
          const t = c.t, k = ease.inOutSine(seg(t, T.say, T.finally2 + 0.6)); const so = Object.assign({ t }, ROOM);
          YC.sofa(c, so, { seat_at: 'sofaL', expr: t > T.finally2 ? 'serene' : 'neutral', talk: [T.say, Wend('finally', 2)], override: { lean: -0.06 - 0.06 * k }, dy: 4 * k, look: [0, -0.2] });
          c.g.save(); c.g.translate(1150, 722); c.g.rotate(-0.08); GFX.rr(c.g, -54, -12, 108, 22, 8); GFX.inked(c.g, '#3D3F48', 4); c.g.restore();   // the phone face-down on the cushion beside him
        } },
      { at: T.now, name: 'a comment bubble with a sample comment writing itself in', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'lilac'); GFX.at(c.g, 960, 540, FILM.pop(t, T.now, 0.35), g => GFX.comment(g, 0, 0, 1300, 560, { k: seg(t, T.now + 0.5, T.heard), t, heart: seg(t, T.heard + 0.2, T.heard + 0.7), lines: ['Said no to lending my car once.', 'So you\'re rich now?'] })); } },
      { at: T.drop, name: 'comment cards falling into a jar ("I am collecting them")', in: 'cut', push: { from: 1.0, to: 1.06, x: 1000, y: 560 },
        draw(c) {
          const t = c.t; YC.ground(c, 'peach');
          const drops = [T.drop + 0.2, T.drop + 0.8, T.collecting - 0.1, T.collecting + 0.5]; const n = 3 + YC.count(t, drops.map(x => x + 0.45));
          YC.card(c, 'commentJar', { x: 1200, y: 600, scale: 1.0, n, label: 'COLLECTED', k: 1 });
          drops.forEach((t0, i) => { const u = seg(t, t0, t0 + 0.45, 'inQuad'); if (u <= 0 || u >= 1) return; c.g.save(); c.g.translate(1200 + (i - 1.5) * 50, lerp(-120, 640, u)); c.g.rotate((i - 1.5) * 0.4 + u * 2); GFX.rr(c.g, -110, -48, 220, 96, 18); GFX.inked(c.g, ['#FFFFFF', '#FFF4C2', '#FFE3E8', '#DFF0FF'][i], 5); c.g.fillStyle = '#C9D3DC'; c.g.fillRect(-80, -16, 130, 14); c.g.fillRect(-80, 10, 90, 12); c.g.restore(); });
          YC.hero(c, { x: 480, y: 1060, s: 0.95, face: 1, expr: 'happy', turn: 0.45, look: [1, -0.2], blinks: [T.drop + 0.6], shadow: false });
        } },
      { at: T.see, name: 'a wave: "See you in the next one."', in: { type: 'wipe', dir: 'right' }, push: { from: 1.02, to: 1.08, x: 960, y: 480 },
        draw(c) { const t = c.t; c.set('home', ROOM); c.setFront('home', ROOM); YC.hero(c, { x: 960, y: 1010, s: 1.04, face: 1, pose: 'wave', phase: t * 1.4, expr: 'happy', turn: 0.05, look: [0, 0], blinks: [T.see + 0.4] }); } },
    ],
  });
})();
