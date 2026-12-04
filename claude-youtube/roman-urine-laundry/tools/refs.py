#!/usr/bin/env python3
"""Write the reference-design prompts into prompts/refs/, and each round's generation requests into
prompts/refs/round<N>.json.

Round 1 (4 December 2026): a casting image of each character and a plate of five places, from two
models, and three props. Round 2: the three-panel character sheets, built from the casting images
the author picked; the remaining places; the toga; the coin and the revenue box redone.

The prompts follow the author's templates in .claude/skills/cines-engine/assets/ai-film/
(environment-reference.md, prop-reference.md; character-sheet.md comes in round 2, built from the
casting image she picks). Those templates were written for a photographic film, so their film-bible
blocks (colour, light, camera, realism) are swapped for this film's look, design/look.md.

    python3 tools/refs.py        writes round 2, the current round
    python3 tools/refs.py 1      writes round 1 again (it was sent as it stands; keep it unchanged)
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/prompts/refs'
MODELS = [  # the model test: every character and place goes to both
    ('nano_banana_pro', {'resolution': '2k'}),
    ('gpt_image_2_6', {'resolution': '2k', 'quality': 'high'}),
]

# ---------------------------------------------------------------- the film bible (design/look.md)
FINISH = ('Cinematic illustrated history: a semi-realistic digital painting with a painterly cinematic finish, '
          'between illustration and matte painting, neither a photograph nor a cartoon. Visible but controlled '
          'brushwork, soft painterly edges, rich tactile texture. Realistic proportions and anatomy, restrained, '
          'believable expressions.')
PALETTE = ('Warm earth palette: ochre, terracotta, sienna, amber, Pompeian red and dusty cream, set against cool '
           'blue sky and violet-blue shadow. Never neon, never oversaturated, never a teal-and-orange grade.')
LIGHT = ('One strong natural or motivated light source (sun through haze or an opening, oil lamps, torches), '
         'with haze, dust, steam or smoke catching it. Warm interiors. Deep but readable shadows with retained '
         'detail. Dramatic but grounded. No light fixtures of any modern kind.')
CAMERA = ('16:9 frame. Human eye-level perspective, natural 35 mm-equivalent view, minimal distortion, no fisheye. '
          'Layered depth: foreground, middle ground and background all readable.')

# ---------------------------------------------------------------- characters: the casting image
CHAR_FRAME = (
    'CHARACTER DESIGN REFERENCE for an illustrated history documentary set in Rome around AD 70. '
    'Exactly one character. Full-length figure standing in a relaxed three-quarter view, turned slightly to '
    'the left of the viewer, the whole body visible from the top of the head to the feet with a little space '
    'above and below, arms relaxed at the sides, the face clearly readable. Plain warm mid-grey painted studio '
    'ground, seamless, with a soft contact shadow under the feet. Soft, even light from the upper left with '
    'gentle fill, so the face, the costume and its colours read clearly. 3:4 portrait frame.')
CHAR_NEG = ('No text, labels, logos, frame or border. No other people. No props except those described. No '
            'scenery or furniture. No modern objects. No medieval, fantasy or Hollywood-Greek costume. No cartoon '
            'exaggeration and no photographic look.')

CHARACTERS = [
    ('vespasian', 'Vespasian', (
        'VESPASIAN, Roman emperor, about 60 years old. Based on his marble portrait busts: a broad, square, '
        'heavily lined face; a deeply creased forehead; a receding hairline, almost bald on top, with '
        'close-cropped grey hair at the sides and back; a strong, prominent nose; thin lips pressed together in '
        'a dry, slightly strained, knowing expression; heavy jowls and a thick neck; clean-shaven; weathered '
        'olive skin, the face of a man who spent his life as a soldier. A stocky, solid, broad-shouldered build, '
        'a little heavy at the middle. He wears a white wool toga with a broad purple border, draped in deep '
        'folds over the left shoulder and arm, over a white tunic with broad purple stripes; dark red leather '
        'calcei (closed Roman shoes); a plain gold signet ring on his left hand. Authoritative, unhurried, '
        'quietly amused.')),
    ('titus', 'Titus', (
        "TITUS, the emperor's elder son, about 30 years old. Based on his portrait busts: a round, full face "
        'with heavy cheeks, a short firm chin, a small mouth and straight brows; short, thick dark hair combed '
        "forward onto the forehead in short curling locks; clean-shaven; olive skin, smoother than his father's. "
        'Not tall: compact and sturdy, broad in the chest. He wears a fine white wool toga with a purple border '
        'over a white tunic with purple stripes, neatly and fastidiously arranged; red leather calcei; a gold '
        'ring. A proud, refined young aristocrat, expressive but restrained.')),
    ('fuller', 'The fuller', (
        'THE FULLER, a working-class Roman laundry worker in his mid-30s. A muscular, wiry build from hard '
        'physical work, with strong forearms and calves; weathered olive skin; cropped dark hair; a few days of '
        'dark stubble; a broad, honest, matter-of-fact face with crow\'s feet. He wears a short-sleeved, '
        'knee-length work tunic of coarse wool in faded ochre, belted at the waist with a knotted cord and '
        'hitched up above the knee for work, darkened by damp at the hem and spotted with old stains. Bare legs '
        'and bare feet, damp to the knee. Rough, reddened hands. No jewellery. A practical, unbothered working '
        'man, at ease with dirty work.')),
    ('woman', 'The Roman woman', (
        'A ROMAN WOMAN of good standing, about 35. Composed, elegant and self-possessed. Olive skin, dark brown '
        'eyes, a fine straight nose. Dark hair centre-parted, softly waved at the sides, small curls at the '
        'temples, pinned in a neat low bun at the nape. A long, sleeveless stola of fine wool in muted sea-green, '
        'over a long cream linen tunica with short sleeves, falling to the feet; a cream wool palla (mantle) '
        'draped over the left shoulder and around the body, its edge loose enough to lift to the face; plain '
        'gold earrings; soft leather shoes. Respectable and dignified, never comic.')),
    ('customer', 'The customer', (
        'THE CUSTOMER, a well-to-do Roman citizen in his mid-40s. Well-fed and comfortable: a fleshy, '
        'clean-shaven face, a double chin, short neat hair greying at the temples, a slightly self-satisfied, '
        'fussy expression. He wears a bright, clean white wool toga, plain with no coloured border, carefully '
        'draped over the left shoulder and arm, over a white tunic; dark leather calcei; a heavy gold ring. The '
        'toga is plain white wool with a soft nap and deep, heavy folds.')),
    ('citizen', 'The citizen', (
        'THE CITIZEN, an ordinary Roman townsman in his late 30s. A lean, everyday build; olive skin; short dark '
        'hair and a short, neat dark beard; a mild, slightly doubtful, curious expression. He wears a plain '
        'knee-length tunic of brown wool, belted with a leather strap, and simple leather sandals. Over his left '
        'forearm hangs a second tunic, off-white, with a large dark stain on its front. Ordinary, likeable and '
        'easy to identify with.')),
]


def char_prompt(desc):
    return '\n\n'.join([CHAR_FRAME, desc, FINISH + ' Richly detailed, historically accurate clothing of Rome in '
                        'the 1st century AD: wool, linen and leather with real weight and drape. ' + PALETTE, CHAR_NEG])


# ---------------------------------------------------------------- places: the environment reference
NEG_ROME = ('No text, letters, signage, inscriptions, logos or watermarks. No modern objects. No glass windows, no electric '
            'light. No marble-white Hollywood Rome, no excessive decoration, no oversaturation, no HDR look, no neon, no '
            'fisheye, no dramatic concept-art composition, no duplicated fixtures, no people in the foreground.')


def env_prompt(e):
    s = lambda items: '\n'.join(f'- {i}' for i in items)
    return f"""ENVIRONMENT REFERENCE: {e['name']}

