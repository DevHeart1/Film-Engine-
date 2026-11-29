# Sound: Firstborn in an African Home

The soundtrack has three parts, mixed for YouTube:

- **The voice:** the author's narration, `out/vo/narration.wav` (401.5 s).
- **The music:** a warm, playful bed with Afro-pop colour, a gentler sincere variation for the honest part and the advice, and a closing bed that ends on its own chord.
- **The effects:** cartoon-clean and quiet.

The video runs 409.5 s; the last 8 s are an end screen with music only. Every sound is named on the narration clock and placed from data, never by hand.

## Build

```
EP=/home/user/leonxlnx/earshot/.venv/bin/python
python3 tools/lyria.py                 # music takes (Lyria 3.5; made: 5 of 8 requests used)
$EP tools/score_check.py               # listen to the takes: tuning, key, tempo, shape, earshot -> audio/score/check.json
$EP tools/synth_sfx.py                 # every effect -> audio/sfx/*.flac + audio/sfx/plan.json (source of each)
python3 tools/sfx_check.py             # earshot on every effect -> audio/sfx/check.json
python3 tools/cues_draft.py            # audio/cues_draft.json (used only when out/cuesheet.json is missing)
uv run tools/build_mix.py              # -> out/mix/firstborn_mix.wav, out/mix/stems/{voice,music,fx}.flac, out/mix/report.json
python3 tools/listen_mix.py            # earshot on the beds and the busiest windows -> out/mix/listen.json
```

- **`build_mix.py`** needs `pyloudnorm`, which the earshot venv does not have, so run it with `uv run` (the script declares its own dependencies). It reads the Engine's `out/cuesheet.json` (from `node tools/cuesheet.js`), or `audio/cues_draft.json` until that exists; `--sheet PATH` forces either one. Any cue or bed name the sound map does not know is printed as `MISSING` and recorded in `report.json`. A mix takes about 1.5 minutes.
- **`synth_sfx.py`** runs `earshot make`, which is deterministic by seed, and plays earshot's real instrument notes.
- **Memory:** do not run a mix, a render and an earshot batch at the same time (15 GB of RAM, no swap).

Mux over the picture with `-c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart`.

## Files

| Path | What it is |
|---|---|
| `score_plan.json` | The five Lyria takes (prompts, what each came back as) and the five beds (take, transposition, windows, loop, levels, why). |
| `score/T1-T5.mp3`, `score/*.json`, `score/check.json`, `score/requests.json` | The takes, their sidecars, the listening check and the request ledger. |
| `sound_map.json` | Cue names to sounds, levels and classes; the music timeline; the party murmur bed; the mix settings; aliases for the Engine's names. |
| `sfx/*.flac`, `sfx/plan.json`, `sfx/check.json` | The 86 finished effects (48 kHz mono, 24-bit, peak −1 dBFS), with the source and earshot verdict for each. |
| `cues_draft.json` | The draft cue sheet (103 cues), drafted before the Engine's cue sheet existed. |
| `*_seven_days.*` | The last video's sound README, credits and sound map, kept for reference. |

## Music

The register is warm, playful Afro-pop: a bright clean highlife guitar, kalimba and marimba, a shaker and a soft talking drum, no drum kit and no vocals.

Lyria returned the takes in F, C, G, D-flat and F-sharp major, ignoring the C major it was asked for. Every bed is moved into one key centre, **E-flat major**, the centre that needs the smallest shifts: 2 to 4 semitones each. C major would have needed a tritone for the closing take.

- **The shifts** use rubberband at its quality setting, which keeps the tempo, so the Afro-pop beds all stay at 103 BPM. Each take's measured tuning (0 to +2.7 cents, measured with the ×1200/36 fix) is removed too.
- **earshot after the shift:** the shifted takes read as strongly as the originals (z +3.8 to +5.3, >99 % for their description, p_real 0.97–0.99).
- **The effects match the key:** the tonal ones are pitched in E-flat major too (`synth_sfx.py`, `KEY`).

