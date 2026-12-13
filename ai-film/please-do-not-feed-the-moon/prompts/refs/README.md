# Reference prompts

One file per reference image, filled from the author's templates (`.claude/skills/cines-engine/assets/ai-film/`) with the facts in `design/REFERENCE_PLAN.md` and the look in `design/BIBLE.md`. All v1. **Wave 1 generated on 13 December** (C01a, P03, P01, P02, P06, M01: three candidates each on Nano Banana 3 in the Higgsfield project Runtime Hackathon; board `out/refs/BOARD_refs_wave1.jpg`), waiting for the author's picks; the rest wait for those picks. Each step waits for the one before it to be approved; an image attached as `@Image N` is the approved one.

| Step | File | Reference | Attach |
| --- | --- | --- | --- |
| 1 | `CHAR_C01a_fisherman_casting.md` | The fisherman, cast (three views on grey) | none |
| 1 | `CHAR_C01b_fisherman_sheet.md` | His character sheet, the template verbatim | C01a |
| 2 | `PROP_P03_small-float.md` | The small green float | none |
| 2 | `PROP_P04_giant-float.md` | The giant green float | P03 |
| 2 | `PROP_P05_hook-and-line.md` | The celestial hook and line | P04 |
| 3 | `PROP_P01_boat.md` | The boat with its fixed dressing | none |
| 3 | `PROP_P02_rod-and-reel.md` | The rod and reel | none |
| 3 | `PROP_P06_belt-knife.md` | The belt knife in its sheath | none |
| 4 | `MOON_M01_closed.md` | The moon, closed, on the night sky | none |
| 4 | `MOON_M02_eye.md` | The whole moon an open eye (one change to M01; v2, 13 December; iris A, B or C to pick) | M01 |
| 5 | `ENV_E01_ocean-master.md` | Ocean master, 01 PEACE (shot 01's first frame) | P01, C01b |
| 5 | `ENV_E04_empty.md` | Empty ocean, 04 ABSENCE (one change to E01) | E01 |
| 5 | `ENV_E05_disturbed.md` | Disturbed ocean, 02 DISTURBANCE (one change to E01) | E01 |
| 5 | `ENV_E02_overhead.md` | Overhead water plate | P01 |
| 5 | `ENV_E03_water-level.md` | Low water-level plate | P01 |

When one is sent, the exact text goes in `prompts/sent/<ID>_v1.txt` and the take is logged under its file's "Takes".