Create a cinematic environment reference painting of {e['name']}, {e.get('film', 'for an illustrated history documentary set in Rome around AD 70')}. This is a FILM PRODUCTION LOCATION REFERENCE, not loose concept art, not an architectural visualisation, not advertising imagery. The place must feel physically real, inhabited, spatially coherent, and usable again and again as a continuity reference for many shots. It should feel like a place that existed before the camera arrived.

LOCATION IDENTITY
Setting: {e['setting']}
Social character: {e['social']}
Overall feel: {e['feel']}

SPATIAL GEOGRAPHY
Establish clear, believable geography that stays reproducible from other camera angles:
{s(e['geography'])}
No impossible architecture. No furniture that blocks movement. No change of scale from one side to the other.

ARCHITECTURE
{s(e['architecture'])}

MATERIALS AND TEXTURE
{e['materials']} Surfaces carry real wear; nothing looks freshly made, glossy or pristine.

PRODUCTION DESIGN
Primary objects:
{s(e['primary'])}
Lived-in details:
{s(e['secondary'])}
Objects feel accumulated over time. No excessive dressing, no symbolic props. {e['people']}

COLOUR IDENTITY
{e.get('palette', PALETTE)}
Here: dominant {e['dominant']}; secondary {e['secondary_col']}; accent {e['accent']}.

LIGHTING DESIGN
{e.get('light', LIGHT)}
Primary source: {e['key']}
Secondary source: {e['fill']}

CAMERA AND COMPOSITION
{CAMERA} A wide or medium-wide master view: {e['view']} The major anchors are visible together, with enough open floor to understand how people move through the space. The image must later serve for wides, mediums, close-ups, reverse angles, entrances and exits. No extreme angle that hides the geography.

ATMOSPHERE
{e['atmosphere']} The atmosphere comes from physical conditions, not digital effects.

PAINTERLY REALISM LOCK
{FINISH} Physically believable, architecturally coherent, true to {e.get('true_to', 'Roman Italy in the 1st century AD')}, lived-in and understated. No fantasy architecture, no floating objects, no warped structures.

CONTINUITY LOCK
This image is the stable reference for the architecture, the dimensions of the space, the major fixtures, the openings, the light sources, the materials and the positions of objects. Later images must be able to reproduce this exact place.

