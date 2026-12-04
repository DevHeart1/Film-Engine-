#!/usr/bin/env python3
"""Write design/screenplay.txt and design/SEQUENCES.md from one shot list, which follows
Obasi Peace's storyboard (design/storyboard.pdf) shot for shot.

It checks that the narrator's lines are the locked script (design/script.md), word for word
and in order, and times every shot at 140 words a minute. Once the narration is recorded,
the times come from the take instead.

    python3 tools/plan.py            (run from the production folder)
"""
import os, re, sys, textwrap

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WPM = 140
END_SCREEN = 20  # seconds

E = []        # the screenplay, in order: (kind, value)
SCENES = []   # the shot list, scene by scene


def scene(n, title, camera, sound, note=None):
    SCENES.append(dict(n=n, title=title, camera=camera, sound=sound, note=note, shots=[]))


def shot(sid, name, picture, text=None):
    s = dict(id=sid, name=name, picture=picture, text=text)
    SCENES[-1]['shots'].append(s)
    E.append(('shot', s))


def slug(t): E.append(('slug', t))
def act(t): E.append(('action', t))
def vo(t): E.append(('vo', t))
def trans(t): E.append(('trans', t))


# ======================================================================= SCENE 1
scene(1, 'The hook',
      'A smooth modern-to-ancient match cut, a dramatic push-in on the urine container, then an atmospheric move into Rome.',
      'Modern shop ambience; a sudden musical sting on the reveal; then ancient marketplace ambience.')

slug('INT. DRY CLEANER - DAY (PRESENT)')
shot('1.1', 'Modern dry cleaner',
     'MODERN. Close-up of freshly pressed clothes hanging neatly on a rail, cool shop light. A hand reaches in and takes one garment.')
act('Cool, clean light. Freshly pressed shirts and jackets hang in a neat row under thin plastic. The hum of a shop: a till drawer, a radio somewhere in the back.')
act('A HAND reaches in and lifts one garment from the rail.')
vo('You drop your favorite clothes off at the dry cleaner, pay your bill, and expect them back spotless and smelling fresh.')
shot('1.2a', 'The reveal',
     'MODERN. The camera moves in on the garment until it fills the frame.')
act('We drift in towards the garment. Its pale folds fill the frame...')
vo('Now imagine discovering that one of their secret cleaning ingredients is')
trans('MATCH CUT TO:')
slug('INT. FULLONICA - DAY (ROME, 1ST CENTURY AD)')
shot('1.2b', '',
     'Match cut, same shape in the same place in frame: a clay jar of urine, held in both hands by THE FULLER. The palette turns from cool to warm.')
act('...and the same pale shape, in the same place, becomes a clay jar, held in two strong hands. Warm light. Dust in the air.')
act('THE FULLER (30s), a working-class laundry worker in a faded ochre tunic, holds the jar against his chest.')
vo('human urine.')
shot('1.3', "Somebody's pee",
     'Dramatic close-up of the jar: cloudy amber liquid, a crusted rim. The fuller looks down into it, matter-of-fact. Musical sting.')
act("A sudden MUSICAL STING. Close on the jar: cloudy amber liquid, a crust of residue at the rim. The fuller glances down into it, matter-of-fact, the way a baker looks at flour.")
vo("Yes. Somebody's pee.")
shot('1.4a', 'The Roman economy',
     'Pull back: the jar is in a busy fullonica. Workers at the tubs, garments hanging, light through the open front. Marketplace ambience rises.')
act('We pull back. The fuller turns and walks into a busy workshop: workers bent over stone tubs, wet cloth hanging from lines, light pouring in from the street. The SOUNDS OF A ROMAN MARKET rise outside.')
vo('Before you write that off as an internet myth, it actually happened in ancient Rome. Urine was collected and used to clean clothes, and eventually the Roman state found a way to tax it.')
shot('1.4b', '',
     'At the counter on the street front: customers hand in bundles of clothes and pay; coins on the counter.')
act('At the counter on the street front, CUSTOMERS hand in bundles of dirty clothes. Coins are counted out on the wood.')
vo('Even urine was pulling its weight in the Roman economy.')

slug('INT. IMPERIAL CHAMBER - NIGHT')
shot('1.5', 'The emperor',
     'Brief and mysterious: VESPASIAN seated in an imperial chamber, half in shadow, lamplight. We do not see him clearly yet.')
