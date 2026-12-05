#!/usr/bin/env python3
"""Write the key-frame prompts into prompts/keys/, and each batch's generation requests into prompts/keys/batch<N>.json.

The key frames are the painted stills the priority shots are animated from, in code (design/KEYFRAMES.md). Each is
built from the approved references (refs/), passed as image references by job id, so the cast, places and props stay
the same. Batch 1 is every frame that depends only on refs/; batch 2 is every frame made from a batch 1 frame: the
second pose of a pose pair (the same framing, one thing changed, so the two can be in-betweened) and the match cut K1.
K4 is painted from the real photograph's viewpoint (refs/PHOTO_pompeii_fullonica_stephanus.jpg).

    python3 tools/keys.py 1      writes batch 1
    python3 tools/keys.py 2      writes batch 2 (needs the batch 1 job ids in TAKES)
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/prompts/keys'
MODEL = ('gpt_image_2_6', {'resolution': '2k', 'quality': 'high'})

# ---------------------------------------------------------------- the references (refs/README.md)
REFS = {
    'fuller': ('27a9da51-ea9f-4446-9807-001dc3d1f4e6', "the character sheet of THE FULLER: keep his face, cropped dark hair, stubble, "
               "wiry build, faded ochre work tunic hitched up and belted with a knotted cord, and his bare feet exactly as shown"),
    'vespasian': ('a3baf37e-3ca0-4bc1-917f-8c33981c9ed0', "the character sheet of VESPASIAN: keep his broad, lined face, receding grey "
                  "hair, heavy jowls, stocky build, white toga with a broad purple border and gold signet ring exactly as shown"),
    'titus': ('10f4b7f3-3c7b-4f74-a4b5-bb7b1365e1d4', "the character sheet of TITUS: keep his round, full face, short dark hair combed "
              "forward, compact build and white toga with a purple border exactly as shown"),
    'citizen': ('61134610-4296-41d8-8852-d83d91466198', "the character sheet of THE CITIZEN: keep his face, short dark hair and neat "
                "beard, lean build, brown wool tunic with a leather belt, and the off-white tunic with a large dark stain that "
                "hangs over his left forearm, exactly as shown"),
    'jar': ('1813b80b-46e1-4539-9b8c-530c1ba78f6b', 'the collection jar: the same ovoid, unglazed terracotta jar with a thick rolled '
            'rim, a chip in the rim and two loop handles on the shoulder, the same size against a person (about knee height)'),
    'coin': ('e22da53a-956f-4af9-adc7-579773b091a7', "the coin: the same small, worn silver denarius with Vespasian's laureate head "
             'and the legend IMP CAESAR VESPASIANVS AVG'),
    'box': ('48f9dbc3-d3de-4460-98da-a7f03855470b', 'the revenue box: the same iron-clad strongbox with bronze studs, corner plates '
            'and lion-head handles; its lid open, silver coins heaped inside'),
    'treading_room': ('c6e3c0dc-016e-4a7e-bcc8-9949111a57e9', 'the treading room of the fullonica: the same place, its plastered '
                      'walls, stone basins, steam and warm light from the roof opening'),
    'street_jars': ('d195ba75-c15c-43bf-a5cb-b97cf2e5c9d2', 'the street with the collection jars: the same street, its houses, '
                    'shops, paving and stepping stones'),
    'street_front': ('3d5636bf-b656-4cd9-951d-4d40ed6d3591', "the fullonica's street front: the same open shop front, its counter, "
                     'shutters, painted sign of fullers at work and cloth hanging inside'),
    'chamber': ('1347680c-fb15-462a-99a8-0dba808a0f36', "the emperor's chamber: the same room, its red-painted walls, coffered "
                'ceiling, long table, bronze lamp stand and the window light'),
    'dry_cleaner': ('3ababdce-c452-4351-ac58-81e8e0d5bb48', 'the modern dry cleaner: the same shop, its racks of garments in clear '
                    'plastic, the counter and its cool, neutral light'),
    'photo': ('fa7d53d2-d165-4794-baa3-9866864f161b', 'a photograph of the ruins of a fullonica at Pompeii as it is today: a stone '
              'treading stall with its round tub, the low walls between the stalls, and the long basins in front'),
}

# The job ids of the approved takes from batch 1, for batch 2. Filled in by hand as they are approved.
TAKES = {
    'K2': '644f65b2-dd73-40ae-ba88-e302a84ad07b', 'K3': 'c6d8cd17-33f7-43fa-8810-dd13840105a3',
    'K4': '8f7b79cb-c5f1-4df5-868a-f01e8ce3e1b4', 'K5': '40114620-263d-41bd-988c-1356508f7707',
    'K6': 'ca7ce5aa-b6af-49ac-a7b2-5002af8a50d6', 'K7': '423bd299-dde1-44e5-b71e-fa007a116ad2',
    'K8': '55b287b9-2e37-4d1e-a9da-946579b51acf', 'K9': 'a019981c-8d95-4f55-b50f-aae674e75b5f',
    'K10': '94c34b88-4ec0-4238-925f-c9c0febb1428', 'K11': '01f46e21-212c-463e-8303-b2a53f50f0f9',
    'K13': 'abf14465-813c-48ab-bfeb-b4ae183ecbcd', 'K15': '4b4754b5-2fc3-44e0-92fd-b9a7a6bc7054',
    'K17': '4d3142e2-4d16-4706-ab5b-31676575bb77', 'K19': '8b2e9be3-88fe-4a2d-8b35-5bad94b132ab',
    'K20': '1ca3f6a5-ec7f-4e05-a863-c0a3dbed1466', 'K22': 'cc46446a-02d4-4145-9194-1361b08d25ac',
    # batch 2
    'K1': 'b577ced3-e3a5-410f-bac9-0600f0811812', 'K12': '1b5de570-e537-45da-a238-1c7d54402ad5',
    'K14': 'd87a87a2-a15a-4821-ad0f-5c27fa167445', 'K16': '11fbb88b-6ea9-429d-ab4c-b9fcce414fff',
    'K18': '82e44a10-041f-490d-9e2a-18a576a8f478', 'K21': 'f40abbc5-aaf8-45d3-9029-11cadd59621c',
}

# ---------------------------------------------------------------- the film bible (design/look.md)
STYLE = ('Cinematic illustrated history: a semi-realistic digital painting with a painterly cinematic finish, between '
         'illustration and matte painting, neither a photograph nor a cartoon. Visible but controlled brushwork, soft painterly '
         'edges, rich tactile texture. Realistic proportions and anatomy, restrained, believable expressions. Warm earth palette: '
         'ochre, terracotta, sienna, amber, Pompeian red and dusty cream, against cool blue sky and violet-blue shadow; never neon, '
         'never oversaturated, never a teal-and-orange grade. One strong natural or motivated light source, with haze, dust, steam '
         'or smoke catching it; deep but readable shadows. Richly detailed, historically accurate Roman architecture, clothing and '
         'props of the 1st century AD.')
MODERN = ('The same painterly finish as the rest of the film, in a contemporary dry cleaner: cool neutral shop light, clean and '
          'orderly.')
FRAME = ('This is one frame of a film shot that will be animated afterwards with slow camera moves, so compose it as a frame of a '
         'film, not a poster or an illustration: a 16:9 frame, a real lens and a real camera position, layered foreground, middle '
         'ground and background, the subject sharp and the background softly out of focus as with a real lens. Hands and faces '
         'clean and anatomically correct. Bodies at rest in the pose given, with no motion blur.')
AVOID = ('No text, letters, captions, labels, logos, watermarks, borders or split panels{text}. No photograph, 3D render or '
         'cartoon. No exaggerated expressions. No modern objects{modern}. No medieval, fantasy or Hollywood-Greek costume. No extra '
         'or missing fingers, no duplicated people or props. No blood or gore.')


def prompt(k):
    refs = [f'Image {i}: {REFS[r][1] if r in REFS else TAKE_ROLE[r]}.' for i, r in enumerate(k['refs'], start=1)]
    avoid = AVOID.format(text=k.get('text_ok', ''), modern=' in the Roman scenes' if k.get('modern') else '')
    parts = [f"KEY FRAME {k['id']} for an illustrated history documentary about laundry in ancient Rome, around AD 70. "
             f"Shot {k['shot']}.",
             'REFERENCE IMAGES. ' + ' '.join(refs) + ' Keep every person, place and prop exactly as in its reference; '
             'only the camera, pose and light change as described.',
             'THE PICTURE. ' + k['picture'],
             'FRAMING. ' + k['framing'],
             'LIGHT. ' + k['light'],
             'STYLE. ' + (MODERN if k.get('modern') else STYLE),
             FRAME,
             'AVOID. ' + avoid]
    if k.get('edit'):  # a second pose, or a frame made from another: lead with what to keep
        parts.insert(1, 'EDIT. ' + k['edit'])
    return '\n\n'.join(parts)


TAKE_ROLE = {  # how a batch 1 frame is described when it is a reference in batch 2
    'K2': 'the frame of the next shot, the fuller holding the jar: the composition to match',
    'K11': 'the first pose of this shot: keep everything in it except what is described',
    'K13': 'the first pose of this shot: keep everything in it except what is described',
    'K15': 'the first pose of this shot: keep everything in it except what is described',
    'K20': 'the first pose of this shot: keep everything in it except what is described',
    'K19': 'the reverse shot of this same moment: the same street at the same sunset, the same fuller with the same jar, '
           'and the same doorway',
}

# ---------------------------------------------------------------- the key frames
KEYS = [
    # 1.2a–1.3: the opening reveal
    dict(id='K2', batch=1, shot='1.2b, the match cut ("human urine.")', refs=['fuller', 'jar', 'treading_room'],
         picture='The fuller stands in the treading room, facing the camera, and holds up the full collection jar in both hands at '
                 'chest height, one hand on each handle, the jar upright with its mouth tilted a little towards the camera so the '
                 'rolled rim reads as a wide ellipse and a glimpse of cloudy amber liquid shows inside. Above the jar his face looks '
                 'straight into the lens, deadpan and matter-of-fact, as if presenting it. Behind him the treading room, soft: the '
                 'basins, steam and hanging cloth.',
         framing='Medium close-up at chest height, 50 mm. The jar exactly centred left to right; its body fills the middle of the '
                 'frame, the rim at about one third from the top and the base cut by the bottom edge; his head and shoulders above '
                 'and behind it, the top of his head just inside the frame.',
         light='Warm sunlight from the roof opening, high on the left, haze and steam in the light; his face and the jar lit, the '
               'room behind in warm shadow.'),
    dict(id='K3', batch=1, shot='1.3, "Yes. Somebody\'s pee."', refs=['fuller', 'jar'],
         picture="A dramatic close-up looking down into the collection jar's mouth: the thick rolled rim with its chip and the pale "
                 'yellowish crust ring inside, the jar filled almost to the brim with cloudy amber liquid, a soft highlight on its '
                 "surface. The fuller's rough hands hold the handles at the lower left and right. At the top of the frame, out of "
                 'focus, his face looks down into it, matter-of-fact, unbothered.',
         framing='Close-up from slightly above, 85 mm, shallow focus: the rim and the liquid sharp, filling the lower two thirds of '
                 'the frame; his face soft at the top.',
         light='Warm side light from the left; the liquid glows amber where the light catches it; deep warm shadow around.'),
    # 3.4: the dissolve from the photograph
    dict(id='K4', batch=1, shot='3.4, the dissolve from the photograph of the ruins', refs=['photo', 'treading_room', 'fuller'],
         edit='Image 1 is a photograph of the ruins as they are today. Paint the same place from exactly the same viewpoint, '
              'height, lens and framing, so that the painting can dissolve into the photograph: every wall, stall, tub and basin '
              'in exactly the place, size and angle it has in the photograph.',
         picture='The same stalls and basins in AD 79, whole and in use: the walls plastered and painted, the stall walls and tubs '
                 'sound, the long basins full of grey-blue water with cloth soaking in them. In the stall on the left, a worker '
                 '(the fuller of Image 3) stands in the round tub up to his calves, treading cloth, his hands braced on the low '
                 'side walls; further stalls in the background each with a worker treading. Steam rises from the basins.',
         framing='Exactly the framing of the photograph (Image 1), cropped to 16:9 around its centre.',
         light='Warm daylight falling from the upper right, as in the photograph, with steam catching it; the look of the treading '
               'room in Image 2.'),
    # 5.2–5.5: the collection system
    dict(id='K5', batch=1, shot='5.2, collection jars ("You ask the public.")', refs=['street_jars', 'jar'],
         picture='The same street as Image 1, from the same viewpoint, on a bright morning. Collection jars stand along it at the '
                 'corners and beside doorways, three or four in view. A few passers-by go about their day, in the middle distance, '
                 'in poses that are natural to hold: two women talk beside a doorway on the left; a man in a brown tunic waits by '
                 'the fountain; a boy carries a basket on his hip; further down, two figures walk away up the street, their backs '
                 'to us. Nobody in the near foreground and nobody using a jar.',
         framing='The framing of Image 1: eye level, 35 mm, looking down the length of the street, the nearest jar in the lower '
                 'right foreground.',
         light='Morning sun low down the street, haze in the air, long soft shadows across the paving.'),
    dict(id='K6', batch=1, shot='5.4, the supply chain: the lift', refs=['fuller', 'jar', 'street_jars'],
         picture='In the same street, the fuller crouches beside a doorway, his back straight, both hands on the handles of a full '
                 'collection jar, lifting it from the pavement: the jar just off the ground, his arms and thighs taking the weight. '
                 'Two more jars stand by the doorway. His face is set and practical.',
         framing='Medium-wide at hip height, 35 mm. The fuller left of centre in three-quarter view, facing right, the way he will '
                 'carry it; the street recedes to the right behind him.',
         light='Morning sun from the right, down the street; dust in the light.'),
    dict(id='K7', batch=1, shot='5.4, the supply chain: carrying the jar', refs=['fuller', 'jar', 'street_jars'],
         picture='The fuller walks along the street carrying the full collection jar on his left shoulder, his left hand up on one '
                 'handle steadying it, his right arm relaxed at his side. Seen in profile from his left: his face in profile ahead '
                 'of the jar, looking where he is going, unhurried, a working man doing a daily job. The street slides by behind '
                 'him, soft.',
         framing='Waist-up tracking shot, 50 mm, the camera moving alongside him at shoulder height. He fills the left-centre of the '
                 'frame, facing right, with room ahead of him; the background well out of focus so he stands clear of it.',
         light='Morning sun from ahead of him, rim-lighting his face, the jar and his shoulder.'),
    dict(id='K8', batch=1, shot='5.5, commercial operation: the chain', refs=['street_front', 'fuller', 'jar'],
         picture="At the fullonica's open shop front, three workers pass full collection jars hand to hand into the workshop: on "
                 'the pavement a worker lifts a jar up to the fuller, who stands in the opening and turns with another jar to hand '
                 'it to a third worker just inside. More jars wait on the pavement. Hanging cloth and the treading room in the '
                 'shadow beyond.',
         framing='Medium-wide from across the street at eye level, 35 mm: the shop front fills the frame, the three workers in a '
                 'line from lower left to centre right.',
         light='Morning sun on the shop front from the left, the workshop inside in warm shadow.'),
    dict(id='K9', batch=1, shot='5.5, the pour', refs=['jar', 'treading_room'],
         picture="Close-up in the treading room: a worker's two hands tip a full collection jar towards the camera, so its round "
                 'mouth faces us almost head-on as a circle, and cloudy amber liquid pours over its lower lip, down out of the frame '
                 'into a tub below.',
         framing='Close-up, 85 mm. The circle of the mouth exactly centred in the frame, its diameter about two fifths of the frame '
                 'height; the jar body behind it, the hands at its sides; the room soft and warm behind.',
         light='Warm light from the roof opening, above left; the poured liquid catches it.'),
    dict(id='K10', batch=1, shot='5.5, the match cut to the tub', refs=['treading_room'],
         picture='Looking straight down into a round treading tub set in the stone floor of a stall in the treading room: a circular '
                 'stone rim, cloudy amber-grey liquid inside with wool cloth soaking in it, small ripples. Around it the worn stone '
                 'of the stall, splashed wet; at one edge the bare toes of a worker about to step in.',
         framing='Straight down from above. The circle of the tub exactly centred in the frame, its inner diameter about two fifths '
                 'of the frame height, the same size and place as a jar mouth in the shot before.',
         light='Warm light from one side, as from the roof opening; the liquid glints.'),
    # 7.2–7.5a: the coin
    dict(id='K11', batch=1, shot='7.2, the coin: reaching in', refs=['vespasian', 'box', 'coin', 'chamber'],
         picture='In his chamber, Vespasian stands at the long table where the revenue box stands open, heaped with silver coins. He '
                 'reaches into it with his right hand among the coins, looking down at them, unhurried, a dry, thoughtful look.',
         framing='Medium shot from the waist up, 50 mm, just below eye level. Vespasian right of centre in three-quarter view facing '
                 'left; the open box in the lower left foreground, sharp; the chamber soft behind.',
         light='Warm afternoon light from the window on the left, catching the coins; the oil lamp on its stand glowing behind.'),
    dict(id='K12', batch=2, shot='7.2, the coin: holding it up', refs=['K11', 'coin'],
         edit='Change only his right hand, his eyes and the coin; everything else in Image 1 stays exactly as it is: the framing, '
              'the light, the box, the room, his face and body.',
         picture='He has lifted one silver denarius from the box and holds it up at chin height between right forefinger and thumb, '
                 'studying it with a dry, amused look.',
         framing='Identical to Image 1.', light='Identical to Image 1.'),
    dict(id='K13', batch=1, shot='7.3, the smell test: the sniff', refs=['vespasian', 'titus', 'coin', 'chamber'],
         picture="Vespasian, on the right, holds the silver coin up between finger and thumb close under his son Titus's nose. "
                 'Titus, on the left, leans in a little, eyes lowered to the coin, and sniffs it, suspicious and fastidious. '
                 'Vespasian watches him, patient and quietly amused.',
         framing='Medium two-shot in profile, both from the waist up, 50 mm, eye level; the coin between their faces near the '
                 'centre of the frame; the chamber soft behind them.',
         light='Warm light from the window behind Titus, on the left, rim-lighting both faces and the coin.'),
    dict(id='K14', batch=2, shot='7.3, the smell test: the recoil', refs=['K13'],
         edit='Change only Titus\'s head and expression; everything else in Image 1 stays exactly as it is: the framing, the light, '
              'the room, Vespasian and the coin where he holds it.',
         picture='Titus has drawn his head back from the coin, chin pulled in, shaking his head slightly, a restrained grimace of '
                 'distaste, eyes still on the coin.',
         framing='Identical to Image 1.', light='Identical to Image 1.'),
    dict(id='K15', batch=1, shot='7.4, the punchline', refs=['vespasian', 'chamber'],
         picture='Vespasian, unbothered, about to answer his son: lips pressed together, a dry, patient look, eyes on someone just '
                 'off frame to the left.',
         framing='Close-up, head and shoulders, 85 mm, eye level; three-quarter view facing left; the chamber soft and warm behind.',
         light='Warm window light from the left on his face, soft shadow on the right; a lamp glow behind.'),
    dict(id='K16', batch=2, shot='7.4, the punchline lands', refs=['K15'],
         edit='Change only his mouth and eyes; everything else in Image 1 stays exactly as it is.',
         picture='A slight, knowing smile at one corner of his mouth, his eyes creasing a little: quietly pleased with himself.',
         framing='Identical to Image 1.', light='Identical to Image 1.'),
    dict(id='K17', batch=1, shot='7.5a, money doesn\'t smell', refs=['coin', 'vespasian'], text_ok=", except the coin's own "
         'legend, IMP CAESAR VESPASIANVS AVG, spelled exactly',
         picture="Extreme close-up of the silver denarius held upright between Vespasian's left forefinger and thumb, his gold "
                 'signet ring just in view: the coin fills most of the frame, obverse to camera, his laureate head in profile and '
                 'the legend IMP CAESAR VESPASIANVS AVG in raised capitals round the edge, every letter readable, worn silver with '
                 'dark toning in the recesses.',
         framing='Extreme close-up, macro, the coin centred and sharp, a little more than half the frame height; the fingers at the '
                 'lower edge; the chamber behind dark and soft, a lamp a warm blur.',
         light='Warm lamplight raking across the coin from the left, so the portrait and the letters stand out in relief.'),
    # 9.3–9.5: the final shot
    # retaken in batch 2: in take 1 the visitor in the foreground had a full beard and a grey tunic (not the fuller)
    dict(id='K18', batch=2, shot='9.3, the final visual: the door opens', refs=['citizen', 'fuller', 'jar', 'K19'],
         picture='At sunset, in the street of Image 4, the citizen has just pulled open the wooden door of his house and stands '
                 'in the doorway, surprised: eyebrows up, his right hand still on the edge of the door, the stained tunic over '
                 'his left forearm. In the lower left foreground, out of focus, we see from behind the shoulder and the back of '
                 'the head of THE FULLER (Image 2: faded ochre work tunic, cropped dark hair, only stubble, no beard) and the '
                 'collection jar he holds out in both hands.',
         framing='Medium shot from the street at eye level, 35 mm, from just behind the fuller: the citizen centre right in his '
                 'doorway, the fuller a soft shape filling the lower left third.',
         light='Low golden sunset light along the street from the left, warm on his face, as in Image 4; the house inside dark.'),
    dict(id='K19', batch=1, shot='9.3, the final visual: the fuller', refs=['fuller', 'citizen', 'jar', 'street_jars'],
         picture='The reverse: from inside the doorway, over the citizen\'s shoulder, the fuller stands on the doorstep holding out a '
                 'full collection jar towards him in both hands, with a friendly, matter-of-fact half-smile. Behind him the street '
                 'glows in the low sunset.',
         framing="Over-the-shoulder medium shot, 50 mm, eye level: the citizen's shoulder and the back of his head soft in the "
                 'left foreground; the fuller centre right, sharp, from the knees up.',
         light='Low golden sunset behind the fuller, rim-lighting him and the jar; warm haze in the street.'),
    dict(id='K20', batch=1, shot='9.4, the question: the jar', refs=['citizen', 'jar'],
         picture='The citizen in his doorway looks down at the collection jar held out to him (its rim just entering the bottom of '
                 'the frame), doubtful and curious: a mild frown, his lips slightly pursed. The stained tunic over his left forearm '
                 'is in view at the lower right.',
         framing='Medium close-up, chest up, 85 mm, eye level, from the street; the dark doorway soft behind him.',
         light='Warm low sunset light on his face from the left.'),
    dict(id='K21', batch=2, shot='9.4, the question: the stain', refs=['K20', 'citizen'],
         edit='Change only his head, eyes and left arm; everything else in Image 1 stays exactly as it is.',
         picture='He now looks down at the stained tunic over his left forearm, lifting it a little to look at the stain, visibly '
                 'uncertain.',
         framing='Identical to Image 1.', light='Identical to Image 1.'),
    dict(id='K22', batch=1, shot='9.5, the closing frame (held under the end screen)', refs=['citizen', 'fuller', 'jar', 'street_jars'],
         picture='The composed closing frame, side-on: on the left, the citizen in the open doorway of his plastered house, the '
                 'stained tunic over his arm, looking at the jar; facing him on the street, the fuller holds out the collection jar. '
                 'Between and beyond them the street recedes into the golden sunset haze.',
         framing='Wide, eye level, 35 mm. The doorway and the two men fill the left half of the frame; the right half is the quiet '
                 'street in the sunset, open and uncluttered, with room for the end-screen elements.',
         light='Low golden sunset down the street from the right, long shadows, warm haze.'),
    # 1.2a: made from K2, so it lands on it
    dict(id='K1', batch=2, shot='1.2a, the reveal (the frame just before the match cut)', refs=['K2', 'dry_cleaner'], modern=True,
         edit='Image 1 is the frame of the next shot. Repaint it as this shot, keeping its composition exactly, so that one cuts '
              'to the other: the garment stands exactly where the jar stands, at the same size.',
         picture='In the modern dry cleaner of Image 2: a freshly pressed white shirt on a hanger, held up by a hand that grips the '
                 "hanger's hook at the top. The hook and the collar are where the jar's mouth is in Image 1; the shirt's shoulders "
                 "are where the jar's shoulders are, its body over the jar's body. Only the hand and wrist of the person holding it "
                 'are in view. Behind it, soft, the racks of garments in clear plastic.',
         framing='Exactly the framing of Image 1.',
         light='Cool neutral shop light, even and clean: the opposite of the warm Roman frames.'),
]


# ---------------------------------------------------------------- write the files and the requests
def write(k, p, refs):
    path = f"{OUT}/{k['id']}.md"
    takes = '- (job ids, cost and verdicts are added as they land)\n'
    if os.path.exists(path):  # keep the takes recorded by hand
        old = open(path).read()
        if '\n## Takes\n\n' in old:
            takes = old.split('\n## Takes\n\n', 1)[1]
    with open(path, 'w') as f:
        f.write(f"# {k['id']}: {k['shot']}\n\n")
        f.write(f"Key frame, batch {k['batch']} (`../../design/KEYFRAMES.md`). `{MODEL[0]}` "
                f"({', '.join(f'{a} {b}' for a, b in MODEL[1].items())}), 16:9. Written by `../../tools/keys.py`.\n\n")
        f.write('Reference images, in order: ' + ', '.join(f'{r} (`{j}`)' for r, j in refs) + '.\n\n')
        f.write('## Prompt\n\n```text\n' + p + '\n```\n\n## Takes\n\n' + takes)


def job(r):
    if r in REFS:
        return REFS[r][0]
    if r not in TAKES:
        sys.exit(f'{r} is not approved yet: add its job id to TAKES')
    return TAKES[r]


if __name__ == '__main__':
    batch = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    os.makedirs(OUT, exist_ok=True)
    reqs = []
    for k in KEYS:
        if k['batch'] != batch:
            continue
        p = prompt(k)
        refs = [(r, job(r)) for r in k['refs']]
        write(k, p, refs)
        m, extra = MODEL
        reqs.append({'index': 200 + int(k['id'][1:]), 'params': {
            'model': m, 'prompt': p, 'aspect_ratio': '16:9', **extra,
            'medias': [{'value': j, 'role': 'image_references'} for _, j in refs]}})
    # the batch tool takes at most 12 requests a call: the rest go in 'more'
    json.dump({'requests': reqs[:12], 'more': reqs[12:]}, open(f'{OUT}/batch{batch}.json', 'w'), indent=1, ensure_ascii=False)
    print(f'batch {batch}: {len(reqs)} frames ({", ".join(k["id"] for k in KEYS if k["batch"] == batch)}), '
          f'{2 * len(reqs)} credits; longest prompt {max(len(r["params"]["prompt"]) for r in reqs)} characters')
