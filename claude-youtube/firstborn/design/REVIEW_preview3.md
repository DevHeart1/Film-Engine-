# Review: preview_v3.mp4 ("Firstborn in an African Home")

Independent review of `out/preview_v3.mp4` (6:49.5, 1920×1080, 24 fps, stereo mix). Method: one frame every 2 s on 6×5 contact sheets, read without the words first; then 12 fps strips around 24 key words from `audio/vo/words.json`, full-size frames and crops for detail, and 480 px frames for phone legibility. Automated passes: cut detection (101 hard cuts, 226 changes in all), a teal-ground share estimate, and a sound check of the mix and its stems (ffmpeg ebur128, per-stem levels, earshot).

## Scores

| # | Criterion | Score | Reason |
|---|---|---|---|
| 1 | Beat clarity, picture alone | 8 | Almost everything reads with the sound off: the job card, v1.0 install bar, courtroom, poster, doors, swoon, family bank, light beam to +₦50,000, UN podium, house on his back. These don't: "VERSION 1.0" over the grown hero walking (0:24), the parents' high-five over the little hero for "standing closest" (5:18), and lifting the house, which reads as a headache (5:45). |
| 2 | Sync to the words | 9 | All 101 hard cuts land within 0.05 s of a word's start. Of 24 words spot-checked at 12 fps, 18 land within 0.3 s and 3 land on the start of their phrase. Three miss: the RESIGNATION strike is +0.58 s (it lands on "letter"), the hospital slip is −0.45 s, and the UN wipe is −0.75 s before "United". |
| 3 | Picture adds to the words | 9 | Very rich in gags: a career ladder, a LIVE badge with bugs, STABLE RELEASE v2.0, a wooden-spoon gavel, a water-bucket ROLE MODEL, "AAAA" gossip, a 4:00 countdown that races, CUSTOMER CARE: CLOSED, a light beam on "God", dust in his eye, the hall relabelling FUNERAL/NAMING, a UN halo, a ₦0 payslip. |
| 4 | Character consistency and acting | 8 | The hero, Mum, Dad, the brother (yellow) and the sister (pink) hold their designs and colour codes across every age. Expressions are clear and the acting is good: side-eye, swoon, tears, the slow smile. Faults: the cousins are child-height with adult faces (a beard) at 3:14 and 5:04 but adults at 4:41 and 6:02. At 0:46 the "little" brother is as tall as the hero. For "Give him water", Mum looks at the boy instead of staying on her phone. |
| 5 | Staging and composition | 7 | Mostly clean, and v1's kiosk and bank faults are fixed. New faults: the "AAAA" bubble covers both gossipers' faces (2:23–2:26). The sister, who gets the bill, is hidden behind THE PLAN board (5:53–5:59). In the call (6:34–6:38) a wall clock sits exactly behind the hero's head and reads as a grey beanie. The queue fades in at the frame edge with the auntie cropped (3:14). The shopkeeper is a disembodied orange arm (1:57). |
| 6 | Motion and liveliness | 7 | Nothing goes dead: walk cycles, pushes, pops, blinks, typed comments, the swoon. But many beats are a standing hero plus overlays (the bills, 3:34–3:47; the cards and comments, 6:08–6:20). The empty stage before the doors holds 3.8 s with only blinks (2:32–2:35.8). |
| 7 | On-screen text legibility on a phone | 8 | At 480 px, the job card, rules, EVIDENCE, door labels, bank app, invoice, bank signs, bubbles, SISTER note and PAYSLIP all read. LIGHT BILL / ₦18,000 at 5:47–5:53 (3–5 px) does not. MIDDLE NAME / FIRST NAME (1:48) and the lock-screen alert (3:19) are borderline. |
| 8 | Pacing and variety | 7 | Good rhythm (a cut every 2–4 s), chapter labels on every chapter, a wide range of sets, and teal down to 15% of the runtime. But the plain teal returns where the film should feel most like home: 5:38–5:53 and 6:08.5–6:23 are continuous teal, about 45% of the final 64 s. |
| 9 | Tone | 9 | Warm and affectionate, comedy of recognition, and the family is drawn with dignity throughout (no caricature; elders and aunties are lively, never mocked). The turn lands: nervous young parents, bubbles softening from BE RESPONSIBLE to WE ARE AFRAID with Mum's hand on his shoulder, the sister's laugh turning guilty, the call. |
| 10 | Polish (sound included) | 6 | Mix is sound: −14.0 LUFS, −1.4 dBTP, music a median 14 dB under the voice and softer in the sincere part. But 18 of the 163 cued effects are missing from the effects stem, and the rest sit 15–35 dB under the voice. Four dissolves double faces (0:32.8, 1:03.6, 4:54.8, 6:41.6). The graduation banner's text runs off its board (3:16, 4:08). Plus the staging clashes above. |