NEGATIVE LOCK
{e.get('negative', NEG_ROME)}"""


PLACES = [
    dict(id='fullonica_treading_room', name='the fullonica: the treading room', scenes='1.2b, 1.4a, 2.5b, 3.1–3.5, 4.4b–4.6, 5.5, 8.2–8.5',
         setting='the working room of a fullonica, a Roman laundry, behind its street front; based on the fullonicae excavated at Pompeii (the Fullonica of Stephanus)',
         social='a busy, profitable working-class business',
         feel='practical, damp, warm and busy, worn by years of hard daily use',
         geography=['along the back wall, a row of five treading stalls: small square stone tubs, each sunk into a masonry platform about waist high and separated from the next by low parapet walls that a worker can brace his hands on',
                    'on the right, three larger rectangular rinsing basins of plastered masonry, stepped down one into the next, fed by a lead pipe that pours clean running water into the highest',
                    'on the left, a wide doorway through to the street front of the shop',
                    'above the basins, an opening in the roof to the sky',
                    'wooden poles and lines across the upper space with wool garments hanging to dry',
                    'in the far left corner, a domed wicker frame standing over a small clay brazier',
                    'beside the doorway, a row of plain terracotta two-handled jars standing against the wall',
                    'open floor in the middle where workers walk between the stalls and the basins'],
         architecture=['walls of rubble stone and brick, partly plastered, lime-washed in faded ochre with a worn Pompeian-red band to waist height, stained by damp',
                       'roof of heavy timber beams and terracotta tiles, open to the sky above the basins',
                       'floor of beaten earth and pinkish crushed-tile mortar, wet in patches, with a shallow drainage channel',
                       'square brick pillars holding up the roof beams',
                       'the doorway has a plain stone threshold and timber lintel'],
         materials='Rough stone and brick, cracked damp plaster, wet stone tub rims worn smooth, timber darkened by steam, unglazed terracotta, coarse wool cloth, wicker.',
         primary=['the five treading stalls, some with garments and cloudy water in them', 'the three rinsing basins and the lead pipe', 'the terracotta jars by the doorway', 'baskets of dirty garments'],
         secondary=['a wooden bucket and a scoop', 'a bowl of pale grey clay (fuller\'s earth) on a stone ledge', 'wet footprints on the floor', 'drips from the hanging cloth'],
         people='Unoccupied: no people, as if the workers have just stepped out mid-morning, so characters can be placed in later images.',
         dominant='ochre plaster and terracotta', secondary_col='grey wet stone and dark wet floor', accent='the faded Pompeian-red band and the cream of hanging wool',
         key='warm late-morning daylight falling through the roof opening in a soft shaft across the basins',
         fill='cooler daylight bouncing in through the doorway from the street front',
         view='from near the doorway, looking along the row of treading stalls with the basins on the right.',
         atmosphere='Humid and warm. Fine steam and moisture hang in the air and catch the shaft of light.'),
    dict(id='fullonica_street_front', name='the fullonica: the street front', scenes='1.4b, 2.5a, 3.6a–b, 5.1, 5.4, 8.1, 8.6a–b, 9.1–9.2',
         setting='the street front of the same fullonica, on a paved street of a Roman town like Pompeii',
         social='a working shop on an ordinary commercial street',
         feel='lived-in, sunny, busy, slightly shabby',
         geography=['a wide shop opening onto the street, with a masonry counter on its left side',
                    'wooden shutter boards folded back against the jambs',
                    'cloth and wool garments hanging from a pole across the top of the opening',
                    'two plain terracotta two-handled jars standing on the pavement beside the doorway',
                    'through the opening, glimpses of the working room beyond',
                    'a raised stone pavement in front of the shop, with a paved road of large polygonal grey basalt blocks with worn cart ruts',
                    'large stepping stones crossing the road',
                    'neighbouring shop fronts on either side, and an upper floor with small shuttered windows and a timber balcony above'],
         architecture=['plastered walls painted ochre and red, faded and patched',
                       'a painted panel above the opening showing fullers at work, with no letters',
                       'a timber balcony on corbels shading part of the pavement',
                       'terracotta roof tiles at the eaves'],
         materials='Worn basalt paving, kerbstones, weathered plaster, sun-bleached timber, terracotta, hanging wool and linen.',
         primary=['the counter', 'the open shop front with hanging cloth', 'the two jars by the door', 'the stepping stones'],
         secondary=['a bench against the wall', 'a broom', 'dust and a little straw in the road', 'a water trough at the corner'],
         people='Almost empty: at most two or three small distant figures far down the street, for scale.',
         dominant='ochre and terracotta walls', secondary_col='grey basalt paving', accent='Pompeian red paint and the cream and white of hanging cloth',
         key='bright late-morning sun raking down the street from the left',
         fill='warm bounce from the sunlit walls; cool blue shade under the balcony',
         view='from across the street at eye level, looking at the shop front with the street receding to one side.',
         atmosphere='A dry, warm morning. Fine dust hangs in the sunlight.'),
    dict(id='street_with_jars', name='a narrow Roman street with collection jars', scenes='5.2, 5.4 (and the crowd streets of 2.2)',
         setting='a narrow side street between tall apartment blocks in Rome',
         social='an ordinary, crowded residential and shopping quarter',
         feel='narrow, deep, lived-in, a little grimy',
         geography=['a straight narrow street in deep one-point perspective, receding into hazy light',
                    'raised pavements on both sides, a paved road in the middle with stepping stones',
                    'shop openings at street level, doorways between them',
                    'plain terracotta two-handled jars standing at the corners and beside several doorways along the street',
                    'apartment blocks of three and four storeys with small windows, timber balconies and washing on lines across the street',
                    'a stone street fountain with a basin at a corner in the middle distance'],
         architecture=['brick and plastered walls, ochre, sienna and faded red, patched and stained',
                       'timber balconies and shutters', 'terracotta roofs against a slice of blue sky'],
         materials='Brick, cracked plaster, basalt paving, terracotta, wet stone around the fountain, hanging cloth.',
         primary=['the collection jars by the doorways', 'the fountain', 'the stepping stones', 'washing across the street'],
         secondary=['baskets and pots outside a shop', 'a handcart against a wall', 'a few pigeons'],
         people='A few passers-by in the middle distance, small in the frame, none in the foreground.',
         dominant='sienna and ochre walls', secondary_col='blue-violet shade', accent='sunlit cloth and the red of a shop shutter',
         key='hazy backlight at the far end of the street, the sun low beyond it',
         fill='soft bounce off the walls into the shade',
         view='from the middle of the street at eye level, looking down its length.',
         atmosphere='Late morning; dust and haze glow in the backlight.'),
    dict(id='public_latrine', name='a Roman public latrine', scenes='5.3',
         setting='a public latrine in Rome, based on the latrines excavated at Ostia',
         social='a civic facility used by ordinary people',
         feel='orderly, cool, quiet, stone; clean enough, never graphic',
         geography=['a rectangular room with a continuous stone bench running along three walls, with a row of keyhole-shaped openings in its top',
                    'a channel of running water under the bench, and a shallow gutter in the floor in front of it',
                    'a doorway on the fourth wall, with a short screen wall inside it',
                    'beside the doorway, three plain terracotta two-handled jars standing against the wall',
                    'high windows near the ceiling on one side'],
         architecture=['grey-white marble bench slabs on brick supports', 'walls plastered and painted with simple pale panels with red borders', 'a floor of large stone slabs', 'a timber-beamed ceiling'],
         materials='Worn marble, brick, plaster, stone slabs, running water, terracotta.',
         primary=['the long stone bench with its openings', 'the water channel', 'the three jars by the doorway'],
         secondary=['a small basin with a spout near the door', 'damp marks on the floor'],
         people='Completely empty: nobody in the room, nobody using the bench.',
         dominant='grey-white marble and pale plaster', secondary_col='warm brick', accent='the terracotta jars and the red borders',
         key='daylight falling from the high windows in soft beams across the bench',
         fill='cool reflected light from the stone floor',
         view='from just inside the doorway, at eye level, seeing the bench along the far and side walls and the jars near the camera.',
         atmosphere='Cool and quiet; the sound of running water; faint dust in the window light.'),
    dict(id='imperial_chamber', name="the emperor's chamber", scenes='1.5, 6.1, 6.4–7.5b',
         setting='a private working chamber in the imperial residence in Rome, around AD 70',
         social='imperial, wealthy but practical: the office of an emperor known for thrift',
         feel='grand but lived-in and businesslike, a place where accounts are read',
         geography=['a high-backed chair at the head of a heavy wooden table, slightly right of centre',
                    'the table spread with wax tablets, scrolls and a set of bronze scales',
                    'a tall bronze lamp stand with oil lamps beside the table',
                    'a doorway on the left with a heavy curtain drawn back',
                    'a tall window opening on the right, with a view of sky and distant roofs',
                    'open marble floor between the doorway and the table, where people approach and stand'],
         architecture=['walls painted in the Pompeian manner: deep red and black panels with delicate painted architectural details and small landscape vignettes',
                       'a coffered wooden ceiling', 'a floor of coloured marble in geometric patterns', 'pilasters framing the doorway'],
         materials='Painted plaster, polished but worn marble, dark wood, bronze, wax, papyrus, wool hangings.',
         primary=['the chair', 'the table of accounts', 'the lamp stand', 'the curtained doorway'],
         secondary=['a bronze brazier', 'a folding stool', 'a chest against the wall', 'a small marble bust on a pedestal'],
         people='Unoccupied: nobody in the room.',
         dominant='deep Pompeian red and black walls', secondary_col='warm marble and dark wood', accent='bronze and gold lamplight',
         key='a shaft of daylight from the tall window falling across the floor and the table',
         fill='warm oil-lamp light on the table and the chair',
         view='from near the doorway at eye level, looking towards the table and chair with the window on the right.',
         atmosphere='Still and hushed; a little lamp smoke and dust in the window light.'),
]

# ---------------------------------------------------------------- props: the prop reference (four views on #808080)
def prop_prompt(p):
    s = lambda items: '\n'.join(f'- {i}' for i in items)
    return f"""PROP REFERENCE: {p['name']}

Create a film-production prop reference image of {p['name']}, painted in the documentary's style: {FINISH} This is an EXACT CONTINUITY REFERENCE for an illustrated history documentary set in Rome around AD 70: one specific physical object that must stay identical across scenes, camera angles, lighting and generated video clips. Not advertising, not a product shot, not loose concept art.

PROP IDENTITY
Function: {p['function']}
Story function: {p['story']}

CORE DESIGN
{s(p['design'])}

MATERIAL AND COLOUR LOCK
{p['material']}

AGE AND CONDITION
{p['condition']}

UNIQUE IDENTITY MARKERS
{s(p['markers'])}

SCALE
{p['scale']}

STATE
{p['state']}

