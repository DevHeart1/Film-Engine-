# Please Do Not Feed the Moon: the reference set

The PDF's asset locks A01–A06 turned into the reference images the takes will cite as `@Image N`, in the author's templates (`.claude/skills/cines-engine/assets/ai-film/`). **Nothing here has been generated.** Each prompt is in `prompts/refs/`, ready for the author's go; who generates them, and on which model, is the author's call.

Rules from the earlier films that shape this set:

- **One candidate each.** Shown before anything else is made.
- **An invented man is cast first**, then his sheet is made from the approved casting with the template word for word (*The Weight of Heaven*, *TWELVE*, *The Forest on the Wall*).
- **Identity sheets are lit flat on grey** (the fisherman, the props). **Anything that opens a shot is lit like the film** (the ocean plates, the moon), because a take copies the light of its first frame and its place references.
- **The state a reference shows beats the words.** So the moon has two references, closed and open, and only shots 18–20 ever get the open eye. The ocean has its normal, disturbed and empty states as separate plates.
- **Whatever an image shows comes back.** No labels, no text, no stray props on any sheet; crop to the one view a take needs before attaching.
- **Seven references at most** in one take.

## The set (15 images)

| ID | Reference | PDF lock | Template | Lit | Made from | Shots |
| --- | --- | --- | --- | --- | --- | --- |
| C01a | The fisherman: casting still (full figure, head and shoulders, profile) | A01 | Casting (as *The Forest on the Wall*'s C01) | Flat, grey | Text only | — |
| C01b | The fisherman: character sheet | A01 | `character-sheet.md`, verbatim | Flat, grey | C01a | 01–17, 19–20 |
| P01 | The boat, with its fixed dressing (oar, bucket, tackle box, bait tin) | A02 | `prop-reference.md` | Flat, grey | Text only | every shot but 18, 21, 22 |
| P02 | The rod and reel | A02 | `prop-reference.md` | Flat, grey | Text only | 02–11 |
| P03 | The small green float | A05 | `prop-reference.md` | Flat, grey | Text only | 01, 03–08, 11 |
| P04 | The giant green float | A05 | `prop-reference.md` | Flat, grey | P03 attached | 15–20 |
| P05 | The celestial hook and its line | A06 | `prop-reference.md` | Flat, grey | P04 attached | 15–16, 19–20 |
| P06 | The belt knife in its sheath | A01/A02 | `prop-reference.md` | Flat, grey | Text only | 11 |
| M01 | The moon, closed: the full disc with its one faint fold | A04 | Prop template's structure, set on night sky (see below) | Like the film | Text only | 09–12, 18 (first frames) |
| M02 | The moon, the eye open | A04 | M01 with one change | Like the film | M01 (edit) | 18–20 only |
| E01 | Ocean master: 01 PEACE (boat and man small, moon upper right) | A03 | `environment-reference.md` | Like the film | P01, C01b attached | 01, 05, 13; the base of E04 and E05 |
| E02 | Overhead water plate (straight down on the boat, the reflection beside it) | A03 | `environment-reference.md` | Like the film | P01 attached | 07 |
| E03 | Low water-level plate (the camera at the waterline, the reflection running to it) | A03 | `environment-reference.md` | Like the film | P01 attached | 03, 08 |
| E04 | Empty final plate: 04 ABSENCE | A03 | E01 with one change | Like the film | E01 (edit) | 21 |
| E05 | Disturbed plate: 02 DISTURBANCE (moon three times larger, sea gone still) | A03/A04 | E01 with one change | Like the film | E01 (edit) | 09–10 |

**Free, not generated:** the float scale comparison (P03 beside P04, the boat and the man at one scale, with a scale bar) is drawn here in code from the approved sheets, and the PDF's "underwater contact and loaded line geometry" for the hook is settled on a free board before shot 19 is packaged.

**Optional, only if the author asks:** an expression sheet for the fisherman (neutral, excited, terrified, head and shoulders). The PDF lists those expressions; *The Weight of Heaven* found that a close shot comes back in the stance its sheet shows, so an expression is better written in each shot's prompt than fixed in a reference.

## Order (each step waits for the one before it to be approved)

1. **C01a** casting → **C01b** sheet.
2. **P03** small float → **P04** giant float (P03 attached for the silhouette) → **P05** hook and line (P04 attached for the line).
3. **P01** boat, **P02** rod and reel, **P06** knife (independent of each other).
4. **M01** moon closed → **M02** the eye (an edit of M01: one change).
5. **E01** ocean master (P01 and C01b attached) → **E04** empty and **E05** disturbed (edits of E01: one change each, so the camera, horizon and moon stay exactly placed) → **E02** overhead and **E03** water level (P01 attached).
6. Free: the scale comparison board.

Sizes: sheets 16:9 at 2K. Plates and the moon 16:9 at 4K if the model allows (they may open shots, and the film is native 16:9).

## What each reference must show (the facts every prompt copies)

### C01 The fisherman (A01)

- An invented man of about 70; must not resemble any real person.
- **A white man** (the author, 12 December): fair skin weathered by a lifetime at sea, wind-burnt and ruddy across the cheeks, nose and ears, a few faint sun spots and fine broken veins on the cheeks; deep-set, pale grey-blue eyes under a heavy brow; a long, straight nose; high, bony cheekbones; thin lips; a long jaw under the beard.
- Weathered, wind-burnt face with deep lines at the eyes and across the brow; tired, heavy-lidded eyes; a short grey beard, trimmed close (about 1–2 cm), mostly grey with a little dark; short grey hair, thinning at the crown; **no hat** (the author, 12 December).
- Lean and wiry, about 1.75 m, shoulders slightly stooped; big, work-worn hands with cracked knuckles.
- **Wardrobe (v2, the author's reference photo of working fishermen, 12 December; its shapes, not its colours):** heavy bib-and-brace fishing overalls of thick rubberised waterproof fabric, faded dark charcoal, the bib high on the chest, wide legs falling over the boots, double knees, two wide dark grey elastic braces with plain dull buckles, no labels; under them a worn, faded dark brown fleece pullover, long-sleeved, short zip open, hood down; long dull dark navy rubber fishing gloves over the cuffs; short dark brown rubber deck boots with pale tan soles. No orange, no high-visibility tape, no brand marks. The photo shows real people, so it is never attached or committed.
- **Belt and knife:** a worn brown leather belt round the waist over the overalls, just below the bib; the sheathed belt knife (P06) on his **right hip**, handle up and forward, easy to reach with the right hand.
- Nothing else: no hat, no jacket, no jewellery, no watch, no glasses, no life jacket.

### P01 The boat and its dressing (A02)

- A small, old, clinker-built wooden rowing boat, about 4.2 m long and 1.5 m across, no motor.
- Bare, weathered timber, dark brown-grey and darker where wet; paler weathered wood (`#95785B`) on the worn gunwales and seat tops; no paint, no name, no number, no lettering.
- Three seats (thwarts): bow, middle, stern. Two iron oarlocks.
- **The reinforced bow crossbeam:** a heavy oak beam about 1.2 m long across the bow, just forward of the bow seat and just under the gunwale, strapped with dark iron bands and bolted, its two ends standing out about 15 cm through both sides of the hull. This is where the hook catches (shot 19): it must read clearly from the side, the bow and below.
- **Fixed dressing, always in the same place:** one long wooden oar lying along the starboard (right) gunwale; an empty, dented galvanised bucket on the floorboards by the stern seat, to the left; a battered small tackle box under the middle seat; a small open bait tin, nearly empty, beside the bucket.
- Views: hero three-quarter, bow (front), port side (profile), stern (back), and a top-down plan as the detail view (for the overhead shot).

### P02 The rod and reel (A02)

- An old handheld sea rod about 2.1 m long, dark brown glass-fibre blank, scuffed, with plain metal guides; a cork grip darkened and worn smooth by his hands.
- An old fixed-spool reel of dark grey metal, scuffed to bare metal at the edges, with a folding handle and a wire bail; clear monofilament line on the spool, threaded through the guides to the tip.
- No float, hook or lure on it in the reference (the float is P03). No brand marks.

### P03 The small green float (A05)

- A classic oval fishing float about 6 cm tall and 3.2 cm across at its widest, egg-shaped, slightly longer than an egg.
- **Painted emerald (`#18864D`), matte,** with one narrow dark band (near-black, about 4 mm) round its widest part; small scuffs showing pale wood at the lower end.
- **Line attachment:** a small dark wire eye at the top, the clear line threaded through it; a short dark wire loop at the bottom for the hook link.
- Painted balsa; light; matte; **non-luminous** — it never glows.
- Default state dry. (Wet and bobbing is written in the shots.)

### P04 The giant green float (A05)

- **The same silhouette, proportions and band position as P03,** about 100 times larger: about 6 m tall and 3.2 m across.
- Aged and heavy: thick, matte emerald paint, cracked, chipped and worn back in places to dark, dense, ancient timber beneath; the dark band a broad ring of dark, pitted metal.
- A heavy dark iron eye at the top with the immense line tied through it; a heavy iron loop at the bottom, from which the hook's line runs on.
- Weathered and imposing, never glossy, **never glowing**.

### P05 The celestial hook and line (A06)

- A dark, ancient forged hook: a J-shape about 2.4 m along the shank with a gape of about 1 m, a barbed point, and a heavy ring eye at the top.
- Near-black forged iron, pitted and hammered, dull grey wear on the outside of the bend; no orange rust, no barnacles, no weed, **no organic lure**, no bait.
- **The immense line:** one single line, about 8 cm thick, dark grey, smooth and wet, tied through the hook's eye; it rises to the giant float's bottom loop about 6 m above the hook and on, through the float, toward the sky.
- Views: hook profile (the silhouette), front, three-quarter, and the full rig (hook, line and giant float together, small) as the detail view.

### P06 The belt knife (A01/A02)

- A plain fixed-blade working knife, about 22 cm overall: an 11 cm carbon-steel blade, dark with patina and a bright, honed edge; a weathered wooden handle with two brass rivets.
- A worn brown leather sheath with a belt loop, darkened by salt and handling.
- Views: the knife in its sheath, the knife drawn (front and side), and the sheath alone.

### M01 The moon, closed, and M02 the eye (A04)

The templates have no form for a sky body, so M01 and M02 keep the prop template's sections (identity, design, material, colour, markers, scale, state, locks) but replace its grey background and studio light with the film's night: **the moon on a black night sky, lit by the sun as a real full moon is, seen through the film's camera.**

- **M01:** a real-looking full moon, silver-grey (`#C1CDD3` in its highlands), craters and dark maria where a full moon has them, filling about two thirds of the frame's height. Across the whole disc, edge to edge through its middle, one long, faint seam, like the line where two closed eyelids meet, pressed into the lunar dust: the whole moon is a closed eye (the author, 13 December). Readable only when you look for it. Nothing open, no eye, no mouth, no glow.
- **M02:** M01 with one change: the seam has torn open and the crust has peeled back as lids, and **the whole moon is the eye**: the eyeball fills the disc, the moon itself, grey, wet, veined red-black from the raw corners at its left and right edges; an iris about two thirds of the moon's width; a black, ragged pupil with faint stars inside. Cosmic horror, photoreal, never cartoon. The iris colour waits for the author's pick (`out/previs/BOARD_moon_eye.jpg`: A emerald `#18864D`, B lunar grey with an emerald ring round the pupil, C lunar grey). Whatever its colour, the iris is material: **no glow, no light from it.** Everything else in the frame stays as in M01.
- Never: a mouth, teeth, tentacles, a face, a body, limbs, coloured light.

### E01–E05 The ocean (A03)

- **The location:** open sea at night, no shore, no other boats, no lights. Low swell, a clear horizon, sparse stars, one full moon. A few thin clouds near the moon at most.
- **E01 master (01 PEACE):** eye level about 1.5 m above the water, 32 mm, level horizon about two thirds of the way down the frame (sea in the lower third, sky above). The boat side-on in the left third, its bow toward frame right, a fifth of the frame wide or less; the fisherman seated at the stern, rod in hand, a small dark figure. The moon low in the upper right (about 10° up: its centre seven tenths across and a quarter of the frame down; a 32 mm frame with the horizon two thirds down holds only about 16° of sky), its disc about a twentieth of the frame wide; its reflection a broken silver column on the swell running down from the horizon toward the camera, to the right of the boat. This is shot 01's first frame.
- **E02 overhead:** straight down from about 15 m on 32 mm. Black, glassy water with the faint texture of a low swell; the boat small and off-centre, as in *Dunkirk* #152; the fisherman seated at the stern seen from above, the rod out over the side, the line taut down into the water; beside the boat, the moon's reflection as a soft silver shape on the water. No float visible (it is under the water at shot 07).
- **E03 water level:** the camera about 10 cm above the water on 27 mm. The surface fills the lower half, each swell catching silver; the reflection column runs from the horizon straight toward the camera; the moon above it; the boat at the left in the middle distance, side-on, him a dark shape in it.
- **E04 empty (04 ABSENCE):** E01 with one change: the boat and the man are gone, the sea and reflection continue where they were. Camera, horizon, moon, stars and light unchanged.
- **E05 disturbed (02 DISTURBANCE):** E01 with one change: the moon is three times larger in the same place (its lower edge still above the horizon), its light harder and brighter on the water and the boat; the sea has gone mirror-still (no swell, a perfect reflection); thin clouds drawn in streaks toward the moon. The boat and man unchanged. No rising droplets in the plate (they are action, written in shot 10).
