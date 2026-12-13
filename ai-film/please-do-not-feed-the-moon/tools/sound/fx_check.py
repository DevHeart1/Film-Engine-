#!/usr/bin/env python3
"""Listens to the sound effects with earshot (its CLAP and AST models, offline): run it with the
earshot venv's python, under the heavy lock, with 2 threads.

    EARSHOT_THREADS=2 flock /tmp/pdnftm-heavy.lock /root/leonxlnx/earshot/.venv/bin/python tools/sound/fx_check.py [parts]

parts (default all): match describe timeline sheet measure realness critique
Results: audio/gen/fx/check/*.json and *.png; a summary is printed.
"""
import json
import os
import sys

from earshot import api

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEN = os.path.join(ROOT, 'audio', 'gen', 'fx', 'v3')
OUT = os.path.join(ROOT, 'audio', 'gen', 'fx', 'check')
SND = os.path.join(ROOT, 'out', 'sound')
PREVIEW = os.path.join(SND, 'fx_preview_v3.mp4')
VIDEO = os.path.join(ROOT, 'out', 'edit', 'PDNFTM_cut_v3.mp4')
EV = json.load(open(os.path.join(ROOT, 'audio', 'events.json')))['events']

# key sounds: (layer, query, realistic confusions, [second phrasing])
MATCH = [
    ('sea_tender', 'gentle sea waves lapping against a small wooden boat at night',
     ['rain on a roof', 'static noise', 'wind in trees', 'a waterfall'], 'calm ocean water moving'),
    ('hull_laps', 'water slapping against the hull of a wooden boat',
     ['footsteps on wood', 'a door knock', 'a drum'], 'small waves hitting a boat'),
    ('cast_splash', 'a small object splashing into water', ['a stone hitting the ground', 'a cork popping',
                                                             'a drip'], 'a fishing float landing in water'),
    ('reel_lock', 'a fishing reel ratchet clicking and locking', ['a gun being cocked', 'a door latch',
                                                                    'a typewriter'], 'a metal mechanism clicking'),
    ('line_song', 'a bowed metal wire singing', ['a violin', 'a person screaming', 'audio feedback',
                                                 'a kettle whistling'], 'a high taut string vibrating'),
    ('moon_pressure', 'a deep low rumble', ['an engine idling', 'traffic', 'wind', 'music'],
     'a very low droning pressure'),
    ('moon_call_1', 'a huge deep animal groan', ['a ship horn', 'an engine', 'thunder', 'a tuba'],
     'a giant creature calling from far away'),
    ('line_snap', 'a taut fishing line snapping', ['a gunshot', 'a whip crack', 'glass breaking', 'a door slam'],
     'a wire breaking under tension'),
    ('breath_after', 'a person breathing heavily and raggedly', ['wind', 'a vacuum cleaner', 'sea waves',
                                                                'a dog panting'], 'heavy frightened breathing'),
    ('whistle', 'an eerie descending whistle', ['a police siren', 'a bird singing', 'a kettle', 'a person screaming'],
     'a falling tone that keeps falling'),
    ('rope_whoosh', 'a deep whoosh of something huge falling through the air', ['wind', 'a jet plane', 'rain',
                                                                                'an engine'],
     'a heavy object rushing past'),
    ('hook_splash', 'a huge heavy splash of something enormous falling into deep water',
     ['an explosion', 'thunder', 'a car crash', 'a small splash'], 'a massive splash'),
    ('float_impact', 'a large hollow object landing in water with a splash', ['a bell', 'an explosion',
                                                                             'a door slam'],
     'a heavy metal buoy hitting the sea'),
    ('seam_tear', 'wet flesh tearing and ice cracking', ['paper tearing', 'fire crackling', 'footsteps in snow',
                                                         'a zipper'], 'something wet ripping open'),
    ('strands_snap', 'wet elastic strands snapping', ['a rubber band', 'a whip', 'a gunshot'],
     'wet tendons breaking'),
    ('eye_thump', 'a single deep heartbeat thump', ['a door knock', 'a kick drum', 'an explosion', 'a gunshot'],
     'one low heavy thud'),
    ('heart', 'a heartbeat', ['a drum', 'footsteps', 'a knock on a door'], 'a pulse beating'),
    ('underwater', 'being underwater with bubbles', ['rain', 'a shower', 'wind'], 'deep water rushing'),
    ('hook_catch', 'a heavy iron hook crunching into a wooden boat', ['a car crash', 'a gunshot', 'a door slam',
                                                                       'breaking glass'],
     'metal smashing into wood'),
    ('timber_scream', 'wood creaking and groaning under great strain', ['a door creak', 'a person screaming',
                                                                         'a violin', 'an animal'],
     'a wooden ship groaning'),
    ('big_reel', 'a slow huge mechanical ratchet click', ['a gunshot', 'a door slam', 'a drum'],
     'a giant clock ticking'),
    ('pour', 'water pouring and splashing', ['rain', 'applause', 'fire crackling'], 'water running off a boat'),
    ('sea_empty', 'gentle sea waves at night', ['rain', 'static noise', 'wind'], 'calm ocean water'),
]

