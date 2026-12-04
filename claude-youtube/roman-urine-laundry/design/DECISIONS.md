# Why Ancient Romans Washed Their Clothes in Human Urine: decisions

Settled with the author. Started 2026-12-03.

| Decision | Choice |
| --- | --- |
| Format | Long-form YouTube, 1920×1080: a narrative history video for the author's channel, about 7:13: 6:53 of narration and a 20 s end screen. |
| Studio and branch | Claude YouTube, in `claude-youtube/roman-urine-laundry/`, on its own branch `roman-urine-laundry` cut from `main`. The author asked for every project to be a branch of its own with its own README (2026-12-03). |
| Script | Locked (3 December): `script.md`, the author's final version, written from her draft (`script_original.md`) and the fact-check (`FACT_CHECK.md`). 963 words, about 6:53 at 140 wpm. It keeps the Scene 6 correction (Suetonius: a tax on urine), the coin as "money", Pompeii and Martial; the jurors line and "You could walk through ancient Rome…" are out. Scene 5 reads "Fullers set up collection jars across the city and gathered from the public latrines": the fullers set out the jars but did not build the latrines (the author's change, 3 December). |
| Credit | Obasi Peace: "by Obasi Peace" on the README and in the description (the author's request, 2026-12-03). |
| Storyboard | Hers (`storyboard.pdf`, 4 December) is the master. The screenplay and `SEQUENCES.md` follow it shot for shot, with her shot numbers and titles. Where one of her shots holds two pictures, its set-ups are lettered (1.2a, 1.2b). It replaced the earlier plan of 56 shots, and with it the gags that broke her rule of humour from situations and reactions: the record scratch with "YES. PEE.", the "PEE TAX" stamp, the wink to camera, the bust looking at a urinal sign and the modern doorstep ending. |
| Look | Cinematic illustrated history (`look.md`): the art direction in her storyboard and the five reference pictures she sent on 4 December. A semi-realistic painterly finish, a warm earth palette, one strong motivated light, haze and layered depth. It replaced the draft Look A. |
| Build | Her production priorities: reference sheets for the characters and places first, then the key frames (the priority shots first), then animation in code from those stills, with no video model (her decision, 4 December 2026): layers moving at different speeds for depth, camera moves, environmental movement and painted key poses, rendered frame by frame from source like the Crownfall films (`look.md`, Motion); then the edit with narration, music and effects. Every shot moves; nothing is a still. |
| Reference designs | Round 1 (4 December), `prompts/refs/`, written by `tools/refs.py`: a full-length casting image for each of the six characters and an empty plate for five places, each from Nano Banana Pro (A) and GPT Image 2.6 (B), plus a four-view sheet for the jar, the coin and the revenue box. That made 25 images at 2 credits each, 50 credits in all. The author's AI Film templates (`character-sheet.md`, `environment-reference.md`, `prop-reference.md`) were written for a photoreal film. Here their structure is kept and the realism lock is swapped for the painterly look. The three-panel character sheets come in round 2, built from the casting images she picks. |
| Round 1 picks | Approved by the author on 4 December ("Proceed" on the recommendations): B for the cast and the places, except the citizen (A, for the brown tunic); the jar as it is; the coin and the revenue box redone. |
| Image model | GPT Image 2.6 at 2K, quality high, for the reference designs from round 2 on: it paints closest to her reference pictures and spells the coin's legends correctly. |
| Reference designs, round 2 | 4 December, within the 40-credit budget she set: 16 images, 32 credits. Six three-panel character sheets on her template, built from the approved casting images; the chamber at night, the treasury, the battlefield, the dry cleaner (retaken once, as the first came out photographic), and the urinals of Paris around 1870 and Rome around 1900; the coin with its real legends (IMP CAESAR VESPASIANVS AVG / COS ITER TR POT), the revenue box as a Roman strongbox, and the toga before and after. |
| Reference images | Approved by the author on 4 December 2026: 27 images (six casting images and their character sheets, eleven places, four props), in `refs/` with an index (`refs/README.md`). Every frame a character, place or prop appears in is built from them. The copies are JPEGs at quality 95 (40 MB); the PNG originals stay on Higgsfield under their job ids, which are what a generation takes as its reference. |

## Open: to settle with the author

| Question | Options on the table |
| --- | --- |
| Voice | The author's own recording, or a generated voice. Either way it becomes the clock. |
| On-screen text | Her storyboard has only *Pecunia non olet* and the urinal names. The alternative is to add a few small labels: Vespasian's name and dates, Titus, Pompeii, the Martial quote. |
| End screen | Proposed: hold her closing frame (9.5) for 20 s under the end-screen elements, so nothing new happens after the last line. |
| My additions | Things her storyboard leaves open, each to confirm: following the customer's white toga as the one garment from Scene 2 (2.3–8.6); the fuller on the citizen's doorstep at 9.3, echoing "knocked on your door"; a real photo at 3.4; and the urinals at 7.6 painted from 19th-century photographs. |
