# Look: cinematic illustrated history

Settled by Obasi Peace on 4 December 2026. It comes from two things she gave:
- the art direction in her storyboard (`storyboard.pdf`, pages 1–2);
- five reference pictures she sent for the art style.

It replaces the draft Look A.

## Her art direction

The frames should feel like carefully composed historical film frames, with believable Roman architecture, clothing, props and social environments.

- **Look:** realistic, richly detailed historical illustration with a painterly cinematic finish.
- **Animation:** a hybrid of motion comic and historical reenactment. Use subtle character movement, environmental motion, parallax and camera work. It is a historical animated documentary, not a slideshow.
- **Lighting:** atmospheric natural light, warm interiors, dramatic but grounded palace lighting.
- **Composition:** depth in the foreground, middle ground and background, with varied wide, medium and close-up shots.
- **Humour:** from the situation and the characters' reactions, never exaggerated cartoon expressions.
- **Continuity:** the same faces, clothing, hairstyles, props and locations across scenes.
- **Avoid:**
  - flat slideshow visuals;
  - generic stock imagery;
  - modern objects in ancient scenes;
  - anachronistic costumes;
  - repetitive slow zooms.

## Her reference pictures

She sent five pictures on 4 December. They are described here, not stored: this repository is public, and the pictures look like other artists' work. She has the originals.

Three of the five are Egyptian or Chinese scenes. Take only the style from them: everything in the film is Roman, 1st century AD.

| | Picture | What to take from it |
| --- | --- | --- |
| 1 | A Roman laundry courtyard: workers at rows of square stone basins, columns and tiled roofs, cloth hanging to dry, baskets of garments, soft warm daylight | The fullonica: the stone, the basins, the hanging cloth, the baskets, an open sky lighting the yard. In our film the washing is treading with the feet (3.2–3.3), not kneeling and washing by hand. |
| 2 | Embalmers at work over a table in a lamplit workshop: amber light, violet shadows, shelves of jars and linen | Interiors: one warm light source, deep coloured shadows, people absorbed in their work, shelves full of props. Use it for the treading room, the treasury and the chamber at night. |
| 3 | A wide market square in bright sun, crowds in period dress at every distance, stalls in the foreground, buildings fading into haze | Crowds and depth for Scene 2: many figures at different distances, goods in the foreground, haze far off. Leave out its curved wide-lens look. |
| 4 | A market street in deep perspective, hazy backlight, stalls of produce and pots in the foreground, people walking into the light | Streets: one-point perspective, haze, pots and goods in the foreground. Use it for the collection-jar street (5.2) and the tracking shots (2.2, 5.4). |
| 5 | Embalmers in a torchlit tomb, incense smoke rising through a shaft of light, a priest directing | Drama: torchlight, and smoke in a beam of light. Use it for Vespasian's first appearance (1.5) and the sulphur fumes (8.5). |

All five share a style, and that is what to aim for:
- a semi-realistic digital painting, between illustration and matte painting: neither a photograph nor a cartoon;
- realistic proportions and faces, with restrained expressions;
- a warm earth palette of ochre, terracotta, sienna and amber, set against cool blue sky or violet shadow;
- one strong, motivated light source, with haze, dust or smoke catching it;
- dense, true period detail: stone, timber, cloth, pottery, baskets;
- layered depth: props in the foreground, people in the middle, architecture behind;
- people busy with their work, never posing for the camera.

## Prompt blocks

Put the **STYLE** block at the start of every image prompt:

> **STYLE:** cinematic illustrated history, semi-realistic digital painting with a painterly cinematic finish, ancient Rome in the 1st century AD, warm earth palette of ochre, terracotta, sienna and amber against cool blue sky and violet shadows, one strong natural or motivated light source with haze and dust in the light, realistic proportions and restrained expressions, richly detailed and historically accurate Roman architecture, clothing and props, layered foreground, middle ground and background, 16:9

Keep these out of every frame:

> **AVOID:** photograph, cartoon, exaggerated expressions, modern objects, text, logos, watermarks, fisheye distortion, medieval or fantasy costume, blood, gore

The modern dry cleaner (1.1 and 1.2a) keeps the same painterly finish in cool shop light. The match cut to Rome then changes the palette, not the kind of picture:

> **MODERN:** the same painterly finish, a contemporary dry cleaner, cool neutral shop light, clean and orderly, 16:9

## Motion

No video model: the author's decision, 4 December 2026. Every shot is animated in code from painted stills, as a motion comic that never stops moving.

