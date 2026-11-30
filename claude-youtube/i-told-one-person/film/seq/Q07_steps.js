/* Q07 · THREE STEPS ("So here is how to stop it" to "Six months later")
   You raise a calm palm ("stop it") and three step cards pop in. Step 1, RESULTS, NOT PLANS: a little PLAN scroll at a bus stop,
   thumbing a ride; you proudly holding a newspaper with your shop's opening on the front. Step 2, the TONIGHT TEST: the street at night,
   every window lighting up; you put the parcel in a drawer, which shuts and locks with a click ("Keep it"). Step 3, CHOOSE CAREFULLY:
   balanced scales, nothing to gain, nothing to lose; your friend's "I am a vault" too fast, the vault door swinging open by itself,
   papers flying. "This stops with you": you, a calm open hand, to a listener; close on her face: her eyes sparkle with gossip
   before her mouth moves. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(FILM.W('so here is how'));
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    so: W('so here is how'), stop: W('stop it'), three: W('three steps'), steps: W('steps'), one: W('1'), tell: W('tell results'), plans: W('plans'),
    a: W('a plan is'), gossip: W('gossip'), waiting: W('waiting'), ride: W('ride'), result: W('a result'), news: W('news'), share: W('share'),
    two: W('2'), before: W('before you speak'), ask: W('ask yourself'), would: W('would i be okay'), reached: W('reached'), everyone: W('everyone by tonight'), tonight: W('tonight'), tonightEnd: Wend('tonight'),
    if: W('if the answer'), know: W('know what'), keep: W('keep it'), keepEnd: Wend('keep it'), three2: W('3'), really: W('really must'), choose: W('choose'),
    gain: W('gain'), lose: W('lose'), careful: W('be careful'), too: W('too fast'), fast: W('fast'), fastEnd: Wend('too fast'),
    say: W('say it plainly'), plainly: W('plainly'), this: W('this stops'), stopsEnd: Wend('this stops with you'), then: W('then watch'), face: W('their face'), truth: W('truth'), mouth: W('mouth'), doesEnd: Wend('mouth does'), end: FILM.W('six months'),
  };
  T.no = W('no', { after: T.if }); T.vaultSay = W('i am a vault', { after: T.careful }); T.vaultSayEnd = Wend('vault', { after: T.careful });
  T.face2 = W('face', { after: T.face + 0.5 });
  const STEP = (c, n, title, x, y, sc, k, o) => YC.card(c, 'stepCard', Object.assign({ x, y, scale: sc, n, title, k }, o || {}));
  const TITLES = ['RESULTS, NOT PLANS', 'THE TONIGHT TEST', 'CHOOSE CAREFULLY'];

  FILM.seq({
    id: 'Q07', title: 'Three steps', chapter: 'Three steps', from: T.so,
    sound(S) {
      S.bed('music_steady', T.so, T.end, { mood: 'steadier and kind: a light guitar and kalimba bed, a soft pulse; the sly motif only for the vault' });
      S.cue('hand_up', T.stop, { x: 420 }); S.cue('tile', T.three, { x: 900 }); S.cue('tile', T.three + 0.25, { x: 1250 }); S.cue('tile', T.steps + 0.2, { x: 1600 });
      S.cue('card_slide', T.one - 0.1, { x: 1150 }); S.cue('car_pass', T.ride - 0.4, { x: 1300 }); S.cue('page_flip', T.result + 0.05, { x: 960 }); S.cue('ding', T.share, { x: 960 });
      S.cue('card_slide', T.two - 0.1, { x: 1150 }); S.cue('lights_on', T.reached, { x: 960, n: 10, spread: T.tonightEnd - T.reached });
      S.cue('drawer_open', T.if + 0.2, { x: 1250 }); S.cue('drawer_close', T.keep + 0.15, { x: 1250 }); S.cue('lock', T.keepEnd + 0.05, { x: 1250 });
      S.cue('card_slide', T.three2 - 0.1, { x: 1150 }); S.cue('scales_creak', T.choose + 0.2, { x: 960 }); S.cue('ding', T.lose + 0.2, { x: 960 });
      S.cue('vault_spin', T.too - 0.05, { x: 1200 }); S.cue('vault_open', T.fast, { x: 1200 }); S.cue('papers', T.fast + 0.1, { x: 1200 });
      S.cue('warm_chord', T.this, { x: 760 }); S.cue('sparkle', T.truth, { x: 1000 }); S.cue('gulp', T.mouth, { x: 1000 });
    },
    shots: [
      { at: T.so, name: 'you raise a calm palm ("stop it"); three step cards pop in', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 960, y: 540 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'day', veil: 0.35 });
          TOLD.you(c, { x: 400, y: 1010, s: 0.95, face: 1, pose: t > T.stop - 0.1 ? 'no' : 'stand', expr: 'neutral', turn: 0.2, look: [0.4, 0], blinks: [T.steps + 0.4] });
          [T.three, T.three + 0.25, T.steps + 0.2].forEach((t0, i) => STEP(c, i + 1, '', 960 + i * 330, 530 + 10 * Math.sin(t * 2 + i), 0.5, YC.k(t, t0 - 0.05, 0.4)));
        } },
      { at: T.one, name: 'step 1: RESULTS, NOT PLANS', in: 'cut', push: { from: 1.0, to: 1.05, x: 1100, y: 540 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'day', veil: 0.35 });
          TOLD.you(c, { x: 420, y: 1010, s: 0.95, face: 1, pose: 'explain', expr: 'happy', turn: 0.35, look: [1, -0.1], blinks: [T.tell + 0.6] });
          STEP(c, 1, TITLES[0], 1200, 540, 0.95, YC.k(t, T.one - 0.05, 0.4), { lit: 1 });
        } },
      { at: T.a, name: '"A plan is gossip waiting for a ride": a little PLAN scroll at a bus stop, thumbing a ride', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.08, x: 900, y: 600 },
        draw(c) {
          const t = c.t; c.set('street', { t });
          TOLD.card(c, 'busStop', { x: 620, y: 975, scale: 0.95, label: 'BUS STOP' });
          TOLD.planScroll(c.g, 900, 975, 1.25, { t, face: 1 });
          // a car whooshes past on "ride" without stopping
          const u = seg(t, T.ride - 0.5, T.ride + 0.5); if (u > 0 && u < 1) { const x = lerp(-500, 2400, u); TOLD.card(c, 'van', { x, y: 1060, scale: 0.6, face: 1, spin: t * 30, label: ' ' }); }
        } },
      { at: T.result, name: '"A result is news": you proudly holding a newspaper with your shop\'s opening on the front', in: 'cut', push: { from: 1.0, to: 1.06, x: 960, y: 500 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 520, zoom: 1.15 }); c.set('home', { tod: 'day', t });
          TOLD.you(c, { x: 960, y: 1000, s: 1, face: 1, pose: 'hold_card', expr: 'proud', turn: 0.05, look: [0, 0], nod: FILM.nod(t, [T.news, T.share]) * 0.3, blinks: [T.result + 1.2] });
          const lift = FILM.slide(t, T.result, 400, 0.5, 'outBack');
          TOLD.card(c, 'newspaper', { x: 960, y: 700 + lift, scale: 0.6, headline: 'NEW SHOP OPENS', picture(g, x, y, w, h) { g.fillStyle = '#FCE9A7'; g.fillRect(x, y, w, h); TOLD.shopIcon(g, x + w / 2, y + h - 20, 1.0, { sign: 'OPEN' }); } });
        } },
      { at: T.two, name: 'step 2: THE TONIGHT TEST', in: 'cut', push: { from: 1.0, to: 1.05, x: 1100, y: 540 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'evening', veil: 0.35 });
          TOLD.you(c, { x: 420, y: 1010, s: 0.95, face: 1, pose: 'think', expr: 'neutral', turn: 0.35, look: [1, -0.3], blinks: [T.before + 0.5] });
          STEP(c, 2, TITLES[1], 1200, 540, 0.95, YC.k(t, T.two - 0.05, 0.4), { lit: 1 });
        } },
      { at: T.would, name: '"would I be okay if this reached everyone by tonight?": the street at night, every window lighting up', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 480 },
        draw(c) { const t = c.t, lit = seg(t, T.reached - 0.2, T.tonightEnd + 0.2); TOLD.street(c, { tod: 'night', lit, windows: 0, t }); TOLD.streetFront(c, { tod: 'night', lit, windows: 0, t }); } },
      { at: T.if, name: '"Keep it": you put the parcel in a drawer, which shuts and locks with a click', in: 'cut', push: { from: 1.0, to: 1.06, x: 1000, y: 560 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'evening', veil: 0.3 });
          const inK = seg(t, T.keep - 0.45, T.keep + 0.05, 'inOutSine'), held = inK <= 0, open = seg(t, T.if + 0.1, T.if + 0.6) * (1 - seg(t, T.keep + 0.05, T.keep + 0.3));
          const f = TOLD.you(c, { x: 560, y: 1010, s: 0.95, face: 1, hold: held ? 'parcel' : null, pose: held ? 'stand' : 'explain', parcel: { expr: 'worried', look: [1, 0] }, expr: t > T.know ? 'happy' : 'neutral', turn: 0.4, look: [1, 0.2], nod: t > T.know ? 0.15 : 0 });
          TOLD.card(c, 'drawer', { x: 1300, y: 640, scale: 0.85, open, lock: seg(t, T.keepEnd, T.keepEnd + 0.3), inside: inK > 0 ? (g, x, y) => { TOLD.parcel(g, x, y + 60 - 120 * (1 - inK), 0.9, { expr: inK < 1 ? 'shocked' : 'sad', t }); } : null });
          if (inK > 0 && inK < 1) { const hd = ART.hand('you', f); TOLD.parcel(c.g, lerp(hd.x, 1300, inK), lerp(hd.y + 60, 440, inK) - Math.sin(inK * Math.PI) * 120, 0.8, { expr: 'shocked', t }); }
        } },
      { at: T.three2, name: 'step 3: CHOOSE CAREFULLY', in: 'cut', push: { from: 1.0, to: 1.05, x: 1100, y: 540 },
        draw(c) {
          const t = c.t; STAGE.blurHome(c, { tod: 'day', veil: 0.35 });
          TOLD.you(c, { x: 420, y: 1010, s: 0.95, face: 1, pose: 'explain', expr: 'neutral', turn: 0.35, look: [1, -0.1], blinks: [T.really + 0.4] });
          STEP(c, 3, TITLES[2], 1200, 540, 0.95, YC.k(t, T.three2 - 0.05, 0.4), { lit: 1 });
        } },
      { at: T.choose, name: '"nothing to gain and nothing to lose": balanced scales at zero', in: { type: 'wipe', dir: 'left' }, push: { from: 1.0, to: 1.06, x: 960, y: 500 },
        draw(c) {
          const t = c.t; YC.ground(c, 'mint'); const wob = Math.sin((t - T.choose) * 6) * 0.12 * Math.exp(-(t - T.choose) * 1.6);
          TOLD.card(c, 'scales', { x: 960, y: 560, scale: 0.95, tilt: wob, left: 'GAIN', right: 'LOSE', k: YC.k(t, T.choose - 0.05, 0.4), hlLeft: t > T.gain && t < T.lose, hlRight: t > T.lose });
        } },
      { at: T.careful, name: 'your friend\'s "I am a vault", too fast: the vault door swings open by itself, papers flying', in: 'cut', push: { from: 1.0, to: 1.08, x: 900, y: 500 },
        draw(c) {
          const t = c.t; YC.ground(c, 'lilac'); const open = seg(t, T.too - 0.05, T.fast + 0.3, 'outBack'), spin = seg(t, T.too - 0.4, T.too) * 8;
          TOLD.card(c, 'vault', { x: 1200, y: 500, scale: 1.0, open, spin });
          TOLD.papers(c.g, 1250, 460, 1.0, seg(t, T.fast, T.fast + 1.2), t);
          c.fig('friend', { x: 600, y: 1050, s: 1.06, face: 1, pose: 'hand_chest', fling: 0, expr: t > T.fast + 0.2 ? 'surprised' : 'proud', turn: t > T.fast + 0.2 ? 0.7 : 0.1, look: t > T.fast + 0.2 ? [1, 0] : [0, 0], talk: [T.vaultSay, T.vaultSayEnd] });
        } },
      { at: T.say, name: '"Say it plainly. This stops with you.": you, a calm open hand, to a listener', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.06, x: 960, y: 520 },
        draw(c) {
          const t = c.t; c.camera({ x: 960, y: 560, zoom: 1.3 }); c.set('home', { tod: 'day', t });
          TOLD.fig(c, 'auntie3', { x: 1240, y: 1000, s: 1, face: -1, expr: 'happy', turn: 0.6, look: [1, 0], nod: FILM.nod(t, [T.stopsEnd + 0.1]) * 0.5 });
          c.setFront('home', { tod: 'day' });
          TOLD.you(c, { x: 720, y: 1004, s: 1, face: 1, pose: t > T.this - 0.1 ? 'explain' : 'stand', expr: 'neutral', turn: 0.6, look: [1, 0], talk: [T.say, T.stopsEnd], blinks: [T.plainly + 0.3] });
        } },
      { at: T.then, name: '"Then watch their face": close on the listener; her eyes sparkle with gossip before her mouth moves', in: 'cut', push: { from: 1.0, to: 1.12, x: 1000, y: 380 },
        draw(c) {
          const t = c.t; c.camera({ x: 1150, y: 400, zoom: 2.1 }); c.set('home', { tod: 'day', t });
          const sp = seg(t, T.truth - 0.25, T.truth + 0.2), tw = t > T.mouth ? Math.max(0, Math.sin((t - T.mouth) * 18)) * 0.35 : 0;
          const f = TOLD.fig(c, 'auntie3', { x: 1240, y: 1000, s: 1, face: -1, expr: sp > 0.3 ? 'gossip' : 'happy', turn: 0.35, look: [1, 0], mouth: tw, nod: FILM.nod(t, [T.face2]) * 0.3, blinks: [T.then + 0.4] });
          const hd = ART.head(null, f); TOLD.sparkleEyes(c.g, hd, -1, sp, t);
        } },
    ],
  });
})();