| Bed | Take | Shift | Where (the music timeline in `sound_map.json`) |
|---|---|---|---|
| `main_a` | T1 (F major, 103 BPM) | −2 semitones | Q01–Q02 from the take's start, so its soft intro grows under "You have just been born"; Q04 |
| `main_b` | T2 (C major, 103 BPM) | +3 | Q03, Q05 (the main beds alternate by chapter, so five minutes of comedy do not loop one take) |
| `party` | T3 (G major, 103 BPM) | −4 | Q06, management at 30 |
| `sincere` | T4 (D-flat major, 76 BPM, fingerpicked guitar and kalimba) | +2 | Q07–Q08, 294.8–365.9 s, from its quiet intro |
| `end` | T5 (F-sharp major, 103 BPM) | −3 | Q09 into the end screen. Its final chord (55.22 s in the take) lands at 405.0 s and rings out to the last frame |

- **Two stop-downs:**
  - The music cuts out on "The room goes silent" and stays out until "And of course" (165.6–169.7 s). A clock ticks, Mum swoons, and then the bed resumes where it stopped.
  - It stops again for "Not if. When." (292.1–294.8 s). The cheeky sting lands after "When.", and the sincere bed fades in over 1.5 s on "Now, let's be honest".
- **The timeline is anchored to spoken phrases**, not to the Engine's sequence ids. It plays wherever the cue sheet has a music bed. The Engine's moods (`p.mood`) agree with it but are not read.
- **earshot finds no singing in any take.** The match for "a person singing" is z ≤ +0.3 everywhere, and the AudioSet tags are Music, Marimba, Vibraphone, Guitar and Acoustic guitar. T1's flute-like lead leans 15–31 % toward "a pop song with vocals" in a forced choice (Q04 windows): that is the genre, not a voice.

## Effects

Each effect is levelled from its loudest 100 ms relative to the narration. `report.json` gives each one as heard: its loudest 400 ms against the voice's 3 s loudness around it.

- **Impacts and key gag hits** (class `impact`) sit 7–12 dB under the voice (median 9.4); their peaks sit a median 8.9 dB under the voice's peak. They were raised after the review of preview 3 (`design/REVIEW_preview3.md`, fix 1):
  - the stamps and cross-outs, the gavels, the door slams, the paper slaps;
  - the sign-flip sting, the ka-ching, the pot lid, the name meter, the bank bell, the record-scratch "nope", the swoon, the cheeky sting.
- **Nudged, not lowered:** an impact that would land on a stressed syllable moves up to 3 frames earlier or 4 later, to the voice's quietest 10 ms in that window (`mix.impact_nudge_s`). Of 33 impacts, 15 moved, by 0.03–0.16 s; `report.json` lists them.
- **Story effects** sit 12–20 dB under (median 15.7). The softest are the sincere part's (the baby "hm" in Q07 at 20).
- **Pops, whooshes, UI ticks and the party murmur** stay 20–28 dB under (median 22.8).