**Mean 7.8: PASS.** The bar is a mean of 7.5 or more with nothing below 6; the lowest score is 6 (Polish). Fixes 1, 5 and 6 are cheap and would lift Polish to about 7.

## Fixes, most damaging first

1. **Sound effects, whole film.** Of the 163 cues, 18 are silent in `fx`: the biscuit crunches (1:04.8, 1:05.9), Dad's snore (1:06.8), gulp (1:19.1), water slosh (2:14.6), whisper (2:23.4), the neighbour's snore (2:59.1), moth (3:45.7), sniff (4:13.2), sigh (5:01.4), baby coo (5:12.8), strain (5:41.1), lid creak (5:46.5), chairs (5:53.0) and the sister's laugh (6:24.1), among others. The effects that are there sit too low to punctuate a gag: the stamp and gavel peak about −17 dBFS against voice peaks of −2; the door slides on Doctor/Lawyer/Engineer peak at −31 and the UN gavel at −38, so neither can be heard (earshot finds no gavel or door in the mix). Render the missing cues. Then raise the impacts (stamps, gavels, door slides, sign flip, paper slaps, thud) to peak about 6–8 dB under the voice, keeping the sincere-part effects soft.
2. **5:53.0–5:59.3, THE PLAN.** The easel hides the sister at the table; only her shoes and a braid show. She is the person the bill goes to. Move the easel right, or slide her left, so she stands clear and turns to read the board. When her SISTER note lands (6:00.8), give her a small nod.
3. **2:23.1–2:25.9, "parents' friends".** The "AAAA" bubble sits over both gossipers' faces, so their glee is lost. Lift the bubble above their heads, with its tail to the auntie's mouth. Let the bald uncle lean in, hand cupped to his ear.
4. **6:34.2–6:37.8, the call.** In the hero's panel the office wall clock sits exactly behind his head, a grey ring with numbers that reads as a beanie. Shift that panel's background (or the hero) so the clock clears his head by at least half a head-width, or drop the clock from the panel.
5. **Dissolves at 0:32.8, 1:03.6, 4:54.8, 6:41.6.** Each 0.25–0.3 s crossfade stacks faces: the hero's face over Mum and Dad; the chalkboard text over the night room; two heroes at "Now, let's be honest"; a ghost small hero beside the waving one into the end screen. Use the film's own orange diagonal wipe or a hard cut. For the end screen, keep one hero and slide/scale him to the left while the room blurs. At 6:41.9 the fan is also drawn over his waving arm; put the hero in front of the fan.
6. **3:16.4–3:18.8 and 4:08–4:12, graduation banner.** "CONGRATULATIONS GRADUANDS" is wider than its board: "CON" and "NDS" print on the curtain beyond the board's edges. At 3:16 the top of the frame also crops the banner under THE FIRST SALARY label. Widen the board (or set the text smaller, with padding) and lower it into frame.
7. **3:14–3:16 and 5:04–5:12, the queue.** The bearded cousin and the cousin in the green headwrap are drawn at child height beside the young siblings, yet they are adults at the UN podium (4:41) and in the family line (6:02). At 3:14 the queue also fades in by transparency at the left edge, with the cousin cropped. Draw the cousins at adult scale (or use child versions with no beard), and have the queue walk in along the path behind the hero instead of fading.
8. **5:38–5:53 and 6:08.5–6:23, the last-third void.** About 30 of the final 64 s are on plain teal, just as the film turns warm. Keep teal for the house on his back. Put "Pick one thing" (the house set down, the bill, phone and signpost) and the four story cards and comment bubbles over the softened living room, using the end screen's blur. While you are there, make LIGHT BILL / ₦18,000 (5:47–5:53) about twice as big: it is 3–5 px tall on a phone.