act('Lamplight in a dark, painted room. A heavy figure sits in a high-backed chair, half in shadow: the edge of a purple-bordered toga, a broad, lined profile. He turns his head slowly. We do not see his face.')
act('This is VESPASIAN. We will meet him properly later.')
vo('And wait until you hear what the emperor behind that tax said to his own son when he complained about it.')
trans('CUT TO:')

# ======================================================================= SCENE 2
scene(2, 'The Romans had a clothing problem',
      'Wide establishing shots, tracking through the crowd, then close-up fabric details.',
      'Market chatter, footsteps, carts, animals and distant conversations.')

slug('EXT. ROME - AERIAL - MORNING')
shot('2.1', 'Rewind',
     'Aerial establishing view of Rome: tiled roofs, temples, smoke from cooking fires, morning haze. The camera descends towards a busy street.')
act('Rome from above, in morning haze: a sea of terracotta roofs, temples on the hills, thin smoke from a thousand cooking fires. We descend towards one busy street.')
vo('Rewind nearly two thousand years.')

slug('EXT. ROMAN STREET - DAY')
shot('2.2', 'Packed streets',
     'Tracking through the crowd at street level: merchants selling from shopfronts, a file of soldiers walking through the dust, citizens pushing past.')
act('Street level, in the crush. MERCHANTS call out from open shopfronts. A file of SOLDIERS tramps through the dust. CITIZENS shoulder past carts and a braying mule. We track through it all.')
vo('Rome was packed. Merchants crowded the streets, soldiers marched through the dust,')
shot('2.3', 'Status and clothing',
     'THE CUSTOMER, a wealthy man in a bright white toga with an attendant, passes ordinary citizens in plain, patched tunics. Heads turn.')
act('Through the crowd comes THE CUSTOMER (40s), a well-to-do Roman in a bright white wool toga, an ATTENDANT at his side. Ordinary citizens in plain, patched tunics step aside and look.')
vo("and everyone dressed to be seen. Your clothes weren't just fabric—they announced your wealth, your status, and your place in society.")
shot('2.4', 'The clothing problem',
     "Close-up of a dirty wool garment: the hem of the customer's toga, grey with street dust, a dark grease stain. This is the garment we follow to Scene 8.")
act("Close on the hem of his toga as it brushes the street: grey with dust, flecked with mud, and a dark grease stain the size of a palm. The camera moves slowly along the heavy wool.")
vo('Keeping them clean was a completely different story.')
vo('There were no washing machines, no modern detergents. Pulling stubborn grease and street grime out of heavy wool took serious physical labour.')

slug('EXT. FULLONICA - STREET FRONT - DAY')
shot('2.5a', 'Enter the fullones',
     'The fullonica from the street: cloth hanging at the front, clay jars by the door. The attendant hands the bundled toga over the counter.')
act('A workshop open to the street: cloth hanging across the front, clay jars by the door, the smell of wet wool. The attendant hands the bundled toga across the counter.')
vo("Where there's a problem, there's a business.")
vo("Enter the fullones—the professional laundry workers of ancient Rome. Their workshops, called fullonicae, were basically the ancient world's dry cleaners.")

slug('INT. FULLONICA - DAY')
shot('2.5b', '',
     'Inside: workers sort dirty garments into baskets and prepare the washing tubs.')
act('Inside, WORKERS sort dirty garments into baskets by colour and cloth, and fill the stone tubs from jars. The toga goes into a basket.')
vo('Except their cleaning process was about to get deeply uncomfortable.')

# ======================================================================= SCENE 3
scene(3, 'The washing process',
      "Low-angle shots of feet in the tubs, close-ups of water splashing, and a slow reveal of Pompeii's archaeological remains.",
      'Water splashing, footsteps, liquid pouring, workshop ambience and a brief comedic musical accent.',
      "Humour: give Martial's insult a subtle visual payoff. Avoid turning the scene into a cartoon.")

slug('INT. FULLONICA - TREADING ROOM - DAY')
shot('3.1', 'Inside the workshop',
     'Wide: a row of waist-high stone tubs in stalls with low side walls, a worker in each, piles of garments, light falling from an opening above.')
act('A long room. A row of waist-high stone tubs stands in stalls with low walls between them, a WORKER in each. Piles of garments wait in baskets. Light falls in from an opening in the roof and catches the steam.')
vo('Inside a fullonica, workers placed piles of dirty garments into washing tubs filled with water and cleaning agents.')
shot('3.2', 'The process',
     'The fuller steps into a tub filled with garments and murky liquid, bracing his hands on the low side walls.')
