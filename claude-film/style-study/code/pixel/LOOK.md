# HD Pixel Art with Cinematic Light ("First Lights")

## Rules that make it read
1. **One pixel grid.** Drawn into a 480×270 indexed buffer and scaled ×4 with nearest-neighbour. The close-up is a fresh 480×270 drawing of the zoomed region, like a cutscene portrait.
2. **Palette: 48 hue-shifted colours.** Night violets, 12 sky bands, skin, rust, brick, gold, denim, teal, greens. Shadows lean violet, lights amber.
3. **Selective outlines and clean clusters.** Darker same-hue edge on the shadow side, a lighter edge or amber rim on the lit side. Manual anti-aliasing on stair-step ends. A clean-up pass removes spurs, notches and orphan pixels.
4. **Banded sky.** Twelve flat bands with sparse 25/50/75% dither seams. No dithering elsewhere except the far haze.
5. **Sprite timing.** The character runs on twos from an exposure sheet. Poses snap to 5 drawing levels, so in-betweens are reused drawings and never slide.
6. **Smooth light over crisp pixels.** Quarter-resolution emission bloom, window and star halos, face glow and vignette, at full resolution.

## Frame rates
- Character: 12 fps. Blink: half, shut, half (2/4/2 frames). Breath: 1 px, held on fours.
- Scarf: 12-drawing loop at 12 fps. Hair: 4 drawings at 6 fps.
- Laundry: 12 drawings at 8 fps. Plant: threes.
- Steam: twos. Birds: twos, 3-frame flap.
- Windows: flash, off, on at 24 fps.
- Light and camera: ones.

## How it is built
`engine.js` holds the pixel tools. `woman.js` drives the shared rig from a quantised exposure sheet. `render.js` has cached layers, the character shader (sel-out, rim, cast shadow, AA, face map), cycles and light.

## Producing a film
The engine, palette, light pass and layer caches are reusable.
- New character: about 1 day (part polygons, ramps, face map).
- New background layer: about half a day.

Measured cost:
- Draw: 7–15 ms per frame (22–29 ms under heavy machine load).
- With PNG encode: 145–288 ms per frame, so 1 film minute takes 3.5–7 minutes on one worker.

## Risks and improvements
- Rasterised body and cloth can go lumpy on new poses. Large flat areas are less authored than hand-pixelled work. Fix: hand-painted palette sprites over the rig for hero drawings.
- The wide-shot face is about 20 px tall, so expression is carried by head pose.
- The red shirt on the line reads weakly.
- Bloom over-softens the look past about 0.45.
