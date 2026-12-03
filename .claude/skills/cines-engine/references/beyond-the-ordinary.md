# Beyond the Ordinary: the channel's style

**Beyond the Ordinary** is the author's YouTube channel of narrated POV explainers. When the author asks for something "for Beyond the Ordinary", make it in this style, with this cast and this way of working, unless they say otherwise. The general YouTube rules are in `claude-youtube.md`, and the sound rules in `sound.md`; this page is the channel's own bible.

## What a Beyond the Ordinary video is

- **A POV explainer.**
  - The narrator, the author's recording, speaks to "you" about an everyday situation: saying no, being the firstborn, "you've changed", a secret that travels.
  - The narrator voices every other character too; a character's mouth moves lightly on their lines.
- **The shape:**
  - a hook in the first seconds;
  - the situation escalating through recognisable stages, with a running gag;
  - an honest turn ("nobody is the villain", "the pressure is love said loudly");
  - a few practical steps;
  - a warm payoff;
  - a closing question for the comments;
  - "See you in the next one."
- **Length:** 3–7 minutes, set by the narration, plus an 8 s end screen.
- **Tone:**
  - warm, funny and recognisable, never bitter or mocking;
  - everyday family and social life, drawn with dignity, never caricatured;
  - the last third is sincere, practical and kind.
- **Setting: international by default.**
  - Since *Your Mum Discovers WhatsApp* (2026-12-03), the author has asked for the characters and setting to be international, not African or Nigerian.
  - Use the Seven Days cast and sets, and draw any new characters in that contemporary, international style, with nothing region-specific (no gele, agbada or naira).
  - The African family of *Firstborn* stays in the kit for an episode the author sets there; only use it when they ask.
- **Real apps and brands:** a title or the narration may name one, as in "WhatsApp". On screen, though, the app is always a generic, original chat app: no real logo, icon, name or signature styling. The description notes the video isn't affiliated with the app's maker.
- **The episodes so far** (each folder holds its README, DECISIONS, plan, reviews and packaging):

| Episode | Folder | Length | Running gag |
| --- | --- | --- | --- |
| What If You Said No to Everyone for 7 Days? | `claude-youtube/seven-days-of-no/` | 3:45 | day cards, the NO! burst |
| Firstborn in an African Home | `claude-youtube/firstborn/` | 6:50 | the job you never applied for (FIRSTBORN v1.0, the family bank) |
| You've Changed | `claude-youtube/youve-changed/` | 4:39 | the four-stage meter, the ATM going out of service |
| I Told One Person | `claude-youtube/i-told-one-person/` | 3:35 | the secret as a parcel, the TRACKING UPDATE card |

## The look

- **References:** the author's references are in `claude-youtube/seven-days-of-no/design/refs/`, and copied into each later episode as `design/refs_seven_days/`.
- **Line:** a flat cartoon drawn in Canvas 2D. Thick, even ink outlines, 5 px on a full-body figure at 1080p, with round caps and joins.
- **Colour and type:**
  - flat fills with one shadow tone per material;
  - a warm orange palette with teal accents;
  - Nunito for all text.
- **Figures:** big round heads with dot-and-curve faces. They're posable rigs, so poses, walks, blinks and lip movement are numbers.
- **Places:** a lived-in world: the family living room, the office, the bedroom at night, a street, a kiosk or a little shop, a church hall, a party hall.
- **Graphics:** screens and cards (phones, update windows, tracking cards, stage meters, bills) that read on a phone.
- **Frame:** 1920×1080 at 24 fps.
- **End screen:** 8 s after the last word. The last set is softened behind the right two-thirds, "you" stands small at the left with an idle loop, and there's room for YouTube's end-screen elements.

## "You" and the recurring cast

- **"You" is the hero:** the bald, round-headed figure in the teal zip hoodie, white trousers and teal trainers (`hero`).
  - The author's rule: use him exactly as he is. His younger ages are the same design made smaller (`hero.newborn`, `hero.kid`, `hero.teen`).
- **When the script makes "you" a woman,** offer `heroine`: his counterpart with the same face, line and clothes, and her own hair (`heroine.puffs`, the default; `.twists`; `.wrap`). *I Told One Person* used her.
  - Ask the author whenever the script implies it.
  - Draw "you" through one role, `ART.YOU` in `film/art.js`.
- **The recurring cast** (ids in `kit/pov.js`; `POV.FEATURES.who` lists them). Cast every new video from these faces first, on a casting sheet the author approves before building (`src/SHEET_cameos.html`). The same few faces reacting is part of the comedy.

