# I Told One Person: decisions

Settled with the author. Started 2026-11-30.

| Decision | Choice |
| --- | --- |
| Format | Long-form YouTube, 1920×1080, 24 fps, about 3:35: the 206.5 s narration and an 8 s end screen. A POV explainer: the narrator (off screen) speaks to "you". |
| Voice | The author's recording `audio/vo/voice.mp3`, used whole, is the narration and the clock. Word times are in `audio/vo/words.json` (Whisper small.en via `tools/whisper_words.py`; `tools/vo_edit.py` drops one window-seam duplicate, "but but"). Phrase mishearings are fixed in the captions, e.g. "1040 p .m." is "10:40 p.m.". |
| Look | The series look and kits, copied from "You've Changed": `kit/pov.js`, `kit/sets.js`, `film/`, the effects. |
| Cast | The author approved the casting sheet `frames/SHEET_cameos.jpg` ("Yeah, have multiple agents work on it"), in the order: role, played by, look. |
| | You: `heroine` (see "You (the hero)" below). |
| | The best friend ("I am a vault"): `friend`. |
| | The friend's spouse: `fb_auntie2`. |
| | The spouse's sister: `fb_cousin2`. |
| | The pastor's wife: `fb_auntie`. |
| | The prayer group: `fb_auntie3`, `fb_uncle2`, `coworker`. |
| | Your mother: `fb_mum`. |
| | Your uncle: `fb_uncle1`. |
| | The first customer: `stranger`. |
| | The secret: a parcel with a face (new). |
| | Tracking updates: a delivery card at each stop (new). |
| | "A bird": a small bird (new). |
| You (the hero) | The author chose "Woman, puffs": `heroine` (her default puffs), the hero's counterpart in the series style, with the same face and line, the same teal hoodie, white trousers and teal trainers, two high puffs, lashes and small gold studs (`frames/SHEET_heroine.png`). The narration makes "you" a woman ("one of our daughters... she is leaving her job", "a shop and a husband"). `ART.YOU` in `film/art.js` is the single switch. |
| Build | In code, on the series engine, every shot anchored to a spoken word. Made by a team of agents, at the author's request. |
| Sound | The series' warm, playful bed, a little sly for the secret's journey, steadier for the three steps, and a satisfied close in the shop. Effects reused from the series library, plus new ones. |
