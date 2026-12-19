# Cel-Shaded 3D ("anime 3D") — toon3d

## What makes it read
1. **Two hard-edged tones, no gradients.** Shadows are tinted (violet/plum on warm surfaces). Faces use only the light angle, never cast shadows. Head normals are copied from an ellipsoid, so the shadow shape stays clean.
2. **Warm rim light from the horizon** on edges that face the sunset, plus a broken sheen across the hair.
3. **Ink of controlled weight.** Interior lines come from an inverted hull (Solidify, flipped normals). A thicker outer silhouette is added in post.
4. **The face is drawn, not modelled.** The eye, brows, nose and mouth are flat drawings projected onto the head. They swap between key drawings.
5. **Painted world.** Sky, cel clouds and skyline are painted cards. Depth comes from colour value, not haze.
6. **Limited timing.** The character is on twos. The camera and lights are on ones.

## Frame rates
On twos (held twice): the character, scarf (8-drawing cycle), steam, laundry and birds. On ones (24 fps): the 4.5 % push-in, the window lights and the star twinkle.

## Palette
Sky: indigo `#1f1a45` → violet `#6a3d7a` → rose `#d86a78` → amber `#ffb27a`.
Character: skin `#a0664a`/`#5e3a4a`, coat `#c4552f`/`#7b3442`, scarf `#ebab2e` with stripe `#c8492c`, jeans `#37446e`, mug `#35a69b`. Windows: `#ffd27a`.

## How it's built
`render.sh` runs the whole pipeline:
1. `dump_scene.js`: shared timings.
2. `paint.py`: numpy-painted cards.
3. `build.py`: the Blender scene, built from primitives and rendered in EEVEE. Shaders are emission-only: Shader-to-RGB visibility × an analytic terminator, with AOVs for silhouette, glow, city and sky.
4. `post.py`: outer ink, bloom, lights, star, push-in and grade.
5. ffmpeg.

## A full film in this style
Reusable: the shaders, ink, post pass, face-decal system and card painter. Each new character takes about 1–2 days. Each new set takes about 1 day of painting. One held frame takes about 8.5 s (2048×1152, 4 samples), so one film minute (720 held frames) takes about 1.7 h of render on this 4-core CPU, plus about 12 min of post.

## Risks / next steps
- Only the profile view is designed. A three-quarter view needs face drawings and normal transfer for each angle.
- Cloth is posed by hand. Long shots need simulation stepped onto twos.
- With more time: Grease Pencil crease lines, hand-drawn face shadow shapes, and more samples on a GPU.
