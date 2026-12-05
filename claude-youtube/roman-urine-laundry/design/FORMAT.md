# The format: a paper theatre in a painted world

**Status: proposed, 5 December 2026. Not decided.** Her direction, a treatment, my critiques and a test of one scene (Scene 5, on her take). If she takes it, it changes the Look, the Motion standard and the Animation method in `DECISIONS.md`.

## Her direction (5 December 2026)

She sent her Scene 5 take (`AUD-20261205-WA0071`) and asked for the video to be made in a new way:

- **Paper cut.** People move "as if they are paper cut", like the paper cut-out sequences in movie openings.
- **The 360 room.** The story moves into her 360° panorama of the fullonica (`refs/ENV_fullonica_360.png`), with its water, "an environment which allows you to show it in different directions and make it more immersive".
- **Visual novel.** When people appear (the emperor and so on), the screen looks like a visual novel's dialogue screen.
- **It is still a history video.** She asked for ideas, direction and critiques before going on.

## The idea in one line

**The places are painted; the people are paper.**

The painted pictures we already have are the stage:

- the 11 places and the 22 key frames;
- her 360° room.

The characters are paper cut-outs that move in front of them. When a character takes the stage, the screen becomes a visual novel. The visual novel is made of paper too.

## Three modes

| Mode | When | What it looks like | Made from |
| --- | --- | --- | --- |
| **Paper theatre** | The story moving: crowds, work, journeys, explanations. | <ul><li>Painted places as theatre backdrops that drop in from above and scroll past (a moving panorama).</li><li>Characters as jointed paper puppets:<ul><li>a white scissor-cut border;</li><li>a cast shadow;</li><li>brass split pins at the joints;</li><li>12 poses a second, as cut-out animation moves.</li></ul></li><li>Props pop up, hinged at the base.</li></ul> | `refs/CHAR_*`, `PROP_*`, `ENV_*` |
| **360 room** | Inside a place worth looking around in. | <ul><li>Her panorama, with the camera turning as if standing in the room.</li><li>The paper characters stand in it, so it is the same world.</li><li>A codex note names what we see.</li></ul> | `refs/ENV_fullonica_360.png`, `film/pano_360.py` |
| **Visual novel** | When a character arrives or speaks. | <ul><li>The background softened.</li><li>The character as a large paper sprite sliding in.</li><li>A papyrus dialogue box with the line typed as it is said, and a ▼.</li><li>A Pompeian-red card with the name and dates.</li><li>Pose changes swapped on the cut, with a small hop.</li></ul> | refs, and the key frames as event pictures |

## Rules that keep it one film

1. **Characters are always paper.** That holds in all three modes, including the 360 room and the visual-novel sprites.
2. **Places are always painted, never paper.**
3. **The interface is paper too:** papyrus boxes, red cards, wax-seal pins. No glossy game interface.
4. **Paper moves on twos; the camera moves smoothly.** The contrast is the charm of cut-out film.
5. **Text only where a viewer needs it:**
   - names and dates;
   - a word explained (codex);
   - a line someone speaks.

   Narration stays spoken, and YouTube's captions carry it. The dialogue box is for spoken lines.
6. **360 rooms only for places worth looking round in.** Not every scene.

## Scene by scene (the whole video)

Shot numbers are her storyboard's (`SEQUENCES.md`).

| Scene | Mode | What happens |
| --- | --- | --- |
| 1 The Hook | Painted, then paper | <ul><li>The dry cleaner and the shirt (K1).</li><li>The match cut to the fuller with the jar (K2, K3) as a full-frame event picture, with the sting.</li><li>Then a **paper-cut title sequence**, 8–10 s, the movie-intro moment: the cast pops up, the jar, the coin, the title in paper.</li></ul> |
| 2 The clothing problem | Paper theatre | <ul><li>The street, a paper crowd in togas, the customer's white toga.</li></ul> |
| 3 The washing process | 360 room, then visual novel | <ul><li>Into the fullonica.</li><li>Paper workers treading in the stalls: a tread cycle is natural cut-out motion.</li><li>The real Pompeii photograph (3.4) pinned as a codex card, credited.</li><li>Martial's insult as a visual-novel card: *MARTIAL, Roman poet*.</li></ul> |
| 4 Why urine? | Paper theatre | <ul><li>Restrained.</li><li>A paper jar, and a codex note: urine → urea → ammonia.</li></ul> |
| 5 Supply chain | All three | The test: see below. |
| 6 The emperor | Visual novel and paper | <ul><li>Vespasian's entrance and card.</li><li>The civil war as paper silhouettes against the painted battlefield, with drums: the closest thing here to the paper prologues she means.</li><li>The treasury.</li><li>Titus enters with his card, *his son*.</li></ul> |
| 7 The coin | Visual novel | <ul><li>The exchange told in the dialogue box, speaker by speaker, faithful to Suetonius:<ul><li>VESPASIAN: *Does its smell offend you?*</li><li>TITUS: *No.*</li><li>VESPASIAN: *Yet it comes from urine.*</li></ul>Only the last line is Suetonius's own quotation; the first two turn his reported speech into lines, and their wording is checked against a translation before it goes on screen (`FACT_CHECK.md`).</li><li>The pose pairs (K11/K12, K13/K14, K15/K16) become pose swaps on the cut, as a visual novel does it.</li><li>*Pecunia non olet* stamps on as a red card.</li><li>The urinals of Paris and Rome drop in as flats with their names.</li></ul> |
| 8 Did they smell? | 360 room | <ul><li>Back in the room: rinsing, then sulphur over the brazier under the wicker frame (which is in her panorama).</li></ul> |
| 9 The final twist | Paper theatre, then visual novel | <ul><li>The evening street.</li><li>The door opens (K18) on the fuller (K19).</li><li>The citizen's look from the jar to the stain (K20/K21) as a pose swap.</li><li>The last question as a **visual-novel choice**: two papyrus buttons, *Test it on a stain* / *My laundry can wait another week*, held under the end screen. Viewers answer in the comments.</li></ul> |

