# Sound: I Told One Person

The soundtrack has three parts, mixed for YouTube:

- **The voice:** the author's narration, `out/vo/narration.wav` (206.5 s).
- **The music:** the series' warm, playful bed with a light Afro-pop touch, sly and sneaky for the secret's journey; a lighter church colour under the prayer group; a steadier bed for the three steps; three comic stop-downs; and a satisfied closing take that ends on its own chord on the end screen.
- **The effects:** cartoon-clean, the series library plus 31 new ones, led by the tracking-update ding.

The video runs 214.5 s; the last 8 s are an end screen with music only. Every sound is named on the narration clock and placed from data, never by hand.

## Build

```
EP=/home/user/leonxlnx/earshot/.venv/bin/python
python3 tools/lyria.py                 # music takes (Lyria 3.5; 5 of 8 requests used)
$EP tools/score_check.py               # listen to the takes: tuning, key, tempo, shape, earshot -> audio/score/check.json
$EP tools/synth_sfx.py --told          # only this video's new effects -> audio/sfx/*.flac, merged into audio/sfx/plan.json
                                       # (without a flag it re-renders the whole library)
python3 tools/sfx_check.py [names]     # earshot on every effect (or the named ones) -> audio/sfx/check.json
python3 tools/cues_draft.py            # audio/cues_draft.json (used only when out/cuesheet.json is missing)
uv run tools/build_mix.py              # -> out/mix/told_mix.wav, out/mix/stems/{voice,music,fx}.flac, out/mix/report.json
python3 tools/listen_mix.py            # earshot on the beds, the story's windows and the key effects -> out/mix/listen.json
```

- **`build_mix.py`** needs `pyloudnorm`, which the earshot venv lacks, so run it with `uv run`. It reads the Engine's `out/cuesheet.json`, or `audio/cues_draft.json` until that exists; `--sheet PATH` forces either one. A cue or bed name the sound map does not know prints as `MISSING` and goes into `report.json`. A mix takes about 1.5 minutes and 3.5 GB of RAM.
- **New in `build_mix.py`:**
  - `"cover": "timeline"` on the music bed: the music plays wherever the sound map's timeline says, whatever stretches of the cue sheet carry a music bed. The Engine's sheet has no music bed under Q02 and a 0.2 s gap between its two `music_close` beds.
  - A stepped cue's `p.spread` sets the gap between its `p.n` steps, so the street's twelve windows fill the span the picture gives them.
  - An effect in the end screen is reported against the narration's loudness, not the silence there.
- **Memory:** do not run a mix, a render and an earshot batch at the same time (15 GB of RAM, no swap).

Mux over the picture with `-c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart`.

## Files

