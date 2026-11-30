/* Q10 · THREE STEPS ("Now, how do you do it" to "So, one boundary")
   A tiny cartoon war (two flags, a helmet, cannon smoke) puffed away on "war". Three step cards. One: start kind: the hero, warm,
   his hand on his heart. Two: say the line: calm, a bubble with "I can't do that." Three: stop talking: he zips his mouth and strains.
   A long apology scroll unrolls off the frame, then crumples. Every extra bubble flips into an INVITATION card while the asker pulls up
   a chair to negotiate. A volume meter rises, then falls on "quieter". The asker jabs the dark YES button on the hero's chest harder
   and harder. The phone floods with calls, guilt and voice notes. The hero calm, sipping tea, the phone buzzing face-down; LOADING
   OLD YOU stuck. A ladder of nos: YOUR MOTHER and YOUR BOSS crossed out, the bottom rung lit; the stranger offers a free sample and
   the hero politely declines. */
(function () {
  'use strict';
  const S0 = FILM.W('now', { after: FILM.W('restart') });
  const { W, Wend } = FILM.from(S0);
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    start: S0, how: W('how do you'), war: W('war'), warEnd: Wend('war'), steps: W('three steps'), kind: W('start kind'), love: W('i would love'), helpEnd: Wend('help'),
    two: W('two', { after: FILM.W('help') }), line: W('say the line'), cant: W("i can't do that"), stop: W('stop talking'), hard: W('this is the hard'), noEssay: W('no essay'), apology: W('apology'), apologyEnd: Wend('apology'),
    every: W('every extra'), sentence: W('sentence'), invitation: W('invitation'), negotiate: W('negotiate'),
    warning: W('and a warning'), louder: W('louder'), quieter: W('quieter'), when: W('when something'), people: W('people try'), harder: W('harder'),
    more: W('more calls'), calls: W('calls'), guilt: W('guilt', { after: FILM.W('more calls') }), voice: W('voice'), proof: W('that is not proof'), system: W('the old system'), load: W('load'),
    small: W('start small'), mother: W('mother'), boss: W('boss'), smallest: W('the smallest'), safest: W('safest'), week: W('week'), end: FILM.W('so one boundary'),
  };
  T.one = W('one', { after: T.steps }); T.thatEnd = Wend('that', { after: T.cant }); T.three = W('three', { after: T.cant });
  const ROOM = { tod: 'day' };
  const STEP = (c, n, title, icon, x, y, sc, k) => YC.card(c, 'stepCard', { x, y, scale: sc, n, title, icon, k });

  FILM.seq({
    id: 'Q10', title: 'Three steps', chapter: 'Three steps', from: T.start,
    sound(S) {
      S.bed('music_soft', T.start, T.end, { mood: 'gentle, steady guitar and kalimba; practical and kind' });
      S.cue('tiny_cannon', T.how + 0.3, { x: 700 }); S.cue('poof', T.warEnd, { x: 960 });
      S.cue('card_slide', T.steps, { x: 500 }); S.cue('card_slide', T.steps + 0.2, { x: 960 }); S.cue('card_slide', T.steps + 0.4, { x: 1420 });
      S.cue('heart_pat', T.kind + 0.2, { x: 700 }); S.cue('bubble_pop', T.cant, { x: 1200 }); S.cue('zip', T.stop + 0.2, { x: 700 }); S.cue('strain_hum', T.hard, { x: 700 });
      S.cue('scroll_unroll', T.noEssay + 0.1, { x: 960 }); S.cue('paper_crumple', T.apologyEnd + 0.1, { x: 960 });
      [0, 1, 2].forEach(i => S.cue('card_flip', T.every + 0.9 + i * 0.6, { x: 760 + i * 220 })); S.cue('chair_drag', T.invitation, { x: 1600 }); S.cue('chair_creak', T.negotiate, { x: 1400 });
      S.cue('volume_rise', T.warning + 0.2, { x: 960 }); S.cue('volume_drop', T.quieter, { x: 960 });
      [0, 1, 2, 3, 4, 5].forEach(i => S.cue('button_jab', T.people + i * (0.42 - i * 0.04), { x: 900 }));
      S.cue('phone_buzz', T.calls, { x: 960 }); S.cue('message_in', T.guilt, { x: 960 }); S.cue('voice_note', T.voice, { x: 960 });
      S.cue('tea_sip', T.proof + 0.5, { x: 935 }); S.cue('phone_buzz', T.proof + 0.2, { x: 1180 }); S.cue('loading_loop', T.system, { x: 960 });
      S.cue('chalk_cross', T.mother, { x: 960 }); S.cue('chalk_cross', T.boss, { x: 960 }); S.cue('soft_ding', T.smallest, { x: 960 }); S.cue('polite_no', T.safest + 0.5, { x: 700 });
    },
    shots: [
      { at: T.start, name: 'a tiny cartoon war (two flags, a helmet, cannon smoke) puffed away on "war"', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06 },
        draw(c) { const t = c.t; YC.ground(c, 'sand'); STAGE.shadow(c, 960, 700, 520); YC.tinyWar(c.g, 960, 690, 1.25, t, seg(t, T.warEnd - 0.05, T.warEnd + 0.6)); } },
      { at: T.steps, name: 'three step cards slide in', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'cream'); [['START KIND', 'heart'], ['SAY THE LINE', 'line'], ['STOP TALKING', 'zip']].forEach(([title, icon], i) => STEP(c, i + 1, null, icon, 450 + i * 510, 560 + FILM.slide(t, T.steps + i * 0.18, 700, 0.5), 0.86, 1)); } },
      { at: T.one, name: 'one: start kind: the hero, warm, his hand on his heart ("I would love to help")', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.08, x: 760, y: 460 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          c.setFront('home', ROOM);
          YC.hero(c, { x: 720, y: 1008, s: 1.05, face: 1, pose: 'hand_chest', fling: 0, expr: 'sweet', turn: 0.3, look: [0.5, 0], talk: [T.love, T.helpEnd], blinks: [T.kind + 0.4] });
          STEP(c, 1, 'START KIND', 'heart', 1440, 470, 0.72, YC.k(t, T.one, 0.4));
        } },
      { at: T.two, name: 'two: say the line: calm, a bubble with "I can\'t do that."', in: 'cut', push: { from: 1.0, to: 1.08, x: 900, y: 460 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          const f = YC.hero(c, { x: 560, y: 990, s: 1.05, face: 1, pose: t > T.cant - 0.1 ? 'polite_no' : 'stand', expr: 'neutral', turn: 0.3, look: [0.5, 0], talk: [T.cant, T.thatEnd], blinks: [T.two + 0.4] });
          c.setFront('home', ROOM); STEP(c, 2, 'SAY THE LINE', 'line', 1500, 640, 0.66, YC.k(t, T.two, 0.4));
          YC.say(c, f, "I can't do that.", T.cant - 0.05, null, { at: [1180, 230], w: 640, h: 190, size: 64 });
        } },
      { at: T.three, name: 'three: stop talking: he zips his mouth and strains ("the hard one")', in: 'cut', push: { from: 1.0, to: 1.1, x: 760, y: 420 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          c.setFront('home', ROOM);
          YC.hero(c, { x: 720, y: 1008, s: 1.05, face: 1, pose: 'zip_mouth', phase: seg(t, T.stop, T.stop + 0.7), expr: 'zipped', turn: 0.15, look: [0.3, -0.1], tremble: t > T.hard ? 2.5 : 0, blinks: [T.three + 0.4] });
          STEP(c, 3, 'STOP TALKING', 'zip', 1440, 470, 0.72, YC.k(t, T.three, 0.4));
          if (t > T.hard) { const k = 0.5 + 0.5 * Math.sin(t * 9); GFX.sweat(c.g, 840, 330 + 20 * k, 1.2); }
        } },
      { at: T.noEssay, name: 'a long apology scroll unrolls off the frame, then crumples', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.04 },
        draw(c) { const t = c.t; YC.ground(c, 'cream'); YC.card(c, 'apologyScroll', { x: 960, y: 520, scale: 1.0, title: 'MY APOLOGY', unroll: seg(t, T.noEssay + 0.1, T.apology), crumple: seg(t, T.apologyEnd, T.apologyEnd + 0.5), k: 1 }); } },
      { at: T.every, name: 'each extra bubble flips into an INVITATION card; the asker pulls up a chair to negotiate', in: 'cut', push: { from: 1.0, to: 1.05, x: 1000, y: 520 },
        draw(c) {
          const t = c.t; c.set('home', ROOM);
          YC.hero(c, { x: 330, y: 990, s: 0.95, face: 1, pose: 'explain', expr: 'worried', turn: 0.45, look: [1, -0.2], talk: [T.every, Wend('negotiate')], blinks: [T.every + 1.0] });
          const ck = ease.outCubic(seg(t, T.invitation - 0.3, T.invitation + 0.4)), sit = t > T.negotiate - 0.1, cx = lerp(2160, 1640, ck);
          YC.chair(c.g, cx + 30, 990, 0.95, -1);
          c.fig('asker', sit ? { x: 1640, y: 990, seatAt: { x: 1620, y: 770 }, s: 0.95, face: -1, pose: 'sit', view: 'side', expr: 'smug', turn: 0.45, look: [1, 0] } : { x: cx + 140, y: 990, s: 0.95, face: -1, pose: 'walk', walk: ck * 3, expr: 'smug', turn: 0.4 });
          c.setFront('home', ROOM);
          // each extra sentence: a bubble in the space between them that flips into an INVITATION card, landing on the pile
          ['But...', 'And also...', "I'm so sorry..."].forEach((txt, i) => { const t0 = T.every + 0.3 + i * 0.6, tf = t0 + 0.45, sx0 = 640, sy0 = 170, x1 = 1000 + (i - 1) * 46, y1 = 470 + (i - 1) * 24, rot = (i - 1) * 0.07;
            const st = FILM.pop(t, t0, 0.28); if (!st.on) return; const k = seg(t, tf, tf + 0.35), m = ease.inOutCubic(k), sx = Math.max(0.03, Math.abs(Math.cos(k * Math.PI)));
            const x = lerp(sx0, x1, m), y = lerp(sy0, y1, m) - Math.sin(m * Math.PI) * 80;
            GFX.at(c.g, x, y, { sx: st.sx * sx, sy: st.sy, a: st.a, rot: rot * m }, g => { if (k < 0.5) { GFX.bubble(g, 0, 0, 400, 160, { tail: [-250, 170] }); YC.lines(g, txt, 0, 0, 360, 56); } else YC.raw(g, 'invitation', { x: 0, y: 0, scale: 0.5, k: 1, prop: false }, t); }); });
        } },
      { at: T.warning, name: 'a volume meter rises, then falls on "quieter"', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'peach'); const lv = ease.inOutSine(seg(t, T.warning + 0.2, T.louder + 0.6)) - 0.75 * ease.inOutSine(seg(t, T.quieter - 0.1, T.quieter + 0.7)); YC.card(c, 'volumeMeter', { x: 960, y: 560, scale: 1.1, level: lv + 0.04 * Math.sin(t * 20) * (lv > 0.5 ? 1 : 0), k: YC.k(t, T.warning, 0.4) }); } },
      { at: T.when, name: 'the asker jabs the dark YES button on the hero\'s chest harder and harder; the hero stays calm', in: 'cut', push: { from: 1.0, to: 1.08, x: 960, y: 480 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 500, zoom: 1.3 }); c.set('home', ROOM);
          const jabs = [0, 1, 2, 3, 4, 5].map(i => T.people + i * (0.42 - i * 0.04)); let press = 0; for (const tj of jabs) { const u = (t - tj) / 0.16; if (u >= 0 && u < 1) press = Math.sin(u * Math.PI); }
          const lastJab = jabs.filter(x => t >= x).pop(); if (lastJab != null && t - lastJab < 0.2) c.impact(lastJab, 0.2, 3 + 2 * jabs.indexOf(lastJab));
          c.setFront('home', ROOM);
          const h = YC.hero(c, { x: 820, y: 1008, s: 1, face: 1, expr: 'neutral', faceOver: { mouth: { k: 'smile', w: 0.2, c: 0.06 } }, turn: 0.4, look: [1, 0.1], blinks: [T.when + 0.6, T.harder + 0.4] });
          const hd = ART.head('hero', h), bx = hd.x + 10, by = hd.y + hd.r * 2.75;
          YC.yesButton(c.g, bx, by, 0.86, 0, press, t);
          c.fig('asker', { x: 1110, y: 1008, s: 1, face: -1, pose: 'point', expr: t > T.people ? 'angry' : 'sweet', turn: 0.3, look: [1, 0.3], dx: -26 * press, override: { armR: { ik: [150 + 34 * press, -80], bend: 1, ul: 1, fl: 1, hand: 'point', flip: -1 } } });
        } },
      { at: T.more, name: 'the phone floods: calls, guilt, voice notes', in: 'cut',
        draw(c) { const t = c.t; YC.phone(c, 'flood', { scale: 1, y: YC.phoneY(c), time: '9:41', n: YC.count(t, [T.calls - 0.1, T.guilt - 0.1, T.voice - 0.1]) + seg(t, T.voice, T.proof) * 3, buzz: 0.6,
          items: [{ icon: 'call', title: 'Dayo', body: '5 missed calls', count: 5 }, { icon: 'msg', title: 'Auntie', body: 'After everything I did...' }, { icon: 'voice', title: 'Uncle', body: 'Voice note (7:01)' }, { icon: 'call', title: 'Mum', body: 'Missed call' }, { icon: 'voice', title: 'Auntie', body: 'Voice note (4:32)' }, { icon: 'msg', title: 'Dayo', body: 'Hello??' }] }); } },
      { at: T.proof, name: 'the hero calm, sipping tea, the phone buzzing face-down on the table', in: { type: 'wipe', dir: 'right' }, push: { from: 1.04, to: 1.1, x: 1000, y: 560 },
        draw(c) {
          const t = c.t; const so = Object.assign({ t }, ROOM);
          YC.sofa(c, so, { seat_at: 'sofaL', hold: 'sip', expr: 'serene', look: [0, 0], blinks: [] });
          const sp = { x: 1150, y: 722 }; c.g.save(); c.g.translate(sp.x + 4 * Math.sin(t * 60), sp.y); c.g.rotate(-0.08); GFX.rr(c.g, -54, -12, 108, 22, 8); GFX.inked(c.g, '#3D3F48', 4); c.g.restore(); c.prop('buzz', { x: sp.x, y: sp.y - 4, s: 1, rx: 70, t });   // face-down on the cushion beside him
        } },
      { at: T.system, name: 'LOADING OLD YOU, stuck', in: 'cut', push: { from: 1.0, to: 1.05 },
        draw(c) { const t = c.t; YC.ground(c, 'sky'); YC.card(c, 'loading', { x: 960, y: 560, scale: 1.05, label: 'OLD YOU', sub: 'still loading... 2%', stuck: true, k: YC.k(t, T.system - 0.05, 0.4) }); } },
      { at: T.small, name: 'a ladder of nos: YOUR MOTHER and YOUR BOSS crossed out, the bottom rung lit', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.05 },
        draw(c) {
          const t = c.t; YC.ground(c, 'mint');
          const rungs = [{ label: 'A FREE SAMPLE', who: 'stranger' }, { label: "A FRIEND'S FAVOUR", who: 'friend' }, { label: 'YOUR BOSS', who: 'boss', cross: seg(t, T.boss, T.boss + 0.35) }, { label: 'YOUR MOTHER', who: ART.resolve('mum') || 'fb_mum', cross: seg(t, T.mother, T.mother + 0.35) }];
          YC.card(c, 'noLadder', { x: 960, y: 550, scale: 1.0, rungs, hl: t > T.smallest ? 0 : null, k: YC.k(t, T.small, 0.4) });
          // the faces beside their rungs (Mum, the Seven Days boss) when the stand-in ladder has no portrait slots
          if (!YC.SK('noLadder')) [['mum', 3], ['boss', 2]].forEach(([who, i]) => { const y = 550 + (820 / 2 - 80 - i * (700 / 4)) - 30; GFX.portrait(c, who, 960 + 430, y, 62, { expr: 'stern', bg: '#FFF1DC' }); });
        } },
      { at: T.safest, name: 'the bottom rung: the stranger offers a free sample; the hero smiles and politely declines', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.set('street', { t });
          YC.hero(c, { x: 700, y: 975, s: 1, face: 1, pose: t > T.safest + 0.4 ? 'polite_no' : 'stand', phase: t > T.safest + 0.4 ? (t - T.safest) * 0.8 : null, expr: 'polite', turn: 0.5, look: [1, 0], blinks: [T.safest + 1.2] });
          c.fig('stranger', { x: 1220, y: 975, s: 1, face: -1, hold: 'cup_out', expr: t > T.week ? 'happy' : 'sweet', turn: 0.5, look: [1, 0] });
        } },
    ],
  });
})();