act('The fuller steps up and into a tub of garments and murky liquid, and braces his hands on the low walls either side.')
vo("They didn't just scrub the clothes by hand. They climbed right into the tubs and used their feet.")
shot('3.3', 'Stomping',
     "Low angle, close: bare feet pressing and trampling the white toga under the water. Splashes.")
act("Low and close: bare feet press down, lift, press down, trampling the white toga under the cloudy water. Splash. Squelch. Splash.")
vo("Hour after hour, they stomped, pressed, and trampled other people's filthy laundry to loosen the dirt and grease.")

slug('EXT. POMPEII - THE RUINS OF A FULLONICA - DAY (PRESENT)')
shot('3.4', 'Archaeological evidence',
     'PHOTO: the surviving treading tubs at Pompeii today, a slow move across them. Then a dissolve, from the same angle, into the illustrated reconstruction: the stalls rebuilt and in use.')
act('A real photograph: the small treading tubs of a Pompeii fullonica, still in place, open to the sky. We move slowly across the worn stone.')
act('The photograph dissolves, from the same angle, into the same stalls two thousand years ago: walls rebuilt, workers treading.')
vo("We don't have to guess about this. In the ruins of Pompeii, archaeologists have found the workshops themselves, with rows of small treading tubs still in place.")

slug('INT. FULLONICA - TREADING ROOM - DAY')
shot('3.5', 'The urine reveal',
     'A worker tips an aged clay jar and pours cloudy amber urine into a tub.')
act('A WORKER tips a clay jar over a tub. Cloudy amber liquid glugs out and spreads through the water. LIQUID POURING.')
vo('And some of the cleaning mixtures included urine that had been collected and left to stand.')

slug('EXT. STREET OUTSIDE THE FULLONICA - DAY')
shot('3.6a', "Martial's joke",
     'THE ROMAN WOMAN walks past the workshop door and reacts with disgust, covering her nose. Restrained, not a cartoon.')
act('A respectable ROMAN WOMAN in a long stola walks past the workshop door. Two steps on, the smell reaches her. She lifts the edge of her palla over her nose and walks a little faster.')
vo("The Roman poet Martial once insulted a woman by saying she smelled worse than a stingy fuller's old pot.")
shot('3.6b', '',
     'Cut to the fuller and his unpleasant-looking pot, side by side in the doorway, unbothered. A brief comedic musical accent.')
act('CUT TO the fuller in the doorway, his old clay pot beside him, crusted and chipped. He hasn\'t noticed a thing. A brief COMIC ACCENT in the music.')
vo('The smell must have been something else!')

# ======================================================================= SCENE 4
scene(4, 'Why urine?',
      'Macro transitions, controlled scientific visualisations and smooth transitions between chemical processes.',
      'Subtle liquid and bubbling textures under the narration; keep the sound design restrained.',
      'Accuracy: the scientific visuals illustrate the real process, not a magical chemical reaction.')

slug('INSERT - THE CLAY POT')
shot('4.1', 'Urea',
     'Push into the pot: close on the urine in the clay container, then a transition into a scientific illustration of urea, in the same painterly palette.')
act('We push in over the rim of the pot, close on the still, cloudy surface. The liquid dissolves into a clean scientific illustration of a urea molecule, drawn in the same warm palette.')
vo('And yet, there was actual chemistry behind the madness.')
vo('Fresh urine contains a compound called urea.')
shot('4.2', 'Bacterial action',
     'Stylised microscopic view: bacteria breaking the urea molecules apart.')
act('Stylised and microscopic: BACTERIA drift among the urea molecules and break them apart. SOFT BUBBLING.')
vo('Leave it sitting long enough, and bacteria break that urea down')
shot('4.3', 'Ammonia',
     'The fragments become ammonia, rising through the liquid.')
act('The fragments become ammonia and rise through the liquid.')
vo('into ammonia.')
shot('4.4a', 'Grease removal',
     'Simplified cross-section of wool fibres coated in grease and dirt; the ammonia loosens it and it lifts away.')
act('A simplified cross-section of wool fibres, coated in grease and dirt. The ammonia works in, and the grease loosens and lifts away from the fibres.')
vo('Ammonia is useful for breaking down grease and oily dirt that plain water struggles to remove.')

slug('INT. FULLONICA - TREADING ROOM - DAY')
shot('4.4b', '',
     'Pull back out of the tub: the fuller lifts a dripping cloth and checks it, satisfied.')
act('We pull back out of the water. The fuller lifts a dripping length of cloth, holds it to the light and nods, satisfied.')
vo("The Romans didn't have modern chemistry textbooks explaining the reaction, but they understood the results.")
shot('4.5', 'Other cleaning agents',
     "A worker adds alkaline material and pale fuller's earth to the mixture.")
