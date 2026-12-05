# Key frames: the priority shots

The painted stills each priority shot is animated from, in code, to the standard of the approved proof shot (`DECISIONS.md`, Motion standard). Her priority shots (`SEQUENCES.md`): the opening reveal 1.2a–1.3, Pompeii's surviving tubs 3.4, the collection system 5.2–5.5, Vespasian's coin moment 7.2–7.5a and the final shot 9.3–9.5.

- **One frame per pose.** A shot gets one painted frame, or two when it has an action (a second pose cut or blended in on the action, `look.md`, Motion). Camera moves, water, light, smoke and small life are done in code and cost nothing.
- **Built from `refs/`.** Every frame is generated with the approved character sheets, places and props as image references, so the cast, rooms and props stay the same.
- **Model and price:** GPT Image 2.6 at 2K, quality high, 16:9: 2 credits a frame (quoted 5 December 2026).
- **Order:** the frames that others must match come first (K2 before K1 for the match cut; K15 before K16), so they go in two batches.

| Frame | Shot (length) | Picture | References | Animated in code |
| --- | --- | --- | --- | --- |
| K1 | 1.2a The reveal (5 s) | MODERN. Close: a hand holds up a freshly pressed shirt on its hanger in the dry cleaner. Hook, shoulders and body set exactly where the jar's mouth, shoulders and body are in K2. | dry cleaner, K2 | push in until the garment fills the frame |
| K2 | 1.2b Match cut (1 s) | The fuller holds the clay jar in both hands, in the same place and size in frame; warm light, the treading room behind. | fuller sheet, jar, treading room | the cut itself; a slight push |
| K3 | 1.3 Somebody's pee (1 s) | Dramatic close-up of the jar: cloudy amber liquid, crusted rim, the fuller looking down into it, matter-of-fact. | fuller sheet, jar | a quick push on the sting; the liquid moves |
| — | 3.4 Archaeological evidence (12 s) | A real photograph of the surviving treading stalls at Pompeii (from Wikimedia Commons, with its licence credited). I'll offer two or three for her to pick. 0 credits. | — | a slow move across it, then the dissolve |
| K4 | 3.4, the dissolve | The same stalls from the same angle as the chosen photo, rebuilt and in use: a worker treading in each. | the photo, treading room, fuller sheet | dissolve from the photo; water, steam, light |
| K5 | 5.2 Collection jars (5 s) | The street with the collection jars at corners and doorways, with passers-by in poses that hold still well (talking, waiting, setting down a basket). | street with jars, jar | a slow track along the street; light, dust, small life |
| — | 5.3 Public latrine (3 s) | The approved plate as it is: empty, with the fullers' three jars by the door. 0 credits. | — | running water in the channel, light beams, dust |
| K6 | 5.4 The supply chain (3 s) | The fuller lifts a full jar from beside a doorway. | fuller sheet, jar, street with jars | first pose of the action |
| K7 | 5.4, on the move | Waist up, the fuller carries the jar on his shoulder along the street. | fuller sheet, jar, street with jars | a tracking shot: the street slides past behind him, with a walking bob |
| K8 | 5.5 Commercial operation (4 s) | At the workshop door, workers pass jars hand to hand inside. | street front, fuller sheet, jar | the chain moving (a second pose blended) |
| K9 | 5.5, the pour | Close: a jar tipped, its round mouth pouring cloudy liquid. | jar | the pour runs |
| K10 | 5.5, the match cut | The tub from above, the same round shape in the same place as the jar's mouth in K9. | treading room | the cut; the liquid swirls |
| K11 | 7.2 The coin (6 s) | Close: Vespasian's hand in the open revenue box, among silver coins. | Vespasian sheet, revenue box, denarius, chamber | first pose |
| K12 | 7.2 | Vespasian holds one coin up between finger and thumb. | Vespasian sheet, denarius, chamber | second pose, on the action |
| K13 | 7.3 The smell test (7 s) | Vespasian holds the coin to Titus's nose; Titus leans in and sniffs. | both sheets, denarius, chamber | first pose |
| K14 | 7.3 | Titus draws back, shaking his head. | both sheets, chamber, K13 | second pose, on the action |
| K15 | 7.4 The punchline (3 s) | Close-up of Vespasian, unbothered, about to answer. | Vespasian sheet, chamber | held; a slow push |
| K16 | 7.4 | The same framing, a slight knowing smile. | K15 | blended in as the line lands |
| K17 | 7.5a Money doesn't smell (12 s) | The coin fills the frame in his fingers, lamplit, its legend readable. | denarius, Vespasian sheet | slow push-in; *PECUNIA NON OLET* added in code |
| K18 | 9.3 The final visual (9 s) | A street door at sunset opens; the citizen in the doorway, surprised. | citizen sheet, street front | first pose |
| K19 | 9.3 | Over the citizen's shoulder: the fuller on the doorstep, holding out a jar. | citizen and fuller sheets, jar | second pose |
| K20 | 9.4 The question (5 s) | The citizen looks at the jar. | citizen sheet, jar | first pose |
| K21 | 9.4 | He looks down at the stained tunic over his arm, uncertain. | citizen sheet | second pose, blended |
| K22 | 9.5 Closing frame (5 s, then 20 s end screen) | The composed closing frame: the citizen, the jar, the stain, the sunset street, with room for the end-screen elements. | citizen and fuller sheets, jar | held for 25 s: a very slow move, light and dust |

## Price

| | Frames | Credits |
| --- | --- | --- |
| One take of each frame | 22 | 44 |
| Retakes, only where a frame fails (hands, the coin's legend, the match cuts) | up to 8 | up to 16 |
| **Cap** | | **60** |

The photo for 3.4 and the latrine plate for 5.3 cost nothing.

## Made

5 December 2026, after her go-ahead (`DECISIONS.md`, Key frames): 22 frames and one retake, **46 credits** of the 60. The frames are in `../keys/` (index and job ids in `../keys/README.md`); each prompt, its references and its takes in `../prompts/keys/`, written by `../tools/keys.py`.

- **Two batches.** Batch 1, the 17 frames built only from `refs/`. Batch 2, the frames made from a batch 1 frame: the second poses and K1, and the K18 retake (its out-of-focus visitor came out bearded, in grey: not the fuller).
- **Changes from the list above.** K11 and K12 became one medium shot with two poses (reaching in, holding the coin up), not a close-up then a new set-up, so the action can be in-betweened; K21 is made from K20 for the same reason. K19 is the reverse shot as planned, and K18 is rebuilt to match its street and its fuller.
- **The two open points** were left to Claude, who took the recommendations: the fuller at the citizen's door (K18, K19, K22), and the real photograph at 3.4 (`../refs/PHOTO_pompeii_fullonica_stephanus.jpg`, CC BY 3.0), with K4 painted from its viewpoint.
- **Checked:** the pose pairs line up within 4 px at full size; K1 over K2 and K10 over K9 put the shapes in the same place; K4 over the photograph lines up at the basin's edge and corner; the coin's legend reads IMP CAESAR VESPASIANVS AVG, letter by letter.
