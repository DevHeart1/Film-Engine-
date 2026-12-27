# Realistic environments

How to put the cartoon cast in a place that looks real: stone, wood, water, trees, real sky and real light. The people stay cartoon. Only the place is realistic.

Learned from [working-history](https://github.com/gokayfem/working-history) by Gökay Aydoğan (MIT), a film engine that builds history lessons from code. The method is theirs; the code here is rewritten for our three.js engine. Keep the credit line in `real.js`.

Worked examples to copy from: `claude-youtube/animated-stories/projects/real-places/story.js`. `yard` is an outdoor place with sky, house, trees and water. `workshop` is an indoor place with a window beam and a fire. Both use a person on the new rig.

## Why working-history looks real
Models are simple there: mostly boxes, lathes and lumps. The realism comes from seven habits, in this order of importance.

1. **Photographed surfaces at life size.** Every wall, floor and plank wears a scan (colour, bumps, roughness) at its true size in metres. A brick is brick-sized. Wrong scale is the fastest way to look fake.
2. **One sun, taken from a photographed sky.** The sky photo gives the background, the reflections and the soft fill. One real light, placed where the sun is in the photo, gives crisp warm shadows.
3. **No part identical to its neighbour.** Each plank and stone starts at a random spot on the scan with its own brightness, and sits slightly crooked. Every edge is bevelled, so it catches light.
4. **Dirt where dirt collects.** Darker near the ground, in corners and where things touch.
5. **Clutter and depth.** Something close to the camera, the subject, something behind it, then trees and hills fading into haze.
6. **A camera with a lens.** Slight background blur, a film curve (bright things roll off instead of clipping), darker corners, a slow small move.
7. **Things that move by themselves.** Leaves, grass, water, fire, dust.

## Set up
```bash
cd claude-youtube/animated-stories
python3 engine/tools/scans.py                    # fetch the scans we use (about 55 MB, checked against pinned sums, never committed)
python3 engine/tools/scans.py find wood planks   # look for more
python3 engine/tools/scans.py add ID             # add and pin one
node engine/tools/render.mjs real-places out/real "104,300"
```
Scans are from Poly Haven: CC0, free for commercial use, no credit needed. Needs the network to allow `api.polyhaven.com` and `dl.polyhaven.org`. If it is blocked, say so and stop; do not swap in random web pictures.

The new-style people also need the body files: see `engine/beyond/README.md`.

## Recipe
```js
import { load, scan, plain, solid, block, turned, rock, grass, tree, ivy, water, daylight, indoors, beam, motes, fire, tick } from '/engine/web/real.js';
await load('cobblestone_floor_04', 'medieval_blocks_03', 'kloofendal_48d_partly_cloudy_puresky');   // top of story.js

yard(s) {
  const stone = scan('medieval_blocks_03', { size: 1.5, grime: .4, bump: 1.4 });
  block(s, 4, .9, .4, stone, 0, .45, -2, { b: .03 });                     // width, height, depth, material, place, bevel
  const light = daylight(s, 'kloofendal_48d_partly_cloudy_puresky', { el: 38, at: [0, 1, -1] });
  const who = actor(); s.add(who.h.group);                                 // a person on the new rig
  return { ...light, update({ f, lf, film }) { tick(f); poseAt(who, lf, film.mouth(f), 0); } };   // tick makes wind, water and fire move
}
```
Spreading `...light` is what turns the realistic finish on (`grade.real`). A set without it stays in the toon look, so one video can use both.

| Helper | Use it for |
|---|---|
| `scan(id, {...})` | Any scanned surface. `tint` colour, `size` metres the photo covers, `vary` big soft patches that hide the repeat, `grime` metres of dirt climbing from `floor`, `wet` puddles, `bump` relief |
| `scan(wood, { grain })` | Wood. `'long'` if the photo's grain runs sideways (`dark_wood`, `weathered_brown_planks`, `old_wood_floor`), `'longv'` if it runs up (`rough_wood`). Grain then follows each piece's length |
| `plain(colour, {...})` | Glazed, painted or waxy things: pots, apples, glass |
| `block`, `turned`, `solid` | Bevelled box, lathe-turned shape (barrel, pot, handle), any other geometry |
| `rock`, `rockGeo` | Boulders; stretched very large they are hills |
| `grass`, `tree`, `ivy`, `leaves` | Plants, in one draw each, moving in the wind |
| `water` | Real mirror of the scene, broken by ripples. `mirror: 0` for small water such as a barrel |
| `daylight` / `indoors` | All the light for a set. Use exactly one per set |
| `beam`, `motes`, `fire` | Window beam, dust, a wood fire (add a warm `lamp` in front of it) |

## Build order
1. Look up the real place and date: what the walls, roofs, floors and tools were made of. Pick scans to match.
2. Block the set with real measurements. Door 2 m, table .86 m, wall stone .2 to .3 m, person about 1.7 m.
3. Light it before adding detail. If it does not look good in grey stone and one sun, detail will not save it.
4. Dress it: at least three things people of the time used, and something growing, burning or flowing.
5. Put the person in and check the feet, the shadow and the face.
6. Stills first, show them, then render.

## People in realistic places
Use the **new rig** (`engine/beyond`). It is a real 3D body, so it throws a shadow on the ground, takes shadow from a roof or tree and is lit by the fire. The old flat cards still work, but they only take a tint, so keep them for crowds and the far background.

Kept on purpose:
- Flat skin colour, drawn face and dark outline stay exactly as on the cast sheet. The film curve is undone for people so clothes keep their colour.
- The place itself has **no** ink lines. Ink on scanned stone looks dirty, and lines only on people make them stand out.
- The whole face takes one tone and goes into shadow as one piece. No shadow edge ever crosses it.

Settings, if a person looks pasted on: `pamb` (colour of the light around them; warm indoors, cool grey outdoors) and `pgain` (how strongly sun and lamps lift them) go in the `daylight` or `indoors` options. Person darker than the wall behind: raise `pgain`. Person glowing: lower `pamb`.

Keep them readable: put the person against a plainer, calmer or darker area, never against busy ivy or a bright window, and let `focus` sit on the person so the back softens.

## Numbers that worked
| | Outdoors | Indoors |
|---|---|---|
| Sun | 3.4, height 35 to 45 degrees, from the side | 9, one beam through the window |
| Fill | 1 | .5 to .75 |
| Exposure | 1.15 | 1.25 |
| Haze | from 14 m, full at 120 m | none |
| Contact shade `ao` | 1 | 1.1 |
| Camera | `fov` 36 to 40, `blur` 8 to 9 | the same |

Measured: 330 full-size frames in 227 seconds, about .7 seconds a frame with four jobs on four cores. A minute of film is roughly 20 minutes, so check stills and a locked-camera test first.

## Mistakes already made, do not repeat
- **Everything soft.** The sky picture was drawn into the depth buffer, so focus blur hit the whole frame. The engine now leaves the background out of that pass.
- **Water showing only sky.** Reflections from the sky photo cannot show the bank. Use `water`, which draws the real scene from below.
- **Fog instead of haze.** Cap the haze colour below white and start it well behind the subject.
- **The sun counted twice.** The bright spot in the sky photo is clipped, and the real light replaces it.
- **White glints on wood edges and beams.** Rough things must not mirror the sky at a low angle. Handled in `real.js`.
- **Cartoon flames in a real hearth.** Use `fire`, not `flame`.
- **A sunlit face on a person standing in shade.** Happened when the face ignored shadows. Handled in the rig; always check a person half in shade.
- **Nervous firelight.** A lamp that changes by a quarter from one frame to the next strobes the whole room. Use slow waves (`Math.sin(f * .33)`, `Math.sin(f * .71)`) and keep each step under about a tenth.
- **Textures that differ between renders.** A random look must depend only on the set, never on what was built before it. `real.js` restarts its count for every set.
- **Room too dark.** Dark wood plus dark ceiling eats a phone screen. Raise `fill`, lighten tints, keep a bright area behind or beside the head.

## Check before a long render
- One still per place at full size, looked at up close: scale, floating things, wood grain direction, outline round the person.
- Four frames in a row with the camera held still. Only leaves, grass, water, fire, dust and people may change. Anything else is flicker.
- Read it as a phone-sized thumbnail: the person must be the first thing seen.
