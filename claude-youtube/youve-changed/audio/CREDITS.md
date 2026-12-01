# Sound credits: You've Changed

## Voice

- The narration is the author's own recording (`audio/vo/voice.mp3`), used whole.

## Music

- The four music takes (`audio/score/T1-T4.mp3`) were generated with **Lyria 3.5** (Google Gemini API, `lyria-3.5`) for this video.
  - The prompts are in `audio/score_plan.json`.
  - The takes carry Google's SynthID watermark.
- They were windowed, moved into E-flat major with rubberband (tempo kept) and mixed here.

## Effects

All the effects are in `audio/sfx/`. `audio/sfx/plan.json` gives the source, the licence and how each was made.

### New for You've Changed

#### Made for this video (no licence needed)

Synthesised or assembled in `tools/synth_sfx.py` from the library's own sounds: `mobile_ring` (a synthesised trill over the library's phone_buzz), `loading`, `chat_flurry` (the library's send and receive), `notif_flood` (the library's phone_buzz, notify and pop).

#### earshot renders and earshot's instrument notes

- **The tool:** `earshot make` and earshot's instrument voices (github.com/Leonxlnx/earshot, v1.0.0, MIT code), deterministic by seed (11).
- **The licence:** earshot's README says its renders "belong to whoever rendered it: free for any use, commercial too, without credit".
- **The sources:** its learned sounds come from recordings dedicated to the public domain (CC0 1.0), credited here anyway. Designs not listed below are made in code by earshot (no recording).

| Effect | earshot design | Source recording (CC0 1.0) |
|---|---|---|
| `crickets`, `crickets_loop` | `night/crickets` | "Campaign at Night #4" by Joseph Sardin, BigSoundBank, https://bigsoundbank.com/campaign-at-night-4-s1880.html |
| `dream_waves` | `waves/sand` | "Small Waves, Froth and Beach" by Joseph Sardin, BigSoundBank, https://bigsoundbank.com/small-waves-froth-and-beach-s1447.html |
| `dream_pop` | `balloon/burst` | "Balloon: burst", BigSoundBank, https://bigsoundbank.com/balloon-burst-s0551.html |
| `curtains` | `curtain/draw` | "Open Close Curtain.wav" by shelbyshark, https://freesound.org/people/shelbyshark/sounds/521218/ |
| `gasp` | `gasp/breath` (take 2) | "Male Gasp 4.wav" by jawbutch, https://freesound.org/people/jawbutch/sounds/344415/ |
| `gavel_bang` | `knock/hollow`, `book/place` | "Wood Knock" by Mrguff, https://freesound.org/people/Mrguff/sounds/369710; "rpg-audio/bookPlace1" by Kenney, https://kenney.nl/assets/rpg-audio |
| `gavel_judge` (replaced, unused) | `gavel/strike` | "Gavel, 3 Blows", BigSoundBank, https://bigsoundbank.com/gavel-3-blows-s1590.html |
| `frost` | `ice/crack` | "Cracking ice #2", BigSoundBank, https://bigsoundbank.com/cracking-ice-2-s2206.html |
| `paper_tear` | `envelope/tear` | "Tearing an envelope.wav" by 16HPanskaTyllova_Terezie, https://freesound.org/people/16HPanskaTyllova_Terezie/sounds/497337/ |
| `crumple` | `paper/ball` | "Ball paper #1", BigSoundBank, https://bigsoundbank.com/ball-paper-1-s1220.html |
| `zip` | `zipper/jacket` | "Zip #7", BigSoundBank, https://bigsoundbank.com/zip-7-s1862.html |
| `lock` | `lock/latch` | "rpg-audio/metalLatch" by Kenney, https://kenney.nl/assets/rpg-audio |
| `spotlight` | `switch/panel` | "Switch #5", BigSoundBank, https://bigsoundbank.com/switch-5-s0321.html |
| `pickup`, the clicks in `ring_pickup` and `mobile_ring_pickup` | `switch/small` | "ui-audio/switch1" by Kenney, https://kenney.nl/assets/ui-audio |
| `ring_once` (replaced, unused) | `phone/ring` | "Phone Old Landline Ringing" by robotjay, https://freesound.org/people/robotjay/sounds/275163/ |
| `sofa_sit` | `sofa/sit` | "Leather Sofa, Sit Down, Stand Up" by Kinoton, https://freesound.org/people/Kinoton/sounds/397847/ |
| `yawn` | `yawn/person` | "Yawn #1", BigSoundBank, https://bigsoundbank.com/yawn-1-s1406.html |
| `throat_clear` | `cough/person` (take 2) | "Woman cough", BigSoundBank, https://bigsoundbank.com/woman-cough-s0654.html |
| `chalk`, `chalk_stroke`, `chalk_x` | `pencil/write` | "Pencil #2", BigSoundBank, https://bigsoundbank.com/pencil-2-s3233.html |
| `tiny_cannon` | `cork/bottle` | "Champagne Cork" by KenRT, https://freesound.org/people/KenRT/sounds/392624 |
| `drum_roll` | `drum/roll` | Snare samples credited in earshot's `earshot/data/drums/CREDITS.md` (Karoryfer Samples' Big Rusty Drums; Versilian Studios' VCSL) |
| `glitch`, `toggle_on`, `silent_click`, `rewind`, `power_down`, `flip`, `unroll`, `fade_shimmer`, the shimmer in `dream_in` | `glitch/stutter`, `toggle/up`, `toggle/rocker_off`, `whoosh_fast/reverse`, `downlifter/synth_fall`, `paper/card`, `tape/peel`, `sparkle/magic`, `heal/glow` | Made in code by earshot, or credited per design in its `earshot/data/resyn/CREDITS.md` |

