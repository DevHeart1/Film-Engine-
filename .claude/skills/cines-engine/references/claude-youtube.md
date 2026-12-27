# Claude YouTube: long-form, Shorts, thumbnails

Videos made the Claude Film way (in code, with our own voices, score and mix), shaped for YouTube: the first seconds earn the click's promise, the edit is tighter than a festival cut, text survives a phone screen, and the thumbnail is designed with the video, not after it. Cuts of an existing film stay with the film (`claude-film/autopilot/cuts/`); this studio is for videos made for YouTube first, and the platform rules here apply to both.

Contents: 1 Formats · 2 A YouTube cut of a film · 3 Long-form made for YouTube · 4 Shorts · 5 Captions · 6 Thumbnails · 7 Packaging · 8 Delivery specs

## 1. Formats

| Format | Frame | Length | Notes |
| --- | --- | --- | --- |
| Long-form | 1920×1080 (or 3840×2160), 24/25/30 fps | 8–15 min sweet spot for story; whatever the story needs | Chapters, end screen in the last 5–20 s, captions. |
| Short | 1080×1920, 9:16 | up to 3 min; 20–60 s plays best | Hook in the first second, captions in the middle band, a loop-friendly ending. |
| Clip for X / social | 1920×1080 or 1080×1350 | 45–140 s | Burned-in captions (autoplay is muted), a title in the first frame. |

## 2. A YouTube cut of an existing film (the *Autopilot* method)

The director's cut stays untouched; the YouTube cut is a second edit list beside it.