act("A worker tips alkaline powder from a bowl into a tub, then a scoop of pale grey FULLER'S EARTH, and stirs it in with his foot.")
vo("Urine wasn't working alone, either. Workers also used alkaline substances and a special absorbent clay called fuller's earth to help remove grease and impurities.")
shot('4.6', 'The practical result',
     "The dirty garment being cleaned: the grease stain on the customer's toga fades as it is worked in the tub. The movement carries into the next question.")
act("In the tub, the customer's toga is worked over and over, and the dark stain on its hem fades.")
vo('It sounds disgusting today, but it was a practical cleaning technique using the materials available to them.')

# ======================================================================= SCENE 5
scene(5, "Rome's strangest supply chain",
      "Track a collection container from the street to the laundry workshop. A match cut between the collection jar and the workshop's washing tub.",
      'Street ambience, footsteps, ceramic containers clinking and workshop sounds.',
      'Exact narration (the author\'s note): "Fullers set up collection jars across the city and gathered from the public latrines, turning everyday waste into a steady supply chain."')

shot('5.1', 'The question',
     'The fuller stands beside an almost empty collection jar, peering in, concerned.')
act('By the door, the fuller tips a collection jar towards him and peers in. Almost empty. He frowns.')
vo('Which brings up an obvious logistical problem.')
vo('Where on earth do you get enough human urine to supply businesses across a city?')

slug('EXT. ROMAN STREET - DAY')
shot('5.2', 'Collection jars',
     'Clay collection jars set along an ancient street, at corners and doorways, passers-by going about their day.')
act('A narrow street of shops and doorways. Along it, at corners and by doors, stand the same plain clay jars. Passers-by go about their day around them.')
vo('You ask the public.')
vo('Fullers set up collection jars across the city')

slug('INT. PUBLIC LATRINE - DAY')
shot('5.3', 'Public latrines',
     "Inside an empty public latrine: a long communal stone bench, water running in the channel below, light from high windows. The fullers' jars stand by the doorway. Nothing graphic, nobody using it.")
act("A public latrine, empty: a long communal stone bench along three walls, water running in the channel beneath it, light from high windows. By the doorway stand the fullers' clay jars.")
vo('and gathered from the public latrines,')

slug('EXT. ROMAN STREET - DAY')
shot('5.4', 'The supply chain',
     'The fuller lifts a full jar and carries it through the street towards the workshop; the camera tracks with him.')
act('The fuller hoists a full jar onto his shoulder and carries it through the crowd. We track with him, all the way to his workshop door.')
vo('turning everyday waste into a steady supply chain.')

slug('INT. FULLONICA - DAY')
shot('5.5', 'Commercial operation',
     "Several workers pass jars hand to hand into the workshop. One is tipped into a tub: match cut from the jar's mouth to the tub.")
act("Inside, WORKERS pass jars hand to hand down a line. CERAMIC CLINKS. The last one tips, and the round mouth of the jar...")
trans('MATCH CUT TO:')
act('...becomes the round water of a washing tub.')
vo('Something people normally discarded had become a useful commercial resource.')

slug('EXT. ROME - ROOFTOPS - DAY')
shot('5.6', 'The emperor transition',
     'The camera rises from the busy workshop over the rooftops towards a distant imperial building on the hill.')
act('We rise up out of the busy workshop, over its roof and the roofs beyond, towards the imperial buildings on the Palatine Hill, far off in the haze.')
vo("And in business, there's one universal rule: the moment something starts making money, somebody at the top notices.")
vo('In Rome, that somebody was the emperor.')

# ======================================================================= SCENE 6
scene(6, 'The emperor who taxed urine',
      'A dramatic low-angle introduction of Vespasian, wider battlefield compositions, then intimate palace shots.',
      'Military drums during the civil-war sequence, followed by quieter palace ambience.',
      "Historical detail: Vespasian took power in AD 69, after a brutal civil war that had left Rome's treasury badly depleted.")

slug('INT. IMPERIAL CHAMBER - DAY')
shot('6.1', 'Meet Vespasian',
     'Low angle, a dramatic introduction: Vespasian seated in his chamber, now fully lit. The figure from 1.5.')
act('Low angle. Daylight now. VESPASIAN (60) sits in his chair: a broad, deeply lined face, short grey hair, a purple-bordered toga, the look of a man who has counted every coin he owns.')
vo('Meet Emperor Vespasian.')