REFERENCE-SHEET COMPOSITION
A clean multi-view production reference of the SAME EXACT OBJECT, laid out left to right in one row, evenly spaced, all at the same scale:
- VIEW 1, HERO THREE-QUARTER: the complete object at a natural three-quarter angle, establishing silhouette, proportions, materials and the main identifying features;
- VIEW 2, FRONT: straight on, minimal perspective;
- VIEW 3, SIDE: a clear profile showing thickness, depth and construction;
- VIEW 4, BACK: the rear construction and identifying details;
- DETAIL: {p['detail']}

BACKGROUND, LIGHT AND CAMERA
A plain neutral mid-grey seamless background, about #808080. No table, no hands, no people, no other objects, no scenery. Neutral, soft, even reference light with gentle fill and a soft contact shadow, revealing the construction; no dramatic or coloured light. Natural perspective, about 50–85 mm equivalent; the whole object readable and in focus. 16:9 frame.

IDENTITY CONSISTENCY
Every view shows the exact same physical object, as if one object were turned in front of the camera: the same shape, proportions, materials, colours, wear and markers. Its physical behaviour matches its real material: real weight, real thickness, real gravity.

NEGATIVE LOCK
No alternative designs between views, no colour or proportion changes, no duplicated or missing parts, no floating pieces, no glossy advertising look, no dramatic background, no hands, no people, no labels, no captions, no readable text or letters, no logos, no cartoon."""


PROPS = [
    dict(id='collection_jar', name='the collection jar', scenes='1.2b–1.3, 3.5–3.6b, 4.1, 5.1–5.5, 9.3',
         function='a plain clay jar that the fullers stand in the streets and at the latrines to collect urine, and carry back to the workshop',
         story="the urine's journey through the whole film: the same design every time it appears",
         design=['an ovoid terracotta jar about knee height, widest at the shoulder, narrowing to a small flat base',
                 'a wide mouth with a thick rolled rim',
                 'two sturdy loop handles set on the shoulder, opposite each other',
                 'no lid, no decoration, no glaze'],
         material='Unglazed terracotta, orange-brown, with a slightly rough, matte surface and faint wheel ridges. Darker water staining around the base; a pale yellowish mineral crust ring just inside the mouth.',
         condition='Old, heavily used, sound. Scuffed on the belly, earth ground into the base.',
         markers=['a small chip missing from the rim on one side', 'one handle slightly lower than the other', 'a dark drip stain running down from the rim under one handle'],
         scale='About 45 cm tall and 32 cm across at the shoulder; heavy when full, carried in two hands or on one shoulder.',
         state='Empty and dry.',
         detail='a close view into the mouth, showing the rolled rim, the chip and the pale crust ring.'),
    dict(id='denarius', name="the coin: a silver denarius of Vespasian", scenes='6.5a–7.5b',
         function='a Roman silver coin from the first payment of the urine tax',
         story='the coin Vespasian holds under Titus\'s nose: "Yet it comes from urine." It fills the frame at 7.5a.',
         design=['a small, slightly irregular round silver coin, thin, struck by hand',
                 'obverse: the laureate head of Vespasian in profile facing right, with his heavy, lined features, a laurel wreath tied at the back',
                 'a worn, illegible inscription of tiny letter-like marks around the edge of the obverse, never readable',
                 'reverse: a small standing female figure holding a branch, worn',
                 'a beaded border on both faces'],
         material='Silver, softly worn to a satin shine on the high points, with dark grey toning in the recesses. Not gold.',
         condition='Circulated for a few years: worn high points, a few small nicks on the edge.',
         markers=['a slightly flattened edge on one side of the flan', 'a small nick at the edge near the back of the head'],
         scale='About 18 mm across and 2 mm thick, about the size of a small modern coin.',
         state='Clean, as handed over in payment.',
         detail='a large close-up of the obverse portrait, filling the space, for the shot where the coin fills the frame.'),
    dict(id='revenue_box', name='the revenue box', scenes='6.5a–7.5b',
         function='a portable wooden strongbox in which the tax revenue is carried into the emperor\'s chamber',
         story='it brings the urine tax to the emperor; Vespasian takes the coin from it and drops it back',
         design=['a rectangular wooden chest with a flat hinged lid',
                 'iron bands wrapping the body and the lid, iron corner brackets and rows of round iron studs',
                 'a heavy iron lock plate and hasp on the front',
                 'an iron ring handle on each end for carrying'],
         material='Oak planks darkened with age and handling, a dull satin patina; blackened wrought iron with traces of rust at the edges.',
         condition='Old and well used, solid. Scuffs and dents on the corners, the wood polished smooth where hands hold it.',
         markers=['one iron band slightly bent at the front left corner', 'a dark knot in the wood in the middle of the lid', 'a split in one plank at the back, held by an extra iron strap'],
         scale='About 60 cm long, 40 cm deep and 40 cm high; heavy, carried by one strong man with both handles.',
         state='Closed in the four main views.',
         detail='the same box with its lid open, showing silver coins heaped inside, plainly lined with wood.'),
]

# ---------------------------------------------------------------- round 2
SHEET_MODEL = ('gpt_image_2_6', {'resolution': '2k', 'quality': 'high'})
PICKS = {  # the approved casting images (round 1 job ids): the recommended picks, approved with "Proceed" on 4 December
    'vespasian': '93da2780-82a9-4223-8a6c-d7cf3048ee99',  # B
    'titus': 'bd956b61-0192-4094-ad51-12984dcd7356',      # B
    'fuller': '07ea1985-4f2a-4488-9262-91ba5e204698',     # B
    'woman': 'b0f7c368-a7d1-4c95-98e8-247dfff7474b',      # B
    'customer': '49cc069e-92a1-4475-80e0-c2a100d97a0d',   # B
    'citizen': 'fa013ef8-4ea8-4fa2-a713-1f2b7d6ef81d',    # A, for the brown tunic
}
CHAMBER_DAY = '1347680c-fb15-462a-99a8-0dba808a0f36'  # ENV_imperial_chamber, B

SHEET_WHO = {
    'vespasian': 'VESPASIAN, the Roman emperor, about 60, in his white toga with a purple border.',
    'titus': 'TITUS, the emperor\'s son, about 30, in his toga with a purple border.',
    'fuller': 'THE FULLER, a Roman laundry worker in his mid-30s, in his belted, hitched-up work tunic, barefoot.',
    'woman': 'A ROMAN WOMAN of good standing, about 35, in her stola and palla.',
    'customer': 'THE CUSTOMER, a well-to-do Roman in his mid-40s, in his plain white toga.',
    'citizen': 'THE CITIZEN, an ordinary Roman townsman in his late 30s, in his brown tunic, with the stained off-white tunic over his left forearm (keep it there in panels 1 and 2).',
}


def sheet_prompt(who):
    """The author's character-sheet template (assets/ai-film/character-sheet.md), with the photographic render
    swapped for this film's painted finish. Everything else is hers, word for word."""
    return f"""Create a three-panel character reference sheet based strictly on the uploaded reference image, painted in exactly the same style as the reference: a semi-realistic digital painting with a painterly cinematic finish, for an illustrated history documentary set in Rome in the 1st century AD. The character: {who} The uploaded image is the single source of truth for identity, age, facial structure, hairstyle, body proportions, skin tone, clothing design, fabric, colors, and accessories. Do not redesign or reinterpret.

LAYOUT — Horizontal landscape composition, read left to right, arranged as three vertical panel areas of equal height and equal width. All three panel areas must have exactly the same width, each occupying one third of the total image width. The first two panels are full-body views, and the third is a face / upper-body close-up. The three panel areas must form one continuous, seamless composition with no visible divider lines, borders, frames, gutters, gaps, spacing, or changes in the background between panels.

PANEL 1 — FULL-BODY FRONT VIEW (HEAD OMITTED)
Standing straight in a neutral pose, arms naturally at the sides, facing directly toward the camera. The outfit is fully visible from the neckline down to the footwear. First establish the figure at exactly the same full-body scale and framing as in Panel 2, then omit only the head area above the neckline, leaving normal empty space where the head would have been. No decapitation effect, no wound, no severed neck, no surrealism, and no anatomical damage — a clean character-design presentation in which the head information has been intentionally removed. Never enlarge, zoom, reframe, shift, or re-crop the body to compensate for the missing head.

PANEL 2 — FULL-BODY REAR VIEW
The exact same character seen from directly behind, in the same neutral pose, arms at the sides. Clearly show the back silhouette, the hairstyle from behind, the garment construction and seams, the lower-body garment, and the footwear, exactly as in the reference.

PANELS 1 & 2 — SCALE-LOCKED
Painted consecutively as if from a tripod that never moved: identical viewpoint, camera height, camera distance, subject scale, and lighting. Identical on-screen shoulder width, torso length, leg length, shoe size, shoulders-to-floor distance, and side margins. Both figures share one identical horizontal ground baseline and one identical horizontal shoulder line, and each figure occupies the same percentage of the panel height. No zoom, crop, vertical shift, or difference in body size between them. Near-orthographic, technical feel with minimal perspective distortion.

PANEL 3 — FACE / UPPER-BODY CLOSE-UP
Head-and-shoulders portrait of the exact same character, cropped from the upper chest upward. Turn the head slightly to the subject's right, creating a subtle three-quarter angle while keeping the face mostly toward the camera. The subject's left cheek and left side of the face must be visibly more exposed than the right side, with the nose pointing slightly toward the subject's right rather than straight at the camera. Keep both eyes clearly visible and maintain direct eye contact with the camera. Do not use a perfectly frontal, symmetrical face angle. Maintain a serious neutral expression. Keep the entire head, hairstyle, chin, and hair outline fully inside the frame with a small amount of space above the hair. Preserve the exact identity, age, facial structure, hairstyle, skin texture, wrinkles, and natural asymmetry of the reference.

CONSISTENCY
Identical character identity, age, skin tone, hairstyle, body proportions, wardrobe (every garment, its cut, and all accessories exactly as in the reference), fabrics, colors, lighting, and color grading across all three panels. This is a technical visual reference / costume documentation sheet, not a creative reinterpretation.

BACKGROUND
Neutral mid-grey (#808080) seamless background extending continuously across the entire image without any interruption or panel separation. Identical background color and brightness across all three panel areas.

LIGHTING & RENDER
Clean soft even lighting, large diffused key light from the upper left with gentle fill, soft natural shadows, no harsh highlights, true skin tones, neutral color balance. The same painted finish as the reference image: {FINISH} The whole figure in focus and readable. Not a photograph, not 3D, not a cartoon.

NEGATIVE
No text, labels, typography, logos, measurements, props, furniture, environmental objects, decorative graphic design, divider lines, borders, frames, gutters, panel gaps, or visible seams between panels. No unequal panel widths, and no panel wider or narrower than the others. No rim light, colored lighting, harsh spotlight, or theatrical lighting. No modern objects."""


