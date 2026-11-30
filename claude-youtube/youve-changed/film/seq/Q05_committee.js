/* Q05 · STAGE 3: THE COMMITTEE ("Stage three" to "And now, stage four")
   The theatre: the meter lights 3: COMMITTEE; on the stage Mum, the uncle and the auntie, arms folded. The family group chat: TOPIC:
   YOU, messages flying in. The dining table: the committee seated, arms folded, the hero on a single chair at the end facing them
   ("We are just worried about you"). "everyone is a counselor": all three put on glasses and pick up clipboards. Mum leans in ("You've
   been different lately"). "Yes, lately, I sleep.": the hero asleep in bed, peaceful, the phone face-down, a soft z. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('stage three'));
  const { seg, ease, lerp } = FILM;
  const T = {
    stage: W('stage three'), committee: W('committee'), group: W('the group chat'), topic: W('topic'), you: W('you', { after: FILM.W('topic') }),
    we: W('we are just'), worriedEnd: Wend('you', { after: FILM.W('worried') }), suddenly: W('suddenly'), counselor: W('counselor'),
    been: W("you've been"), lately: W('lately'), latelyEnd: Wend('lately'), yes: W('yes'), lately2: Wend('lately', 2), sleep: W('sleep'), end: W('and now'),
  };
  T.i = W('i', { after: T.yes }) - 0.02;
  const DIN = { view: 'dining', tod: 'day' };
  const TRIO = [['uncle', 'seat1'], ['mum', 'seat2'], ['auntie', 'seat3']];
  // the committee at the table (behind it), the hero at the end on a single chair facing them; o.gear: when each picks up glasses and a clipboard
  function table(c, o) {
    const t = c.t; c.set('home', DIN);
    const hs = c.anchor('home', 'seatL', [368, 710, 0.95]);
    YC.hero(c, { x: hs.x, seatAt: { x: hs.x, y: hs.y }, s: hs.s || 0.95, face: 1, pose: 'sit', view: 'side', expr: o.heroExpr || 'neutral', turn: 0.4, look: [1, -0.15], blinks: o.heroBlinks, talk: o.heroTalk });
    const out = TRIO.map(([who, seat], i) => { const a = c.anchor('home', seat, [640 + i * 320, 691, 0.92]); const gear = o.gear && t > o.gear[i];
      const lean = who === 'mum' && o.lean ? o.lean : 0;
      return YC.fig(c, who, { x: a.x - 40 * lean, seatAt: { x: a.x - 40 * lean, y: a.y }, s: a.s || 0.92, face: -1, pose: 'sit', view: 'front', arms: gear ? null : 'folded', hold: gear ? 'glasses_clipboard' : null,
        expr: o.expr || 'stern', turn: 0.45, look: [1, 0.05], talk: who === 'mum' ? o.mumTalk : null, rot: lean * -0.12, nod: o.nods ? FILM.nod(t, o.nods.map(x => x + i * 0.08)) * 0.5 : 0 }); });
    c.setFront('home', DIN); return out;
  }

  FILM.seq({
    id: 'Q05', title: 'Stage 3: the committee', chapter: 'Stage 3: the committee', from: T.stage,
    sound(S) {
      S.bed('music', T.stage, T.yes, { mood: 'comedy bed, a pompous low brass for the committee' });
      S.cue('meter_lamp', T.committee, { x: 1180 });
      S.cue('message_in', T.group + 0.3, { x: 960 }); S.cue('message_in', T.topic, { x: 960 }); S.cue('message_in', T.you + 0.1, { x: 960 }); S.cue('message_in', T.you + 0.5, { x: 960 });
      S.cue('chair_creak', T.we, { x: 368 }); S.cue('throat_clear', T.we - 0.15, { x: 960 });
      S.cue('glasses_on', T.counselor - 0.6, { x: 640 }); S.cue('glasses_on', T.counselor - 0.45, { x: 960 }); S.cue('glasses_on', T.counselor - 0.3, { x: 1280 }); S.cue('clipboard', T.counselor, { x: 960 });
      S.cue('lean_creak', T.been, { x: 960 });
      S.bed('music_soft', T.i, T.end, { mood: 'a lullaby-soft pause' }); S.cue('snore_soft', T.sleep + 0.3, { x: 640 });
    },
    shots: [
      { at: T.stage, name: 'theatre: the meter lights 3: COMMITTEE; Mum, the uncle and the auntie on the stage, arms folded', in: 'cut', push: { from: 1.0, to: 1.08, x: 960, y: 560 },
        draw(c) {
          const t = c.t; const th = YC.theatre(c, { open: 1, lit: 2 + seg(t, T.committee - 0.05, T.committee + 0.2) }); const a = c.anchor('theatre', 'stage', [960, 760, 0.72]);
          [['uncle', 720], ['mum', 960], ['auntie', 1200]].forEach(([who, x], i) => c.fig(who, { x, y: a.y, s: a.s, face: x < 960 ? 1 : -1, pose: 'arms_folded', expr: 'stern', turn: 0.15, look: [0.1, 0], nod: FILM.nod(t, [T.committee + 0.2 + i * 0.1]) * 0.4 }));
          c.setFront('theatre', {}); th.meter();
        } },
      { at: T.group, name: 'the family group chat: TOPIC: YOU; messages flying in', in: 'cut',
        draw(c) {
          const t = c.t, m = (text, t0, who) => ({ from: who || 'them', who: who || 'them', text, k: YC.k(t, t0, 0.35) });
          const grp = YC.phoneHas('topic');
          YC.phone(c, 'chat', { scale: 1, y: YC.phoneY(c), group: 'Family', contact: 'Family', status: 'Mum, Uncle, Auntie', avatarColor: '#E2A33B', time: '9:12', topic: t > T.topic ? 'Topic: you' : null,
            messages: grp ? [m('Have you heard?', T.group + 0.3, 'Mum'), m('He said NO.', T.topic, 'Uncle'), m('To who??', T.you + 0.1, 'Auntie'), m('Meeting. Sunday.', T.you + 0.5, 'Mum')]
              : [m('MUM: Have you heard?', T.group + 0.3), m('UNCLE: He said NO.', T.topic), m('AUNTIE: To who??', T.you + 0.1), m('MUM: Meeting. Sunday.', T.you + 0.5)] });
          if (!grp) STAGE.tag(c, 960, 300, 'TOPIC: YOU', { t0: T.topic, size: 56, fill: '#FFE38A' });
        } },
      { at: T.we, name: 'the dining table: the committee seated, arms folded; the hero on a single chair facing them ("We are just worried")', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 900, y: 560 },
        draw(c) { table(c, { mumTalk: [T.we, T.worriedEnd], nods: [T.worriedEnd - 0.2], heroBlinks: [T.we + 0.5] }); } },
      { at: T.suddenly, name: '"everyone is a counselor": all three put on glasses and pick up clipboards', in: 'cut', push: { from: 1.04, to: 1.1, x: 1000, y: 520 },
        draw(c) { c.camera({ x: 1000, y: 540, zoom: 1.15 }); table(c, { gear: [T.counselor - 0.6, T.counselor - 0.45, T.counselor - 0.3], expr: 'stern', heroExpr: 'neutral' }); } },
      { at: T.been, name: 'Mum leans in: "You\'ve been different lately."', in: 'cut', push: { from: 1.0, to: 1.06, x: 760, y: 460 },
        draw(c) { const t = c.t; c.camera({ x: 760, y: 500, zoom: 1.45 }); table(c, { gear: [0, 0, 0], lean: ease.inOutCubic(seg(t, T.been, T.been + 0.5)), mumTalk: [T.been, T.latelyEnd], heroTalk: [T.yes, T.lately2], heroExpr: t > T.yes ? 'happy' : 'neutral' }); } },
      { at: T.i, name: '"I sleep.": asleep in bed, peaceful, the phone face-down, a soft z', in: { type: 'wipe', dir: 'right', color: '#7B7AA6' }, push: { from: 1.0, to: 1.1, x: 760, y: 560 },
        draw(c) {
          const t = c.t; c.camera({ x: 800, y: 560, zoom: 1.25 }); const f = YC.bed(c, { tod: 'night', clock: '10:30', lamp: false, phone: 'down', t }, { fig: { expr: 'asleep' } });
          if (!ART.hasSet('bedroom')) { const n = c.anchor('bedroom', 'phone', [380, 704]); c.g.save(); c.g.translate(n.x, n.y); c.g.rotate(-0.06); GFX.rr(c.g, -60, -14, 120, 24, 8); GFX.inked(c.g, '#3D3F48', 4); c.g.restore(); }
          const hd = ART.head('hero', f); YC.zzz(c, hd.x + 40, hd.y - hd.r - 20, 1.1);
        } },
    ],
  });
})();