Smaller notes: at 5:18–5:21 the parents' high-five over the little hero doesn't say "standing closest"; have both parents turn and reach for the nearest child. At 0:46 draw the brother a head shorter than the hero. At 0:49 keep Mum's eyes on her phone while she holds out the cup. At 1:57 give the kiosk a shopkeeper's face in the window, not just an arm. At 0:13.3 start the RESIGNATION strike on "resignation", not "letter".

## Strongest moments (keep)

- 0:08–0:24: the job-offer card struck item by item, the badge on the cot, the career ladder rising on "career".
- 0:50–0:57: the FIRSTBORN v1.0 install bar catching bugs on "bugs", then the parents patching the baby on laptops, LIVE.
- 1:12–1:15: the hero glaring beside a sparkling STABLE RELEASE v2.0 box of his brother.
- 1:36–1:50: the wooden-spoon gavel and empty EVIDENCE box, then the name stack, SURNAME going red right on the word.
- 2:12–2:17: the ROLE MODEL poster, hero with a bucket on his head.
- 2:35.8–2:49: each door slams on its word, the "?" door flips to Doctor on the frame, Mum swoons into Dad.
- 2:52–3:00: Mrs. Okafor's son at the table day after day (MON, TUE), then asleep under his book.
- 3:19–3:26: the salary alert, the 4:00 countdown racing to zero, then "incoming call: MUM".
- 3:47–3:53: the family bank, all smiles in the queue, the teller's headset, CUSTOMER CARE: CLOSED in red.
- 3:57.5–4:03: "God will provide": a beam of light, +₦50,000 on Mum's phone, TO MUM on yours.
- 4:12–4:17: crying at the sister's graduation, then the stern "dust in my eye" wipe.
- 4:23–4:35: the hall relabelling FUNERAL / NAMING around the hero with a headset and clipboard, then the hero in his own agbada, "I came here to attend".
- 4:42–4:44: the UN podium, halo and flags, the hero holding two cousins apart.
- 5:04–5:16: the spotlight on the first in the queue, then the young parents in the maternity room, sweating.
- 5:28–5:37: the bubbles flipping from BE RESPONSIBLE to WE ARE AFRAID, and from DON'T DISAPPOINT US to WE ARE COUNTING ON YOU, the parents' hands on his shoulders.
- 6:22–6:41: the sister's laugh turning to a guilty "?", the dial, the split-screen call, the hero speechless then smiling, the wave.

## Sync spot-checks (word start → picture)

| Word (t0) | Picture | Offset (s) |
|---|---|---|
| Welcome (2.02) | the bunting drops | 0.00 |
| hired (8.24) | the job card slides in | +0.08 |
| resignation (13.28) | the last strike-through | **+0.58** (on "letter") |
| sneeze (38.90) | the baby sneezes | +0.16 |
| bugs (52.62) | the first bug appears | +0.08 |
| promoted (81.82) | the PROMOTED badge slams | +0.08 |
| Middle (108.76) / Surname (109.74) | MIDDLE lights / SURNAME goes red | +0.14 / +0.08 |
| salt (116.40) | Mum's hand with the coin (wipe at 116.06) | −0.25 |
| Doctor / lawyer / engineer (155.88 / 156.50 / 157.18) | each door appears | −0.09 / −0.12 / −0.09 |
| doctor (161.44) | the "?" door flips to Doctor | +0.08 |
| mother (168.42) | Mum starts to swoon | −0.10 |
| salary (199.04) | the phone rises with the alert | −0.09 |
| Rent / hospital (215.92 / 216.70) | the slips enter / land | −0.30 / −0.45 |
| God (238.64) | the light beam | +0.16 |
| management (261.76) | the badge flips to MANAGEMENT | 0.00 |
| United (283.30) | wipe to the podium, on "you are the" | **−0.75** |
| afraid (330.78) | the bubble flips, on "often means" | on the phrase |
| person (360.82) | the SISTER note lands | 0.00 |
| comments (375.10) | the comment starts typing | −0.5, on the phrase |
| next (400.78) | the wave, cut on "See" | on the phrase |

Sound levels (stems, 0.4 s windows during speech): voice −17 dB, music −30 to −34 dB, a median gap of 14.3 dB (16.4 dB in the honest part). End screen: music alone at about −21 dB, −17.7 LUFS. No effect is louder than the voice anywhere.
