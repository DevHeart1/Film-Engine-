# YouTube description

Paste the text inside the box into YouTube's description field. The chapter lines are rewritten from the
narration's word times by `python3 tools/make_captions.py` (after any change to the narration); edit their
titles in that tool.

Before posting:

- **Narration credit:** confirm it. The credit says "the author's recording". If someone else voiced it, name
  them on the "Narration" line and in the how-it-was-made line. If it is a synthetic voice, say so there and see
  "Altered or synthetic content" below. Then delete the bracket.
- **Sound effects:** check the line against this video's `audio/CREDITS.md` once the Sound agent has written
  it. It should say which effects are new and where they come from. The line below follows the series library
  copied from *You've Changed* (`audio/CREDITS_youve_changed.md`).

```text
You told one person, just one. By six that evening, your uncle is asking how the business is going.
Follow your secret like a parcel, from "I am a vault" to your mother's phone call, see why nobody is the villain, and learn three steps to keep your plans yours until they are results.

0:00 Just one person
0:13 How a secret travels
0:38 The bedroom
0:56 The sister and the church
1:21 The secret changes
1:58 Who is the villain?
2:24 Three steps
3:04 Six months later

What is the fastest your secret has ever travelled? Tell me in the comments: who you told, and who called you about it.

How this was made: animated in code, frame by frame, to the author's narration, with music generated with Lyria.

Written by Osita Miles
Narration: the author's recording [credit to confirm]
Animated and mixed with Claude
Music: generated with Lyria 3.5 (Google DeepMind); the audio carries a SynthID watermark.
Sound effects: made in code with earshot from public-domain recordings and CC0 instrument notes; Stable Audio 3.0 Small (Stability AI Community License); CC0 recordings from Freesound and BigSoundBank.
Font: Nunito (SIL Open Font License)

#secrets #gossip #animation
```

## Tags

For YouTube's tags field (under 500 characters; this list is 422):

```text
i told one person, telling secrets, keeping secrets, how to keep a secret, how a secret travels, gossip, who told you, i am a vault, tell results not plans, quitting my job, starting a business, best friend secret, african family, nigerian family, african mum, nigerian mum, prayer group, pov animation, animated explainer, relatable animation, what if you said no to everyone, firstborn in an african home, you've changed
```

## Upload settings

- **Title and thumbnail:** see `publish/titles.md` (three thumbnails for Test & Compare, under title 1).
- **Captions:** upload `publish/i_told_one_person.en.srt` as English. The `.vtt` has the same text and timing,
  for players that want WebVTT. There are 79 captions, phrase by phrase, at most two rows of at most 42
  characters, each held at least 1.2 s, with the lines voiced for the uncle, "you", the friend, the spouse, the
  pastor's wife and Mum in quotation marks. `publish/captions.txt` is the plain transcript, one caption a line.
- **Audience:** not made for kids. "Made for kids" turns off comments, which this video asks for.
- **Category:** Film & Animation (Comedy also fits).
- **Language:** English, for the video and the captions.
- **Altered or synthetic content:** no, if the narration is a real person's recording. The picture is clearly
  animated, and the description says how it was made and that the music is generated. Switch it on only if the
  voice is a synthetic copy of a real person.
- **Chapters:** YouTube reads them from the description. The first is at 0:00, and each lasts at least 10 s (the
  shortest, "Just one person", is 13 s). Each starts on the second in which its first word's voice begins,
  so no word is cut when a viewer jumps to it. "The secret changes" starts at 1:21 on "Now here is the part
  nobody warns you about", not at 1:19 as `design/SEQUENCES.md` lists: the words at 1:19, "Destination
  everywhere", close the church's tracking update.
- **End screen:** 3:26.5 to 3:34.5 is the clean end-screen ground (the video runs 3:34.5), and the last caption
  ends at 3:26.9. Link *You've Changed* or the series' first video, "What If You Said No to Everyone for 7
  Days?", and add a subscribe button.
- **Playlist:** add it to the series playlist after *You've Changed*.
- **Pinned comment:** `publish/pinned_comment.md`.
