# Sound: Why Ancient Romans Washed Their Clothes in Human Urine

A plan, not yet recorded or mixed. The shared pipeline (voice, score, effects, mix, loudness) is in `.claude/skills/cines-engine/references/sound.md`.

## Voice

Not chosen yet: the author's own recording, or a generated voice.

**Her direction for the narrator** (5 December 2026, word for word):

> A lively, confident, expressive male narrator with a warm, slightly gritty voice and natural conversational delivery. Sound like an entertaining, witty friend telling someone an unbelievable historical story.
>
> Be energetic, engaging and full of personality. Use playful sarcasm, subtle humour, curiosity and genuine excitement. Speak naturally, never like a formal documentary narrator, news presenter or history teacher.
>
> Vary your pace, pitch and emphasis to create suspense, surprise and anticipation. Use meaningful pauses before shocking or funny revelations. Let amusing moments land naturally. Sound genuinely fascinated by the story, as though you can't believe what you're telling the listener.
>
> Keep the delivery bold, charismatic, spontaneous and emotionally expressive without becoming theatrical. Every sentence should feel alive and keep the listener curious about what comes next.
>
> The overall feeling: fascinating history told by your most entertaining friend. Make people want to hear the next sentence.

**Two samples compared** (5 December, her files `AUD-20261205-WA0008` and `-WA0009`, the same 66-word test passage; measured, not judged by ear: transcribed locally with Whisper, pitch and pauses with Praat):

| | WA0008 | WA0009 |
| --- | --- | --- |
| Pace | 172 words a minute | 165 words a minute |
| Pitch | deeper, about 124 Hz, more chest | higher, about 144 Hz, more forward |
| Sentence ends | mostly falling hard (7 to 10 semitones): a narrator's full stops; "Human urine." and "tax it" dry and flat | lifted or left hanging: "the strange part" and "It actually worked" rise, "tax it" rises sharply, as if he can't believe it |
| Room after a reveal | 0.31 to 0.35 s | 0.36 to 0.42 s |
| Grit (roughness) and range | the same | the same |

Closer to her direction: WA0009, for its excitement, disbelief, conversational lifts and longer beats after the reveals. WA0008 is the warmer, deeper voice. Her ear decides.

**Her Scene 5 take** (5 December, `AUD-20261205-WA0071`, kept out of git in `out/cache/`): Scene 5 word for word, 24.5 s, 61 words, so about 149 words a minute, and −20.2 LUFS as it came. Its pitch (median about 133 Hz) is between the two samples, so the measurement does not say which voice it is. The format test (`../film/proof_format.py`) is timed to it.

- **Pace:** about 140 words a minute in the plan; both samples run at 165 to 172, which would bring the narration to about 5:35–5:50 instead of 6:53. Whatever the pace, the take is the clock.
- **Pauses:** about half a second after every punchline ("Yes. Somebody's pee.", "Business as usual.").
- **Scene 7:** drop to a quieter, conspiratorial tone for the quote.
- **Timing:** once the take exists, it becomes the clock. Take word times from it, and anchor every shot and sound cue in `../design/SEQUENCES.md` to a word.

### Pronunciation

If the voice is generated, put the respellings straight into its text.

| Word | Say it |
| --- | --- |
| fullones | fool-LOH-nays |
| fullonica / fullonicae | fool-LOH-nih-kah / fool-LOH-nih-kye |
| Vespasian | ves-PAY-zhun |
| Suetonius | swee-TOH-nee-us |
| Titus | TY-tus |
| Martial | MAR-shul |
| Pompeii | pom-PAY |
| urea | yoo-REE-uh |
| Pecunia non olet | peh-KOO-nee-ah nohn OH-let |
| vespasiennes | ves-pah-ZYEN |
| vespasiani | ves-pah-ZYAH-nee |

## Music

The sound notes in her storyboard set the cues.

- **The score:** cinematic and warm, with strings, lyre or harp and frame drums. Light and curious under the narration, with room for small playful accents. Not a comedy bed.
- **1.3:** a sudden sting on the reveal.
- **3.6b:** a brief comic accent after Martial's joke.
- **Scene 4:** restrained.
- **6.2:** military drums for the civil war, then quieter palace music from 6.4.
- **7.2–7.4:** the music drops almost completely during the exchange.
- **7.5a:** a subtle accent after the punchline.
- **9.5:** let the last question land. The music resolves under the end screen, with nothing after the last line.

## Effects

Her sound notes, scene by scene. Shot numbers are from `../design/SEQUENCES.md`.

| Scene | Sounds |
| --- | --- |
| 1 | Modern shop ambience: a till, a radio far off (1.1–1.2a). Then an ancient marketplace (from 1.4a). |
| 2 | Market chatter, footsteps, carts, animals and distant conversations. |
| 3 | Water splashing and squelching under the feet (3.3), footsteps, liquid pouring (3.5), workshop ambience. |
| 4 | Subtle liquid and bubbling textures under the narration. Keep it restrained. |
| 5 | Street ambience, footsteps, ceramic jars clinking (5.5), workshop sounds. |
| 6 | The drums of 6.2, then quiet palace ambience, and the strongbox set down (6.5a). |
| 7 | Near silence for the exchange: a sniff (7.3), the coin dropped back in the box (7.5b). A 19th-century street for 7.6a. |
| 8 | Running water (8.2), fabric movement, brushes (8.3), fire crackling under the sulphur (8.5), gentle workshop ambience. |
| 9 | An evening street, the workshop winding down, a door opening (9.3). |

## Mix

- Music about 15 dB under the voice.
- Story effects 12–15 dB under the voice.
- −14 LUFS integrated, −1 dBTP.