slug('EXT. BATTLEFIELD - DAY (AD 69)')
shot('6.2', 'Civil war',
     'A cinematic battlefield: Roman soldiers in ranks, military standards against a smoky sky. No graphic violence.')
act('MILITARY DRUMS. Ranks of Roman SOLDIERS under their standards, dust and smoke drifting across a darkened sky. No blood.')
vo('He took power in AD 69, after a brutal civil war')

slug('INT. TREASURY - DAY')
shot('6.3', 'Depleted treasury',
     'A treasury chamber: officials examine a few coins and stacks of accounts. Open, near-empty chests.')
act('A strongroom of open, near-empty chests. OFFICIALS bend over a table: a few coins, stacks of wax tablets, worried faces.')
vo("that had left Rome's treasury badly depleted.")

slug('INT. IMPERIAL CHAMBER - DAY')
shot('6.4', 'Finding revenue',
     'Vespasian studies financial records, advisers standing nearby. One points to a line.')
act('The drums give way to a quiet palace. Vespasian studies a wax tablet of accounts. ADVISERS stand by. One leans in and points to a line.')
vo('And he became famous for finding money wherever he could.')
vo('According to the Roman historian Suetonius, that included a tax on urine itself.')
shot('6.5a', 'The urine tax',
     'An official presents the tax revenue: he carries an iron-bound box of coins in and sets it down before the imperial administration. The coin in 7.2 comes from this box.')
act('An OFFICIAL carries in an iron-bound box and sets it down on the table before Vespasian and his advisers.')
vo("Exactly how it was collected isn't recorded. Historians generally believe the tax concerned urine gathered from public latrines and the commercial trades that used it, such as the fullers.")
shot('6.5b', '',
     'The lid comes up: silver coins. Vespasian is quietly pleased; the advisers exchange a glance.')
act('He lifts the lid: silver coins. Vespasian looks quietly pleased. The advisers exchange a glance.')
vo('A literal pee tax. Even the imperial treasury wanted a cut!')
shot('6.6a', 'Titus objects',
     'TITUS enters and approaches his father, displeased.')
act('TITUS (30), his son, enters: round-faced, fastidious, in a fine toga. He looks at the box, and his mouth tightens.')
vo('His son, Titus, was not impressed.')
shot('6.6b', '',
     'Titus speaks to his father, a hand towards the box: restrained, aristocratic disapproval.')
act('He speaks low and sharp to his father, one hand towards the box, as if it might be catching.')
vo('According to Suetonius, Titus criticised his father for coming up with a tax on something as unpleasant as urine.')
shot('6.6c', '',
     'Close on Titus, embarrassed, glancing at the advisers.')
act('Close on Titus. He glances at the advisers, and they look anywhere but at him.')
vo("You can almost imagine the embarrassment. You're the prince of Rome, and your father's latest revenue idea involves the public toilets.")

# ======================================================================= SCENE 7
scene(7, 'The coin moment',
      'A slow push-in on the coin, alternating close-ups of father and son, then a dramatic held moment for the famous statement.',
      'Music drops almost completely during the exchange. A subtle musical accent follows the punchline.')

shot('7.1', 'The confrontation',
     'Titus faces his father across the chamber. Vespasian, unbothered, considers him.')
act('Father and son face each other across the table. Vespasian leans back and considers his son, unbothered.')
vo('But Vespasian had a response that would become famous.')
shot('7.2', 'The coin',
     'Vespasian reaches into the revenue box and takes a silver coin.')
act('THE MUSIC FALLS AWAY. Vespasian reaches into the box and picks out a single silver coin.')
vo('According to Suetonius, Vespasian took some money from the first payment of the tax,')
shot('7.3', 'The smell test',
     "He holds the coin close to Titus's nose. Titus examines it, sniffs, and shakes his head.")
act("He holds it up under Titus's nose. Titus hesitates, sniffs, frowns, and shakes his head.")
vo("held it up to Titus's nose and asked whether its smell offended him.")
vo('Titus said no.')
shot('7.4', 'The punchline',
     'Close-up of Vespasian delivering the response. Held.')
act('Close on Vespasian. A long beat.')
vo('Vespasian replied:')
vo('"Yet it comes from urine."')
shot('7.5a', "Money doesn't smell",
     'The coin fills the frame, slow push-in. Transition to the words.', 'PECUNIA NON OLET')
act('A soft MUSICAL ACCENT. The coin fills the frame and we push in slowly on it.')
act('SUPER: "PECUNIA NON OLET"')
vo('That single exchange gave rise to the famous expression Pecunia non olet—"Money doesn\'t smell."')
vo("In other words, money doesn't lose its value simply because of where it comes from.")
shot('7.5b', '',
     'Back in the chamber: Vespasian drops the coin back into the box. Titus has no answer.')