NEG_LATER = ('No text, letters, signage, posters, advertisements, logos or watermarks. No cars, no electric light, no '
             'modern objects. Nobody using the urinal. No oversaturation, no HDR look, no neon, no fisheye, no '
             'duplicated fixtures, no people in the foreground.')

PLACES2 = [
    dict(id='treasury', name='a strongroom of the Roman state treasury', scenes='6.3',
         setting="a strongroom of the state treasury in Rome in AD 69–70, after the civil war; the public treasury (the aerarium) was kept in the Temple of Saturn in the Forum",
         social='official state finance, but run-down and nearly empty after a ruinous civil war',
         feel='heavy, dim, quiet and austere; the sense of wealth that is no longer there',
         geography=['a vaulted stone room, with no window except a small barred opening high in one wall',
                    'along the side walls, large wooden strongboxes clad in iron, several with their lids open and almost empty',
                    'on the back wall, shelves of wooden pigeonholes holding scrolls and stacked wax tablets',
                    'a plain wooden table in the middle with a few silver coins, a counting board with small pebbles, wax tablets and a pair of bronze scales',
                    'two folding stools at the table',
                    'a heavy timber door with iron bands on the left'],
         architecture=['walls of large squared tufa blocks', 'a barrel vault of brick and mortar', 'a floor of worn stone slabs', 'the heavy door set in a stone frame'],
         materials='Tufa and travertine, brick, dark oak, blackened iron, bronze, wax, papyrus, a little dull silver.',
         primary=['the open, nearly empty strongboxes', 'the table with a few coins and the scales', 'the shelves of accounts'],
         secondary=['a clay oil lamp on the table', 'stacked tablets tied with cord', 'dust on the lids of the empty chests', 'a broken seal on one chest'],
         people='Unoccupied: no people, so officials can be placed in later images.',
         dominant='grey-gold tufa stone and dark wood', secondary_col='deep warm shadow', accent='the dull gleam of a few silver coins and the bronze of the scales',
         key='a narrow shaft of daylight from the small barred opening, falling across the table and one open, empty chest',
         fill='the warm glow of a single oil lamp on the table',
         view='from near the door at eye level, looking across the table to the open chests and the shelves.',
         atmosphere='Still, cool and dusty; dust hangs in the shaft of light.'),
    dict(id='battlefield', name='a battlefield of the civil war of AD 69', scenes='6.2',
         setting='open, rolling country in northern Italy in AD 69, the year of the four emperors; legions loyal to Vespasian drawn up for battle',
         social='the Roman army',
         feel='grim, disciplined and ominous: the moment before battle',
         geography=['a wide, gently rising field of trampled grass and churned earth',
                    'in the middle distance, a long line of Roman legionaries in close ranks, seen from slightly behind and to one side, facing an enemy line far off across the field',
                    'military standards raised above the ranks: a gilded eagle on a pole, standards hung with stacked round silver discs, and a square red cloth banner',
                    'on the far side of the field, the opposing line, small and hazy in the smoke',
                    'low hills and a few trees on the horizon'],
         architecture=['no buildings; at one side, a low earth rampart and a line of sharpened stakes from the army camp'],
         materials='Iron and bronze armour, red wool tunics, leather, painted wooden shields, trampled grass and mud.',
         primary=['the ranks of legionaries', 'the standards', 'the drifting smoke'],
         secondary=['a dropped javelin in the grass', 'hoofprints and cart tracks in the mud', 'a trumpeter with a large curved horn behind the line'],
         people=('The soldiers stand in ranks in the middle distance, all of the same kind: legionaries of the 1st century AD in '
                 'mail shirts or banded iron armour, iron helmets with cheek-pieces and neck-guards, red wool tunics, and curved '
                 'rectangular shields painted red with bronze bosses; javelins and short swords. No fighting, no wounds, no '
                 'blood, no bodies, and nobody in the foreground.'),
         dominant='grey-brown smoke and earth', secondary_col='the red of tunics and shields', accent='the gold of the eagle catching the light',
         key='a low sun breaking through drifting smoke behind the ranks, catching the rims of helmets and the standards',
         fill='cool grey light from the smoky sky',
         view='from eye level slightly behind and to one side of the ranks, looking across the field, the standards rising against the sky.',
         atmosphere='Smoke from burning fields and campfires drifts across the field; dust and haze under an ominous sky.',
         negative=NEG_ROME + ' No blood, no gore, no bodies, no fighting. No medieval or fantasy armour.'),
    dict(id='dry_cleaner', name='a modern dry cleaner', scenes='1.1, 1.2a',
         film='for an illustrated history documentary; this is its modern opening, just before it cuts to ancient Rome',
         setting='a small neighbourhood dry cleaner today',
         social='an ordinary local service business',
         feel='clean, orderly, calm and quietly efficient',
         geography=['a long chrome rail of freshly pressed garments on hangers in thin clear plastic covers, running from the foreground into the room',
                    'a counter at the front with a small bell and a neat stack of folded shirts',
                    'behind the counter, a garment conveyor carrying more covered clothes',
                    'a pressing table with a steam press at the back',
                    'a shop window on the left with the street outside, soft and out of focus'],
         architecture=['plain painted walls in soft grey', 'a pale tiled floor', 'a ceiling with flat panel lights'],
         materials='Chrome, wire hangers, thin plastic film, cotton and wool garments, a laminate counter, tiles.',
         primary=['the rail of pressed clothes', 'the counter', 'the conveyor'],
         secondary=['paper tags pinned to the garments', 'the steam press', 'a potted plant by the window'],
         people='Unoccupied: no people.',
         palette='A cool, clean palette: soft greys, white, pale blue and steel, with the colours of the garments as the only accents. Never neon, never oversaturated.',
         light='Cool, neutral shop light from overhead panels, even and soft, with daylight from the shop window. Clean and orderly, no drama.',
         dominant='soft grey and white', secondary_col='steel and pale blue', accent='the colours of the pressed garments',
         key='cool, even light from the overhead panels', fill='soft daylight from the shop window',
         view='from beside the rail at eye level, looking along the pressed clothes towards the counter.',
         atmosphere='Calm and quiet; a faint wisp of steam from the press at the back.',
         true_to='a real neighbourhood dry cleaner today',
         negative='No text, letters, signage, logos, brand names or watermarks. No people. No historical objects. No neon, no oversaturation, no HDR look, no fisheye, no duplicated fixtures.'),
    dict(id='paris_urinal', name='a Paris street corner with a public urinal, around 1870', scenes='7.6a',
         film='for an illustrated history documentary; this frame jumps forward from ancient Rome to Paris around 1870',
         setting="a street corner in Paris around 1865–1875, painted from Charles Marville's photographs of the city's public urinals",
         social='an ordinary Parisian street',
         feel='elegant, grey-gold, everyday city life',
         geography=['on the pavement at the corner, a cast-iron public urinal: a round enclosure of curved, decorated cast-iron panels painted dark green, open at the foot and below the roof, under a small round roof with a finial and a glass lantern on top',
                    'a stone kerb and a street of granite paving setts in front',
                    'tall cream limestone apartment buildings with wrought-iron balconies and mansard roofs behind',
                    'a gas street lamp on a cast-iron post nearby',
                    'a young plane tree beside the urinal'],
         architecture=['cream limestone façades with tall windows and shutters', 'wrought-iron balconies', 'grey slate and zinc mansard roofs with chimney pots'],
         materials='Painted cast iron, limestone, granite setts, wrought iron, glass.',
         primary=['the cast-iron urinal', 'the street corner', 'the gas lamp'],
         secondary=['a few fallen leaves', 'a wet sheen on the setts', 'a horse-drawn cab far down the street'],
         people='Nobody at the urinal. One or two small figures in dress of the 1870s far down the street, for scale.',
         dominant='pale cream limestone and grey setts', secondary_col='the dark green of the cast iron', accent='warm morning sun on the façades',
         key='soft morning sun raking along the street', fill='cool light from a hazy sky',
         view='from across the corner at eye level, the urinal in the middle ground and the street receding behind it.',
         atmosphere='Early morning after rain; a light mist down the street.',
         true_to='Paris in the 1860s and 1870s', negative=NEG_LATER),
    dict(id='italy_urinal', name='a street in Rome with a public urinal, around 1900', scenes='7.6b',
         film='for an illustrated history documentary; this frame jumps forward from ancient Rome to Italy around 1900',
         setting='a side street in Rome around 1900',
         social='an ordinary Roman neighbourhood',
         feel='warm, worn, sunny everyday city life',
         geography=['against a wall at the corner, a cast-iron public urinal: a curved screen of cast-iron panels painted dark green, raised on short legs, under a small canopy roof',
                    'a street paved with small square black basalt setts',
                    'ochre and terracotta buildings of four storeys with green wooden shutters, iron balconies and washing',
                    'a small stone fountain set into the wall nearby',
                    'a church dome in the distance at the end of the street'],
         architecture=['plastered façades in ochre, terracotta and faded pink', 'stone door frames', 'terracotta roofs'],
         materials='Painted cast iron, plaster, travertine, basalt setts, wood, wrought iron.',
         primary=['the cast-iron urinal', 'the street corner', 'the wall fountain'],
         secondary=['a handcart against a wall', 'pots of geraniums on a balcony', 'a few pigeons'],
         people='Nobody at the urinal. A couple of small figures in dress of about 1900 far down the street, for scale.',
         dominant='ochre and terracotta façades', secondary_col='black basalt setts', accent='the dark green of the cast iron and the shutters',
         key='warm afternoon sun across the façades', fill='blue shade on the street',
         view='from the street at eye level, the urinal in the middle ground, the street running past it to the dome.',
         atmosphere='A warm, dusty afternoon; haze down the street.',
         true_to='Rome around 1900', negative=NEG_LATER),
]

