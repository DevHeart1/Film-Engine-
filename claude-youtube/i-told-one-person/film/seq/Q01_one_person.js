/* Q01 · JUST ONE PERSON (0 to "Let me show you how a secret travels")
   The family room: you lean in and whisper to your best friend, then hold one finger up to us ("just one"). The office clock
   at nine; on "By six this evening" its hands spin to six and the room dims. Evening at home: your uncle beams in the doorway with
   a thumbs-up, "so how's the business going?", and you freeze (frost creeping over you). "And you do not have a business yet": you,
   blank, under a shop sign with an empty name; a tumbleweed rolls past. */
(function () {
  'use strict';
  const { W, Wend } = FILM.from(0);
  const { seg, ease, lerp, clamp } = FILM;
  const T = {
    told: W('told'), only: W('only'), person: W('person'), just: W('just one'), one2: W('one', 2), nine: W('nine'), morning: W('morning'),
    by: W('by six'), six: W('six'), evening: W('evening'), eveningEnd: Wend('evening'), uncle: W('your uncle'), ask: W('ask'), so: W("so how's"), business: W('business'), going: W('going'), goingEnd: Wend('going'),
    and: W('and you do not'), not: W('not have'), business2: W('business', 2), yet: W('yet'), end: FILM.W('let me show'),
  };
  const EYE = { turn: 0.6, look: [1, 0] };

  FILM.seq({
    id: 'Q01', title: 'Just one person', chapter: 'Just one person', from: 0,
    sound(S) {
      S.bed('music', 0, T.end, { mood: 'warm, sly comedy bed: pizzicato, light shaker, a hint of tiptoe' });
      S.cue('whisper', T.told + 0.05, { x: 800 }); S.cue('pop', T.just + 0.05, { x: 760 });
      S.cue('clock_tick', T.nine, { x: 960 }); S.cue('clock_spin', T.by + 0.1, { x: 960 }); S.cue('dim', T.evening, { x: 960 });
      S.cue('door', T.uncle - 0.25, { x: 1500 }); S.cue('thumbs_up', T.ask + 0.05, { x: 1450 });
      S.cue('frost', T.business + 0.1, { x: 690 }); S.cue('ice_crack', T.business + 0.6, { x: 690 }); S.cue('sign_drop', T.business2, { x: 960 }); S.cue('tumbleweed', T.yet, { x: 1500 }); S.cue('wind', T.yet - 0.2, { x: 960 });
    },
    shots: [
      { at: 0, name: 'family room: you lean in and whisper to your best friend; "just one": one finger up to us', push: { from: 1.0, to: 1.06, x: 960, y: 560 },
        draw(c) {
          const t = c.t; c.camera({ x: 1000, y: 560, zoom: 1.14 }); c.set('home', { tod: 'day', t });
          const lean = t < T.just ? seg(t, T.told - 0.2, T.told + 0.2) : 1 - seg(t, T.just - 0.15, T.just + 0.2);
          const f = c.fig('friend', Object.assign({ x: 1030, y: 1000, s: 1, face: -1, expr: t > T.person ? 'surprised' : 'neutral', dx: -18 * lean, blinks: [1.3, 3.0] }, EYE, { turn: 0.5 + 0.2 * lean }));
          const finger = t > T.just;
          const y = TOLD.you(c, { x: finger ? 680 : 760, y: 1000, s: 1, face: 1, pose: finger ? 'finger_up' : 'whisper', oneFinger: true, expr: finger ? 'happy' : 'smug', dx: 24 * lean, turn: finger ? 0.05 : 0.6, look: finger ? [0, 0] : [1, 0], blinks: [2.6] });
          // the whisper: three small arcs from your mouth toward his ear
          if (!finger && t > T.told && y.A) { const m = y.A.mouth, g = c.g; g.save(); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = ((t - T.told) * 1.6 + i / 3) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.arc(m[0] + 30 + u * 90, m[1] - 10, 18 + u * 20, -0.7, 0.7); g.lineWidth = 6; g.strokeStyle = '#1c1c1c'; g.stroke(); } g.restore(); }
        } },
      { at: T.nine, name: 'the office clock at nine; "By six this evening": its hands spin to six and the room dims', in: { type: 'wipe', dir: 'right' }, push: { from: 1.0, to: 1.05, x: 960, y: 540 },
        draw(c) {
          const t = c.t, u = ease.inOutCubic(seg(t, T.by + 0.05, T.evening + 0.25)), mins = 540 + 540 * u;
          const hm = (Math.floor(mins / 60) % 12 || 12) + ':' + String(Math.floor(mins % 60)).padStart(2, '0');
          c.camera({ x: 960, y: 300, zoom: 2.0 }); c.set('office', { clock: hm, t });
          const dk = seg(t, T.evening - 0.1, T.eveningEnd + 0.3);
          if (dk > 0) { c.g.save(); c.g.globalAlpha = dk; c.set('office', { clock: hm, night: true, t }); c.g.restore(); }
        } },
      { at: T.uncle, name: 'evening at home: your uncle beams with a thumbs-up, "so how\'s the business going?"; you freeze', in: { type: 'wipe', dir: 'left' }, push: { from: 1.02, to: 1.08, x: 900, y: 520 },
        draw(c) {
          const t = c.t; c.camera({ x: 1150, y: 520, zoom: 1.12 }); c.set('home', { tod: 'evening', doorOpen: true, t });
          const walk = FILM.walk(t, T.uncle - 0.2, T.uncle + 0.7, 1760, 1500, { s: 1 });
          c.fig('uncle', Object.assign({ x: walk.x, y: 1000, s: 1, face: -1, pose: walk.moving ? 'walk' : t > T.ask ? 'thumbs_up' : 'wave', walk: walk.walk, expr: 'happy', talk: [T.so, T.goingEnd], nod: FILM.nod(t, [T.business, T.going]) * 0.4 }, EYE));
          c.setFront('home', { tod: 'evening', doorOpen: true });
          const frozen = t > T.business + 0.05, fk = seg(t, T.business + 0.05, T.business + 0.6);
          const y = TOLD.you(c, Object.assign({ x: 690, y: 1004, s: 1, face: 1, pose: 'stand', expr: t > T.so ? 'surprised' : 'happy', breath: frozen ? false : undefined, noBlink: frozen, blink: frozen ? 0 : undefined, tremble: 0 }, EYE));
          if (fk > 0 && y.A) TOLD.iceBlock(c.g, y, fk, t);
        } },
      { at: T.and, name: '"And you do not have a business yet": you, blank, under a shop sign with an empty name; a tumbleweed rolls past', in: 'cut', push: { from: 1.0, to: 1.07, x: 960, y: 560 },
        draw(c) {
          const t = c.t; c.set('street', { t });
          TOLD.you(c, { x: 820, y: 975, s: 0.7, face: 1, pose: 'stand', expr: 'deadpan', turn: 0.05, look: [0, t > T.business2 + 0.3 ? -0.6 : 0], blinks: [T.not + 0.2, T.yet + 0.5], nod: -0.1 });
          const dy = FILM.slide(t, T.business2 - 0.05, -520, 0.5, 'outBack');
          // the sign with no name yet; on "yet" a tumbleweed rolls under it
          TOLD.card(c, 'nameSign', { x: 820, y: 300 + dy, scale: 0.7, text: '', k: t > T.business2 - 0.05 ? 1 : 0, tumbleweed: seg(t, T.yet - 0.15, T.yet + 1.5), groundY: (975 - 300) / 0.7, time: t });
        } },
    ],
  });
})();
