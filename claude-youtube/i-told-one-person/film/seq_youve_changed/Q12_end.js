/* Q12 · END SCREEN (8 s after the last word)
   The family room, softened (blurred, a cream veil) behind the right two-thirds where YouTube's end-screen elements sit; the hero
   small at the left third with an idle loop (a breath, blinks, a weight shift, a glance right), his phone in hand on silent. */
(function () {
  'use strict';
  const T0 = FILM.Wend('next one') + 0.3;
  const { seg, ease, lerp } = FILM;
  // the room once into a cached layer: crisp on the left, blurred and veiled on the right two-thirds, blended across a soft edge
  function room() {
    return FILM.cache('end|room', (q) => {
      const draw = g => { const S = typeof SETS !== 'undefined' && SETS && SETS.home; if (S) { try { SETS.home(g, { tod: 'day', t: 0 }); if (SETS.homeFront) SETS.homeFront(g, { tod: 'day' }); return; } catch (e) { } } g.fillStyle = '#F6D3A2'; g.fillRect(0, 0, 1920, 1080); g.fillStyle = '#E4AB77'; g.fillRect(0, 820, 1920, 260); };
      draw(q);
      const soft = FILM.makeCanvas(1920, 1080), s = soft.getContext('2d'); s.filter = 'blur(14px)'; draw(s); s.filter = 'none';
      s.fillStyle = 'rgba(255,246,230,0.55)'; s.fillRect(0, 0, 1920, 1080);
      s.globalCompositeOperation = 'destination-in'; const gr = s.createLinearGradient(560, 0, 760, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); s.fillStyle = gr; s.fillRect(0, 0, 1920, 1080);
      q.drawImage(soft, 0, 0);
    });
  }
  FILM.seq({
    id: 'Q12', title: 'End screen', from: T0, bg: '#F6D3A2',
    sound(S) { S.bed('music_closing', T0, FILM.TOTAL, { mood: 'the closing theme resolving; its last chord lands here; fade out by the end' }); },
    shots: [
      { at: T0, name: 'end screen: the hero slides to the left third, phone on silent, while the room softens behind the right two-thirds; idling', in: 'cut', push: { from: 1.05, to: 1.0001, x: 960, y: 480, ease: 'outCubic', d: 1.4 },
        draw(c) {
          const t = c.t, lt = t - T0, k = ease.inOutCubic(seg(lt, 0.15, 1.25));
          c.set('home', { tod: 'day', t });
          if (k > 0) { c.g.save(); c.g.globalAlpha = k; c.g.drawImage(room(), 0, 0); c.g.restore(); }
          const glance = lt > 4 && lt < 5.6;
          const h = YC.hero(c, { x: lerp(960, 330, k) + 8 * Math.sin(lt * 0.7) * k, y: lerp(1010, 1000, k), s: lerp(1.04, 0.95, k), face: 1, hold: 'phone_front', expr: 'happy',
            turn: glance ? 0.5 : 0.05 * Math.sin(lt * 0.9), look: glance ? [1, 0] : [0.1, 0.5], dy: -FILM.breath(t, 1), blinks: [T0 + 1.2, T0 + 3.4, T0 + 5.9, T0 + 6.15], nod: 0.06 * Math.sin(lt * 1.3) });
          // a little SILENT badge by the phone: a bell with a slash
          if (h.A) { const p = h.A.handR, bx = p[0] + 70, by = p[1] - 90, st = FILM.pop(t, T0 + 1.3, 0.35); GFX.at(c.g, bx, by, st, g => { GFX.rr(g, -46, -46, 92, 92, 46); GFX.inked(g, '#2C3E6B', 5); GFX.bell(g, 0, -4, 0.85, 0); g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-26, -30); g.lineTo(26, 26); g.stroke(); }); }
        } },
    ],
  });
})();