DRY_STYLE_REF = 'c6e3c0dc-016e-4a7e-bcc8-9949111a57e9'  # ENV_fullonica_treading_room, B
DRY_STYLE_LEAD = ('STYLE REFERENCE: the uploaded image shows the painting style of this documentary. Match its brushwork, '
                  'painterly finish, soft painted edges and texture exactly, so this frame is clearly a painting from the '
                  'same film and not a photograph. Take nothing else from it: none of its place, objects, colours or light. '
                  'This is a different place, today, in cool neutral light.\n\n')

CHAMBER_NIGHT = f"""ENVIRONMENT REFERENCE: the emperor's chamber at night

Use the uploaded reference image as the exact source for this room: keep the same camera position, framing, architecture, walls, ceiling, floor, doorway, curtain, window, table, chair, lamp stand, brazier, bust, chest and every object exactly where it is. Change only the time of day.

NIGHT
The window now shows a deep blue night sky with a few faint stars over dark distant roofs; no daylight anywhere, no sun shaft. The only light comes from the small flames of the oil lamps on the bronze lamp stand and the red glow of coals in the brazier: warm amber pools of light on the table, the scales and the chair, falling off quickly into deep violet-blue shadow. The high-backed chair stands half in shadow, its far side lost in darkness. A thin thread of lamp smoke rises and catches the light. The red and black wall panels are only just readable; the marble floor catches small reflections of the flames.

STYLE
The same painted finish as the reference image: {FINISH} {PALETTE}

NEGATIVE LOCK
Unoccupied: nobody in the room. {NEG_ROME}"""


