# Watercolour Storybook

Transparent watercolour on cold-press paper, painted in code with Beer–Lambert glazes.

## Rules
1. Glaze light to dark. Lit windows, the star and the steam are reserved or lifted paper, never white paint.
2. Every wash has a wet edge: darkened boundaries, noise-displaced at rest-pose positions so they never crawl.
3. Washes misregister from the sepia pencil line, giving gaps and overlaps.
4. The sky is one smooth wet-in-wet wash (indigo, rose, amber) granulating only in the deep indigo, with two pale back-runs in the glow. Buildings and figure have hard dry edges; brick gets dry brush and spatter.
5. Textures are locked to the drawing, so a held drawing is pixel-identical.
6. Paint, don't fill: a light base wash, then a shadow glaze away from the sky, hard-edged in places and bled in others. Paper highlights on curls, knee, mug and nose; pigment streaks follow the brush.

## Frame rates
- Background: painted once per camera, cached.
- Figure, props, steam, laundry, plant and birds: on twos.
- Window bloom and star: on ones.
- The close-up is re-painted at screen scale, not enlarged.

## Palette
Indigo #474FAD · violet #8F57A8 · rose #F06B8F · gamboge #FCCC5C · brick sienna #AD614F · teal #3D9E99 · sap green #709E61 · sepia line #664533 · paper #F9F4EA.

## Techniques
- Edge darkening.
- Two-glaze form shadows.
- Directional pigment flow.
- Granulation in the paper valleys.
- Gaps and overlaps.
- Colour charges.
- Tide marks.
- Lifted steam bristles.
- Calligraphic birds.
- Windows switch on as a spreading glaze with a wet rim.
- A paper sheet multiplied over everything.

## Producing a film
- **Reusable parts:**
  - The `wc.js` engine.
  - The pigment library.
  - The per-part character material table.
  - The background builder.
- **Cost per new scene:** a location is polygons plus pigments, about a day; new action reuses the rig.
- **Render time:** 571 ms/frame including PNG encode (loaded 4-core box).
  - That is 13.7 render minutes per film minute on one worker, about 4.6 on three.
  - Background builds take about 3 s per camera; each new drawing takes about 0.5 s.

## Risks and what to improve
- Shapes are still rig polygons. Next: hand-drawn silhouettes.
- The coping's shadow edge runs straight.
- Pans and zooms need cached layers over fixed paper.
- Extreme poses stretch the locked textures.
- Simple faces.