- **Layers:** each key frame is split into background, middle and foreground. The approved empty plates in `refs/` are the backgrounds; characters and near props are painted in place and cut out; a depth map fills the gaps, so the layers can move apart.
- **Camera:** a move on every shot that the story motivates: a push towards the reveal, a track with the jar, a rise to the palace. The layers move at different speeds, for depth. Don't repeat slow zooms.
- **Like a real camera, not a slideshow** (her note on the first proof shot): combine moves as a camera operator would (a push, a pan and a sideways truck together), let near layers slide over far ones with the hidden background filled in, and give every frame what a real camera gives: motion blur, a shallow focus on the subject, a slight steadicam float and a lens finish (bloom, a little colour fringing, vignette, grain).
- **Water:** the painted water itself moves, exactly where it is painted: carried down its course, speeding up as it falls, white where it lands, with spray and rings spreading across the surface. No streaks laid over it.
- **Environmental movement, drawn in code:** steam, smoke, dust in shafts of light, flame flicker, ripples and pouring water, cloth swaying on the lines, crowds shimmering in the haze.
- **Characters:** small life within a pose: breathing, a slight sway, a blink or a turn of the head (a second painted pose blended in). Actions such as treading, pouring, carrying the jar or handing over the coin are told in two to four painted key poses, cut on the action, motion-comic style.
- **Length:** a move drawn in code lasts as long as the line needs; a long shot gets a second pose or a cut on the action to keep it alive.

## Reference sheets

Make these before any scene frame. They go to the author for approval and then serve as the reference images for every frame they appear in. This follows her production priorities (storyboard, page 8).

### Characters

| | Scenes | Design |
| --- | --- | --- |
| Vespasian | 1, 6, 7 | Emperor, about 60. A broad, deeply lined face, balding with short grey hair at the sides, deep creases on the forehead, a dry, slightly strained expression. Base him on his marble portrait busts. A white toga with a purple border. Authoritative. |
| Titus | 6, 7 | His son, about 30. A round, clean-shaven face and short dark hair combed forward, from his portrait busts. A fine toga. Expressive but restrained reactions. |
| The fuller | 1, 3–5, 8, 9 | A working-class laundry worker in his 30s. Muscular, cropped dark hair, stubble, a faded ochre work tunic belted at the waist, bare legs and feet. Physically engaged, matter-of-fact. |
| The Roman woman | 3 | For Martial's joke. A respectable Roman woman in a long stola with a palla over her shoulders, her hair parted and pinned in a low bun with curls at the temples. Her disgust is real but restrained. |
| The customer | 2, 8 | *My addition, for the garment thread.* A well-to-do Roman man in his 40s with a white wool toga and one attendant. |
| The citizen | 9 | An ordinary Roman in a plain brown tunic, carrying a stained tunic over one arm. |

### Places

| | Scenes | Design |
| --- | --- | --- |
| The fullonica | 1–5, 8, 9 | The same workshop every time, based on Pompeii's fullonicae and picture 1. The street front has a counter, cloth hanging across it and clay jars by the door. Inside are the treading room (a row of waist-high stone tubs in stalls with low side walls), rinsing basins with running water, drying lines, and the sulphur frame in a corner. |
| Streets and the public latrine | 2, 3, 5, 9 | **Streets:** paved with stone, with raised pavements, stepping stones, shopfronts, upper floors and washing hung overhead. **The latrine:** a long communal stone bench over a channel of running water, lit from high windows, empty. Based on the latrines at Ostia. |
| The imperial chamber | 1, 6, 7 | Walls painted deep red and black in the Pompeian manner, a marble floor, a lamp stand, a high-backed chair and a table of accounts. Lamplight at night, shafts of daylight by day. |
| The treasury | 6 | A strongroom of chests, shelves of wax tablets and scrolls, and a few coins on a table. |
| The battlefield | 6 | Legionaries in ranks under their standards, with smoke and dust. No blood. |
| Pompeii today | 3 | A real photograph of the surviving treading tubs. Check its licence and credit it. |
| Paris and Italy, later | 7 | Street corners with their public urinals, painted in the house style. Base them on old photographs: Charles Marville photographed Paris's urinals in the 1860s and 1870s. |

### Props that carry the threads

- **The collection jar:** the same design every time: plain terracotta, two handles, a wide mouth, about knee height. It appears at 1.2b–1.3, 3.5–3.6b, 4.1, 5.1–5.5 and 9.3.
- **The garment:** the customer's white wool toga, with a dark grease stain near the hem. It appears at 2.3–2.5a, 3.3, 4.6 and 8.1–8.6. It is white, so the sulphur frame at 8.5 is right for it.
- **The coin:** a silver denarius, not gold: Suetonius says "money" (`FACT_CHECK.md`). It arrives in the revenue box at 6.5a, and is on screen from 7.2 to 7.5b.
- **The revenue box:** a wooden strongbox with iron bands, 6.5a–7.5b.

## Honest and advertiser-friendly

- Never show anyone urinating, or anyone on a latrine seat. Show jars, the empty latrine and cloudy amber liquid.
- **5.3:** nobody recorded how urine was gathered from latrines, and Roman latrines mostly drained into the sewers. Show the fullers' jars at the latrine, not built-in plumbing.
- **6.5:** the narration says nobody recorded how the tax was collected. Show the revenue arriving, not a collector at work.
- **4.1–4.4:** the science shows the real process, as her storyboard asks. Bacteria break urea down into ammonia, which loosens grease. No glow, sparkle or magic.
- **8.5:** sulphur is for white cloth only.
- **The description:** add a line saying how the pictures were made. If the frames look realistic, switch on YouTube's altered or synthetic content setting.