def prop2_prompt(p):
    """Round 2 props: the same template as round 1, with the views described in words (round 1's capitalised
    view names were printed on the sheets as captions) and the lettering spelled out where the prop has any."""
    s = lambda items: '\n'.join(f'- {i}' for i in items)
    text = p.get('text', 'No readable text or letters anywhere.')
    return f"""PROP REFERENCE: {p['name']}

Create a film-production prop reference image of {p['name']}, painted in the documentary's style: {FINISH} This is an EXACT CONTINUITY REFERENCE for an illustrated history documentary set in Rome around AD 70: one specific physical object that must stay identical across scenes, camera angles, lighting and generated video clips. Not advertising, not a product shot, not loose concept art.

PROP IDENTITY
Function: {p['function']}
Story function: {p['story']}

CORE DESIGN
{s(p['design'])}

LETTERING
{text}

MATERIAL AND COLOUR LOCK
{p['material']}

AGE AND CONDITION
{p['condition']}

UNIQUE IDENTITY MARKERS
{s(p['markers'])}

SCALE
{p['scale']}

STATE
{p['state']}

REFERENCE-SHEET COMPOSITION
One clean sheet showing the SAME EXACT OBJECT several times in one row, evenly spaced and at the same scale, from left to right: {p['views']} The views are not labelled: no captions, titles, numbers or words under or beside them.

BACKGROUND, LIGHT AND CAMERA
A plain neutral mid-grey seamless background, about #808080. No table, no hands, no people, no other objects, no scenery. Neutral, soft, even reference light with gentle fill and a soft contact shadow, revealing the construction; no dramatic or coloured light. Natural perspective, about 50–85 mm equivalent; the whole object readable and in focus. 16:9 frame.

IDENTITY CONSISTENCY
Every view shows the exact same physical object, as if one object were turned in front of the camera: the same shape, proportions, materials, colours, wear and markers. Its physical behaviour matches its real material: real weight, real thickness, real gravity.

NEGATIVE LOCK
No alternative designs between views, no colour or proportion changes, no duplicated or missing parts, no floating pieces, no glossy advertising look, no dramatic background, no hands, no people, no captions or labels, no logos, no cartoon.{p.get('neg', '')}"""


PROPS2 = [
    dict(id='denarius', name='the coin: a silver denarius of Vespasian, struck at Rome in AD 70', scenes='6.5a–7.5b',
         function='a Roman silver coin from the first payment of the urine tax',
         story='the coin Vespasian holds under Titus\'s nose: "Yet it comes from urine." It fills the frame at 7.5a.',
         design=['a small, slightly irregular round silver coin, thin, struck by hand',
                 'obverse: the laureate head of Vespasian in profile facing right, with his heavy, lined features, receding hair and thick neck; a laurel wreath tied at the back with two ribbons',
                 'reverse: Pax, the goddess of peace, standing and facing left, holding an olive branch in her right hand and a caduceus in her left',
                 'a beaded border on both faces'],
         text=('The only lettering is the coin\'s own legends, in small raised Roman capitals following the edge: on the obverse, '
               'IMP CAESAR VESPASIANVS AVG; on the reverse, COS ITER TR POT. Spell them exactly, with no extra, missing or '
               'invented letters. Where a letter is too worn to render cleanly, leave it worn smooth rather than invent one.'),
         material='Silver, softly worn to a satin shine on the high points, with dark grey toning in the recesses. Not gold.',
         condition='Circulated for a few years: worn high points, a few small nicks on the edge.',
         markers=['a slightly flattened edge on one side of the flan', 'a small nick at the edge near the back of the head'],
         scale='About 18 mm across and 2 mm thick, about the size of a small modern coin.',
         state='Clean, as handed over in payment.',
         views=('the coin tilted at a three-quarter angle; the obverse straight on; the edge seen side-on; the reverse straight on; '
                'and on the right, larger, a close-up of the obverse portrait and its legend, for the shot where the coin fills the frame.')),
    dict(id='revenue_box', name='the revenue box: a Roman strongbox', scenes='6.5a–7.5b',
         function='a portable strongbox in which the tax revenue is carried into the emperor\'s chamber',
         story='it brings the urine tax to the emperor; Vespasian takes the coin from it and drops it back',
         design=['a compact rectangular strongbox of wood, sheathed all over in riveted iron plates, like the strongboxes found at Pompeii and Herculaneum but small enough to carry',
                 'a flat lid on hinges at the back',
                 'rows of bronze-headed studs along every edge and in a grid across the front',
                 'bronze corner plates, and on the front a bronze lock plate with a keyhole',
                 'a bronze ring handle on each end, held in the mouth of a small bronze lion head',
                 'four short block feet'],
         material='Blackened wrought-iron plates with a dull patina and a little rust at the edges; bronze studs, corner plates and lion heads, worn to warm gold on the high points and dark brown-green in the recesses; dark oak showing at the edge of the lid.',
         condition='Old and well used, solid. Dents on the corners; the bronze rubbed bright where hands hold it.',
         markers=['one iron plate slightly buckled at the front left corner', 'one stud missing from the top row on the front', 'the lion-head handles rubbed bright by hands'],
         scale='About 50 cm long, 35 cm deep and 35 cm high; heavy, carried by one strong man with both handles.',
         state='Closed in the first four views.',
         views=('the closed box at a three-quarter angle; the front straight on; one end, showing a lion-head handle; the back with its '
                'hinges; and on the right the same box with its lid open, silver coins heaped inside on a plain wooden lining.'),
         neg=' Not a pirate treasure chest: no curved lid, no leather straps, no wooden-plank look.'),
]