# segments of the four stems to describe (stem, from, to, note)
SEGMENTS = [
    ('atmos', 0.0, 8.0, 'the tender sea'),
    ('atmos', 26.2, 35.0, 'the sea breathing with the moon'),
    ('atmos', 69.2, 74.1, 'the empty ocean'),
    ('fx', 14.0, 16.0, 'crank and reel lock'),
    ('fx', 26.2, 37.6, 'the line singing'),
    ('fx', 37.6, 39.0, 'the snap'),
    ('fx', 50.4, 54.4, 'the rope drop'),
    ('fx', 54.4, 58.0, 'the colossal splash and float'),
    ('fx', 61.2, 62.3, 'the seam tearing'),
    ('fx', 62.3, 63.9, 'the eye'),
    ('fx', 65.6, 68.8, 'the haul'),
    ('moon', 20.0, 37.6, 'the moon\'s presence'),
    ('moon', 44.9, 51.2, 'the whistle'),
    ('moon', 59.6, 62.2, 'the world\'s inhale'),
    ('moon', 65.6, 68.8, 'the haul pressure'),
    ('body', 37.6, 44.0, 'his breath after the cut'),
    ('body', 47.3, 61.2, 'the heart'),
]

HITS = ['cast_splash', 'bite', 'crank_1', 'crank_2', 'reel_lock', 'line_rises', 'knife_out', 'line_cut',
        'hook_splash', 'float_lands', 'grab_oar', 'oar_1', 'oar_2', 'oar_3', 'strands_snap', 'eye_fixes',
        'hook_surfaces', 'hook_catch', 'vanish']


def short(r, keys=('summary',)):
    return {k: r.get(k) for k in keys if k in r}


def main():
    parts = sys.argv[1:] or ['match', 'describe', 'timeline', 'sheet', 'measure', 'realness', 'critique']
    os.makedirs(OUT, exist_ok=True)
    cues = {'fps': 24, 'events': [{'t': EV[k]['v3'], 'kind': 'hit', 'id': k} for k in HITS]}
    cues_path = os.path.join(OUT, 'cues_v3.json')
    json.dump(cues, open(cues_path, 'w'), indent=1)
    res = {}
    if 'match' in parts:
        res['match'] = []
        for lid, q, alts, q2 in MATCH:
            p = os.path.join(GEN, lid + '.wav')
            a = api.match(p, q, alts=alts)
            b = api.match(p, q2, alts=alts)
            row = {'layer': lid, 'query': q, 'alts': alts, 'z': a.get('z'), 'verdict': a.get('verdict'),
                   'p_vs_alts': a.get('p_vs_alts'), 'query2': q2, 'z2': b.get('z'), 'verdict2': b.get('verdict'),
                   'summary': a.get('summary')}
            res['match'].append(row)
            print(f"match {lid:14s} z {row['z']} / {row['z2']}  {row['verdict']} / {row['verdict2']}", flush=True)
    if 'describe' in parts:
        res['describe'] = []
        for stem, a, b, note in SEGMENTS:
            r = api.describe(os.path.join(SND, f'fx_{stem}_v3.wav'), start=a, end=b, top=6)
            res['describe'].append({'stem': stem, 'from': a, 'to': b, 'note': note, 'summary': r.get('summary')})
            print(f"describe {stem} {a}-{b} ({note}): {r.get('summary', '')[:260]}", flush=True)
    if 'measure' in parts:
        res['measure'] = {}
        for g in ('atmos', 'fx', 'moon', 'body'):
            r = api.measure(os.path.join(SND, f'fx_{g}_v3.wav'))
            res['measure'][g] = {k: r.get(k) for k in ('lufs', 'true_peak_dbtp', 'peak_dbfs', 'lra', 'short_term_max_lufs',
                                                       'noise_floor_dbfs', 'brightness_hz', 'bandwidth_hz',
                                                       'digital_silence_frac')}
            print(f"measure {g}: {res['measure'][g]}", flush=True)
        r = api.measure(PREVIEW)
        res['measure']['preview'] = {k: r.get(k) for k in ('lufs', 'true_peak_dbtp', 'peak_dbfs', 'lra')}
        print(f"measure preview: {res['measure']['preview']}", flush=True)
    if 'realness' in parts:
        res['realness'] = []
        for lid in ('sea_tender', 'cast_splash', 'line_snap', 'hook_splash', 'float_impact', 'seam_tear',
                    'hook_catch', 'timber_scream', 'breath_after', 'eye_thump'):
            r = api.realness(os.path.join(GEN, lid + '.wav'))
            row = {'layer': lid, 'p_real': r.get('p_real'), 'verdict': r.get('verdict')}
            res['realness'].append(row)
            print(f"realness {lid:14s} p_real {row['p_real']} {row['verdict']}", flush=True)
    if 'timeline' in parts:
        r = api.timeline(PREVIEW, cues=cues_path, detail='high')
        json.dump(r, open(os.path.join(OUT, 'timeline_v3.json'), 'w'), indent=1, default=str)
        res['timeline'] = {'summary': r.get('summary')}
        print('timeline:', (r.get('summary') or '')[:3000], flush=True)
    if 'sheet' in parts:
        for a, b in ((0, 40), (37, 77.2)):
            png = os.path.join(OUT, f'sheet_v3_{int(a)}_{int(b)}.png')
            r = api.sheet(PREVIEW, png, cues=cues_path, start=a, end=b)
            print('sheet:', png, (r or {}).get('summary', '')[:200] if isinstance(r, dict) else '', flush=True)
    if 'critique' in parts:
        r = api.critique(PREVIEW) if hasattr(api, 'critique') else {}
        res['critique'] = {'summary': r.get('summary')}
        json.dump(r, open(os.path.join(OUT, 'critique_v3.json'), 'w'), indent=1, default=str)
        print('critique:', (r.get('summary') or '')[:1500], flush=True)
    path = os.path.join(OUT, 'earshot_' + '_'.join(parts) + '.json')
    json.dump(res, open(path, 'w'), indent=1, default=str)
    print('wrote', path)


if __name__ == '__main__':
    main()
