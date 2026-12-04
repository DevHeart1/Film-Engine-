# A modern dry cleaner

Round 2 reference, retaken with a style reference (the first prompt is in `round2.json` under places). Appears in: 1.1, 1.2a.

Models: `gpt_image_2_6` (resolution 2k, quality high), 16:9. Written by `../../tools/refs.py`.

Reference image: style only, `ENV_fullonica_treading_room` B, job `c6e3c0dc-016e-4a7e-bcc8-9949111a57e9`.

## Prompt

```text
STYLE REFERENCE: the uploaded image shows the painting style of this documentary. Match its brushwork, painterly finish, soft painted edges and texture exactly, so this frame is clearly a painting from the same film and not a photograph. Take nothing else from it: none of its place, objects, colours or light. This is a different place, today, in cool neutral light.

ENVIRONMENT REFERENCE: a modern dry cleaner

Create a cinematic environment reference painting of a modern dry cleaner, for an illustrated history documentary; this is its modern opening, just before it cuts to ancient Rome. This is a FILM PRODUCTION LOCATION REFERENCE, not loose concept art, not an architectural visualisation, not advertising imagery. The place must feel physically real, inhabited, spatially coherent, and usable again and again as a continuity reference for many shots. It should feel like a place that existed before the camera arrived.

LOCATION IDENTITY
Setting: a small neighbourhood dry cleaner today
Social character: an ordinary local service business
Overall feel: clean, orderly, calm and quietly efficient

SPATIAL GEOGRAPHY
Establish clear, believable geography that stays reproducible from other camera angles:
- a long chrome rail of freshly pressed garments on hangers in thin clear plastic covers, running from the foreground into the room
- a counter at the front with a small bell and a neat stack of folded shirts
- behind the counter, a garment conveyor carrying more covered clothes
- a pressing table with a steam press at the back
- a shop window on the left with the street outside, soft and out of focus
No impossible architecture. No furniture that blocks movement. No change of scale from one side to the other.

ARCHITECTURE
- plain painted walls in soft grey
- a pale tiled floor
- a ceiling with flat panel lights

MATERIALS AND TEXTURE
Chrome, wire hangers, thin plastic film, cotton and wool garments, a laminate counter, tiles. Surfaces carry real wear; nothing looks freshly made, glossy or pristine.

PRODUCTION DESIGN
Primary objects:
- the rail of pressed clothes
- the counter
- the conveyor
Lived-in details:
- paper tags pinned to the garments
- the steam press
- a potted plant by the window
Objects feel accumulated over time. No excessive dressing, no symbolic props. Unoccupied: no people.

COLOUR IDENTITY
A cool, clean palette: soft greys, white, pale blue and steel, with the colours of the garments as the only accents. Never neon, never oversaturated.
Here: dominant soft grey and white; secondary steel and pale blue; accent the colours of the pressed garments.

LIGHTING DESIGN
Cool, neutral shop light from overhead panels, even and soft, with daylight from the shop window. Clean and orderly, no drama.
Primary source: cool, even light from the overhead panels
Secondary source: soft daylight from the shop window

CAMERA AND COMPOSITION
16:9 frame. Human eye-level perspective, natural 35 mm-equivalent view, minimal distortion, no fisheye. Layered depth: foreground, middle ground and background all readable. A wide or medium-wide master view: from beside the rail at eye level, looking along the pressed clothes towards the counter. The major anchors are visible together, with enough open floor to understand how people move through the space. The image must later serve for wides, mediums, close-ups, reverse angles, entrances and exits. No extreme angle that hides the geography.

ATMOSPHERE
Calm and quiet; a faint wisp of steam from the press at the back. The atmosphere comes from physical conditions, not digital effects.

PAINTERLY REALISM LOCK
Cinematic illustrated history: a semi-realistic digital painting with a painterly cinematic finish, between illustration and matte painting, neither a photograph nor a cartoon. Visible but controlled brushwork, soft painterly edges, rich tactile texture. Realistic proportions and anatomy, restrained, believable expressions. Physically believable, architecturally coherent, true to a real neighbourhood dry cleaner today, lived-in and understated. No fantasy architecture, no floating objects, no warped structures.

CONTINUITY LOCK
This image is the stable reference for the architecture, the dimensions of the space, the major fixtures, the openings, the light sources, the materials and the positions of objects. Later images must be able to reproduce this exact place.

NEGATIVE LOCK
No text, letters, signage, logos, brand names or watermarks. No people. No historical objects. No neon, no oversaturation, no HDR look, no fisheye, no duplicated fixtures.
```

## Takes

Round 2, 4 December 2026, 2 credits each at 2K. Candidates only: approved images go to `refs/`.

- **Round 2**, `gpt_image_2_6`, job `d1441fc7-dece-4525-9a7d-e714daf059fb`: Right content and no readable text (the tags are blank), but it came out as a photograph, against `look.md`. Retaken.
- **Round 2 retake**, `gpt_image_2_6`, job `3ababdce-c452-4351-ac58-81e8e0d5bb48`, with the round 1 treading room as a style reference: the same shop, now clearly painted (brushwork on walls, floor and ceiling), cool neutral light, blank tags. **Approved** by Obasi Peace, 4 December 2026: `refs/ENV_dry_cleaner.jpg`.