TOGA = f"""PROP REFERENCE: the customer's toga, before and after laundering

Create a film-production prop reference image, painted in the documentary's style: {FINISH} One specific garment that must stay identical across an illustrated history documentary set in Rome around AD 70: the customer's toga, which the audience follows from the moment he hands it in, dirty, to the moment he collects it, clean. Use the uploaded reference image only for the toga itself: its white wool, its weight, its folds and its plain edge. Do not show the man.

THE GARMENT
A Roman toga of the 1st century AD: one very large piece of thick, soft white wool, about 5 metres long, with one straight edge and one long curved edge, a broad half-moon shape. Plain undyed white with no coloured border, with a soft raised nap and heavy drape.

THE STAIN
A dark, greasy, irregular stain the size of a hand near the curved hem: olive oil and wine soaked into the wool, darker at its edge, with a few small drip spots beside it. The same shape in the same place in every view where the toga is dirty.

REFERENCE-SHEET COMPOSITION
One row on a plain neutral mid-grey seamless background (about #808080), evenly spaced, from left to right: the whole toga spread flat and seen from above, dirty, slightly greyed and creased, showing its half-moon shape and the stain near the curved hem; the toga folded into a heavy bundle as the customer hands it over, the stain showing on the outer fold; a close detail of the stain in the wool; and the same toga after laundering, folded into the same bundle, bright clean white with a soft raised nap and no stain. The views are not labelled. Neutral, soft, even reference light with a soft contact shadow. 16:9 frame.

NEGATIVE LOCK
No people, no hands, no mannequin or dress form, no hangers, no furniture. No captions, labels, numbers or text. No coloured border or stripes on the toga. No modern fabric, no logos, no cartoon."""


# ---------------------------------------------------------------- write the files and the requests
os.makedirs(OUT, exist_ok=True)


def write(kind, ident, title, scenes, prompt, models, aspect, note, refs=None):
    path = f'{OUT}/{kind}_{ident}.md'
    takes = '- (job ids, cost and verdicts are added as they land)\n'
    if os.path.exists(path):  # keep the takes recorded by hand
        old = open(path).read()
        if '\n## Takes\n\n' in old:
            takes = old.split('\n## Takes\n\n', 1)[1]
    with open(path, 'w') as f:
        f.write(f'# {title}\n\n')
        f.write(f'{note}. Appears in: {scenes}.\n\n')
        f.write('Models: ' + ', '.join(f'`{m}` ({", ".join(f"{k} {v}" for k, v in p.items())})' for m, p in models)
                + f', {aspect}. Written by `../../tools/refs.py`.\n\n')
        if refs:
            f.write(f'Reference image: {refs}.\n\n')
        f.write('## Prompt\n\n```text\n' + prompt + '\n```\n\n## Takes\n\n' + takes)


def request(i, model, prompt, aspect, refs=()):
    m, extra = model
    params = {'model': m, 'prompt': prompt, 'aspect_ratio': aspect, **extra}
    if refs:
        params['medias'] = [{'value': r, 'role': 'image_references'} for r in refs]
    return {'index': i, 'params': params}


SCENES = {'vespasian': '1.5, 6.1–7.5b', 'titus': '6.6a–7.5b', 'fuller': '1.2b–1.4a, 3.2–3.6b, 4.4b, 5.1–5.5, 8.6b, 9.3–9.5',
          'woman': '3.6a', 'customer': '2.3–2.5a, 8.1, 8.6a–b', 'citizen': '9.3–9.5'}
ROUND = sys.argv[1] if len(sys.argv) > 1 else '2'
req = {}
if ROUND == '1':
    req = {'chars': [], 'places': [], 'props': []}
    i = 0
    for ident, title, desc in CHARACTERS:
        p = char_prompt(desc)
        write('CHAR', ident, title, SCENES[ident], p, MODELS, '3:4', 'Round 1 casting image')
        for model in MODELS:
            req['chars'].append(request(i, model, p, '3:4'))
            i += 1
    i = 20
    for e in PLACES:
        p = env_prompt(e)
        write('ENV', e['id'], e['name'][0].upper() + e['name'][1:], e['scenes'], p, MODELS, '16:9', 'Round 1 reference')
        for model in MODELS:
            req['places'].append(request(i, model, p, '16:9'))
            i += 1
    i = 40
    for pr in PROPS:
        p = prop_prompt(pr)
        if pr['id'] not in {q['id'] for q in PROPS2}:  # redone in round 2: its file shows the newer prompt
            write('PROP', pr['id'], pr['name'][0].upper() + pr['name'][1:], pr['scenes'], p, MODELS[:1], '16:9', 'Round 1 reference')
        req['props'].append(request(i, MODELS[0], p, '16:9'))
        i += 1
else:
    req = {'sheets': [], 'places': [], 'props': []}
    one = [SHEET_MODEL]
    for i, (ident, title, _) in enumerate(CHARACTERS, start=100):
        p = sheet_prompt(SHEET_WHO[ident])
        write('SHEET', ident, title + ': character sheet', SCENES[ident], p, one, '16:9',
              "Round 2 character sheet, from the author's template", f'the approved casting image, job `{PICKS[ident]}`')
        req['sheets'].append(request(i, SHEET_MODEL, p, '16:9', [PICKS[ident]]))
    write('ENV', 'imperial_chamber_night', "The emperor's chamber at night", '1.5', CHAMBER_NIGHT, one, '16:9',
          'Round 2 reference, an edit of the day plate', f'`ENV_imperial_chamber` B, job `{CHAMBER_DAY}`')
    req['places'].append(request(120, SHEET_MODEL, CHAMBER_NIGHT, '16:9', [CHAMBER_DAY]))
    for i, e in enumerate(PLACES2, start=121):
        p = env_prompt(e)
        write('ENV', e['id'], e['name'][0].upper() + e['name'][1:], e['scenes'], p, one, '16:9', 'Round 2 reference')
        req['places'].append(request(i, SHEET_MODEL, p, '16:9'))
    for i, pr in enumerate(PROPS2, start=140):
        p = prop2_prompt(pr)
        write('PROP', pr['id'], pr['name'][0].upper() + pr['name'][1:], pr['scenes'], p, one, '16:9',
              "Round 2 reference, redone (round 1's prompt is in `round1.json`)")
        req['props'].append(request(i, SHEET_MODEL, p, '16:9'))
    # retake: the first dry cleaner came out photographic; look.md keeps the painted finish for the modern opening
    dry = next(e for e in PLACES2 if e['id'] == 'dry_cleaner')
    p = DRY_STYLE_LEAD + env_prompt(dry)
    write('ENV', 'dry_cleaner', 'A modern dry cleaner', dry['scenes'], p, one, '16:9',
          'Round 2 reference, retaken with a style reference (the first prompt is in `round2.json` under places)',
          f'style only, `ENV_fullonica_treading_room` B, job `{DRY_STYLE_REF}`')
    req['retakes'] = [request(126, SHEET_MODEL, p, '16:9', [DRY_STYLE_REF])]
    write('PROP', 'toga', "The customer's toga", '2.3–2.5a, 3.3, 4.6, 8.1–8.6', TOGA, one, '16:9', 'Round 2 reference',
          f"the customer's casting image, job `{PICKS['customer']}`")
    req['props'].append(request(142, SHEET_MODEL, TOGA, '16:9', [PICKS['customer']]))
json.dump(req, open(f'{OUT}/round{ROUND}.json', 'w'), indent=1, ensure_ascii=False)
n = sum(len(v) for v in req.values())
print(f'round {ROUND}: {n} requests: ' + ', '.join(f'{k} {len(v)}' for k, v in req.items()) +
      f'; longest prompt {max(len(r["params"]["prompt"]) for v in req.values() for r in v)} characters')
