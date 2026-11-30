# I Told One Person: review of preview_v1

Independent review of `out/preview_v1.mp4` (1920×1080, 24 fps, 214.5 s), dated 2026-11-30.

**What I checked**
- Picture first, without the words: 108 frames, one every 2 s, on four 6×5 sheets. About 40 full-size frames.
- Sync: 12 fps strips around 45 or so key words, set against `audio/vo/words.json`, and checked against scene-change detection.
- Text: phone-size (480 px) crops of every text-bearing card.
- Sound: the mix (ebur128) and per-second levels of the three stems. earshot was run on the ding, the bird, the van, the lock, the tumbleweed and the music beds.

## Scores

| # | Criterion | Score | Reason |
|---|---|---|---|
| 1 | Beat clarity, picture alone | 8 | The whole story can be read from the contact sheets. It goes unclear where the pastor's wife speaks (her face is never seen), where the "bird" is missing, and at the listener's "face". |
| 2 | Sync to the words | 8.5 | About 45 of roughly 49 words checked land within 0.3 s, including all six "Tracking" cards (within one or two frames). The misses are "vault" (+0.9 s), "bird" (nothing drawn), "Nothing to track" (shown 1.6 s early) and "Keep it" (+0.35 s). |
| 3 | The picture adds to the words | 8 | Strong added gags: the ice-block freeze, the tumbleweed, the parcel with a suitcase, PROMOTED, halos in the line-up, the LAST STOP signs, PLAN hitchhiking, the vault bursting open. Two planned punchlines are lost: the bird, and the face that gives the secret away. |
| 4 | Character consistency and acting | 6.5 | The designs match `SHEET_cameos` and `SHEET_heroine` throughout. The acting is stiff. Hands rarely work props: the parcel floats into the drawer, the box is held with elbows out, the newspaper is an easel. The sofa sit is broken, and the pastor's wife is only ever seen from behind. |
| 5 | Staging and composition | 6.5 | The wides are clean. Problems: the mirror's geometry is impossible, the duvet edge slices the friend's face, the church speaker is hidden, key heads and text are cropped at the top, and the parcel's props are drawn over the side of the van. |
| 6 | Motion and liveliness | 7 | No frame holds still (freezedetect found no 2.5 s hold), and there are good set-pieces: the clock spin, the tiptoe, the van, the vault spin. Most other motion is pops, slides and wipes; characters seldom move through space. |
| 7 | On-screen text on a phone | 8.5 | Every card, map label, step card and the comment reads at 480 px. "10:40 PM" and "STATUS" are small but readable. Two shop-sign crops and one map-label crop. |
| 8 | Pacing and variety | 7.5 | Something changes every 3–5 s, and the tracking gag is well spaced. About 25% of the runtime sits on plain-colour cards, including 22 s of the same blue tracking card. The comment card holds 7.4 s, and the three-steps section repeats card-plus-blurred-room three times. |
| 9 | Tone | 8.5 | Warm and funny. Nobody is a villain: the halos and shrugs make the point kindly. The church is respectful, with serene smiling faces and no mockery. The last third is practical and pays off with the shop. |
| 10 | Polish, sound included | 6.5 | No crossfade ghosting. The mix is −14.0 LUFS with the voice about 14 dB over the music, and the ding is pleasant. But: a bird effect (which reads as a record scratch) plays over a panel with no bird, the van whoosh reads as a buzz, the end-screen blur cuts through the sign, there are the crops listed under 5, and the true peak is −1.2 dBTP, above the project's own −1.5 ceiling. |

**Mean 7.55. Nothing below 6. Verdict: PASS, narrowly.** Three criteria sit at 6.5, so do fixes 1–5 before publishing.

## Fixes, most damaging first