| Sound | Source |
|---|---|
| `baby_cry` (two windows), `sneeze` (+4 semitones), `ka_ching`, `gavel` (two hollow knocks), `coins`, `party_murmur` (two takes of a café murmur, top softened at 3.5 kHz), `page_flip`, `clap`, `applause`, `bank_bell`, `pot_lid`, `stir`, `thud` | `earshot make`, learned from public-domain recordings |
| `credit_alert` (marimba E-flat5–G5–B-flat5–E-flat6), `swoon` (harp glissando B-flat6→E-flat5 with a soft falling swish), `sting_1` (pizzicato falling, deadpan), `sting_2` (pizzicato rising, landing in octaves), `meter_1–3` (low pizzicato E-flat, G, B-flat, one per name) | earshot's real marimba, harp and pizzicato notes (VCSL, VSCO-2 CE, CC0) |
| `crunch`, `snore`/`snore_2` (earshot's snore in, a whistle out), `water_slosh`, `chatter` (the gossip and the cousins' argument), `moth`, `sniff`, `huff`, `sigh`, `strain`, `lid_creak`, `laugh` (+1.5 semitones), `baby_hmm`, `door_slam`/`door_slam_2` (the career doors) | `earshot make`, learned from public-domain recordings |
| `gulp`, `lab_beep` | Synthesised in `synth_sfx.py` |
| `chairs` | One Too Many's chair2 (CC0) |
| `phone_ring` (two electronic trills, B-flat5/D6), `siren` (a toy "nee-naw") and Seven Days of No's 24 sketches (pops, whooshes, dings, chimes, the clang; the tonal ones re-pitched into E-flat) | Synthesised in `synth_sfx.py` |
| `clock_tick`, `heartbeat`, `receipt`, `clink`, and the reused stamp, steps and card slaps | One Too Many's recordings (CC0) |
| `door`, `run`, `typing`, `camera_shutter`, `plate_slide`, `pile_topple` | Stable Audio 3.0 Small takes from Seven Days of No, kept as committed FLAC |

**Variants that lost** to earshot, and were replaced or dropped:

| Variant | Read as |
|---|---|
| A formant-synthesised baby coo, and 0.5 s cry fragments | A squeaky toy or a cat |
| The sneeze at its recorded pitch | A cough |
| Synthetic ka-chings | A bicycle bell |
| A woodblock and table taps for the gavel | A drum hit |
| Marimba and kalimba stings | A success chime |
| Alarm beeps for the meter | A success chime |
| A bell alarm for the meter | A phone ringing |
| One Too Many's walla for the murmur | 16–31 % "people chanting" |
| Either murmur low-passed at 1.5 kHz | Wind |
| A felt-tip stroke | A zipper |
| earshot's snore | A dog growling |

Raised a minor third into E-flat, `wrong` and `battery_low` read as a success chime. Their notes are already in E-flat major, so they stay at their old pitch.

**Accepted fails** (`sfx/check.json`; the ear decides):

| Sound | earshot |
|---|---|
| `siren` | Its top match is "a police siren", z +3.9, but it loses the forced choice to "an alarm clock" |
| `page_flip` | Reads as paper rustling or tearing |
| `run`, `bird`, `rain` | As last time; `bird` and `rain` are not used |
| `stamp_yes` (53 % against 34 %), `card_land` (55 % against 23 %) | Unchanged from last time |
| `gulp` | Reads as a bubble pop: a cartoon glunk |
| `huff`, `sigh` | Breaths, which earshot hears as a whoosh |
| `strain` | Reads as a door creaking: it is a creak, of wood under the house's weight |
| `sniff` | 51 % against 31 % for a gasp |
| `chatter` | 43 % against 27 % for rain |
| `baby_hmm` | 56 % "a baby" against 25 % for a squeaky toy |

**The Engine's cue sheet** names about 100 kinds of cue:

- Aliases map each one to a sound here.
- After the review of preview 3, **every cue plays: 163 of 163** in the final cue sheet (20:07). None is silent: the one silence that is the joke ("The room goes silent") is the music's stop-down, and its clock still ticks.
- Two cues take a variant:
  - the stamp after the gavel on "passed" plays 0.45 s later, after the tok-tok;
  - the baby_coo over the young parents in Q07 is a soft "hm", not a cry.

## The mix (`out/mix/report.json`, from the Engine's final cue sheet of 20:07)