| Id | Who | Played so far |
| --- | --- | --- |
| `friend` | red tee, black cap | the friend (Seven Days), the asker (You've Changed), the best friend "I am a vault" (I Told One Person) |
| `boss`, `coworker`, `stranger`, `mum` | the Seven Days cast, international: the default cast now | the boss, the coworker and quick adjuster, the stranger, the first customer; `mum` (bun, round glasses, orange cardigan) is "your mum", the star of *Your Mum Discovers WhatsApp* |
| `fb_mum`, `fb_dad` | Firstborn's parents (`.young` for flashbacks); the `fb_` family is the African family, used only when the author sets an episode there | Mum in *Firstborn*, *You've Changed* and *I Told One Person* |
| `fb_sister`, `fb_brother` | the siblings (`.baby`/`.toddler`, `.kid`, `.grown`) | the doorway silhouette and the listener with the "tell" (`fb_sister.grown`) |
| `fb_auntie`, `fb_auntie2`, `fb_auntie3` | three distinct aunties: pink gele, tall in emerald, short in purple with cat-eye glasses | the committee, the friend's spouse, the guilt aunty, the pastor's wife, the prayer group |
| `fb_uncle1`, `fb_uncle2` | the maroon-cap uncle and the grey-bearded uncle | the committee, the uncle who asks about the business, the sulker |
| `fb_cousin1`, `fb_cousin2` | a stocky man in a cream agbada; a woman in a lime print | the disappearer, the supplier, the quick adjuster, the spouse's sister |
| `fb_okafor_son` | the neighbour's child | Mrs. Okafor's son |

- **Props and characters beyond people:** `POV.parcel` (a parcel with a face), `POV.bird`, `POV.ring`, the "SMALL" problem box, and many holdings.
  - Running gags get one recurring card with a fixed entrance and width.

## How to make one

1. **Branch and folder.**
   - Branch `<slug>` from `origin/main`; use a separate worktree if another episode is in progress.
   - Then `python3 .claude/skills/cines-engine/scripts/new_production.py claude-youtube <slug> "<Title>"`.
2. **Copy the kit from the latest episode,** currently `claude-youtube/i-told-one-person/`:
   - `kit/`;
   - `film/` (keep the last episode's `film/seq/` as `seq_<last>/` for reference);
   - `tools/`;
   - `audio/sfx/`, with the last episode's sound map, README and credits renamed `*_<last>`;
   - the `src/SHEET_*` pages;
   - `design/refs_seven_days/`.
3. **The narration is the clock.**
   - Copy the author's mp3 to `audio/vo/voice.mp3`.
   - Get word times with `tools/whisper_words.py`: Whisper small.en in 28 s windows, keeping each window's middle.
   - `python3 tools/vo_edit.py` writes `out/vo/narration.wav` and `audio/vo/words.json`.
   - Use the take whole; cut only what the author approves, such as a spoken slate.
4. **Settle the cast.** Draw the casting sheet from the series' faces, marking anything new. Ask about "you" if the script implies a woman.
5. **Plan.**
   - `design/brief.md`, `design/DECISIONS.md`.
   - `design/SEQUENCES.md`: chapters, every beat anchored to a spoken word, and the chapter list for YouTube.
6. **The agent team.** Write a team note (paths, ownership, rules), then run five agents in parallel, each owning its files:
   - Characters: `kit/pov.js`;
   - Sets: `kit/sets.js`;
   - Engine: `film/`;
   - Sound: `audio/`;
   - Packaging: `publish/`.
   - A Thumbnails agent joins once the picture exists.
   - The orchestrator relays requests between agents and commits snapshots.
7. **Look and review.**
   - Send a first preview with the narration as soon as the timeline exists, then add the mix.
   - Have an independent reviewer score it on the rubric in `claude-youtube.md`: the mean must be at least 7.5, with nothing under 6.
   - Do a fix round, a fresh review and a polish round. Episodes so far scored 7.4–7.8 by the final review.
   - Check the review checklists in `claude-youtube.md` before the first review.
8. **Sound** (details in `sound.md`):
   - **Music:** Lyria 3.5, at most 8 requests (about USD 0.08 each), in the series' warm, playful colour with a light Afro-pop touch.
     - Steadier or sincere for the last third, with a closing take that ends on its own chord on the end screen.
     - All takes in E-flat, so the effects library stays in tune.
     - Stop-downs where jokes land.
   - **Effects:** from the series library, plus new ones checked with earshot.
   - **Levels:** music about 15 dB under the voice, story effects 12–15 dB under, impacts about 9 dB under as heard, pops 20 dB or more under.
   - **Master:** −14 LUFS, a limiter at −2.0 dBTP (at or under −1.5 after AAC), stereo and mono-safe.
9. **Deliver.**
   - **The master:** 1080p24 H.264 at CRF 18, capped at 12 Mbps, with AAC 320 kbps. Render the picture with `--no-audio`, then mux.
   - **For upload:** captions (.srt and .vtt, character lines in quotation marks), chapters, eight titles with the top three paired with thumbnails, a description with credits and tags, and a pinned comment that asks the video's closing question.
   - **Thumbnails:** three posters drawn with the kits, not frame grabs: a sunburst background, a big figure with a bold expression, 2–4 heavy outlined words at the top, and nothing in the bottom-right corner. They run in Test & Compare under a title none of them repeat.
   - Write the README and the DECISIONS rows.
10. **Sign-off.** Merge to `main` only when the author signs off, then add what the episode taught to `claude-youtube.md` and to this page's episode table.

## Rules that hold across the channel

- **On-screen text:**
  - It names, labels or shows a screen; it never repeats the narration (except a message or status a screen would really show).
  - Letters at least 44 px tall at 1080p; cards grow rather than shrink their text.
- **Pace:**
  - Something changes every 4–8 s, and no frame holds still.
  - Plain teal is the rare exception; stage beats in real sets.
  - No dissolves between character shots: use the orange wipe or hard cuts.
- **No real brands:** no logos, apps, banks or couriers ("Chat", not a real messenger).
- **Credits:** "Written by Osita Miles; narration from the author's recording; animated and mixed with Claude", music from Lyria 3.5 (SynthID), the effects' sources, and the font Nunito.
  - Who voices the narration is still to be confirmed by the author; ask, and fix it in every episode once known.
