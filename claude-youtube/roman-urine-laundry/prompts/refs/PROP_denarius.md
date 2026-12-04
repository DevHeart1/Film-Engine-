# The coin: a silver denarius of Vespasian, struck at Rome in AD 70

Round 2 reference, redone (round 1's prompt is in `round1.json`). Appears in: 6.5a–7.5b.

Models: `gpt_image_2_6` (resolution 2k, quality high), 16:9. Written by `../../tools/refs.py`.

## Prompt

```text
PROP REFERENCE: the coin: a silver denarius of Vespasian, struck at Rome in AD 70

Create a film-production prop reference image of the coin: a silver denarius of Vespasian, struck at Rome in AD 70, painted in the documentary's style: Cinematic illustrated history: a semi-realistic digital painting with a painterly cinematic finish, between illustration and matte painting, neither a photograph nor a cartoon. Visible but controlled brushwork, soft painterly edges, rich tactile texture. Realistic proportions and anatomy, restrained, believable expressions. This is an EXACT CONTINUITY REFERENCE for an illustrated history documentary set in Rome around AD 70: one specific physical object that must stay identical across scenes, camera angles, lighting and generated video clips. Not advertising, not a product shot, not loose concept art.

PROP IDENTITY
Function: a Roman silver coin from the first payment of the urine tax
Story function: the coin Vespasian holds under Titus's nose: "Yet it comes from urine." It fills the frame at 7.5a.

CORE DESIGN
- a small, slightly irregular round silver coin, thin, struck by hand
- obverse: the laureate head of Vespasian in profile facing right, with his heavy, lined features, receding hair and thick neck; a laurel wreath tied at the back with two ribbons
- reverse: Pax, the goddess of peace, standing and facing left, holding an olive branch in her right hand and a caduceus in her left
- a beaded border on both faces

LETTERING
The only lettering is the coin's own legends, in small raised Roman capitals following the edge: on the obverse, IMP CAESAR VESPASIANVS AVG; on the reverse, COS ITER TR POT. Spell them exactly, with no extra, missing or invented letters. Where a letter is too worn to render cleanly, leave it worn smooth rather than invent one.

MATERIAL AND COLOUR LOCK
Silver, softly worn to a satin shine on the high points, with dark grey toning in the recesses. Not gold.

AGE AND CONDITION
Circulated for a few years: worn high points, a few small nicks on the edge.

UNIQUE IDENTITY MARKERS
- a slightly flattened edge on one side of the flan
- a small nick at the edge near the back of the head

SCALE
About 18 mm across and 2 mm thick, about the size of a small modern coin.

STATE
Clean, as handed over in payment.

REFERENCE-SHEET COMPOSITION
One clean sheet showing the SAME EXACT OBJECT several times in one row, evenly spaced and at the same scale, from left to right: the coin tilted at a three-quarter angle; the obverse straight on; the edge seen side-on; the reverse straight on; and on the right, larger, a close-up of the obverse portrait and its legend, for the shot where the coin fills the frame. The views are not labelled: no captions, titles, numbers or words under or beside them.

BACKGROUND, LIGHT AND CAMERA
A plain neutral mid-grey seamless background, about #808080. No table, no hands, no people, no other objects, no scenery. Neutral, soft, even reference light with gentle fill and a soft contact shadow, revealing the construction; no dramatic or coloured light. Natural perspective, about 50–85 mm equivalent; the whole object readable and in focus. 16:9 frame.

IDENTITY CONSISTENCY
Every view shows the exact same physical object, as if one object were turned in front of the camera: the same shape, proportions, materials, colours, wear and markers. Its physical behaviour matches its real material: real weight, real thickness, real gravity.

NEGATIVE LOCK
No alternative designs between views, no colour or proportion changes, no duplicated or missing parts, no floating pieces, no glossy advertising look, no dramatic background, no hands, no people, no captions or labels, no logos, no cartoon.
```

## Takes

Round 1, 4 December 2026, 2 credits each at 2K. Candidates only: approved images go to `refs/`.

- **A** `nano_banana_pro`, job `65df3c16-bee5-4414-b597-c007588120b4`: A laureate head facing right and Pax with a branch on the back (a real Vespasian type). But the legend is garbled ("VESPASIN … VESPASIANA") and the sheet printed view labels. Redo, asking for the real legend IMP CAESAR VESPASIANVS AVG with `gpt_image_2_6`, which spells better.
- **Round 2**, `gpt_image_2_6`, job `e22da53a-956f-4af9-adc7-579773b091a7`: Legends now right: IMP CAESAR VESPASIANVS AVG round the laureate head, COS ITER TR POT round Pax with branch and caduceus (Rome, AD 70). No captions. **Approved** by Obasi Peace, 4 December 2026: `refs/PROP_denarius.jpg`.