act('Vespasian drops the coin back into the box. Clink. Titus opens his mouth, finds nothing to say, and closes it.')
vo('Imagine going down in history for taxing urine and then delivering one of the sharpest business lessons of the ancient world.')

slug('EXT. PARIS STREET - DAY (19TH CENTURY)')
shot('7.6a', 'The legacy',
     'A historical transition, centuries later: a Paris street with a cast-iron public urinal.', 'vespasiennes')
act('Centuries later. A Paris street of the 1800s: gas lamps, cobbles, and a round cast-iron public urinal on the corner.')
act('SUPER: "vespasiennes"')
vo("And here's another interesting detail: centuries later, public urinals in France and Italy would carry names derived from Vespasian's name—vespasiennes and vespasiani.")

slug('EXT. ITALIAN STREET - DAY (20TH CENTURY)')
shot('7.6b', '',
     'An Italian street with its public urinal.', 'vespasiani')
act('An Italian street, and its own public urinal.')
act('SUPER: "vespasiani"')
vo('Not exactly the legacy most emperors would hope to leave behind!')

# ======================================================================= SCENE 8
scene(8, 'Did the clothes actually smell?',
      'Follow one garment throughout the cleaning process, with transitions that make the process feel continuous.',
      'Running water, fabric movement, brushes, fire crackling and gentle workshop ambience.',
      'Visual accuracy: sulphur bleaching is a specific process for white fabrics, not something used on every garment.')

slug('INT. FULLONICA - STREET FRONT - DAY')
shot('8.1', 'The question',
     'The customer receives his toga back and cautiously brings it towards his nose.')
act('At the counter, the customer takes back his folded white toga. He hesitates, then lifts it, slowly, cautiously, towards his nose.')
vo("Wait—there's one burning question left.")
vo('After washing clothes in mixtures that included urine, did Romans walk around smelling like public toilets?')

slug('INT. FULLONICA - DAY')
shot('8.2', 'Rinsing',
     'Back through the process: the toga is lifted from the treading tub and rinsed by workers in clean, running water.')
act('Back in the workshop, earlier. The toga is lifted out of the treading tub and carried to a basin of clean running water, where two workers rinse it through. RUNNING WATER.')
vo("Thankfully, the cleaning process didn't end in the washing tub.")
vo('Workers rinsed the garments with clean water to remove the cleaning mixture and loosened dirt.')
shot('8.3', 'Finishing',
     'Close-up: workers brush the damp wool, raising the nap.')
act('Close: a stiff brush draws across the damp wool, raising its nap. BRUSH STROKES.')
vo('Then came brushing,')
shot('8.4', 'Drying',
     'The toga hangs to dry with other garments in the workshop.')
act('The toga hangs to dry among other garments, light glowing through the cloth.')
vo('drying and other finishing processes.')
shot('8.5', 'Sulphur bleaching',
     'White wool stretched over a domed wicker frame above a pot of burning sulphur; pale fumes rise through it.')
act('In a corner, the white toga is stretched over a domed wicker frame. Beneath it, sulphur burns in a pot, and pale fumes rise through the wool. FIRE CRACKLING.')
vo('For white fabrics, the cloth could be stretched over a wicker frame above burning sulphur, letting the fumes bleach the wool.')

slug('INT. FULLONICA - STREET FRONT - DAY')
shot('8.6a', 'Finished garment',
     'Back to 8.1: the toga, bright and folded, is presented to its owner. He smells it, and smiles.')
act('Back at the counter. The customer breathes in. Clean wool. He smiles.')
vo('By the time the garments were ready to return to their owners, they had gone through quite a journey.')
shot('8.6b', '',
     'Coins on the counter; behind, the fuller steps back into his tub.')
act('Coins go down on the counter. Behind, the fuller steps back into his tub and gets on with it.')
vo('The customer got their cleaned clothes, the shop owner got paid, and the fullones got back to work.')
vo('Business as usual.')

# ======================================================================= SCENE 9
scene(9, 'The final twist',
      'A composed final shot that complements the original Version 3 ending. No new ending and no extra narration.',
      'Let the final question land. End cleanly, without an unnecessary visual gag after the narration.',
      'Important: preserve the original Version 3 ending and its exact narration.')

slug('EXT. FULLONICA - SUNSET')
shot('9.1', 'The bigger picture',
     'Wide shot of the fullonica at sunset: workers busy, customers collecting their clothes, jars by the door.')
