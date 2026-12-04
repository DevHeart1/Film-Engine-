#!/usr/bin/env python3
"""Write the reference-design prompts for round 1 (characters, places, props) into prompts/refs/,
and the generation requests into prompts/refs/round1.json.

The prompts follow the author's templates in .claude/skills/cines-engine/assets/ai-film/
(environment-reference.md, prop-reference.md; character-sheet.md comes in round 2, built from the
casting image she picks). Those templates were written for a photographic film, so their film-bible
blocks (colour, light, camera, realism) are swapped for this film's look, design/look.md.

    python3 tools/refs.py            (run from the production folder or anywhere)
"""
import json, os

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
def env_prompt(e):
    s = lambda items: '\n'.join(f'- {i}' for i in items)
    return f"""ENVIRONMENT REFERENCE: {e['name']}

Create a cinematic environment reference painting of {e['name']}, for an illustrated history documentary set in Rome around AD 70. This is a FILM PRODUCTION LOCATION REFERENCE, not loose concept art, not an architectural visualisation, not advertising imagery. The place must feel physically real, inhabited, spatially coherent, and usable again and again as a continuity reference for many shots. It should feel like a place that existed before the camera arrived.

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
{PALETTE}
Here: dominant {e['dominant']}; secondary {e['secondary_col']}; accent {e['accent']}.

LIGHTING DESIGN
{LIGHT}
Primary source: {e['key']}
Secondary source: {e['fill']}

CAMERA AND COMPOSITION
{CAMERA} A wide or medium-wide master view: {e['view']} The major anchors are visible together, with enough open floor to understand how people move through the space. The image must later serve for wides, mediums, close-ups, reverse angles, entrances and exits. No extreme angle that hides the geography.

ATMOSPHERE
{e['atmosphere']} The atmosphere comes from physical conditions, not digital effects.

PAINTERLY REALISM LOCK
{FINISH} Physically believable, architecturally coherent, true to Roman Italy in the 1st century AD, lived-in and understated. No fantasy architecture, no floating objects, no warped structures.

CONTINUITY LOCK
This image is the stable reference for the architecture, the dimensions of the space, the major fixtures, the openings, the light sources, the materials and the positions of objects. Later images must be able to reproduce this exact place.

NEGATIVE LOCK
No text, letters, signage, inscriptions, logos or watermarks. No modern objects. No glass windows, no electric light. No marble-white Hollywood Rome, no excessive decoration, no oversaturation, no HDR look, no neon, no fisheye, no dramatic concept-art composition, no duplicated fixtures, no people in the foreground."""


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

# ---------------------------------------------------------------- write the files and the requests
os.makedirs(OUT, exist_ok=True)
req = {'chars': [], 'places': [], 'props': []}


def write(kind, ident, title, scenes, prompt, models, aspect):
    path = f'{OUT}/{kind}_{ident}.md'
    takes = '- (job ids, cost and verdicts are added as they land)\n'
    if os.path.exists(path):  # keep the takes recorded by hand
        old = open(path).read()
        if '\n## Takes\n\n' in old:
            takes = old.split('\n## Takes\n\n', 1)[1]
    with open(path, 'w') as f:
        f.write(f'# {title}\n\n')
        f.write(f'Round 1 {"casting image" if kind == "CHAR" else "reference"}. Appears in: {scenes}.\n\n')
        f.write('Models: ' + ', '.join(f'`{m}` ({", ".join(f"{k} {v}" for k, v in p.items())})' for m, p in models)
                + f', {aspect}. Written by `../../tools/refs.py`.\n\n')
        f.write('## Prompt\n\n```text\n' + prompt + '\n```\n\n## Takes\n\n' + takes)


i = 0
for ident, title, desc in CHARACTERS:
    p = char_prompt(desc)
    write('CHAR', ident, title, {'vespasian': '1.5, 6.1–7.5b', 'titus': '6.6a–7.5b', 'fuller': '1.2b–1.4a, 3.2–3.6b, 4.4b, 5.1–5.5, 8.6b, 9.3–9.5',
                                 'woman': '3.6a', 'customer': '2.3–2.5a, 8.1, 8.6a–b', 'citizen': '9.3–9.5'}[ident], p, MODELS, '3:4')
    for m, extra in MODELS:
        req['chars'].append({'index': i, 'params': {'model': m, 'prompt': p, 'aspect_ratio': '3:4', **extra}})
        i += 1
i = 20
for e in PLACES:
    p = env_prompt(e)
    write('ENV', e['id'], e['name'][0].upper() + e['name'][1:], e['scenes'], p, MODELS, '16:9')
    for m, extra in MODELS:
        req['places'].append({'index': i, 'params': {'model': m, 'prompt': p, 'aspect_ratio': '16:9', **extra}})
        i += 1
i = 40
for pr in PROPS:
    p = prop_prompt(pr)
    write('PROP', pr['id'], pr['name'][0].upper() + pr['name'][1:], pr['scenes'], p, MODELS[:1], '16:9')
    req['props'].append({'index': i, 'params': {'model': MODELS[0][0], 'prompt': p, 'aspect_ratio': '16:9', **MODELS[0][1]}})
    i += 1
json.dump(req, open(f'{OUT}/round1.json', 'w'), indent=1, ensure_ascii=False)
n = sum(len(v) for v in req.values())
print(f'{n} requests: ' + ', '.join(f'{k} {len(v)}' for k, v in req.items()) +
      f'; longest prompt {max(len(r["params"]["prompt"]) for v in req.values() for r in v)} characters')
