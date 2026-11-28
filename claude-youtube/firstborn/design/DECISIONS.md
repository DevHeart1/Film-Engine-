# Firstborn in an African Home: decisions

Settled with the author. Started 2026-11-28.

| Decision | Choice |
| --- | --- |
| Format | Long-form YouTube, 1920×1080, 24 fps, about 6:50 (the 401.5 s narration and an 8 s end screen). A POV explainer: "you" are the firstborn, the narrator (a woman, off screen) speaks to you. |
| Voice | The author's recording `audio/vo/voice.mp3`, used whole, is the narration and the clock. Word times in `audio/vo/words.json` (Whisper small.en; window-seam duplicates dropped by `tools/vo_edit.py`). |
| Look | The look of "What If You Said No to Everyone for 7 Days?" (`claude-youtube/seven-days-of-no`, its kits copied here: `kit/pov.js`, `kit/sets.js`): flat cartoon, thick even outlines, warm orange palette. The author's references for it are in `design/refs_seven_days/`. |
| The hero | The author: "Use the hero from the other video exactly as it was": the bald round-headed hero in the teal zip hoodie, white trousers and teal trainers is "you", the firstborn, throughout. His younger ages (newborn, six, teenager) are the same design made smaller, not a redesign. |
| Cast | A new African family in the same style: Mum, Dad, a younger sister and a younger brother (each at the ages the story needs), an auntie, two uncles, two cousins, and the neighbour's child (Mrs. Okafor's son). Brown skin tones of the reference's range, everyday Nigerian-flavoured dress (a headwrap for occasions, a wrapper, a kaftan), warm and dignified, never caricatured. |
| Build | In code, the Claude Film way, on the "What If You Said No" engine (`film/`, copied): every shot anchored to a spoken word. |
| Sound | A warm, playful music bed with Afro-pop colour (light percussion, guitar, kalimba or marimba), gentler in the sincere last third; effects reused from "What If You Said No" plus new ones the story needs. |
| Music | Five Lyria 3.5 takes (5 of 8 requests) transposed to E-flat: two alternating comedy beds, a party take (Q06), a guitar-and-kalimba bed for the honest part and the advice (294.8–365.9 s), a closing take whose last chord lands at 405 s. Ducked about 15 dB under the voice. |
| Reviews | Independent reviews on a fixed rubric (bar: mean ≥ 7.5, nothing under 6): preview 1 7.3 (fail, eight fixes made), preview 3 7.8 (pass; its eight polish fixes made before the master). |
| Thumbnails | Three illustrated posters for Test & Compare, each paired with a title in `publish/titles.md`: A "CARRYING EVERYONE", B "CAN'T RESIGN", C "THE FAMILY BANK". |
| Master | 1080p24 H.264 CRF 18 capped at 12 Mbps, AAC 320 kbps stereo, −14 LUFS / −1.5 dBTP, `+faststart`. |