1. **1:35.4–1:36.7, "Nobody. A bird."**
   - Wrong: no bird is drawn, although the casting sheet has one (#12). A flutter effect plays at 95.45 s over Mum's empty panel, and it reads as a record scratch.
   - Fix: draw the bird at the cue's x (≈700) so it flutters across her panel from 95.45 to ~96.5 s and lands on her window sill. Mum's innocent upward glance then follows it. Keep the music stop-down, and use an effect that is clearly a flutter and a chirp.
2. **1:04.8–1:12.9, the church.**
   - Wrong: the pastor's wife, the speaker, is hidden behind the sister's headwrap from 64.8 to 70.0. In the reverse angle (70.0–72.9) she is seen only from behind and cropped at the left. Nothing changes on "Pray for her" (71.38).
   - Fix: in the first angle, place her clear of the group by the lectern, facing camera with her arms raised as on the casting sheet, and land on her by "the pastor's wife says" (~66.2). On "Pray for her", cut to a frontal medium of her, or show the group praying harder (eyes squeezed shut, hands lifted).
3. **0:19.5–0:22.7, the mirror.**
   - Wrong: "you" stand at the far right, beyond the vanity, yet the reflection is centred behind the sink. The shushing finger sits on the reflection's nose.
   - Fix: put the back-view heroine in front of the basin, just off centre, offset the reflection to match, and drop the finger onto the lips.
4. **0:32.9–0:33.9, "I am a vault"; and 3:14.6–3:16.2, "Nothing to track".**
   - Wrong: "vault" ends at 32.9, the door starts to swing at 33.4, and the clunk lands at 33.83, on the cut to the tracking card. "NOTHING TO TRACK" is on screen from 194.6, which spends the punchline 1.6 s before the word (196.18).
   - Fix: swing the door on "vault" (32.56), clunk by ~33.1 and hold it to 33.9. Show "STATUS: …" (blank or loading) and reveal NOTHING TO TRACK on "Nothing".
5. **0:43.3–0:52.0, the bedroom; and 1:13.0–1:16.3, the sofa.**
   - Wrong: in the bedroom, the duvet's vertical edge slices down the friend's face (44.0) and the spouse floats above him. On the sofa, the heroine is one white leg-block with a floating torso (75.5), and the prayer glow and a sparkle wash out her face.
   - Fix: lay both heads on pillows side by side with a horizontal hem across their chests. Use the series' sofa-sit pose (`refs_seven_days/ref_video_sheet.jpg`, 0:35) with both knees bent, and keep the glow and sparkles off her mouth and eyes.
6. **Crops at the top edge.**
   - Wrong:
     - "THE LITTLE SHOP" is cut in half at 3:05.75–3:08.3 and 3:25.3–3:26.6.
     - The supplier's head is cut at 1:05.1–1:06.2.
     - The parcel on the spouse's head is cut at 2:06–2:09.
     - The puffs and the uncle's hat are cut at 0:09.3–0:10.6.
     - At 2:22 the parcel's waving arm, ring box and crate are drawn over the side of the van, outside its door frame.
   - Fix: start the shop shot wide enough that the sign is whole. Lower the supplier by about 80 px. Mask the parcel's props to the van's door opening.
7. **3:17.8–3:34.5, the comment card and the end screen.**
   - Wrong: the comment card sits 7.4 s on plain orange, and the parcel only sneaks off at 3:22.9. On the end screen, the blur ramp starts mid-sign, so "THE" is sharp and "LITTLE SHOP" is blurred, and the A-board shows between her legs.
   - Fix: put the comment bubble over the softened shop, and start the parcel's sneak on "Mine did not" (202.0). Blur the end-screen background evenly (or keep the whole sign sharp), and move the A-board out from behind her.
8. **2:44.9–2:46.0, "Keep it"; and 3:00.0–3:04.7, "watch their face".**
   - Wrong: the parcel levitates into the drawer while her hands stay at her sides. The listener only laughs; there is no tell. She is also the prayer-group member, which gently casts church people as the gossips.
   - Fix: have her place the parcel in the drawer and turn the key on "Keep". For the face, use a closer shot in which the eyes widen and sparkle and the lips press shut, holding it in, before the mouth opens. Use a face from outside the chain.

## Keep these

- **0:05.0–0:13.4.** The clock spins from 9 to 6 as the light turns to evening. Then the ice-block freeze on "how's the business going?", the deadpan street, the empty sign, the tumbleweed and a dead-air music stop. It's the best cold open.
- **0:48.0–0:53.0.** The parcel tiptoes out of the bedroom with a little suitcase, then PROMOTED.
- **The tracking card.** One card, one more stop lit each time, landing on "Tracking" within a frame all six times, with a soft music-box chime (pleasant, not grating) and the CONTENTS CHANGED stamp.
- **1:40.9–1:46.2, Mum's kitchen.** The check mark, the shop, the ring and the supplier with his crate each pop on their word, and the parcel's face turns to shock.
- **1:58.4–2:09.8.** The line-up with numbers, shrugs and halos, then the chain as the parcel hops from head to head. "Nobody is the villain", made kind.
- **2:31.1–2:33.5.** PLAN thumbs a ride at the bus stop and a scooter whizzes past.
- **2:53.3–2:57.0.** The vault callback: the door swings open far too easily and papers burst out.
- **1:04–1:16, the church.** Warm and respectful, with serene praying faces. The glow of prayer finds her through the window.
- **3:05–3:17.** The shop payoff, the first customer and NOTHING TO TRACK beside the locked drawer with its zzz.
- **The mix.** The voice sits clear over a continuous bed, with three well-placed stop-downs.
