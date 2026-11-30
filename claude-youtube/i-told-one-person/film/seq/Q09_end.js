/* Q09 · END SCREEN (8 s after the last word)
   Your shop, softened (blurred, a cream veil) behind the right two-thirds where YouTube's end-screen elements sit; you small at the
   left third, standing out front, with an idle loop: a breath, blinks, a weight shift, a glance right, one small wave. */
(function () {
  'use strict';
  const T0 = FILM.Wend('next one') + 0.2;
  const { seg, ease, lerp } = FILM;
  const SO = { mine: true, sign: 'THE LITTLE SHOP', t: 0 };
  FILM.seq({
    id: 'Q09', title: 'End screen', from: T0, bg: '#FCE9A7',
    sound(S) { S.bed('music_close', T0, FILM.TOTAL, { mood: 'the closing theme resolving; its last chord lands here; fade out by the end' }); S.cue('wave', T0 + 1.6, { x: 330 }); },
    shots: [
      { at: T0, name: 'end screen: you at the left third, out front of your shop, while it softens behind the right two-thirds; idling', in: { type: 'wipe', dir: 'right' }, push: { from: 1.04, to: 1.0001, x: 960, y: 500, ease: 'outCubic', d: 1.4 },
        draw(c) {
          const t = c.t, lt = t - T0, k = ease.inOutCubic(seg(lt, 0.1, 1.2));
          // the whole background softens evenly (sign and all) behind the end-screen elements
          TOLD.shop(c, SO); TOLD.shopFront(c, SO);
          if (k > 0) { c.g.save(); c.g.globalAlpha = k; TOLD.softShop(c, 0.55); c.g.restore(); }
          const glance = lt > 4.2 && lt < 5.8, wave = lt > 1.5 && lt < 3.0;
          TOLD.you(c, { x: 470 + 8 * Math.sin(lt * 0.7), y: 1000, s: 0.95, face: 1, pose: wave ? 'wave' : 'stand', expr: 'happy',
            turn: glance ? 0.5 : 0.05 * Math.sin(lt * 0.9), look: glance ? [1, 0] : [0.1, 0.2], dy: -FILM.breath(t, 1), blinks: [T0 + 1.0, T0 + 3.6, T0 + 6.1, T0 + 6.35], nod: 0.06 * Math.sin(lt * 1.3) });
        } },
    ],
  });
})();