act('The workshop at sunset, seen from across the street: workers busy at the tubs, cloth on the lines, customers collecting their bundles, jars by the door. Long golden light.')
vo('They took something people normally discarded, found a practical use for it, and turned it into part of an established commercial industry.')
shot('9.2', 'The business',
     'Close: cleaned garments handed over, payment given.')
act('Close: a clean bundle passes over the counter; coins pass back.')
vo('And the Roman state even found a way to tax it.')

slug('EXT. ROMAN STREET - A DOORWAY - SUNSET')
shot('9.3', 'The final visual',
     "A citizen opens his door to find the fuller there, holding out a jar of the laundry solution.")
act('A quiet street at sunset. A door opens. THE CITIZEN, an ordinary Roman with a stained tunic over one arm, finds the fuller on his step, holding out a clay jar.')
vo('So be honest:')
vo('If an ancient Roman knocked on your door today holding a bottle of their special laundry solution,')
shot('9.4', 'The question',
     'The citizen looks at the jar, then at the stained tunic over his arm. Visibly uncertain.')
act('The citizen looks at the jar. Then at the stain on his tunic. Then at the jar again.')
vo('would you be curious enough to test it on a stain?')
shot('9.5', 'Closing frame',
     'Hold the composed frame: the citizen, the jar, the stain, the sunset street. Held as the last line ends, and under the end screen.')
act('Hold on the three of them: the citizen, the fuller, the jar. Nobody moves.')
vo('Or would you suddenly decide your laundry can wait another week?')
act('We hold on the frame as the music resolves, under the end screen.')

# ======================================================================= build both files
# Times: each shot starts at the first narrator word after it.
words = 0
for kind, val in E:
    if kind == 'vo':
        words += len(val.split())
    elif kind == 'shot':
        val['word'] = words
total = words
shots = [s for sc in SCENES for s in sc['shots']]
for i, s in enumerate(shots):
    s['end'] = shots[i + 1]['word'] if i + 1 < len(shots) else total
    s['t'], s['dur'] = s['word'] / WPM * 60, (s['end'] - s['word']) / WPM * 60
# The cue: the opening words of the first speech after the shot.
for i, (kind, val) in enumerate(E):
    if kind == 'shot':
        nxt = next(v for k, v in E[i + 1:] if k == 'vo')
        w = nxt.split()
        val['cue'] = '"' + ' '.join(w[:7]) + ('…' if len(w) > 7 else '') + '"'


def mmss(t):
    t = int(t)
    return f'{t // 60}:{t % 60:02d}'


# ----------------------------------------------------------------------- screenplay
INDENT_CUE, INDENT_DIA, INDENT_TRANS = 20, 10, 40
out = ['WHY ANCIENT ROMANS WASHED', 'THEIR CLOTHES IN HUMAN URINE', '', 'A narrated history video', '',
       'Written by', '', 'Obasi Peace', '', 'Revised draft, 4th December 2026,', 'following her storyboard',
       '', '', 'FADE IN:', '']
prev = None
for kind, val in E:
    if kind == 'shot':
        continue
    if kind in ('slug', 'action'):
        out += [val, '']
    elif kind == 'trans':
        out += [' ' * INDENT_TRANS + val, '']
    elif kind == 'vo':
        cue = 'NARRATOR (V.O.)'
        if prev == 'vo':  # the same speech, carried on: no new cue
            out.pop()
        else:
            out.append(' ' * INDENT_CUE + cue)
        out += [' ' * INDENT_DIA + l for l in textwrap.wrap(val, 40)]
        out.append('')
    prev = kind
out += [' ' * INDENT_TRANS + 'FADE OUT.', '', ' ' * INDENT_TRANS + 'THE END', '']
open(f'{ROOT}/design/screenplay.txt', 'w').write('\n'.join(out))

