# YouTube description

Paste the text inside the box into YouTube's description field. The chapter lines are rewritten from the
narration's word times by `python3 tools/make_captions.py` (after any change to the narration); edit their
titles in that tool.

Before posting:

- **Narration credit:** confirm it. The credit says "the author's recording". If someone else voiced it, name
  them on the "Narration" line and in the how-it-was-made line. If it is a synthetic voice, say so there and see
  "Altered or synthetic content" below. Then delete the bracket.
- **Sound effects:** check the line against `audio/CREDITS.md` once the Sound agent has written it for this
  video. It should say which effects are new and where they come from. The line below follows the series library
  copied from *Firstborn* (`audio/CREDITS_firstborn.md`).

```text
You said no once, politely, and now everyone is saying the same two words: "You've changed."
The four stages that follow a no, what "you've changed" really means, and three steps to keep your boundary without starting a war.

0:00 You said no
0:22 The old you
1:04 Stage 1: shock
1:14 Stage 2: guilt
1:31 Stage 3: the committee
1:44 Stage 4: the verdict
2:05 What "you've changed" means
2:36 The four groups
3:15 Yes, you changed
3:27 Three steps
4:10 One boundary

What is the funniest "you've changed" you have ever heard? Drop it in the comments, I am collecting them.

How this was made: animated in code, frame by frame, to the author's narration, with music generated with Lyria.

Written by Osita Miles
Narration: the author's recording [credit to confirm]
Animated and mixed with Claude
Music: generated with Lyria 3.5 (Google DeepMind); the audio carries a SynthID watermark.
Sound effects: made in code with earshot from public-domain recordings and CC0 instrument notes; Stable Audio 3.0 Small (Stability AI Community License); CC0 recordings from Freesound and BigSoundBank.
Font: Nunito (SIL Open Font License)

#youvechanged #boundaries #animation
```

## Tags

For YouTube's tags field (under 500 characters; this list is 410):

```text
you've changed, you have changed, saying no, how to say no, learning to say no, setting boundaries, boundaries, people pleaser, people pleasing, guilt trip, family pressure, family group chat, african family, nigerian family, african parents, nigerian parents, no wahala, pov animation, animated explainer, relatable animation, what if you said no to everyone, firstborn in an african home, stages of saying no
```

## Upload settings

- **Title and thumbnail:** see `publish/titles.md` (three thumbnails for Test & Compare).
- **Captions:** upload `publish/youve_changed.en.srt` as English. The `.vtt` has the same text and timing, for
  players that want WebVTT. There are 102 captions, phrase by phrase, with the lines spoken for the asker, the
  aunty, the committee and "you" in quotation marks. `publish/captions.txt` is the plain transcript, one caption
  a line.
- **Audience:** not made for kids. Family pressure and lending money are adult themes, and "made for kids" turns
  off comments, which this video asks for.
- **Category:** Film & Animation (Comedy also fits).
- **Language:** English, for the video and the captions.
- **Altered or synthetic content:** no, if the narration is a real person's recording. The picture is clearly
  animated, and the description says how it was made and that the music is generated. Switch it on only if the
  voice is a synthetic copy of a real person.
- **Chapters:** YouTube reads them from the description. The first is at 0:00, and each lasts at least 10 s (the
  shortest, Stage 1: shock, is exactly 10 s). Each starts on the second in which its first word's voice begins,
  so no word is cut when a viewer jumps to it.
- **End screen:** 4:30.6 to 4:38.6 is the clean end-screen ground (the video runs 4:38.6), and the last caption
  ends at 4:31.0. Link the series' first video, "What If You Said No to Everyone for 7 Days?", or *Firstborn in
  an African Home*, and add a subscribe button.
- **Playlist:** add it to the series playlist after *Firstborn in an African Home*.
- **Pinned comment:** `publish/pinned_comment.md`.