1. **No title card**: start on the first image that hooks (Autopilot's cut opens on the 6:14 alarm).
2. **Trim wordless shot tails**, not scenes: Autopilot lost about 61 s from the routine, the drive, the office and the heat; breakfast, the mirror and the ending were protected. Never cut during a subtitle or a voiced take, and never cut what plants the twist.
3. Write the spans in `cuts/youtube.json`, each with its reason, so the cut can be re-made after any change to the film.
4. **Cut the picture frame-exactly from the director's cut's render**, then **rebuild the soundtrack on the new clock** (beds run shorter, score cues end on their own fades) instead of chopping the mix (`claude-film/autopilot/tools/youtube_cut.py`, `build_mix.py --cut youtube`). A cut keeps the director's room-tone loop offsets so ambience does not jump.
5. No cold open or added line unless the author asks: the audience should still make the film's discovery at the film's moment.

## 3. Long-form made for YouTube

- Structure: a hook within 15 s (the question or the image the video answers), then the promise kept early, then escalation; chapter breaks where a viewer would want to skip to (at least three chapters of 10 s or more, first at 0:00; build them from the word times so they stay right after a re-cut).
- A shape that works for "how I made X" films (MengTo's making-of films): a 10 s cold open with no voice (four or five real cuts of the result with its own sound), hard numbers and one honest twist by 0:20, a "what you get" list with chapter times, then the steps (25–45 s each, the most surprising step longest), **a "where it falls short" chapter**, the cost, what you would keep, and an end card held about 2.4 s past the last word. About 2.7 spoken words a second.
- A step that shows work: say the step → show the real prompt or code typed while it is said, held at least 1.5 s → show the real result at real size → mark the one thing that matters (a ring, a lit phrase, a wipe, a count) → one line that lands it.
- Making-of footage of a 3D scene: a "dollhouse" orbit split into layout, props arriving, materials, lights coming on (anyscene's breakdown spec), with the bottom band kept free for captions.
- Screen demos of software: capture real browser states and add the cursor, clicks and a calm zoom-follow in a deterministic renderer (MengTo's `codex/browser-video-recording` is a worked example), rather than recording the screen live.
- Retention: change something every 5–10 s (shot, angle, graphic, sound); cut breaths and wordless tails; front-load the best material.
- Narration and on-screen text say different things: text names, numbers and labels; the voice tells. Titles add; captions repeat.
- End: the end screen needs a clean, quiet background for its last 5–20 s; keep important picture and captions out of that area.

### POV explainers animated in code (the *Seven Days of No* method)

This is the style of the author's channel **Beyond the Ordinary**. Its look, recurring cast, recipe and episode list are in `beyond-the-ordinary.md`; read that first for any video for the channel.

*What If You Said No to Everyone for 7 Days?* (`claude-youtube/seven-days-of-no/`) is a 3:45 narrated POV explainer: "you" are the hero. It is drawn in the author's flat-cartoon references on the Claude Film engine. Later videos in the same look copy its kits and engine.

- **The narration is the clock.**
  - Use the author's take whole. Cut only what was read into it that isn't narration, such as a spoken slate, and ask first (`CUTS` in `tools/vo_edit.py`).
  - Get word times from Whisper small.en in 25 s windows, then drop the duplicate words at window seams.
  - Drop a repeated word only when it starts inside the previous one. A looser rule cost *Firstborn* two real "You"s (`claude-youtube/firstborn/tools/vo_edit.py`).
  - Anchor every shot and sound cue to a word (`W('photo', 2)`, `Wend` for the end of a word), so a re-cut retimes the video.
  - Add an 8 s end screen after the last word.
- **Kits before sequences.**
  - `kit/pov.js` (`POV.figure(g, who, opts)`) is a posable rig: joint angles, about 12 expressions, about 20 poses and props. Age and outfit variants are dot-ids (`hero.kid`).
  - `kit/sets.js` sets return `{floorY, anchors}`. A `<set>Front` layer draws what stands in front of the figures, such as counters and cots.
  - Draw sheets and style frames from the kits and look at them before writing sequences.
  - A later video copies the kits and adds to them, never breaking them: old sheets must still render pixel-identical.
- **Eyelines are the acting.** Make `turn` and `look` relative to the figure's facing, and give it a `lookAt` point; the first review found who-looks-at-whom unreadable. Check every pointing pose too: the thumbs-up first came out pointing down.
- **On screen:**
  - Text names, labels or shows a screen; it never repeats the narration.
  - Text must read on a phone. Letters should be at least 44 px tall at 1080p, which takes about a 64 px font for titles. Check frames scaled to 480 px wide.
  - Something changes every 4–8 s, and no frame holds still: breath, blinks seeded per character, a slow push.
- **Sound** (with `sound.md`):
  - Lyria beds transposed into one key.
  - Story effects 12–15 dB under the voice, so they carry on phone speakers.
  - Pops 20 dB or more under, and few of them: 57 became 25.
  - Effects panned to their place on screen from the cue sheet's `x`.
  - A burst lands at the end of its word (`Wend`), not the start.
  - Check the mix is stereo (the first one was mono) and that its mono downmix holds up.
- **A team of agents** makes it faster.
  - Characters, sets, engine, sound, packaging and thumbnails each own their own files, guided by one shared team note (paths, rules, who owns what).
  - The orchestrator relays requests between agents, commits snapshots and runs the reviews.
- **Reviews:**
  - Three independent reviews on a fixed rubric scored 7.2, 7.0 and 7.4, each followed by a fix round. That is under the 7.5 bar, so the author got the video with what was still short said plainly, and signed it off.
  - The rubric: beat clarity (picture alone), sync to the words, picture adds to the words, characters and acting, staging, motion, phone text, pacing, tone, polish.
- **Export:**
  - Render the picture with `--no-audio` at CRF 18, capped at 12 Mbps, then mux the mix.
  - Flat cartoon with no grain stays small: 75 MB for 3:45.

### The next video in the same look (*Firstborn in an African Home*)

*Firstborn in an African Home* (`claude-youtube/firstborn/`) is the series' second video: 6:50, with a new cast and twelve new sets on the *Seven Days* kits.

- **What carries over and what's new:**
  - Copy the kits, the engine, the tools and the effects library from the last video, then add to them.
  - The author asked for the hero exactly as he was. His younger ages are the same design made smaller, and the parents get `young` variants for the flashbacks.
  - Settle the cast in DECISIONS. Here that was an African family drawn with warmth and dignity, never caricatured, in everyday Nigerian-flavoured dress.
  - Side characters must not share a design with the family: the first review mistook the cousins for the siblings.
  - On-screen text: naira amounts, no real brands or banks, neutral banners with no school names.
- **The sequence of work:**
  - Sheets for the cast and sets first.
  - Then the full timeline with real kits.
  - Then a preview with the narration alone. Send it while music is still being made.
  - Then the mix, an independent review, and a fix round with all agents at once.
  - Then a fresh reviewer on the fixed cut, polish fixes and the master.
  - The scores were 7.3 (fail), then 7.8 (pass).
- **What reviewers catch in kit-drawn explainers.** Check for these before the first review:
  - Figures behind counters with their feet showing below: clip the figure at the counter top and draw the front layer after.
  - Glass or tints washing out a face.
  - Dissolves stacking two faces: use the orange wipe or a hard cut between character shots.
  - Bubbles or labels covering faces.
  - A wall clock behind a head reading as a hat.
  - Kids and adults at the wrong scale.
  - Continuity slips, such as a sneeze in the hospital before the rush to the hospital.
  - Too much plain ground in the sincere part: stage sincere beats in a softened set, and keep the plain ground for one or two moments.
  - A speech-bubble flip that squashes the text for long: at most about 0.3 s.
  - Cards that shrink text to fit: they should grow or widen instead (titles at least 64 px, other lines at least 48 px).
- **Sound:**
  - Five Lyria takes:
    - two comedy beds alternating by chapter, so five minutes don't loop one take;
    - a party take;
    - a guitar and kalimba bed for the sincere third;
    - a closing take whose last chord lands on the end screen.
  - Every sound action on screen needs a sound: the review found 18 silent cues.
  - Impacts sit about 9 dB under the voice as heard (7–12). Nudge them a few frames off stressed syllables rather than lowering them.
- **Previews and the master:**
  - Previews: CRF 23, capped at 4 Mbps, about 110 MB.
  - The master: 242 MB for 6:50. The picture takes about 10 minutes to render on 4 workers.
- **Thumbnails:** three posters drawn with the kits, each paired with a title from `publish/titles.md`: "CARRYING EVERYONE", "CAN'T RESIGN", "THE FAMILY BANK".

### Cameos from the series' faces (*You've Changed*, *I Told One Person*)

*You've Changed* (`claude-youtube/youve-changed/`, 4:39) and *I Told One Person* (`claude-youtube/i-told-one-person/`, 3:35) are the series' third and fourth videos. They were made with the same kits and agent team, the second built on the side while the first was finished.

- **Cast from the series' faces, on a casting sheet first.**
  - The author sends a list of roles. Draw every role with a face the kits already have, mark what must be drawn new, and send the sheet before building (`src/SHEET_cameos.html` in both).
  - "Most of the comedy comes from the same few faces reacting": the recurring cast is a feature, so reuse it.
  - If the author refers to something that isn't in the session or the repo ("your stickman", "your cameo sheet", "the secret video"), say so and offer the series' faces, rather than guessing.
- **When the script makes "you" someone else, offer a counterpart.**
  - *I Told One Person*'s narration makes "you" a woman ("one of our daughters", "a husband").
  - The Characters agent drew `heroine`: the hero's face, line and teal hoodie, with three hair options, on a sheet beside him. The author picked one in a single question.
  - Draw "you" only through a role (`ART.YOU` in `film/art.js`), so the choice is one line and the timeline can be built before it's made.
- **A running gag is one card with one entrance.**
  - The tracking card slides up the same way at every stop with the same ding, lights one more stop each time, and pays off on NOTHING TO TRACK.
  - Fix its width from the first appearance (`wide: true`), so a later stamp can't push it off frame.
- **More of what reviewers catch,** on top of the *Firstborn* list:
  - A seated figure's legs through a glass coffee table: frame seated shots from the knees up.
  - A hand over the eye in every phone call and whisper. `phone_ear` sits at the side of the head, and the `whisper` hand cups beside the mouth; check both in a close call panel.
  - A cameo recognisable in two roles, such as the doorway silhouette and the stranger, by his hat: recast one of them.
  - A red X across a parent's face reads as unkind. Strike the label and fade the portrait.
  - Anything that turns see-through reads as crossfade ghosting: the YES button, a "freeze" overlay. Make it opaque, or make it plainly ice.
  - Props that float: a hand places the parcel in the drawer.
  - A mirror reflection must line up with the figure.
  - A "tell" needs a face the viewer hasn't seen in another role.
  - Signs and heads cut by the top of the frame.
  - Vehicles idling before they move.
  - Text that's only on screen for a few frames.
  - Phones cropped through the status bar.
  - The ring and the gavel must be seen as well as heard: shake the phone on "ring", and strike on the word.
- **Reviews:** *You've Changed* scored 7.4 (fail), then 7.7. *I Told One Person* scored 7.55, then 7.7. Each round was followed by a fix pass before the master.
- **Building two at once:** start the second production in its own git worktree (`git worktree add -b <slug> /home/user/cines-<x> origin/main`), so neither checkout disturbs the other.
  - Transcribe at low priority (`nice`, 2 torch threads) while the other video renders.
  - Watch memory: a render, a mix and an earshot batch must not run at the same time.
- **Uncertain words in the captions.** When three Whisper models agree on a word that makes no sense ("so it is knockout"):
  - check the phonemes and the speaker's habits (how they say "not" elsewhere);
  - caption the best reading;
  - record it in DECISIONS;
  - ask the author to listen.
- **Test & Compare:** name the title the three thumbnails run under, and pick one whose words none of them repeat.
- **Masters:** 137 MB for 4:39 and 108 MB for 3:35, at CRF 18 capped at 12 Mbps. The picture renders in about 7–8 minutes on 4 workers.

## 4. Shorts and vertical versions

- **Re-lay out, never crop**: same timeline and soundtrack, one composition per aspect. In code, re-render each scene with a vertical layout or camera; for footage, the Reframe model or `crop` with a keyed `x`. Never letterbox a 16:9 into a Short.
- Safe zones at 1080×1920: keep text and key action clear of the top 270 px, right 120, bottom 420 (672 for long captions or paid posts) and left 64 — the platform's title, buttons and caption cover them. Centre the visual mass around y ≈ 885 and do not leave the bottom 40 % empty.
- The hook is felt by 1 s: the first frame is already a composed picture with the topic in large type (it is also the cover, so keep it inside a 3:4 crop for grid views); the first line of voice states the stakes. Change the framing every 2–4 s.
- End on a frame that works as a poster and loops back into the opening; no outro, no fade to black.
- Type: statements 110–140 px at 1080 wide; captions in a heavy sans at about 150 px, at most three words a line, the spoken word in the accent colour, a dark outline, on a seam or under the picture and never over a face; interface text at least 32 px. Burn captions into every feed version (most play muted).
- Hooks, titles and punchlines made of moving words, timed to the voice: `moving-type.md` (its `Captions` also draws the burned-in caption described above).
- Structures for 15–60 s: promo (hook, twist, proof, demo, benefit, offer, call to action), showcase, before/after, explainer.

## 5. Captions

- Burn captions into the picture when the film's look includes them (Autopilot: Libre Franklin, bottom centre, soft dark halo, no box) and upload an `.srt` as well for search and accessibility.
- Name the speaker first, as film subtitles do — "Emily: …", "Radio: …", the narrator by name ("Daniel: …") — so a viewer always knows who is speaking. The author asked for this; it is the default here.
- Style by speaker type: scene dialogue bold white (a child's lines in her own colour), narration lighter, a radio or phone voice smaller and italic.
- Timing: a caption holds for its take or its words, never less than about 1.2 s; at most two rows.

## 6. Thumbnails

- Draw thumbnails in HTML from the film's own frames (`claude-film/autopilot/src/THUMB_youtube2.html` draws three variants), 1280×720 JPG under 2 MB, readable at 160 px wide.
- One idea: a face or a single object with emotion, and 2–4 words. Keep text out of the bottom-right corner (the timestamp covers it) and usually out of the bottom; the author preferred the line at the top ("NOBODY ANSWERED." over the mirror).
- Make three variants for YouTube's Test & Compare and let the platform pick; keep all of them in `thumbs/` with a note of which won.
- The thumbnail and the title work as a pair: the title should not repeat the thumbnail's words.
- Offer more than frame grabs: for *Long Distance* the author rejected *Autopilot*-style frame grabs and chose illustrated posters in *One Too Many*'s idiom (`claude-film/long-distance/src/THUMB_youtube2.html`).
- A video drawn with kits gets posters drawn with the same kits. *Seven Days of No* has `src/THUMB_youtube.html?v=a|b|c`: one big, bold expression, 2–4 words at the top, and a title idea paired with each in `publish/titles.md`.

## 7. Packaging

- Title under 60 characters, the hook first. Description: two lines that work above the fold, then chapters, credits (voices, music, sound licences), and the AI disclosure where relevant.
- YouTube's altered or synthetic content setting: switch it on for realistic generated footage or voices of real people (not needed for clearly animated work, but say how it was made in the description).
- Post copy for X and others: write it with the clip, one strong line plus the link; keep the user's name and project details out of anything sent to outside services unless they asked.

## 8. Delivery specs

H.264 High, yuv420p, CRF 16–18 (or a high bitrate: 12–16 Mb/s at 1080p24), AAC 320 k 48 kHz, `+faststart`; −14 LUFS integrated, −1 dBTP. Check: frame count and duration against the edit list, a contact sheet across the whole cut, every caption on a phone-sized preview, and the first 3 seconds with the sound off. Files over the chat's 400 MiB limit need a lower bitrate for sending (keep the master separately).