# ----------------------------------------------------------------------- shot list
narr = round(total / WPM * 60)  # the totals are rounded; shot times are not
md = [
    '# Why Ancient Romans Washed Their Clothes in Human Urine: sequences',
    '',
    f"Nine scenes and {len(shots)} shots, following Obasi Peace's storyboard (`storyboard.pdf`) shot for shot. "
    f'About {mmss(narr)} of narration at {WPM} wpm, then a {END_SCREEN} s end screen: {mmss(narr + END_SCREEN)} in all.',
    '',
    '- **Shot numbers are hers:** 3.4 is Scene 3, shot 4, and the shot names are her titles. Where one of her shots holds two different pictures, its set-ups are lettered (1.2a, 1.2b).',
    '- **Times** are at 140 wpm and move once the narration is recorded: then every shot is anchored to its first word.',
    "- **Long shots:** every shot is animated in code from painted stills (`look.md`, Motion), so a move lasts as long as the line needs. A long shot gets a second key pose or a cut on the action to keep it alive.",
    "- **Look:** every image prompt starts with the STYLE block in `look.md` (the modern shots use MODERN). Characters, places and props come from the reference sheets listed there.",
    '- **PHOTO** marks the one real photograph (3.4). **Text** is the only writing on screen, as in her storyboard.',
    '- This file and `screenplay.txt` are written by `../tools/plan.py`, which also checks the narration against `script.md` word for word.',
    '',
]
for sc in SCENES:
    first = sc['shots'][0]['word'] / WPM * 60
    nxt = SCENES.index(sc) + 1
    last = SCENES[nxt]['shots'][0]['word'] / WPM * 60 if nxt < len(SCENES) else narr
    md += [f"## Scene {sc['n']} — {sc['title'][0].upper() + sc['title'][1:]} ({mmss(first)}–{mmss(last)})", '']
    md += [f"**Camera:** {sc['camera']} **Sound:** {sc['sound']}", '']
    if sc['note']:
        md += [f"> {sc['note']}", '']
    md += ['| # | Shot | Starts on | At | Picture |', '|---|---|---|---|---|']
    for s in sc['shots']:
        pic = s['picture'] + (f" **Text:** *{s['text']}*" if s['text'] else '')
        md.append(f"| {s['id']} | {s['name']} | {s['cue']} | {mmss(s['t'])} ({round(s['dur'])} s) | {pic} |")
    if sc['n'] == 9:
        md.append(f"| — | End screen | after the last line | {mmss(narr)} ({END_SCREEN} s) | "
                  'Hold the closing frame (9.5), slightly darkened, under the subscribe button and two video slots. Nothing new happens. |')
    md.append('')

md += [
    '## The threads',
    '',
    'Her storyboard asks for the episode to play as one connected story. Three things carry through it:',
    '',
    "- **The urine's journey** (her thread): the fuller's jar 1.2b–1.3 → the jar poured into a tub 3.5 → the clay pot 3.6b–4.1 → the near-empty jar 5.1 → the street jars 5.2 and the latrine 5.3 → carried to the workshop 5.4 → into the tub 5.5 → up to the palace 5.6 → the tax revenue 6.5 → the coin 7.2–7.5. The jar is the same design every time (`look.md`).",
    "- **One garment** (her rule for Scene 8; following it from Scene 2 is my addition): the customer's white wool toga, dirty at 2.3–2.4, handed in at 2.5a, trodden at 3.3, cleaned at 4.6, then 8.1–8.6. It is white, so the sulphur frame at 8.5 is right for it.",
    '- **The coin:** it arrives in the revenue box at 6.5a, and Vespasian takes it out at 7.2.',
    '',
    '## Priority shots',
    '',
    'Hers: the ones most likely to make viewers remember the episode. Draw and animate these first, and test the models on them.',
    '',
    '- the opening reveal: 1.2a–1.3;',
    "- Pompeii's surviving tubs: 3.4;",
    '- the collection system: 5.2–5.5;',
    "- Vespasian's coin moment: 7.2–7.5a;",
    '- the final shot: 9.3–9.5.',
    '',
]
open(f'{ROOT}/design/SEQUENCES.md', 'w').write('\n'.join(md))

# ----------------------------------------------------------------------- check against the locked script
script = open(f'{ROOT}/design/script.md').read()
paras = [p.strip() for p in script.split('\n\n')]
narr_paras = [p for p in paras if p and not p.startswith('#') and not p.startswith('_') and p != 'END.']
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
want = norm(' '.join(narr_paras))
got = norm(' '.join(v for k, v in E if k == 'vo'))
if want != got:
    for i, (a, b) in enumerate(zip(want.split(), got.split())):
        if a != b:
            print('FIRST DIFFERENCE at word', i, ':', ' '.join(want.split()[max(0, i - 8):i + 8]),
                  '||', ' '.join(got.split()[max(0, i - 8):i + 8]))
            break
    sys.exit('narration does NOT match the locked script')
print(f'narration matches the locked script word for word ({total} words, {mmss(narr)}); '
      f'{len(shots)} shots; screenplay {len(out)} lines')
for s in shots:
    if s['dur'] > 12:
        print(f"  long: {s['id']} {s['dur']:.0f} s")