**Played on earshot's instrument notes** (single notes recorded by their authors and dedicated CC0; each note is credited in earshot's `earshot/data/notes/CREDITS.md`):

- `stage_1-4`, `found`, `feature_chime` and the sparkle in `frost` on glockenspiel; `update_chime` on celesta (earshot's modelled voices).
- `dream_in`, `sad_note` and `warm_chord` on harp: Versilian Studios, VCSL (github.com/sgossner/VCSL), concert harp.
- `slump` on pizzicato: Versilian Studios / Sam Gossner, Ivy Audio / Simon Dalzell, VSCO-2 Community Edition (github.com/sgossner/VSCO-2-CE).

#### One Too Many's committed recordings (CC0), re-pitched

| Effect | Recording |
|---|---|
| `sofa_scrape` | "Chair Scrape mp3" by ME_Studios_Official, https://freesound.org/people/ME_Studios_Official/sounds/656682/ (lowered 6 semitones) |
| `stomp`, `stomp_1-4` | "WoodType_1_Footstep_MensDressShoe_.wav" by monte32, https://freesound.org/people/monte32/sounds/405115/, and "Wood Floor Classic Shoe Footstep 1_10" by Joao_Janz, https://freesound.org/people/Joao_Janz/sounds/504020/ (lowered 5 semitones) |

### The library, reused from Firstborn in an African Home and Seven Days of No

#### Made for Firstborn or Seven Days of No (no licence needed)

Synthesised in `tools/synth_sfx.py`: `gulp`, `lab_beep`, `phone_buzz`, `notify`, `pop`, `pop_2`, `pop_3`, `send`, `receive`, `ding`, `bulb`, `cloud`, `whoosh`, `whoosh_2`, `wrong`, `clang`, `stomach_drop`, `wobble`, `bird`, `battery_low`, `swell`, `rain`, `grow`, `click`, `dim`, `shout_no`, `phone_ring`, `siren`.

#### earshot renders

- **The tool:** `earshot make` (github.com/Leonxlnx/earshot, v1.0.0, MIT code), deterministic by seed (11).
- **The licence:** earshot's README says its renders "belong to whoever rendered it: free for any use, commercial too, without credit".
- **The sources:** its learned sounds come from recordings in the public domain, credited here anyway.

| Effect | earshot design | Source recordings (CC0 1.0) |
|---|---|---|
| `baby_cry`, `baby_cry_2` | `baby/cry` | "01 baby crying hard.wav" by PickleJones, https://freesound.org/people/PickleJones/sounds/151085/; "baby crying loud" by organicmanpl, https://freesound.org/people/organicmanpl/sounds/436915/ |
| `sneeze` | `sneeze/person` | "Woman sneezing", BigSoundBank, https://bigsoundbank.com/woman-sneezing-s3439.html |
| `ka_ching` | `cash_register/open` | "Cash Register Purchase" by Zott820, https://freesound.org/people/Zott820/sounds/209578/; "old cash register open and close with a bing" by clubmydia+, https://freesound.org/people/clubmydia+/sounds/584168/ |
| `gavel`, `gavel_1` | `knock/hollow` | "Wood Knock" by Mrguff, https://freesound.org/people/Mrguff/sounds/369710 |
| `coins` | `coins/floor` | "Coins #1", BigSoundBank, https://bigsoundbank.com/coins-1-s0193.html |
| `party_murmur` | `cafe/busy` | "Restaurant" by Joseph Sardin, BigSoundBank, https://bigsoundbank.com/restaurant-s0624.html |
| `page_flip` | `page/turn` | "Pages that Turn #9", "#5" and "#6", BigSoundBank, https://bigsoundbank.com/pages-that-turn-9-s2216.html (and s2212, s2213) |
| `clap` | `clap/hands` | "Solo Clap" by OwlStorm, https://freesound.org/people/OwlStorm/sounds/151219/ |
| `applause` | `applause/audience` | "Applause concert bar #5", "#4" and "#3", BigSoundBank, https://bigsoundbank.com/applause-concert-bar-5-s2483.html (and s2482, s2481) |
| `pot_lid` | `pot_lid/set` | "Aluminum lid 20 cm", BigSoundBank, https://bigsoundbank.com/couvercle-en-aluminium-20cm-sample-s0379.html |
| `stir` | `spoon/stir` | "Spoon into a Mug of Coffee", BigSoundBank, https://bigsoundbank.com/spoon-into-a-mug-of-coffee-s0410.html |
| `thud` | `book/place` | "rpg-audio/bookPlace1" and "bookPlace2" by Kenney, https://kenney.nl/assets/rpg-audio |
| `bank_bell` | `bell/desk` | Made in code by earshot (`earshot/sounds/object.py`); no recording |
| `crunch`, `snore`, `snore_2`, `water_slosh`, `chatter`, `moth`, `sniff`, `huff`, `sigh`, `strain`, `lid_creak`, `laugh`, `baby_hmm`, `door_slam`, `door_slam_2` | `apple/bite`, `snore/person`, `splash/plunge`, `cafe/busy`, `wings/flap`, `gasp/breath`, `blow/puff`, `sigh/person`, `floor/creak`, `door/creak`, `laugh/person`, `baby/cry`, `door/slam` | Public-domain recordings credited per design in earshot's `earshot/data/resyn/CREDITS.md` and `earshot/data/textures/CREDITS.md` (cafe/busy: "Restaurant" by Joseph Sardin, BigSoundBank) |

**Played on earshot's instrument notes** (single notes recorded by their authors and dedicated CC0; each note is credited in earshot's `earshot/data/notes/CREDITS.md`):

