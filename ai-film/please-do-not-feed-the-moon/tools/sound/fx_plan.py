#!/usr/bin/env python3
"""Writes audio/fx_plan.json: every layer of the sound effects (not the score) of Please Do Not Feed
the Moon, on cut v3's event clock (audio/events.json).

    python3 tools/sound/fx_plan.py      # then tools/sound/fx_build.py renders it, fx_doc.py writes SOUND_FX.md

A layer is anchored to an event (`event`, `offset`; one-shots: the sound's own key moment, `hit`, is
put on the event) or a span between events (`span`, `offset`, `end_offset`). `make` names the
generator in fx_make.py and its parameters; times inside `make` curves are [event, offset, value].
`level_db` is the layer's peak in its stem, dBFS. `fade` is [in, out] seconds. `band` is [high-pass,
low-pass] Hz (null = none). `auto` is gain automation [[event, offset, dB], ...] (linear in dB between
points, held outside). `through` lists the silences (below) the layer plays through; every other
layer is pulled down inside a silence. `what` / `why` / `how` are the readable plan.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'audio', 'fx_plan.json')

LAYERS = []


def L(id, group, what, why, how, make, level, event=None, span=None, offset=0.0, end_offset=0.0, length=None,
      fade=(0.005, 0.05), band=None, auto=None, through=(), **kw):
    d = {'id': id, 'group': group}
    if event:
        d.update(event=event, offset=offset)
        if length:
            d['len'] = length
    else:
        d.update(span=list(span), offset=offset, end_offset=end_offset)
    d.update(make=make, level_db=level, fade=list(fade), band=band, auto=auto or [], through=list(through),
             what=what, why=why, how=how)
    d.update(kw)
    LAYERS.append(d)


# The sea's life as one curve set: tender (5.5 s swell) until the reflection slides; then it slows and
# starts to breathe with the moon (8-10 s cycles, inhale 40 %), its wash darkening as the moon nears.
SEA_PERIOD = [['shot01', 0, 5.5], ['reflection_slides', 0, 5.5], ['moon_descends', 0, 8.5], ['sea_heaves', 0, 10.0]]
SEA_BREATH = [['shot01', 0, 0.0], ['reflection_slides', 0, 0.0], ['moon_descends', 0, 0.6], ['sea_heaves', 0, 0.95]]
SEA_LP = [['shot01', 0, 6000], ['reflection_slides', 0, 5000], ['moon_descends', 0, 1800], ['sea_heaves', 0, 1100]]
SEA_SLOW = [['reflection_slides', 0, 0.0], ['moon_descends', 0, 0.7], ['sea_heaves', 0, 1.0]]

# ================================================================================== ATMOS
L('air_floor', 'atmos', 'the night air: a barely-there band of noise (60-900 Hz)',
  'so that no moment is digitally dead: the silences read as held breath, not as a dropout',
  'seeded noise, band-passed', {'gen': 'air'}, -64, span=('shot01', 'end'), fade=(0.5, 2.5),
  through=['vacuum', 'eye', 'vanish'])

L('sea_tender', 'atmos', 'the sea round the boat: wash on a slow swell, the far sea, drips and a bubble now and then',
  'the opening must be real and tender so that what follows can go wrong; then the same sea slows, darkens and '
  'starts breathing with the moon (its swell becomes an 8-10 s inhale-exhale), a rhythm no sea has',
  'earshot\'s new takes of public-domain sea recordings (waves on sand and on rocks, 30 s seamless loops) as the '
  'body, crossfaded into copies slowed to 0.8x as the moon comes, sculpted frame by frame (a moving low-pass and the '
  'moon\'s breathing as level, by STFT); a little shaped-noise wash on a seeded swell and Minnaert bubbles under it',
  {'gen': 'sea', 'period': SEA_PERIOD, 'breath': SEA_BREATH, 'wash_lp': SEA_LP, 'slow': SEA_SLOW,
   'swell_tag': 'open'},
  -19, span=('shot01', 'line_cut'), fade=(0.02, 0.004), band=[30, None],
  auto=[['sea_heaves', 0, 0], ['shot11', 0, -9], ['line_cut', 0, -13]])

L('hull_laps', 'atmos', 'water lapping the timber of the boat at each crest of the swell',
  'the boat is small and wooden: the hollow knock tells the ear how alone he is; as the sea breathes with the moon '
  'the laps thin out and stop',
  'a wash burst through the hull\'s modal resonances (92-611 Hz), on the same seeded swell as the sea',
  {'gen': 'hull', 'period': SEA_PERIOD, 'breath': SEA_BREATH, 'wash_lp': SEA_LP, 'swell_tag': 'open', 'size': 0.6},
  -21, span=('shot01', 'line_cut'), fade=(0.02, 0.004),
  auto=[['shot07', 0, 0], ['shot07', 0.01, -8], ['shot08', 0, -8], ['shot08', 0.01, 0]])

L('take_beat1', 'atmos', 'the beat 1 takes\' own sound, harmonic part removed (shots 1-8)',
  'it is in sync with the picture (the reel\'s ratchet, the cast splash, his gasp, the water on the hull) and adds '
  'a real grain under the made sea',
  'out/beat1/B1_t1_fix2.mp4 audio, harmonic/percussive separation as tools/fix2.py (keep the noisy part)',
  {'gen': 'take', 'part': 'beat1', 'src_from': 0.0}, -30, span=('shot01', 'shot09'), fade=(0.3, 1.5),
  band=[60, 7000])

L('wind', 'atmos', 'a soft wind over open water',
  'the night is alive at first; the wind dying when the reflection slides is the first wrong thing: the world goes '
  'still to listen',
  'earshot\'s new take of a public-domain wind recording (wind/open), looped with equal-power crossfades, '
  'softened 120-1800 Hz, gusting', {'gen': 'wind'}, -31, span=('shot01', 'reflection_slides'), end_offset=1.2,
  fade=(1.0, 2.2), band=[120, 1800])

L('sea_inhale', 'atmos', 'the sea drawn back like an inhale: water pulled up the swell, rising in pitch, held',
  'as the sea heaves toward the moon the water itself breathes in; the held hush at the knife is the whole ocean '
  'holding its breath with him',
  'band noise whose centre climbs 160 Hz -> 2.4 kHz, plus drip patter played backward (drops rising), '
  'envelope swelling to a held hush', {'gen': 'sea_inhale'}, -20, span=('sea_heaves', 'shot11'), end_offset=0.6,
  fade=(0.8, 0.5))

L('sea_relief', 'atmos', 'the calm sea again (shots 13-14): the same tender wash',
  'false relief: the ear is given back the opening\'s safe sea, so the shadow can take it away',
  'the sea generator (real waves on sand and rocks) with the opening\'s brightness, its own seed; fades in over '
  '1.5 s; drawn away at the shadow',
  {'gen': 'sea', 'period': [['relief', 0, 5.0]], 'wash_lp': [['relief', 0, 5000]], 'swell_tag': 'relief'},
  -21, span=('relief', 'shadow_whistle'), end_offset=1.4, fade=(1.5, 1.4))

L('hull_relief', 'atmos', 'water lapping the hull in the calm', 'the boat is there again, small and wooden',
  'hull slaps on the relief sea\'s swell', {'gen': 'hull', 'period': [['relief', 0, 5.0]], 'swell_tag': 'relief',
                                           'size': 0.55}, -24, span=('relief', 'shadow_whistle'), end_offset=0.8,
  fade=(1.0, 0.8))

L('take_b2a', 'atmos', 'the part A take\'s own sound, harmonic part removed (shot 13)',
  'in sync: him shifting on the thwart, the boat\'s wood', 'out/beat2/B2A_t1_fix2.mp4, HPSS residual',
  {'gen': 'take', 'part': 'b2a', 'src_from': 0.0}, -32, span=('relief', 'shot14'), fade=(1.0, 1.0),
  band=[80, 6000])

L('sea_hush', 'atmos', 'the sea after the shadow: far, low, muffled, almost gone',
  'the sea is drawn away as the shadow falls: the world empties around him before the tackle comes',
  'the sea generator, low-passed to 700 Hz, slowed, no small water', {'gen': 'sea', 'period': [['shadow_whistle', 0, 9.0]],
                                                                 'slow': [['shadow_whistle', 0, 1.0]],
                                                                 'wash_lp': [['shadow_whistle', 0, 700]],
                                                                 'density': 0.3, 'swell_tag': 'hush'},
  -33, span=('shadow_whistle', 'hook_splash'), fade=(1.6, 0.05), band=[25, 900])

L('churn', 'atmos', 'the sea in uproar after the splashes: chop, spray falling back, a short hard swell',
  'the ocean is wounded by what fell into it; he rows through it', 'the sea generator with a 3 s swell, chop and '
  'dense small water, on real waves breaking on rocks',
  {'gen': 'sea', 'period': [['hook_splash', 0, 3.0]], 'wash_lp': [['hook_splash', 0, 6000]],
   'density': 30.0, 'chop': 0.6, 'swell_tag': 'churn', 'beds': [['waves_rocks', 1.0], ['waves_pebbles', 0.5]]},
  -19, span=('hook_splash', 'seam_tears'), offset=0.4, end_offset=-1.6, fade=(0.8, 1.2),
  auto=[['float_lands', 1.0, 0], ['seam_tears', -2.2, -6]])

L('underwater', 'atmos', 'under the sea: the pressure of deep water, bubble streams off the rising hook, an iron groan',
  'the camera is under him: the boat is a small shape above and the thing rising is enormous',
  'earshot\'s new take of a public-domain underwater recording (underwater/deep) low-passed 1.8 kHz; synthesized '
  'bubbles; a slow stick-slip groan through low iron modes', {'gen': 'underwater'}, -17,
  span=('shot19', 'hook_surfaces'), fade=(0.25, 0.08))

L('haul_wind', 'atmos', 'air rushing past as the boat is hauled up', 'he is being lifted, fast, out of the world',
  'earshot\'s new take of a public-domain gale (wind/gale) looped, 200 Hz-3.2 kHz, rising',
  {'gen': 'wind', 'src': 'wind_gale', 'lp_hz': 3200.0, 'hp_hz': 200.0, 'gust': 0.6},
  -20, span=('haul', 'vanish'), fade=(0.6, 0.004), auto=[['haul', 0, -10], ['vanish', 0, 0]])

L('sea_empty', 'atmos', 'the empty ocean: the opening\'s sea again, note for note, without the boat',
  'the scariest thing is that nothing happened: the same tender sea from the first seconds returns exactly, minus '
  'the hollow knock of the hull, because there is no hull any more. The ear knows the sound and feels the absence.',
  'the first 8 s of sea_tender (before anything went wrong) played again; the hull laps are a separate layer and '
  'are not', {'gen': 'reuse', 'layer': 'sea_tender', 'src_from': 0.0}, -20, span=('empty_ocean', 'end'),
  fade=(0.004, 0.05), auto=[['title', 0, 0], ['title', 2.6, -60]])

# =================================================================================== MOON
L('moon_pressure', 'moon', 'the moon\'s presence: a sub pressure (about 28-36 Hz) with harmonics at 60-180 Hz, '
  'breathing', 'felt before it is heard: it starts under the sliding reflection, swells as the moon comes down and is '
  'cut dead by the knife. The harmonics are what a laptop or phone can still play, so the pressure reads there.',
  'additive sub with soft-saturated inharmonic partials (1, 2.03, 3.07, 4.13, 5.3, 6.55 x), each slowly detuned; '
  'a 34/90 Hz noise rumble; earshot\'s new take of a public-domain thunder roll lowered an octave and granulated '
  'into a texture; amplitude follows the moon\'s 8-10 s breathing', {'gen': 'pressure',
                                            'f0': [['reflection_slides', 0, 27.0], ['moon_descends', 0, 29.0],
                                                   ['sea_heaves', 0, 33.0], ['line_cut', 0, 37.0]]},
  -6, span=('reflection_slides', 'line_cut'), fade=(3.0, 0.004),
  auto=[['reflection_slides', 0, -24], ['line_rises', 0, -18], ['moon_descends', 0, -7], ['sea_heaves', 0, -3],
        ['line_cut', 0, 0]])

L('moon_call_1', 'moon', 'the moon\'s voice: a vast animal call, lowered two octaves, slowed fourfold',
  'something alive and enormous calls as it comes down; it is felt as a moving pressure more than heard, which is '
  'worse than any roar', 'earshot\'s new take of a public-domain cow call (cow/moo), the call itself (0.8-2.75 s) '
  'lowered 24 semitones like tape, low-passed 420 Hz; a sub follows its envelope; 7 s synthetic space',
  {'gen': 'moon_call', 'src': 'cow', 'semis': -24.0, 'start': 0.8, 'length': 1.95, 'lp_hz': 380.0}, -9,
  event='moon_descends', offset=1.4, length=12.0, fade=(0.05, 0.004))

L('moon_call_2', 'moon', 'the second call, as the sea heaves', 'it is nearer; the sea rises to it',
  'earshot\'s elephant call (elephant/trumpet) lowered 26 semitones, low-passed, in the vast space',
  {'gen': 'moon_call', 'src': 'elephant', 'semis': -26.0, 'lp_hz': 460.0, 'rt60': 8.0}, -8,
  event='sea_heaves', offset=0.6, length=9.0, fade=(0.05, 0.004))

L('moon_withdraw', 'moon', 'the moon withdrawing: its pressure swells once and slides down and away, an exhale',
  'the relief is false: the thing does not leave, it breathes out', 'sub sliding 33 -> 17 Hz with a falling band of '
  'air', {'gen': 'withdraw'}, -9, span=('moon_recedes', 'relief'), end_offset=3.6, fade=(0.4, 0.8))

L('moon_call_far', 'moon', 'a faint call very far away during the calm', 'it is still out there; the calm is '
  'listened to', 'earshot\'s wolf howl (wolf/howl) lowered 22 semitones, low-passed 300 Hz, in a long space',
  {'gen': 'moon_call', 'src': 'wolf', 'semis': -22.0, 'lp_hz': 300.0, 'rt60': 9.0, 'sub': 0.4, 'length': 2.6},
  -24, event='shadow_whistle', offset=-3.6, length=10.0, fade=(0.05, 1.5))

L('whistle', 'moon', 'the shadow\'s whistle: a falling glissando that never lands, passing over from left to right',
  'a Shepard-Risset fall is an auditory impossibility: it keeps dropping and never arrives, so the body braces for '
  'an impact that does not come; its spectral centre slides down as the thing passes over',
  'eight sine partials an octave apart, falling 0.24 octave/s under a moving bell-shaped envelope (2.6 kHz -> '
  '0.7 kHz), each wrapped in breath; panned left to right; loudest as the shadow covers his face; 2.8 s space',
  {'gen': 'whistle', 'peak_at': 'shadow_full'}, -11, span=('shadow_whistle', 'look_up'), offset=-1.8,
  end_offset=1.5, fade=(0.3, 0.6))

L('moon_pressure_2', 'moon', 'the pressure returns as the tackle comes down', 'the second encounter: it was never '
  'gone', 'the pressure generator, 26 -> 33 Hz, rising', {'gen': 'pressure', 'f0': [['rope_drop', 0, 26.0],
                                                                                    ['seam_tears', -1.6, 33.0]]},
  -7, span=('rope_drop', 'seam_tears'), offset=-0.4, end_offset=-1.6, fade=(1.2, 0.05),
  auto=[['rope_drop', 0, -16], ['hook_splash', 0, -8], ['seam_tears', -1.6, -2]])

L('world_inhale', 'moon', 'the world\'s long held inhale before the eye: sea and air drawn in, rising, then cut',
  'everything is sucked toward the seam; the cut to near-silence at the eye is the loudest moment of the film',
  'the sea-inhale texture, a rising band of air (300 Hz -> 2.2 kHz), the pressure lifting 27 -> 36 Hz; hard stop',
  {'gen': 'inhale'}, -6, span=('seam_tears', 'eye_fixes'), offset=-1.6, end_offset=-0.12, fade=(0.3, 0.004))

L('moon_under', 'moon', 'the pressure under the water as the hook rises', 'the eye is open now and the sea is its',
  'the pressure generator at 24 Hz', {'gen': 'pressure', 'f0': [['eye_fixes', 0, 24.0], ['hook_catch', 0, 27.0]],
                                      'breath_depth': 0.2},
  -10, span=('eye_fixes', 'hook_catch'), offset=1.2, fade=(1.4, 0.05))

L('haul_pressure', 'moon', 'the haul: the pressure at full strength, rising in pitch as the line is wound in',
  'the moon is reeling him in', 'sub 26 -> 38 Hz with strong harmonics and rumble; hard stop at the vanishing',
  {'gen': 'haul_pressure'}, -7, span=('hook_catch', 'vanish'), fade=(0.08, 0.004))

L('moon_call_haul', 'moon', 'the moon\'s voice under the haul: a vast throat', 'it is close now and it is pleased',
  'earshot\'s bear growl (bear/growl) lowered 14 semitones, low-passed 500 Hz, in the vast space',
  {'gen': 'moon_call', 'src': 'bear', 'semis': -14.0, 'lp_hz': 520.0, 'rt60': 6.0, 'start': 1.5, 'length': 2.6},
  -11, event='haul', offset=0.2, length=8.0, fade=(0.05, 0.004))

# ===================================================================================== FX
L('bucket', 'fx', 'the float lifted out of the bait bucket: water running off it into the pail, the tin knocks',
  'small, domestic, true: the first close sound places us in his boat', 'drip patter and bubbles decaying, a slosh, '
  'a tin modal knock', {'gen': 'bucket'}, -21, event='shot02', offset=0.35, length=1.4, fade=(0.002, 0.3))

L('glove', 'fx', 'his gloved hand on the float', 'texture of the man', 'earshot\'s leather grab (leather/grab)',
  {'gen': 'clip', 'src': [['leather', 0.0, 1.0, 0.0, 0.0]]}, -27, event='shot02', offset=1.0, length=0.5)

L('cast', 'fx', 'the cast: the rod tip cuts the air, the line pays off the spool', 'the craft of an old fisherman',
  'a band of noise sweeping up 0.9 -> 3.8 kHz (the swish), then a slowing flutter of line off the spool',
  {'gen': 'cast', 'swish_at': 0.2}, -16, event='shot03', offset=0.35, length=1.35, fade=(0.002, 0.15))

L('cast_splash', 'fx', 'one small splash as the float lands in the reflection', 'the one splash of the opening: '
  'clean and small, so the later ones are measured against it', 'earshot\'s new take of a public-domain plunge '
  '(splash/plunge), a synthesized plop and small splash', {'gen': 'small_splash'}, -13, event='cast_splash',
  length=1.2, fade=(0.001, 0.2))

L('bite', 'fx', 'the float twitches (a tiny plip), then is pulled under (a low gulp, bubbles)',
  'the bite is quiet; something took it from below', 'Minnaert bubbles (185 Hz gulp, 0.9-1.2 kHz plip) and a small '
  'synthesized splash', {'gen': 'bite', 'twitch_at': 0.2}, -14, event='bite', length=1.475, fade=(0.002, 0.2))

L('struggle_rod', 'fx', 'the rod under load as he fights the fish', 'effort and strain', 'stick-slip creak through '
  'higher (rod) modes', {'gen': 'creak', 'low': 1.8, 'rate': [20, 55], 'q': 35}, -24, span=('shot05', 'shot06'),
  fade=(0.2, 0.2))

L('struggle_drag', 'fx', 'the reel\'s drag giving line in short bursts', 'the fish is strong',
  'earshot\'s new take of a public-domain bicycle freewheel (the same pawl-on-teeth buzz) sped up 1.3x, in '
  'bursts, over a synthesized fast ratchet', {'gen': 'drag', 'bursts': [[0.35, 0.45],
                                                                                              [1.3, 0.3],
                                                                                              [1.9, 0.5]]},
  -22, span=('shot05', 'shot06'), fade=(0.01, 0.05))

L('crank_1', 'fx', 'cranking the reel', 'in sync with the crank strokes', 'earshot\'s new take of a public-domain '
  'ratchet (ratchet/wrench), the length of the stroke, over a click train at 22 a second and the gear\'s whirr', {'gen': 'crank', 'rate': 22.0}, -17, event='crank_1', length=0.42, fade=(0.002, 0.03))
L('crank_2', 'fx', 'cranking the reel, second stroke', 'in sync', 'the real ratchet and a click train',
  {'gen': 'crank', 'rate': 24.0}, -17, event='crank_2', length=0.3, fade=(0.002, 0.03))

L('reel_lock', 'fx', 'the reel locks: the pawl slams home, the rod takes the load', 'a hard full stop: the fish '
  'will not come', 'the last hard clicks of earshot\'s real ratchet (the pawl slamming home), a dull thunk of the '
  'reel body, a short creak of the rod',
  {'gen': 'reel_lock'}, -12, event='reel_lock', length=0.8, fade=(0.001, 0.15))

L('float_lift', 'fx', 'the float drawn up through the surface: a sucking gulp, water running off',
  'the float is going up, not down', 'a falling Minnaert gulp and patter', {'gen': 'float_lift'}, -19,
  event='line_rises', length=0.7, fade=(0.002, 0.2))

L('drips_up', 'fx', 'drips falling off the float as it rises, played backward: they seem to fall upward',
  'a tiny physical impossibility, felt before it is understood', 'drip patter thinning, reversed',
  {'gen': 'drips_up'}, -22, event='float_clears', length=3.6, fade=(0.3, 0.3))

L('line_song', 'fx', 'the line singing as it tightens: a bowed steel wire climbing in pitch',
  'a sound with no source big enough: the line drawn to the moon sings like a bowed wire, rising with the tension '
  'until it is unbearable, and the knife ends it', 'stiff-string harmonic series (18 partials, inharmonic) on a '
  'stick-slip bow, three strands a few cents apart (they beat and grind), f0 stepping 420 -> 760 Hz in '
  'quarter-tones; rosin noise; earshot\'s new take of a public-domain bowed-gong swell, granulated an octave up '
  'along the span (real bowed metal); rod creaks at the bends',
  {'gen': 'line_song', 'f0': [['line_rises', 0, 420.0], ['moon_descends', 0, 470.0], ['sea_heaves', 0, 560.0],
                              ['knife_out', 0, 680.0], ['line_cut', 0, 760.0]],
   'creaks': [['rod_bends', 0.5, 1.2], ['shot10', 0.4, 1.0], ['sea_heaves', 0.2, 1.5]]},
  -15, span=('line_rises', 'line_cut'), fade=(1.5, 0.004), band=[250, None],
  auto=[['line_rises', 0, -20], ['moon_descends', 0, -10], ['sea_heaves', 0, -5], ['line_cut', 0, 0]])

L('rod_groan', 'fx', 'the rod and the boat\'s timber groaning under the moon\'s pull', 'wood under impossible load '
  'groans like a body', 'slow stick-slip creak through low timber modes (140-990 Hz)',
  {'gen': 'creak', 'low': 1.3, 'rate': [8, 26], 'q': 30, 'attack': 0.4}, -19, span=('moon_descends', 'line_cut'),
  fade=(1.0, 0.004), auto=[['moon_descends', 0, -8], ['line_cut', 0, 0]])

L('drag_shriek', 'fx', 'the drag shrieking as line is torn off the spool', 'the moon is taking the line by force',
  'earshot\'s freewheel sped up 1.8x over fast ratchet bursts (300-700 a second)',
  {'gen': 'drag', 'bursts': [[0.1, 0.8], [1.15, 1.2]], 'rate': [300, 700], 'speed': 1.8},
  -14, span=('shot11', 'knife_out'), end_offset=0.1, fade=(0.01, 0.05))

L('knife_out', 'fx', 'the knife drawn from its sheath', 'the decision', 'earshot\'s leather grab, a faint blade '
  'ring (3.1-9.8 kHz modes), a short air swish', {'gen': 'knife'}, -15, event='knife_out', length=0.7,
  fade=(0.002, 0.1))

L('line_snap', 'fx', 'the line cut: a hard steel snap, the line\'s last ring, its free end whipping away up',
  'the snap is the trigger of the vacuum: the loudest small sound so far, then nothing',
  'earshot\'s new takes of public-domain snaps (a spring clip, a dry twig) high-passed to the crack, ringing wire '
  'modes (2.8-10.9 kHz), a little of earshot\'s rope whoosh high-passed and panned up and away',
  {'gen': 'snap'}, -3, event='line_cut', length=1.2, fade=(0.0005, 0.3), through=['vacuum'])

L('boat_calm', 'fx', 'the boat\'s wood creaking gently in the calm', 'the boat at rest; small life',
  'slow stick-slip through low timber modes', {'gen': 'creak', 'low': 1.0, 'rate': [5, 12], 'q': 30,
                                               'attack': 0.4}, -31, span=('relief', 'shot14'), offset=1.0,
  fade=(0.6, 0.8))

L('rope_whoosh', 'fx', 'air displaced by the tackle falling from the sky: a deep swelling whoosh, rope hissing',
  'something the size of a house is falling toward him', 'band noise bending down 900 -> 45 Hz, earshot\'s long '
  'whoosh lowered an octave, a falling sub, rope fibres in stick-slip', {'gen': 'big_whoosh', 'peak_frac': 0.88},
  -7, span=('rope_drop', 'hook_splash'), fade=(0.4, 0.02))

L('hook_splash', 'fx', 'the hook strikes the sea: a colossal, deep, heavy splash',
  'its size is the horror: a splash slowed and lowered until it is the sound of a building falling into water',
  'earshot\'s new takes of public-domain big splashes (splash/big, seeds 0 and 1) lowered 12 and 19 semitones, a '
  'plunge lowered 14, a synthesized splash at size 3.5, a short 40 Hz thud with low noise, water falling back for '
  'seconds', {'gen': 'colossal_splash'}, -1.5,
  event='hook_splash', length=5.0, fade=(0.001, 0.8))

L('float_impact', 'fx', 'the iron float lands: a hollow boom and a second huge splash',
  'a vast hollow body hitting water knocks under it', 'a short inharmonic low body (51-457 Hz) struck with low '
  'noise, a synthesized splash, earshot\'s big splashes lowered 6 and 9 semitones', {'gen': 'float_impact'}, -2.5, event='float_lands',
  length=3.5, fade=(0.001, 0.6))

L('hull_waves', 'fx', 'the landing\'s wave reaches the boat: heavy slaps on the hull, the boat groans',
  'the wave makes it physical for him', 'three large hull slaps and a creak', {'gen': 'hull_waves'}, -8,
  event='float_lands', offset=1.1, length=2.6, fade=(0.002, 0.3))

L('grab_oar', 'fx', 'he grabs the oar: wood knocks the gunwale, the oarlock clunks', 'flight',
  'earshot\'s wood hit (hit/wood) and a modal oarlock knock', {'gen': 'oar_grab'}, -15, event='grab_oar',
  length=0.5, fade=(0.001, 0.1))
for k in (1, 2, 3):
    L(f'oar_{k}', 'fx', 'an oar blade digging and pulling through the water', 'he rows for his life',
      'a small splash, a band of water noise, bubbles', {'gen': 'oar_stroke'}, -15, event=f'oar_{k}', length=0.7,
      fade=(0.001, 0.15))

L('seam_tear', 'fx', 'the seam tearing open: wet organic tearing with the crust cracking like river ice',
  'a lid of rock and flesh splitting; the ice "pew" of long cracks is a real sound of frozen rivers, and it is '
  'uncanny because it is pitched and falls', 'earshot\'s new takes of public-domain tearing and wet sounds (an '
  'envelope tear, two velcro rips, a paper rip, a foot in a puddle) lowered 3-7 semitones; rough band noise; '
  'earshot\'s two ice cracks lowered 4-5 semitones and five falling dispersive chirps 6 kHz -> 300 Hz',
  {'gen': 'tear'}, -4, span=('seam_tears', 'eye_fixes'), offset=-0.05, end_offset=-0.12, fade=(0.02, 0.004))

L('strands_snap', 'fx', 'wet strands across the opening snapping, one after another', 'the eye is held shut by '
  'something organic, and it breaks', 'four pieces of earshot\'s velcro rips, a zip tie pulled and a twig snap, '
  'lowered 3-5 semitones, each with a wet low tail, panned',
  {'gen': 'strands'}, -7, event='strands_snap', length=0.5, fade=(0.0005, 0.1))

L('eye_thump', 'fx', 'the eye fixes on him: one deep, close thump, and almost nothing around it',
  'not a sting: one physical beat, like a single enormous heartbeat inside the chest, then silence; the ear '
  'leans in and the eye is looking at it', 'a 52 Hz sine dropping in pitch with a 0.32 s decay, earshot\'s heart '
  'beat (its loudest beat) lowered 3 semitones, a wet low smack (earshot\'s mud step lowered 9), a muffled low '
  'body and a 44 Hz pressure that swells in 45 ms and sinks (no fast pitch drop, so not a drum); dry and centred', {'gen': 'thump'}, -1.5,
  event='eye_fixes', length=1.6, fade=(0.0005, 0.4), through=['eye'])

L('hook_surface', 'fx', 'the hook bursts up out of the water beside the bow', 'it comes from below, under him',
  'a large synthesized splash and dense falling water', {'gen': 'surface_burst'}, -6, event='hook_surfaces',
  length=1.5, fade=(0.002, 0.3))

L('hook_catch', 'fx', 'the hook bites the bow: iron crunching into wood, an iron clank, the whole boat jolted',
  'iron through timber is a sound the body understands: it is his boat breaking', 'earshot\'s new takes of '
  'public-domain sounds: a wooden crate smashed (lowered 4 semitones), an iron pot clanging (lowered 7), the crack '
  'of a falling tree; a 48 Hz knock',
  {'gen': 'catch'}, -1.5, event='hook_catch', length=1.5, fade=(0.001, 0.3))

L('timber_scream', 'fx', 'the boat\'s timber screaming under the haul', 'wood under impossible load, a groan '
  'climbing to a squeal; the only scream in the film is the wood\'s', 'earshot\'s new takes of a public-domain '
  'door creak and rope-swing creak laid end over end, rising from 8 to 1 semitones down; stick-slip creaks climbing '
  '25 -> 285 a second through bow and plank modes; cracks from earshot\'s falling tree', {'gen': 'timber_scream'}, -6,
  span=('hook_catch', 'vanish'), offset=0.1, fade=(0.15, 0.004))

L('pour', 'fx', 'water pouring off the hull as it is hauled up', 'the boat leaves the sea', 'earshot\'s new takes of public-domain running water '
  '(a shower, a hose) and falling drops, thinning', {'gen': 'pour'}, -15, span=('haul', 'vanish'), fade=(0.1, 0.004))

L('big_reel', 'fx', 'the reel\'s click again, huge and slow: the moon winding him in',
  'the opening\'s smallest sound returns at the size of the thing that is fishing; we hear what he heard, from '
  'the other end of the line', 'one click of earshot\'s real ratchet lowered 19 semitones (slowed 3x), on a '
  'timber body (58-187 Hz) with a 44 Hz thud, in a 5 s space', {'gen': 'big_reel', 'times': [0.25, 1.15, 2.0]}, -6, span=('haul', 'vanish'),
  fade=(0.002, 0.004))

L('lid_close', 'fx', 'the lids meeting over him: a vast, soft, wet slap', 'then nothing at all',
  'earshot\'s mud step lowered an octave with a 36 Hz body', {'gen': 'lid_close'}, -7, event='vanish', length=1.0,
  fade=(0.05, 0.004))

L('title_click', 'fx', 'over the title, one distant, huge, slow click of a reel', 'it is still fishing',
  'the big reel click alone in a 7 s space, far', {'gen': 'big_reel', 'times': [0.0], 'space': 7.0, 'wet': 0.9,
                                                   'lp_hz': 2500.0}, -20, event='title', offset=1.25, length=6.0,
  fade=(0.001, 1.5))

# =================================================================================== BODY
L('breath_tired', 'body', 'a tired, slow exhale as we see his face', 'an old man alone at night; a person',
  'formant-shaped noise breath, unvoiced', {'gen': 'breaths', 'seq': [[0.0, 'ex', 1.4, 1.0, 0.2]]}, -25,
  event='shot02', offset=1.45, length=1.6)

L('breath_cast', 'body', 'a breath in and out with the cast', 'effort', 'formant-noise breaths',
  {'gen': 'breaths', 'seq': [[0.0, 'in', 0.35, 0.6, 0.2], [0.4, 'ex', 0.5, 1.0, 0.35]]}, -24, event='shot03',
  offset=0.05, length=1.0)

L('gasp_bite', 'body', 'a small gasp as the fish takes', 'he did not expect a bite', 'earshot\'s gasp (gasp/breath)',
  {'gen': 'clip', 'src': [['gasp0', 0.0, 1.0, 0.0, 0.0]]}, -18, event='face_bite', offset=-0.1, length=0.9)

L('breath_struggle', 'body', 'effort breaths as he fights the rod', 'work, not fear yet', 'formant-noise breaths, '
  'rough', {'gen': 'breath_run', 'rate': [['shot05', 0, 0.9], ['reel_lock', 0, 1.1]],
            'rough': [['shot05', 0, 0.5]]}, -21, span=('shot05', 'shot07'), fade=(0.1, 0.4))

L('breath_fear', 'body', 'his breathing as the moon comes down: shallow, fast, ragged',
  'we breathe with him; the rate climbs with the pressure', 'formant-noise breaths whose rate rises 0.5 -> 1.8 a '
  'second and roughness 0.3 -> 0.8', {'gen': 'breath_run', 'rate': [['moon_descends', 0, 0.5], ['sea_heaves', 0, 1.1],
                                                                  ['knife_out', 0, 1.8]],
                                     'rough': [['moon_descends', 0, 0.3], ['knife_out', 0, 0.8]]},
  -23, span=('moon_descends', 'knife_out'), offset=0.6, end_offset=-0.4, fade=(0.8, 0.05))

L('pant_fear', 'body', 'real panting under the made breath as the sea heaves', 'the body\'s panic, unmistakable',
  'earshot\'s new take of public-domain panting (breath/pant, seed 1)',
  {'gen': 'clip', 'src': [['pant1', 0.0, 1.0, 0.0, 0.0]]}, -20, span=('sea_heaves', 'knife_out'), end_offset=-0.4,
  fade=(1.5, 0.05))

L('breath_hold_knife', 'body', 'a sharp breath in before the knife, then held', 'he decides; we hold with him',
  'one short inhale', {'gen': 'breaths', 'seq': [[0.0, 'in', 0.32, 1.0, 0.5]]}, -17, event='knife_out',
  offset=-0.38, length=0.5)

L('breath_after', 'body', 'after the snap, his breath close and ragged in the vacuum',
  'the vacuum is filled only by him: the most intimate sound in the film', 'earshot\'s new take of public-domain '
  'panting (breath/pant, the take earshot ranked first for heavy frightened breathing, z 6.5), close and dry',
  {'gen': 'clip', 'src': [['pant2', 0.0, 1.0, 0.0, 0.0]]}, -13, event='line_cut', offset=0.45, length=6.3,
  fade=(0.05, 1.6), through=['vacuum'])

L('breath_slowing', 'body', 'his breathing slowing into the calm', 'he thinks it is over',
  'formant-noise breaths slowing 0.7 -> 0.3 a second, softening',
  {'gen': 'breath_run', 'rate': [['relief', -0.6, 0.7], ['relief', 4.0, 0.3]],
   'rough': [['relief', -0.6, 0.6], ['relief', 4.0, 0.2]]},
  -26, span=('relief', 'relief'), offset=-0.6, end_offset=4.6, fade=(0.8, 1.2), through=['vacuum'])

L('gasp_snap', 'body', 'his gasp at the snap, thrown back', 'shock', 'earshot\'s new take of a public-domain gasp '
  '(gasp/breath, seed 2: ranked first among gasps)', {'gen': 'clip', 'src': [['gasp2', 0.0, 1.0, 0.0, 0.0]]}, -12,
  event='thrown_back', offset=-0.08, length=1.1, through=['vacuum'])

L('breath_shadow', 'body', 'a breath caught as the shadow falls, then held', 'he does not dare breathe',
  'one inhale, then nothing', {'gen': 'breaths', 'seq': [[0.0, 'in', 0.55, 1.0, 0.35]]}, -20,
  event='shadow_whistle', offset=0.25, length=0.7)

L('breath_look_up', 'body', 'the breath catching as he looks up', 'he sees it', 'earshot\'s gasp (gasp/breath, seed 3)',
  {'gen': 'clip', 'src': [['gasp3', 0.0, 1.0, 0.0, 0.0]]}, -16, event='look_up', offset=-0.05, length=0.9)

L('heart', 'body', 'his heartbeat, felt more than heard, from the shadow to the seam',
  'the audience\'s own pulse is pulled along: 58 bpm in the calm, 130 by the seam; it stops dead when the seam '
  'tears', 'earshot\'s new take of a public-domain heartbeat (one lub-dub) placed at each beat, each a little '
  'different, over a faint 46 Hz thud',
  {'gen': 'heart', 'bpm': [['shadow_whistle', 0, 58], ['look_up', 0, 78], ['hook_splash', 0, 104],
                           ['seam_tears', 0, 132]]}, -9, span=('shadow_whistle', 'seam_tears'), offset=0.5,
  fade=(1.5, 0.004), auto=[['shadow_whistle', 0.5, -10], ['look_up', 0, -4], ['seam_tears', 0, 0]])

L('breath_row', 'body', 'rapid breathing with the effort of rowing', 'flight', 'formant-noise breaths, fast, rough',
  {'gen': 'breath_run', 'rate': [['grab_oar', 0, 2.0], ['seam_tears', -1.6, 2.6]],
   'rough': [['grab_oar', 0, 0.7]], 'src': [['pant1', 0.0, 1.4, 2.0, 0.0]]}, -16, span=('grab_oar', 'seam_tears'), end_offset=-1.6, fade=(0.1, 0.3))

L('breath_haul', 'body', 'his terrified gasps as the boat is lifted', 'no scream: breath that cannot find air',
  'earshot\'s gasps and fast ragged synthesized breaths, cut dead at the vanishing',
  {'gen': 'breath_run', 'rate': [['hook_catch', 0, 2.6], ['vanish', 0, 3.2]], 'rough': [['hook_catch', 0, 1.0]],
   'src': [['pant2', 0.0, 1.6, 1.0, 0.0]]}, -14, span=('hook_catch', 'vanish'), offset=0.2, fade=(0.05, 0.004))

L('gasp_haul', 'body', 'gasps in the haul', 'terror', 'earshot\'s gasps (gasp/breath)',
  {'gen': 'clip', 'src': [['gasp2', 0.0, 1.0, 0.0, 0.0], ['gasp3', 1.25, 0.9, 0.0, 0.0]]}, -13, event='haul',
  offset=0.1, length=2.4, fade=(0.002, 0.004))

# ================================================================================ SILENCES
SILENCES = [
    {'id': 'vacuum', 'span': ['line_cut', 'relief'], 'offset': 0.06, 'end_offset': 0.0, 'depth_db': -42,
     'ramp': [0.004, 0.05],
     'what': 'the vacuum after the line is cut: the sea, the moon, the wind are gone; only the snap\'s tail, his '
             'breath and the air floor remain'},
    {'id': 'eye', 'span': ['eye_fixes', 'eye_fixes'], 'offset': -0.12, 'end_offset': 1.6, 'depth_db': -45,
     'ramp': [0.004, 0.9],
     'what': 'the eye: the world\'s inhale is cut dead, one thump, near-silence for 1.6 s'},
    {'id': 'vanish', 'span': ['vanish', 'empty_ocean'], 'offset': 0.14, 'end_offset': 0.0, 'depth_db': -120,
     'ramp': [0.004, 0.004],
     'what': 'the lids meet: everything stops, true silence until the empty ocean'},
]


def main():
    ids = [l['id'] for l in LAYERS]
    assert len(ids) == len(set(ids)), 'duplicate layer ids'
    for l in LAYERS:
        if l['make'].get('src') is None:
            l['make'].pop('src', None)
    doc = {'film': 'Please Do Not Feed the Moon', 'clock': 'v3 (audio/events.json)',
           'written_by': 'tools/sound/fx_plan.py',
           'groups': {'atmos': 'sea, wind, the room of the night', 'fx': 'hard effects',
                      'moon': 'the moon\'s presence, voice, pressure', 'body': 'his breath, heart, effort'},
           'conventions': __doc__.split('\n\n')[1],
           'silences': SILENCES, 'layers': LAYERS}
    with open(OUT, 'w') as fh:
        json.dump(doc, fh, indent=1)
    print(f'{OUT}: {len(LAYERS)} layers, {len(SILENCES)} silences')


if __name__ == '__main__':
    main()