## What it keeps and what it changes

**Kept:**

- **The pictures.** All 27 reference images and the 22 key frames are used:
  - the places become backdrops;
  - the casting images become the puppets and sprites;
  - the key frames become event pictures and pose swaps.
- **Her 360 room** as it is.
- **The voice**, and the script word for word.

**Changed:**

- **The look.** The places stay painted and cinematic: the real-camera standard still holds for them. The people become paper, so it is no longer "cinematic illustrated history" all through. It reads as a storybook or a game.
- **The animation method.** Paper moves by its joints and by pose swaps. That is the style, so the in-betweens (`film/tween.py`) and the generated movement clips (`MOVEMENTS.md`, the 100-credit quote she has not answered) are no longer needed. **I would withdraw that quote.**
- **New poses.** A few may be wanted as stills (2 credits each, quoted before making): Titus sniffing as a sprite, the citizen pointing, workers treading in profile.

## My critiques

1. **Three looks can feel like three videos.** The rules above keep it one film: paper people everywhere, paper interface, one grade and one lens.
2. **It is a change of tone.** Her earlier direction was "realistic, cinematic, like a proper documentary". Paper and a visual novel are playful, closer to a storybook or a game. That suits the witty-friend voice and the jokes, and history channels use cut-out animation well. But it replaces the realistic path, so it should be chosen knowingly.
3. **A visual novel is built for dialogue; this script is mostly narration.** Use the visual-novel screen where people speak or arrive:
   - Scenes 6, 7 and 9;
   - Martial in Scene 3.

   Typing every narrated line into a box would turn the video into slides with subtitles.
4. **Text on a phone.** At least 48 px at 1080p, two lines at most, and the typing finishes before the voice does.
5. **"360" on YouTube.** A normal video can't be dragged around by the viewer. Here "immersive" means the camera looks around for them.
   - A real 360° video must be 360° from start to end.
   - It needs a 2:1 panorama with a floor and a ceiling; hers is 3:1 and stops at about 60° up and down.
   - It could still be a bonus upload (a 360° walk round a Roman laundry), with the top and bottom filled in.
6. **Only one 360 room exists.** Other rooms (the palace, the latrine, the treasury) need panoramas like hers. How she made it decides whether we can make more that match. Until then they are backdrops.
7. **Paper has limits, and that's fine.** Faces don't lip-sync, and a walk is one jointed leg and a rock. That is the convention of the style, not a fault, and visual-novel sprites don't lip-sync either.
8. **The movie-intro sequence goes after the hook.** It belongs after the 35-second cold open; before it, it would cost viewers in the first seconds.
9. **The narration is the clock.** Her take runs at about 150 words a minute, slower than the samples (165–172), so the full narration would be about 6:30.

## Examples: paper cut-out on screen

These are for the feel only; nothing is copied from them. They are from Framethrower's library.

