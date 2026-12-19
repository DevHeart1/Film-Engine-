# Oilglass — paint-on-glass animation

Slow-drying oil pushed around on backlit glass; light comes through the paint.

## What makes it read
1. **Light through paint.** Each stroke lays colour and thickness. Thin paint (dry-brush tails, grooves, scraped windows, steam, her rim) glows warm; thick paint goes deep.
2. **Buttery strokes following form.** Sky in long arcs, buildings vertical, strokes curving round head and limbs, curls as brush arcs. 3–4 sizes. No outlines, no flat fills.
3. **Wet into wet.** Strokes thin toward the tail and melt into the paint below.
4. **Impasto sheen.** A low top light rakes the thickness map.
5. **Backlit figure.** Darker, cooler body; warm thin-paint rims against the sky.
6. **Alive, never strobing.** Strokes are pinned to what they paint; moving strokes stretch back and leave a faint residue (mug lift, head tilt).

## Frame rates
Everything on ones (24 fps): the medium reads as fluid repainting and the residue trails need continuous motion; twos would stutter. Light on ones too: dusk dims, windows switch on, star twinkles.

## Palette
Shared dusk palette through a lamp: indigo sky, thick at the top, thin glowing amber at the horizon; hazy violet far city; indigo near city; windows scraped to gold; rust, mustard, navy on her.

## How it's built (Canvas 2D, CPU)
- Curved strokes of several sizes sampled from a layout reference.
- Pigment and thickness canvases combined per pixel: transmission (pigment^thickness), sheen from the thickness gradient, warm lamp under thin paint, halation.
- Anchors: mean-value coordinates in part polygons, curl blobs, cloth (u,v), leaf veins, steam wisps.
- Smear: trailing points lag 2 frames; residue redraws the body faintly 2.2 frames back.
- Static glass cached per set-up; seeded, pixel-identical on re-render.

## Production
- **Reusable:** brush, compositor, anchoring, smear, region rules.
- **New character:** ~1 day (polygon parts, brush plan, rim weights). **New set:** ~½ day.
- **Render:** 0.24–0.30 s draw, 0.45–0.52 s/frame with encode. 1 film minute ≈ 12 min on one worker; 5-minute film ≈ 20 min on 3 workers. No GPU.

## Risks and next steps
- At 100% it can read as fine digital oil painting more than paint pushed on glass: strokes stay anchored, not re-laid.
- Strokes near polygon edges need guards.
- Camera moves need the cache repainted or a larger plate.
- Next: fingertip smudges, scratched lines, metamorphosis transitions, denser strokes on hands and face, GPU compositing.
