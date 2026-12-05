# The hardest movements: generated, then reused

Her direction (5 December 2026): where a movement is too hard to animate in code (walking, certain actions), generate that part alone, then reuse it or its motion elsewhere, and blend it into the code animation. The rest stays as it is: painted key poses, in-betweens, the 2.5D camera, and the effects from `film/motion.py`.

**Status: proposed, not made.** Nothing below has been generated; each clip is quoted here first, and made only after her yes.

## Why these movements

The in-betweens made in code (`film/tween.py`) were tested on the pose pairs. They carry small movements cleanly, such as Vespasian's smile (K15 to K16). Larger movements ghost half-way, with two images showing at once: Titus drawing back (K13 to K14), Vespasian's arm going from the box to his chin (K11 to K12), and the citizen lifting his tunic (K20 to K21). Walking and passing jars hand to hand cannot be painted as two poses at all. These are the movements below.

## How a clip is made and used

- **From our own frames.** Each clip starts on a key frame, and ends on one where there is a second pose. So it opens and closes on the painted pictures, and cuts in and out of the code animation without a jump.
- **Short and silent.** 5 s, no generated sound: the sound is made in the mix (`audio/README.md`).
- **Reused.** A clip is used whole where it belongs. A cycle (a stride, a tread, a hand-off) is also cut out of its background and looped over a code-panned plate, so one clip can fill several shots and the figures in the background.
- **Finished in code.** Every clip goes through the same lens finish, grade and camera float as the code shots, so they match.

## The shortlist

| Clip | Shot | From | Movement | Reused for |
| --- | --- | --- | --- | --- |
| M1 | 7.3 The smell test | K13 to K14 | Titus leans in, sniffs, draws back shaking his head | 7.3 |
| M2 | 7.2 The coin | K11 to K12 | Vespasian's hand comes up out of the box with a coin, to his face | 7.2 |
| M3 | 9.4 The question | K20 to K21 | The citizen looks from the jar down to the stained tunic, lifting it | 9.4 |
| M4 | 5.4 On the move | K7 | The fuller walks with the jar on his shoulder, the camera tracking with him | 5.4; his stride, looped, for any carrier in Scene 5 |
| M5 | 5.4 The supply chain | K6 | The fuller lifts a full jar from the doorway onto his shoulder | 5.4, cutting on the action into M4 |
| M6 | 5.5 Commercial operation | K8 | Workers pass jars hand to hand into the workshop | 5.5; the hand-off, looped, behind other workshop shots |
| M7 | 3.4, the dissolve | K4 | The workers tread the cloth in the stalls | 3.4; the tread, looped, for every treading shot |

## The model and the price

Quoted on Higgsfield, 5 December 2026, for a 5 s clip with a first and a last frame:

| Model | Picture | Credits a clip |
| --- | --- | --- |
| MiniMax H3 | 2K | 10 |
| Minimax Hailuo 2.3 | 1080p (6 s) | 10 |
| MAGI-2 | 1080p | 12.5 |
| FLUX 3 Video | 1080p | 40 |
| Seedance 2.5 | 720p / 1080p | 35 / 80 |
| Cinema Studio 3.0 | 1080p | 65 |

**Proposed:**

1. **A test, 20 credits.** M1 (the hardest: the largest movement and two faces) on MiniMax H3 and on Hailuo 2.3. She sees both, and the model that keeps the painted look and the faces best makes the rest.
2. **The other six, 60 credits.** M2 to M7 on that model.
3. **Retakes, up to 20 credits.** Only where a clip fails: a face drifting from its sheet, hands, the jar changing shape.

**Cap: 100 credits.**