| Measure | Value |
|---|---|
| Integrated loudness | **−14.0 LUFS** |
| True peak | **−1.5 dBTP** (sample peak −1.5 dBFS); after an AAC 256 kbps encode, −14.0 LUFS and −1.4 dBTP |
| Loudness range | 4.1 LU |
| Voice | High-pass at 70 Hz, a gentle 2:1 compressor (at most 5.1 dB); −14.0 LUFS in the mix |
| Master | +0.80 dB of gain; the true-peak limiter (4× oversampled, now in 20 s chunks for memory) does at most 1.0 dB; the stems take the same gain curve, so they sum to the mix |
| Music under the voice | Median **15.2 dB under** (3 s windows inside speech; p95 12.4). By bed: main_a 15.3, main_b 15.0, party 14.3, sincere 16.0, end 14.9. The ducker's target is 12.5 dB under the speech region's integrated loudness against the music's louder 1 s reading, which measures as 15 |
| End screen | Music at −17.7 LUFS (about 4 LU under the speech); the final chord dies away by 409.5 s |
| Party murmur | 263.3–292.1 s, 30 dB under the voice (felt more than heard). Left and right are two offsets of the loop |
| Stereo, mono | The voice is centred and the music stays stereo (its side raised up to 3 dB where it is well correlated). Effects are panned by their cue's x, between −0.20 and +0.21 (at most ±0.3). Mix L/R correlation 0.99 (lowest 400 ms window +0.36); the mono downmix is −14.01 LUFS against −14.0, with no cancellation |

**earshot on the mix** (`out/mix/listen.json`):

- **Every narration window** reads 98–100 % "a woman talking over soft background music". "Music drowning out a voice" is at most 1 %, and "loud sound effects drowning out a voice" under 1 %, even with the impacts raised.
- **The impacts, A/B against the mix without effects** (a forced choice of the impact against "a woman talking"):

  | Impact | Without effects | With effects |
  |---|---|---|
  | The gavel on "passed" | 76 % | 96 % |
  | The door slams | 2 % | 15 % |
  | The paper slaps | 5 % | 62 % |
  | The United Nations gavel | 37 % | 32 % |
  | The NO stamps | 1 % | 1 % |

  Over continuous speech, earshot still does not pick out the UN gavel or the NO stamps, though both sit 8–9 dB under the voice as heard and 6 dB under its peak. The ear decides.
- **The windows checked:**
  - the hook's four NO stamps;
  - the sneezes and the hospital run;
  - the courtroom (cry, gavel, name meter);
  - the salary (alert, ka-ching, the calls);
  - the bills and the family bank;
  - the party hall;
  - "Not if. When.";
  - the honest part, the advice, and the wrap;
  - the three busiest 8 s windows: 213.5, 259.5 and 195.5 s.
- **Every bed** reads as its description: 84–99.5 % in forced choice, no singing.
- **The end screen** reads 98 % "warm, playful music ending on a final chord".

## For a human ear

1. **The key moves.** T3 is down 4 semitones (the party) and T2 up 3 (main_b). Listen for rubberband's softening on the guitars' transients, and for the main_a/main_b crossfades at 74.9, 137.0, 196.8 s.
2. **T1's flute-like lead** in Q04 (137–197 s), which earshot leans toward "pop song" by genre. Also T5's light snare in the closing groove (AudioSet "Snare drum 0.34"): the brief said no drum kit.
3. **The two stop-downs** (165.6 and 292.1 s), the clock in the first, and the cheeky sting after "When."
4. **The baby cry**: two one-second windows of a real-sounding cry, soft. Is it cartoonish enough? A coo would need a recording.
5. **The siren** at 40.5 s ("it is an emergency"), the page flips, and the party murmur's level (30 dB under the voice).
6. **The density.** The Engine's sheet plays all 163 effects in 6:50 (about one every 2.5 s): impacts at about 9 dB under the voice, the rest 15–28 dB under. The author has asked for few, quiet effects before; the review of preview 3 asked for every on-screen sound and louder impacts. Muting a name in `sound_map.json` (`null`), or lowering a class, changes them without touching the picture.
7. **The new mouth sounds** (the gulp, sniff, sigh, huff and laugh, the gossip chatter) under the narrator, and the louder impacts on the NO stamps (9–14 s) and the bills (214–218 s).
