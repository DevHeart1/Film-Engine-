# You've Changed: decisions

Settled with the author. Started 2026-11-30.

| Decision | Choice |
| --- | --- |
| Format | Long-form YouTube, 1920×1080, 24 fps, about 4:39: the 270.6 s narration and an 8 s end screen. A POV explainer: "you" are the hero, and the narrator (off screen) speaks to you. |
| Voice | The author's recording `audio/vo/voice.mp3`, used whole, is the narration and the clock. Word times are in `audio/vo/words.json` (Whisper small.en via `tools/whisper_words.py`, in 28 s windows keeping each window's middle; `tools/vo_edit.py`). Mishearings are corrected in the captions: "Now, wahala" is "No wahala", and "Set like a judge" is "Said like a judge". |
| Look | The author chose "Series look, these cameos": the look and kits of "Seven Days of No" and "Firstborn" (copied here: `kit/pov.js`, `kit/sets.js`), flat cartoon with thick even outlines and a warm palette. The author's references are in `design/refs_seven_days/`. |
| Cast | From the author's list, cast on `frames/SHEET_cameos.jpg`, in the order: role, played by, look. |
| | Old you: the hero, tired, sweating, phone glowing. |
| | New you: the same hero, calm and upright, no sweat. |
| | The asker (request number seventeen): `friend` from "Seven Days", phone to ear, hopeful. |
| | The guilt relative: `fb_auntie3`, hand on chest, dramatic. |
| | The committee: `fb_mum`, `fb_uncle1` and `fb_auntie` at a table, arms folded. |
| | The ATM: a cash machine with no face and an "Out of service" screen. |
| | The quick adjusters: `coworker` and `fb_cousin2`, thumbs up. |
| | The sulkers: `fb_uncle2`, arms folded, back turned. |
| | The disappearers: `fb_cousin1` fading out, or a "last seen" screen. |
| | The secret fourth group: a silhouette in a doorway giving a small nod. |
| Build | In code, the Claude Film way, on the series engine (`film/`, copied from "Firstborn"): every shot anchored to a spoken word. Made by a team of agents, as before. |
| Sound | The series' warm, playful bed, with a gentler, steadier colour for the translation and the three steps, and effects reused from the series library plus new ones the story needs. |