| Path | What it is |
|---|---|
| `score_plan.json` | The five Lyria takes (prompts, what each came back as) and the five beds (take, transposition, windows, loop, levels, why). |
| `score/T1-T5.mp3`, `score/*.json`, `score/check.json`, `score/requests.json` | The takes, their sidecars, the listening check and the request ledger. |
| `sound_map.json` | Cue names to sounds, levels and classes; the music timeline; the mix settings; aliases for other names. |
| `sfx/*.flac`, `sfx/plan.json`, `sfx/check.json` | The 172 finished effects (48 kHz mono, 24-bit, peak −1 dBFS), with the source and earshot verdict for each. |
| `cues_draft.json` | The draft cue sheet (143 cues from SEQUENCES.md, under the Engine's names), written before the Engine's cue sheet existed. |
| `*_youve_changed.*` | The last video's sound README, credits and sound map, kept for reference. |

## Music

The register is the series' warm, playful Afro-pop: a clean highlife guitar, kalimba and marimba, a round bass, a shaker and a soft talking drum, with no drum kit and no vocals. The sly bed (T1) is a tiptoeing staccato marimba figure over a walking bass. The church take is a warm organ, a light guitar and a tambourine. The steady bed is a fingerpicked guitar and kalimba over a soft, even shaker.

**One key.** Lyria returned T1 in E-flat major / C minor as asked (a Gm–A♭–B♭–Cm loop), T2 in C major, T3 and T5 in G major, and T4 in D major. Every bed is moved into **E-flat major**, the series' key centre:

- E-flat needs at most 4 semitones for any take. B-flat major would also need at most 4, but it moves T1 by 5 and puts the library's tonal effects out of key (they have been in E-flat since Firstborn).
- The shifts use rubberband at its quality setting, which keeps the tempo. Each take's measured tuning (−1.0 to +2.7 cents, with the ×1200/36 fix) is removed too.
- Each bed's window is chosen so a downbeat lands on its turn.
- The new tonal effects are in E-flat too: the tracking ding (E♭6 G6 B♭6), the tiptoe (C minor), the organ chord (E-flat major), the boing (E♭3).

**Voices in two takes.** T2 has a voice-like passage at 26–42 s and 82–94 s, and T3 at 32–42 s. The evidence:

- the Demucs vocal stem sits 2–14 dB under the accompaniment there, against 25–39 dB elsewhere;
- earshot's AudioSet tags read "Speech" 0.74–0.77 on those stems;
- Whisper hears gibberish words there.

No window or loop touches them.

| Bed | Take | Shift | Where |
|---|---|---|---|
| `main_a` | T1 (E♭ major, 103 BPM) | 0 (−2.7 c) | The cold open from its soft start. After the first stop-down it is back on a downbeat on "Let me show you", through the friend, the vault, the bedroom and the spouse's call. It returns for who is the villain (Q06), 3 dB softer for "Nobody lied", and stops dead on "Express." |
| `church` | T3 (G major, 92 BPM) | −4 | The prayer group: from "Her sister is in a prayer group" to "Destination everywhere" (the Engine's `church_hum` bed) |
| `main_b` | T2 (C major, 103 BPM) | +3 | The secret changes (Q05): from "Destination everywhere", stopping after "Nobody. A bird.", back on "Tracking update, out for delivery" through CONTENTS CHANGED. Only its clean 44.95–81.53 s section plays. |
| `steady` | T4 (D major, 86 BPM) | +1 | The three steps (Q07), from its soft start after the "Express." stop-down |
| `end` | T5 (G major, 103 BPM) | −4 | Six months later into the end screen. A downbeat lands on "Six months later"; its final chord lands at 209.75 s and rings out to the last frame. |

**Three comic stop-downs** (null segments of the timeline in `sound_map.json`):

1. After "And you do not have a business yet." (12.5 s): the empty sign and the tumbleweed's lonely wind in dead air. The music returns on a downbeat on "Let me show you" (13.35 s).
2. After "Nobody. A bird." (95.8 s): the robin chirps and flutters off in dead air. The music returns with "Tracking update, out for delivery" (96.7 s).
3. On "Express." (143.1 s): the word in silence, then the van zooms off. The steady bed starts on "So here is how to stop it".

## Effects

Each effect is levelled from its loudest 100 ms relative to the narration. `report.json` gives each one as heard: its loudest 400 ms against the voice's 3 s loudness around it.

### New sounds (`tools/synth_sfx.py`, `told`)

| Sound | What it is | earshot |
|---|---|---|
| `track_ding` | The tracking update, six times: a quick rising FM-bell arpeggio E♭6 G6 B♭6 | 82 % "a pleasant notification ding" |
| `whisper` | A whisper swish: a soft, warm breath of air | accepted fail (below) |
| `vault_clunk` (`vault_swing`, `vault_slam`) | The vault door: a heavy whoosh, a slam 5 semitones down, a low boom, a bolt; in two parts for the Engine's swing and shut | 99 %, z +3.6 (99.5 %, 99.5 %) |
| `vault_spin` | The vault dial spinning far too freely (a bicycle freewheel, 3 semitones up) | 100 %, z +4.5 |
| `paper_flurry` | Papers flying (a flag flapping 4 semitones up, a page flap) | 97 % |
| `tiptoe` | The parcel tiptoeing: staccato pizzicato in C minor | 96 % |
| `organ_chord` | The prayer group: a soft organ chord of E-flat major in a small hall | 99 %, z +3.5 |
| `wing_flutter`, `bird_tweet` (`bird_flutter`: both) | "A bird.": a light flutter of wings at their own pitch as the bird flies in, three short innocent tweets as it lands on Mum's sill | the flutter 91 %; the tweets an accepted fail alone, 98 % in the mix |
| `scooter` | The delivery scooter: a small motorbike puttering past | accepted fail (below) |
| `van_zoom` | The EXPRESS van zooming away | 83 % |
| `window_open`, `door_pop`, `street_open` | The street opening up | 81 %, 73 %, 99 % |
| `drawer_lock`, `drawer_open`, `drawer_close`, `key_turn` | The parcel locked in a drawer on "Keep it" | 99.5 %, 99.5 %, 99.5 %, 100 % |
| `shop_bell` | The first customer walks in | 52 % against 48 % "a doorbell", z +3.3 |
| `tumbleweed` | A lonely wind howling, with a dry rustle rolling through | 62 % |
| `mirror_shimmer` | The bathroom mirror; the prayer's glow sweeping in | 99.5 %, z +4.2 |
| `clock_spin` | The clock's hands racing from nine to six | 99.5 %, z +3.1 |
| `toy_horn` | The PLAN scroll thumbing a ride: a small horn, twice | z +4.5 |
| `boing` | The supplier popping out of the parcel: a jaw-harp boing on E♭3 | 76 %, z +4.4 |
| `ice_crack` | The freeze becoming an ice block: a crisp, light crackle (earshot ice/crack, high-passed) | 92 % |
| `engine_idle`, `van_door_slam` | The EXPRESS van idling under the drum roll; its door slammed on "shipped" | 99 %; 66 % |
| `coin_drop` | A coin flipping off each pan of the scales, on "gain" and "lose" | 99.5 % |

**Ideas from the brief served by the library:**

| Idea | Library sound |
|---|---|
| The red CONTENTS CHANGED stamp | `stamp`; the 100 % seal is the friendlier `stamp_yes` |
| Pops as things appear | `pop`, `pop_2`, `pop_3`, 20 dB or more under |
| The thought bubble; the prayer's warm chord | `dream_in` (harp glissando); `warm_chord` |
| The shop popping out of the parcel | `tiny_cannon` (a cork pop) |
| The wedding ring; the listener's eyes | `bulb` (a rising sparkle) |
| PROMOTED: the badge and the proud parcel | `lock` (a small latch), `sting_2` (a cheeky rising pizzicato) |

**Variants that lost** to earshot, and were replaced:

| Variant | Read as |
|---|---|
| Glockenspiel and celesta dings, a kalimba pair, earshot's coin/bright, single FM dings (as the tracking ding) | A doorbell or an error sound |
| Formant-filtered noise "whispers", a "psst", a "shhh" | A snake hissing, crisp hi-hats or steam |
| earshot's church bell, hand bell and tubular bell, with and without a hall | A gong or a doorbell. There is no bell: the organ chord plays instead |
| A ratchet as the vault dial | A rattlesnake |
| Page turns alone as papers flying | Fire crackling |
| A marimba tiptoe, a wider pizzicato figure | An error sound |
| The motorbike as rendered, or 5 semitones up; a synthesised two-stroke putt | A helicopter or a lawn mower |
| Gusts with rustling leaves as the tumbleweed | Fire crackling or static |
| Accelerating clock ticks as the clock spinning | A drum roll; with a ding at the end, a doorbell |
| Metal ticks as the scales | Coins dropping. The scales use `wobble` |
| A metal tick with a sparkle as the PROMOTED badge | A doorbell |
| The review's bird: a robin's chirps with wings raised 3 semitones, and `moth` (wings raised 7) under "bird" | A record scratch (the review heard it too). Wings at their own pitch read 91 % small wings; the robin itself, earshot's forest-dawn chirps and a synthesised trill still read as a record scratch |
| A plain spring tone as the boing (shout_no's), a rising spring twang | An error sound (67 %, 52 %) |

**Accepted fails** (`sfx/check.json`; the ear decides):

| Sound | earshot |
|---|---|
| `whisper` | 43 % "a soft whoosh of breath" against 52 % "a snake hissing". A real whisper would crowd the narrator's own voice, so it is a breath; the picture shows the whisper |
| `scooter` | 56 % "a small motorbike driving past" against 18 % a chainsaw (it wins, but under 60 %) |
| `bird_tweet`, `bird_flutter` | Alone, 5 % and 33 % against a squeaky toy and a record scratch: in a window this short every chirp tried reads that way, real ones included. In the mix, after "A bird.", the tweets read 98 % "a person talking, with a small bird chirping" |
| The library's old fails | As in `README_youve_changed.md` |

### The Engine's cue sheet

- **The names:** 161 cues of 89 names, all mapped (aliases in `sound_map.json`). Nothing prints `MISSING`. The draft's 143 cues use the same names.
- **159 of 161 cues play:**
  - `wind` (11.92 s) is silent on purpose because it is merged: the Engine's `tumbleweed` 0.2 s later is that wind (a lonely howl with a dry rustle).
  - The third `tile`, 10 ms after the second, merges with it.
- **Mapping notes:**
  - `track_slide` is a soft swish as the card enters; `track_ding` is the new ding as the next stop lights.
  - `hands_raise` and `amen_murmur` are two soft organ chords. Voices would read as chanting, and bells as a gong.
  - `flutter` (95.4 s, on "A bird.") is the light flutter as the bird flies in; `bird` (96.3 s) is the three tweets as it lands on Mum's sill, in the stop-down.
  - The vault: `vault_swing` on "vault", `vault_shut` (the slam, boom and bolt) half a second later. The drawer: `drawer_set` (a soft thud), `drawer_close`, `lock` (the latch) and `key_turn` on "Keep it".
  - The van: `engine_idle` under the drum roll, `van_door_slam` on "shipped", `van_zoom` after "Express.". The freeze: `frost`, then `ice_crack` as it becomes an ice block. `coin_drop` twice off the scales.
  - The second `hands_raise` (on "Pray for her") is a soft swish, since `amen_murmur` 0.25 s later is the second organ chord. The last `peek` (the parcel peeking in on "traveled") is a tiny pop; the first is the mirror's shimmer.
  - `beam` and `peek` are earshot's shimmer. `scooter_pass` (the PLAN thumbing a ride) is the small horn.
  - `hop` (the secret hopping along the chain of whispers) and `shrug` are tiny pops 24–26 dB under. `halo_ting` climbs the glockenspiel through E♭6, G6, B♭6 and E♭7.
- **Into the pauses:** `tumbleweed`, `van_zoom`, `gasp` and `ka_ching` move into the narration's pause after their word; the bird's tweets already sit in one. The three stop-downs carry the tumbleweed, the bird and the van.

## The mix (`out/mix/report.json`, on the Engine's final cue sheet)

| Measure | Value |
|---|---|
| Integrated loudness | **−14.0 LUFS** |
| True peak | **−2.0 dBTP** (sample peak −2.0 dBFS); after an AAC 256 kbps encode, −14.0 LUFS and **−1.8 dBTP**. The limiter was lowered from −1.5 after the review: an encode of the −1.5 master measured −1.2 |
| Loudness range | 4.1 LU |
| Voice | High-pass at 70 Hz, a gentle 2:1 compressor (at most 4.2 dB); −14.0 LUFS in the mix |
| Master | +2.2 dB of gain; the true-peak limiter does at most 2.8 dB, on the loudest syllables. The stems take the same gain curve, so they sum to the mix |
| Music under the voice | Median **15.3 dB under** (3 s windows inside speech; p95 12.3). By bed: main_a 15.5, church 14.9, main_b 14.3, steady 16.2, end 14.7 |
| End screen | Music at −18.2 LUFS (about 4 LU under the speech); the final chord rings out to 214.5 s |
| Stereo, mono | 48 kHz stereo. The voice is centred and the music stays stereo. Effects are panned by their cue's x, at most ±0.3. Mix L/R correlation 0.985; the mono downmix is −14.02 LUFS against −14.0, with no cancellation |

**Effects as heard, by class:**

| Class | As heard re the voice | Count |
|---|---|---|
| Impacts and gag hits (the vault door, the two stamps, the villain sting, PROMOTED) | Median **−8.6 dB** (−10.0 to −7.8) | 5 |
| Story effects | Median **−14.4 dB** (−19.1 to −10.9) | 80 |
| Pops, swishes, card lands, ticks | Median **−22.9 dB** (−28.7 to −18.2) | 74 |

- **Nudged, not lowered:** the CONTENTS CHANGED stamp moves 0.13 s and the villain sting 0.16 s off a stressed syllable.
- **The quietest story sounds are soft on purpose:** the chain of four whispers (−17 to −19 dB, a gesture under the narrator) and the neighbours' chatter (−18 dB; voices under the voice).

**earshot on the mix** (`out/mix/listen.json`):

- **The voice:** every story window and the three busiest 8 s windows (123.5, 9.0 and 113.5 s) read 94–100 % "a person talking over soft background music". "Loud sound effects drowning out a voice" is under 1 % everywhere; "music drowning out a voice" is 1–5 %, highest in the "Express." stop-down where the steady bed comes in.
- **The beds** (on the music stem): `main_a` 87–99 %, `main_b` 99.5 %, `church` 92 % "warm, light church organ music", `end` 99.5 %, no singing or choir anywhere. The `steady` bed reads 20 % its description against 70 % "a pop song with vocals" on the stem. The take itself reads 95 % (1–42 s); its fuller section from about 31 s carries a soft beat that CLAP files under pop (on the raw take, "instrumental music" beats "a person singing" by more than 99 to 1). Its Demucs vocal stem sits 20–33 dB under: there is no voice in it.
- **The end screen** reads 99.5 % "warm, playful music ending on a final chord".
- **The key effects over the voice** (the effect against plain talking over music):

  | Effect | Read |
  |---|---|
  | The bird's tweets as it lands; the tiptoe as the parcel sneaks off; the ice crackle | 97–98 % |
  | The coins off the scales | 86 %, 18 % |
  | The drawer latched and locked with the key | 83–93 % |
  | The vault dial spinning | 79 % |
  | The van zooming off | 82 % |
  | The tumbleweed's wind | 68 % |
  | The drawer pushed shut | 48 % |
  | The villain sting, the PROMOTED sting | 52 %, 50 % |
  | The tracking ding | 3–52 % (52 % on stop 2, 15 % on NOTHING TO TRACK) |
  | The red stamp; the bird's flutter under "A bird." | 22 %; 7 % |
  | The shop bell, the organ chords, the ka-ching | 7–14 % |
  | The van door, the vault slam, the 100 % stamp, the street's windows | 1–3 % |

  As in the last two videos, earshot does not pick short sounds out of continuous speech, though the impacts sit about 9 dB and the story effects about 14 dB under the voice as heard. The ear decides.

## For a human ear

1. **The key moves.** T3 and T5 go down 4 semitones and T2 up 3. Listen for rubberband's softening on the guitar and organ, and for the crossfades at 63.0 s (into the church), 79.5 s (out of it), 118.2 s and 184.5 s.
2. **The three stop-downs:** the tumbleweed at 12.5 s, the bird at 95.8 s, and the van after "Express." at 143.1 s. Do they land as jokes?
3. **The tracking ding,** six times. Is it pleasant every time, and loud enough to be the running gag without nagging?
4. **The church colour** (63.0–79.5 s). Is it light enough, and does the organ under "Let us remember one of our daughters" stay warm rather than solemn?
5. **The whisper swish** (0.25 s, 43.3 s, and the chain at 125.6 s). It is a breath, not a voice. Does it read as a whisper with the picture?
6. **The steady bed's fuller section** (about 175–184 s), which earshot files under pop; is it still the calm, kind bed?
7. **The scooter** (97 s), which earshot hears as more motorbike than moped, and **the shop bell** (188.5 s), which it hears as half doorbell.
8. **The bird** (95.4–96.6 s): is the flutter light and the tweet innocent, with no record scratch left?
9. **The impacts over speech:** the vault door (33.1 s), the stamps (36.6 s, 116.2 s) and the villain sting (119.3 s).