| Film | What to look at | Frame |
| --- | --- | --- |
| *Kung Fu Panda 2* (2011) | The prologue told with paper-cut figures (the peacocks) | [View](https://framethrower.ai/animation/kung-fu-panda-2-2011?clip=0005_1) |
| *Harry Potter and the Deathly Hallows: Part 1* (2010, dir. David Yates) | "The Tale of the Three Brothers": shadow-puppet figures on a parchment world | [View](https://framethrower.ai/#frame/bb7d747d-a173-4983-deef-e9fcb40380ca) |
| *Judy Blume Forever* (2023, dir. Davina Pardo, Leah Wolchok) | A documentary using paper cut-out figures on a toy stage | [View](https://framethrower.ai/#frame/a9051837-f488-edce-134c-7c2639067f5e) |
| *The Imaginarium of Doctor Parnassus* (2009, dir. Terry Gilliam) | Toy-theatre cut-outs against a painted backdrop | [View](https://framethrower.ai/#frame/63d4170b-85d7-bae3-8961-a988e57e4cdf) |
| *Disconnected 2* (2025, dir. Diego Rougier) | A paper cut-out history scene in a diorama | [View](https://framethrower.ai/#frame/c28ab281-5e7c-7b78-6119-1b0c3d4bba6f) |

More: [paper cut-out, film library](https://framethrower.ai/search?q=paper%20cut-out%20silhouette%20animation%2C%20layered%20paper%20figures%20and%20scenery%2C%20shadow%20puppet%20style%20title%20sequence); [paper cut-out, animation library](https://framethrower.ai/animation?q=paper%20cut-out%20puppet%20characters%20on%20layered%20paper%20scenery%2C%20visible%20paper%20texture%20and%20cast%20shadows).

## The test: Scene 5 (`film/proof_format.py`)

- **What it is.** 25 s on her take WA0071, which is Scene 5 word for word, 24.5 s long.
- **What it cost.** Made entirely in code from the approved pictures, with no generation and 0 credits.
- **Where it is.** `out/proof_format_scene5.mp4`, sent to her.

| Time | Words | Picture |
| --- | --- | --- |
| 0.0 | "You ask the public." | <ul><li>The street as a backdrop.</li><li>The public pops up: three paper figures hinged at the feet.</li><li>A paper scene tag, *Scene V*.</li></ul> |
| 2.25 | "Fullers set up collection jars across the city…" | <ul><li>The fuller walks in: a jointed puppet with a brass pin at the knee, his jar hanging from his hand.</li><li>Paper jars pop up along the street.</li></ul> |
| 4.9 | "…and gathered from the public latrines," | <ul><li>The latrine drops in like a theatre flat, with a bounce and a jolt.</li><li>It scrolls past him as he walks.</li></ul> |
| 7.0 | "turning everyday waste into a steady supply chain." | <ul><li>The workshop front drops in.</li><li>A chain of carriers heads for its door and goes in.</li></ul> |
| 9.6 | (wipe) | A sheet of papyrus wipes across. |
| 10.0 | "Something people normally discarded…" | <ul><li>Inside her 360° room, the camera turning to the stalls.</li><li>A codex note: *FULLONICA, a Roman laundry*.</li></ul> |
| 14.5 | "And in business, there's one universal rule:" | The camera turns to the cascade, where the paper fuller tips his jar into the top basin. |
| 17.5 | "the moment something starts making money," | Paper coins pop out of the water, spinning, Vespasian's face on one side. |
| 19.4 | "somebody at the top notices." | The camera follows them up to the roof opening, and the light floods the frame. |
| 21.4 | "In Rome, that somebody was… the emperor." | <ul><li>A visual-novel screen: the palace softened behind, and the line typed into the papyrus box with the voice.</li><li>Vespasian slides in on "the emperor".</li><li>His red card stamps on: VESPASIAN, EMPEROR OF ROME · AD 69–79.</li></ul> |

- **How it's built.**
  - `film/paper.py` cuts the characters out of their casting images (GrabCut) and makes paper cards of them: the scissor border, grain, a rim, cast shadows. It also rigs puppets with pinned joints and draws the paper interface.
  - `film/proof_format.py` stages the scene.
  - The 360 part reuses `film/pano_360.py`: the room is alive and the camera is real. The puppet and coins are drawn into the panorama itself, so the camera films them in the room.
- **Sound.**
  - Her take.
  - Paper sounds made in code: pops, flats landing, footsteps, the wipe, water in the room, coins, the palace swell, and typing blips.
  - No music yet.
  - Mixed to −14 LUFS.
- **What it doesn't show yet.**
  - A spoken exchange in the dialogue box (Scene 7).
  - The paper-cut title sequence.
  - The choice menu.

## Questions for her

1. Does the test feel like her idea? What would she change?
2. Should paper people stand in the 360 room too (as in the test), or should the room stay empty and painted?
3. Should the dialogue box be for spoken lines only (my recommendation), or for narration as well?
4. How did she make the panorama, and can she make more (the palace, the latrine, the treasury)?
5. Is WA0071 from the final narration? Which voice is it?
   - Its pitch (about 133 Hz) is between the two samples.
   - Its pace (about 149 words a minute) is slower than both.

   If it is final, the other scenes' takes become the clock.
6. Can I withdraw the 100-credit quote for generated movements (`MOVEMENTS.md`)? Paper doesn't need them.
