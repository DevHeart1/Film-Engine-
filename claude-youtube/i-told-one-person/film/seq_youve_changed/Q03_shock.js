/* Q03 · STAGE 1: SHOCK ("Stage 1" to "Stage two")
   The theatre: the meter lights 1: SHOCK; on the stage the asker, phone to his ear, jaw dropped, in a spotlight. The split call:
   "Are you okay?"; "Did someone hack your phone?": the asker peers into his own phone while a hacker skull wobbles over the hero's.
   Closer panels: the hero's calm "No." with a small head shake; the asker squints, suspicious ("This does not sound like you").
   "It is me. You just haven't seen this feature.": New You, calm, phone at his ear, a NEW FEATURE pop-up beside him: a calm face
   and a "No" toggle that switches on. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('stage 1'));
  const { seg, ease } = FILM;
  const T = {
    stage: W('stage 1'), shock: W('shock'), okay: W('are you okay'), okayEnd: Wend('okay'), hack: W('did someone hack'), phoneEnd: Wend('phone'), no: W('no'),
    sound: W('this does not sound'), likeEnd: Wend('you', { after: FILM.W('this does not sound') }), itIs: W('it is me'), feature: W('feature'), featureEnd: Wend('feature'),
    end: FILM.W('stage two'),
  };
  const STREET = (cc, r, zoom, y) => { STAGE.fit(cc, r, { x: 1100, y: y || 540, zoom: zoom || 1.25 }); cc.set('street', { t: cc.t }); };   // framed away from the tree (no crown behind his head)
  const HOME = (cc, r, zoom, y) => { STAGE.fit(cc, r, { x: 935, y: y || 540, zoom: zoom || 1.3 }); cc.set('home', { tod: 'day', t: cc.t }); };

  FILM.seq({
    id: 'Q03', title: 'Stage 1: shock', chapter: 'Stage 1: shock', from: T.stage,
    sound(S) {
      S.bed('music', T.stage, T.end, { mood: 'comedy bed, a stab of surprise on SHOCK' });
      S.cue('meter_lamp', T.shock, { x: 520 }); S.cue('gasp', T.shock + 0.2, { x: 960 });
      S.cue('call_connect', T.okay - 0.1, { x: 960 });
      S.cue('skull_glitch', T.hack + 0.4, { x: 1500 }); S.cue('phone_tap', T.hack + 0.2, { x: 520 });
      S.cue('feature_popup', T.itIs + 0.3, { x: 1320 }); S.cue('toggle_on', T.feature + 0.1, { x: 1400 });
    },
    shots: [
      { at: T.stage, name: 'theatre: the meter lights 1: SHOCK; the asker on the stage, phone to his ear, jaw dropped, in a spotlight', in: 'cut', push: { from: 1.0, to: 1.08, x: 960, y: 560 },
        draw(c) {
          const t = c.t; const th = YC.theatre(c, { open: 1, lit: seg(t, T.shock - 0.05, T.shock + 0.2) });
          const a = c.anchor('theatre', 'stage', [960, 760, 0.72]);
          c.fig('asker', { x: a.x, y: a.y, s: a.s, face: 1, hold: 'phone_ear', expr: t > T.shock ? 'surprised' : 'sweet', mouth: t > T.shock ? 0.9 : 0, turn: 0.1, look: [0, -0.1], dy: t > T.shock ? -10 * Math.exp(-(t - T.shock) * 6) : 0 });
          c.setFront('theatre', {}); th.meter();
        } },
      { at: T.okay, name: 'split call: "Are you okay?": the asker shocked; New You calm', in: { type: 'wipe', dir: 'right' },
        draw(c) {
          const t = c.t;
          STAGE.call(c, (cc, r) => { STREET(cc, r); cc.fig('asker', Object.assign({ x: 1100, y: 975, s: 1, hold: 'phone_ear', expr: 'surprised', talk: [T.okay, T.okayEnd] }, YC.CALL_L)); },
            (cc, r) => { HOME(cc, r); cc.setFront('home', { tod: 'day' }); YC.hero(cc, Object.assign({ x: 935, y: 1008, s: 1, hold: 'phone_ear', expr: 'neutral' }, YC.CALL_R)); },
            { k: seg(t, T.okay, T.okay + 0.45) });
        } },
      { at: T.hack, name: '"Did someone hack your phone?": the asker peers into his own phone; a hacker skull wobbles over the hero\'s', in: 'cut',
        draw(c) {
          const t = c.t;
          STAGE.call(c, (cc, r) => { STREET(cc, r, 1.4, 500); cc.fig('asker', { x: 1100, y: 975, s: 1, face: 1, hold: 'phone_front', expr: 'confused', talk: [T.hack, T.phoneEnd], nod: 0.3, look: [0.4, 0.8], dy: 0 }); },
            (cc, r) => { HOME(cc, r, 1.4, 480); cc.setFront('home', { tod: 'day' }); const h = YC.hero(cc, Object.assign({ x: 935, y: 1008, s: 1, hold: 'phone_ear', expr: 'neutral', blinks: [T.hack + 1.0] }, YC.CALL_R));
              const p = h.A.handR; GFX.at(cc.g, p[0] + 140, p[1] - 160, FILM.pop(t, T.hack + 0.4, 0.3), g => YC.skull(g, 0, 0, 0.85, t)); },
            { k: 1 });
        } },
      { at: T.no, name: 'closer: the hero\'s calm "No." with a small head shake; the asker squints, suspicious', in: 'cut',
        draw(c) {
          const t = c.t, shake = t < T.sound ? 0.35 * Math.sin((t - T.no) * 16) * Math.exp(-(t - T.no) * 2) : 0;
          STAGE.call(c, (cc, r) => { STREET(cc, r, 1.9, 420); cc.fig('asker', { x: 1100, y: 975, s: 1, face: -1, hold: 'phone_ear', expr: t > T.sound ? 'stern' : 'surprised', talk: [T.sound, T.likeEnd], turn: -0.5, look: [-1, 0], faceOver: t > T.sound ? { eyes: { lid: 0.5, lidTilt: -0.1, pupil: 1 } } : null }); },
            (cc, r) => { HOME(cc, r, 1.9, 420); YC.hero(cc, { x: 935, y: 1008, s: 1, face: 1, hold: 'phone_ear', expr: 'neutral', turn: -0.5 + shake, look: [-1, 0], talk: [T.no, T.no + 0.5] }); },
            { k: 1, badge: false });
        } },
      { at: T.itIs, name: '"You just haven\'t seen this feature": New You, calm; a NEW FEATURE pop-up beside him, the "No" toggle switching on', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.08, x: 900, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', { tod: 'day', t });
          YC.hero(c, { x: 620, y: 990, s: 1.05, face: 1, hold: 'phone_ear', expr: 'neutral', faceOver: { mouth: { k: 'smile', w: 0.24, c: 0.08 } }, turn: 0.3, look: [0.5, 0], talk: [T.itIs, T.featureEnd], blinks: [T.itIs + 0.4, T.featureEnd + 0.5] });
          c.setFront('home', { tod: 'day' });
          YC.card(c, 'featurePopup', { x: 1330, y: 400, scale: 0.95, toggle: seg(t, T.feature, T.feature + 0.3), k: YC.k(t, T.itIs + 0.25, 0.4) });
        } },
    ],
  });
})();