- `credit_alert` on marimba: Versilian Studios, VCSL (github.com/sgossner/VCSL).
- `swoon` on harp: VCSL, concert harp.
- `sting_1`, `sting_2` and `meter_1-3` on pizzicato: Versilian Studios / Sam Gossner, Ivy Audio / Simon Dalzell, VSCO-2 Community Edition (github.com/sgossner/VSCO-2-CE).

#### One Too Many's committed recordings

These are in `claude-film/one-too-many/audio/sfx/`. All are CC0, found on Freesound or BigSoundBank.

| Effect | Recording |
|---|---|
| `stamp` | "Stamp.wav" by abstraktgeneriert, https://freesound.org/people/abstraktgeneriert/sounds/213003/ |
| `stamp_yes` | "Stamp" by kermite607, https://freesound.org/people/kermite607/sounds/362624/ |
| `footsteps`, `step_1-3` | "WoodType_1_Footstep_MensDressShoe_.wav" by monte32, https://freesound.org/people/monte32/sounds/405115/ |
| `step_4` | "Wood Floor Classic Shoe Footstep 1_10" by Joao_Janz, https://freesound.org/people/Joao_Janz/sounds/504020/ |
| `card_land_1-3` | "Cards Sounds" by uEffects, https://freesound.org/people/uEffects/sounds/208790/ |
| `clock_tick` | "Clock_Tick_Tock_Loop.wav" by michael_grinnell, https://freesound.org/people/michael_grinnell/sounds/464402/ |
| `heartbeat` | "heartbeat-80bpm.wav" by loudernoises, https://freesound.org/people/loudernoises/sounds/332820/ |
| `receipt` | "Sharp and quick teabag paper envelope rip 1" by FOSSarts, https://freesound.org/people/FOSSarts/sounds/740171/ |
| `clink` | "Glass Clink2.m4a" by RoyalRose, https://freesound.org/people/RoyalRose/sounds/560297/ |
| `chairs` | "Chair Scrape mp3" by ME_Studios_Official, https://freesound.org/people/ME_Studios_Official/sounds/656682/ |

#### Stable Audio 3.0 Small SFX

- **The effects:** `door`, `run`, `typing`, `camera_shutter`, `plate_slide`, `pile_topple`.
- **How they were made:** generated locally (q8_0 GGUF via audio.cpp) for Seven Days of No and kept as committed FLAC.
- **The licence:** the Stability AI Community License (free under USD 1M annual revenue).


### The tools that listened

The listening checks use earshot's models, each under its own licence: CLAP (`laion/larger_clap_general`, Apache-2.0) and AST (`MIT/ast-finetuned-audioset-10-10-0.4593`, BSD-3-Clause).
