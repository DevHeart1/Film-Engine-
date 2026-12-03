# Why Ancient Romans Washed Their Clothes in Human Urine

*Why Ancient Romans Washed Their Clothes in Human Urine*, by Obasi Peace. A narrative history video for YouTube, about 7:11 long.

Rome's laundry workers, the fullones, trod other people's clothes clean in tubs of stale urine. A city supplied it through pots left in the streets and its public latrines. Then Emperor Vespasian taxed it, held the first coins under his son's nose and said, "Yet it comes from urine."

The video follows:
- a modern dry cleaner with a secret ingredient;
- Rome's clothing problem, and the fullones who solved it;
- inside a fullonica, where the laundry is trodden in tubs (the workshops survive at Pompeii);
- why it works: urea breaks down into ammonia, helped by alkalis and fuller's earth;
- Rome's strangest supply chain;
- Vespasian's tax on urine and Titus's objection;
- the coin moment and *Pecunia non olet*, down to the vespasiennes of Paris;
- how the clothes stopped smelling: rinsing, brushing, sulphur bleaching;
- one question for the viewer.

## Status

In pre-production on the branch `roman-urine-laundry`.

| Done | To do |
| --- | --- |
| Script locked (`design/script.md`), after a fact-check (`design/FACT_CHECK.md`) | Obasi Peace reads and approves the screenplay |
| Screenplay written (`design/screenplay.txt`): every scene, action, on-screen text and sound cue around the narration | |
| Nine scenes and 56 shots planned (`design/SEQUENCES.md`) | Choose the voice and record the narration |
| Look A drafted (`design/look_a.md`) | Draw looks as the same three moments and choose one |
| Sound plan and pronunciations (`audio/README.md`) | Generate pictures, edit, score, mix |
| Titles, thumbnail ideas, chapters and description drafted (`publish/`) | Thumbnails, captions, master |

What is still open is listed in `design/DECISIONS.md`.

## Watch

Nothing is rendered yet. The video will be built into `out/`, which is kept out of git, and sent to the author.

## How it is built

- **Script:** Obasi Peace's, locked on 3 December (`design/script.md`). Her draft (`design/script_original.md`) was checked against the ancient sources, and three fixes went into the final version:
  - Suetonius describes a tax on urine, not on "public conveniences";
  - the urine was collected by fullers' street pots and from latrines, not by a city-run system;
  - Suetonius says "money", not gold coins.
- **Picture:** planned shot by shot in `design/SEQUENCES.md`, in the draft look `design/look_a.md`. Real photos are used for the evidence beats: Pompeii's fullonicae, the sulphur-frame fresco, a Paris vespasienne.
- **Sound:** narration as the clock, a plucky history bed, story effects, mixed to −14 LUFS (`audio/README.md`).

## Layout

| Path | What it is |
| --- | --- |
| `design/brief.md` | The brief: what, for whom, length, deliverables |
| `design/DECISIONS.md` | What the author has settled, and what is still open |
| `design/script_original.md` | The author's draft, as submitted |
| `design/script.md` | The locked narration |
| `design/screenplay.txt` | The screenplay: sluglines, action, supers, inserts and the narrator's lines, word for word from the script |
| `design/FACT_CHECK.md` | Every change with its reason, claims checked, claims to avoid, bonus facts, sources |
| `design/SEQUENCES.md` | Nine scenes, 56 shots: narration cue, picture, on-screen text |
| `design/look_a.md` | Draft look: style prompts, characters, real-image beats, honesty notes |
| `audio/README.md` | Voice direction, pronunciation, music, effects, mix targets |
| `publish/` | Titles and thumbnail pairs, chapters, description |
| `film/`, `tools/`, `thumbs/` | Empty until the build starts |

## Credits

- **Script:** Obasi Peace.
- **Fact-check, plan and packaging:** Claude.
- **Historical sources:** Suetonius (*Life of Vespasian* 16, 23), Cassius Dio (*Roman History* 65(66).14), Martial (*Epigrams* 6.93) and Pliny the Elder (*Natural History* 35). Modern sources are in `design/FACT_CHECK.md`.
- **Voices, music, sounds, fonts and images:** to be credited, with their licences, as they are made or chosen.
