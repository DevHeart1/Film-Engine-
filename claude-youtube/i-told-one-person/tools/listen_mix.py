"""Listen to the finished mix with earshot: the music beds (on the music stem), the story's windows and the busiest
narration windows (on the mix), the key effects over the voice, and the end screen. (You've Changed's tool, re-written
for I Told One Person.)

  python3 tools/listen_mix.py          -> out/mix/listen.json   (one earshot process via tools/ears.py)

Beds: each music span in out/mix/report.json is matched (on stems/music.flac, past its fades) against what it must be
(warm, playful Afro-pop / a light church colour / gentle and steady / a closing that ends on a chord) and what it must not be (a song with
vocals, someone singing, chanting, a heavy drum beat, dark music). Narration: the three 8 s windows with the most effect
cues, plus the windows the story leans on, each matched on the mix against 'a person talking over soft background music'
with the ways it can fail as alternatives. Key effects: for each, a window around where report.json says it was placed,
matched against 'a person talking, with <the effect>' and the same talking without it (does it read over the voice?).
The end screen: does the closing bed end on a final chord. Run it after build_mix.py, and never at the same time as a
render or a mix (15 GB of RAM, no swap).
"""
import json, os, re, subprocess, tempfile
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIX = os.path.join(ROOT, 'out', 'mix')
EARSHOT_PY = os.environ.get('EARSHOT_PY', '/home/user/leonxlnx/earshot/.venv/bin/python')
AFRO = 'warm, playful African highlife background music with a bright clean guitar, kalimba, marimba and a shaker'
BED_WANT = {'main_a': AFRO, 'main_b': AFRO,
            'church': 'warm, light church organ music with a gentle guitar and a tambourine, sweet and uplifting',
            'steady': 'gentle, warm, steady fingerpicked acoustic guitar and kalimba, calm and reassuring',
            'end': 'warm, playful African highlife music with guitar and kalimba that ends on a final chord'}
BED_NOT = ['a pop song with vocals', 'a person singing', 'people chanting', 'a choir singing', 'a heavy drum beat', 'dark, tense suspense music']
VOICE_Q = 'a person talking over soft background music'
VOICE_ALTS = ['background music drowning out a voice', 'loud sound effects drowning out a voice', 'a person talking with no music',
              'people chanting']
STORY = [('cold open: the whisper, the clock, the uncle', 0.0, 9.5), ('"a business yet", the tumbleweed (stop-down)', 9.5, 16.0),
         ('the map, the mirror, the heavy parcel', 13.4, 24.5), ('the call and the vault, tracking update 1', 24.5, 38.3),
         ('the bedroom: five little words, the tiptoe, PROMOTED', 38.3, 56.8), ('the sister\'s call', 56.8, 63.0),
         ('the prayer group (church colour)', 63.0, 79.5), ('the secret changes, Mum calls', 79.5, 94.3),
         ('"Nobody. A bird." (stop-down), out for delivery', 93.5, 100.0), ('the shop and the husband, CONTENTS CHANGED', 100.0, 118.2),
         ('who is the villain: the line-up, the halos', 118.2, 129.5), ('the street opens up, the drum roll', 129.5, 142.0),
         ('"Express." (stop-down), the van, the steady bed', 141.5, 147.5), ('three steps (steady bed)', 147.5, 184.5),
         ('six months later: the shop, the bell, nothing to track', 184.5, 197.7), ('the comments, the parcel sneaks off', 197.7, 206.5)]
# key effects over the voice: (cue names in the cue sheet, what it is, seconds before and after where it was placed)
KEY_FX = [(('track_ding',), 'a pleasant notification ding', 0.05, 1.0), (('vault_shut',), 'a heavy metal vault door slamming shut', 0.05, 1.2),
          (('tumbleweed',), 'a lonely wind howling', 0.1, 2.0), (('flutter',), 'small wings fluttering', 0.0, 0.7), (('bird',), 'a small bird chirping', 0.05, 0.5),
          (('stamp',), 'a rubber stamp thumping on paper', 0.3, 1.0), (('van_zoom',), 'a car zooming away', 0.05, 1.8),
          (('tiptoe',), 'a sneaky tiptoeing pizzicato tune', 0.05, 1.4), (('window_open',), 'windows and doors opening one after another', 0.0, 4.0),
          (('shop_bell',), 'a small shop door bell jingling', 0.05, 1.5), (('hands_raise', 'amen_murmur'), 'a soft church organ chord', 0.1, 2.0),
          (('drawer_close', 'lock', 'key_turn'), 'a drawer shut and locked', 0.1, 0.8), (('vault_spin',), 'a metal dial spinning fast', 0.05, 1.2),
          (('sting_1', 'fanfare_small'), 'a short comedic musical sting', 0.1, 0.9), (('ka_ching',), 'a cash register ka-ching', 0.05, 1.2),
          (('ice_crack',), 'ice cracking', 0.05, 0.7), (('van_door_slam',), 'a car door slammed shut', 0.05, 0.6), (('coin_drop',), 'a coin dropped on a table', 0.05, 1.0)]


def summary_pct(s):
    return dict((m.group(1), float(m.group(2).replace('<1', '0.5').replace('>99', '99.5'))) for m in
                re.finditer(r"'([^']+)' ([<>]?\d+)%", s[s.find('Forced choice'):s.find('It sounds')] if 'Forced choice' in s else ''))


def main():
    rep = json.load(open(os.path.join(MIX, 'report.json')))
    mix, music = os.path.join(MIX, 'told_mix.wav'), os.path.join(MIX, 'stems', 'music.flac')
    jobs = []
    for sp in rep['music']:
        a, b = sp['t0'] + 2.0, sp['t1'] - 2.0
        if b - a < 6: continue
        jobs.append({'key': f"bed {sp['var']} {sp['t0']:.1f}-{sp['t1']:.1f}", 'op': 'match', 'path': music, 'start': a, 'end': b,
                     'query': BED_WANT[sp['var']], 'alts': BED_NOT})
    ts = np.array([c['placed_t'] for c in rep['effects']['cues']]); T = float(rep['total'])
    starts = np.arange(0, T - 16, 0.5); counts = [int(((ts >= s) & (ts < s + 8)).sum()) for s in starts]
    busy = []
    for i in np.argsort(counts)[::-1]:
        s = float(starts[i])
        if all(abs(s - b) >= 8 for b, _ in busy): busy.append((s, counts[i]))
        if len(busy) == 3: break
    for s, n in busy:
        jobs.append({'key': f'busiest {s:.1f}-{s + 8:.1f} ({n} effects)', 'op': 'match', 'path': mix, 'start': s, 'end': s + 8,
                     'query': VOICE_Q, 'alts': VOICE_ALTS})
    for name, a, b in STORY:
        jobs.append({'key': f'{name} {a:.1f}-{b:.1f}', 'op': 'match', 'path': mix, 'start': a, 'end': b, 'query': VOICE_Q, 'alts': VOICE_ALTS})
    for names, q, pre, post in KEY_FX:
        for c in rep['effects']['cues']:
            if c['cue'] in names:
                a0, b0 = c['placed_t'] - pre, c['placed_t'] + post
                jobs.append({'key': f"effect: {c['cue']} ({c['file']}) {a0:.1f}-{b0:.1f}, heard {c['heard_re_voice_db']} dB", 'op': 'match', 'path': mix,
                             'start': a0, 'end': b0, 'query': 'a person talking, with ' + q,
                             'alts': ['a person talking over soft background music', 'a person talking with no other sound']})
    jobs.append({'key': f'end screen {T - 8:.1f}-{T:.1f}', 'op': 'match', 'path': mix, 'start': T - 8.0, 'end': T,
                 'query': 'warm, playful music ending on a final chord', 'alts': ['a person talking', 'a pop song with vocals', 'music cut off abruptly', 'silence']})
    jobs.append({'key': 'describe end screen', 'op': 'describe', 'path': mix, 'start': T - 8.0, 'end': T})
    jf = tempfile.mktemp(suffix='.json'); rf = jf + '.out'; json.dump(jobs, open(jf, 'w'))
    subprocess.run([EARSHOT_PY, os.path.join(ROOT, 'tools', 'ears.py'), jf, rf, '--threads', os.environ.get('EARSHOT_THREADS', '3')],
                   check=True, capture_output=True)
    res = json.load(open(rf)); os.remove(jf); os.remove(rf); out = {}
    for j in jobs:
        r = res.get(j['key'], {}); s = r.get('summary', '') or r.get('error', '')
        fc = summary_pct(s) if j['op'] == 'match' else {}
        out[j['key']] = {'query': j.get('query'), 'forced_choice': fc, 'verdict': r.get('verdict'), 'z': r.get('z'), 'summary': s}
        top = ', '.join(f'{k} {v:g}%' for k, v in sorted(fc.items(), key=lambda kv: -kv[1])[:3])
        print(f"{j['key'][:80]:80s} {top if fc else s[:200]}")
    json.dump(out, open(os.path.join(MIX, 'listen.json'), 'w'), indent=1)
    print('wrote out/mix/listen.json')


if __name__ == '__main__':
    main()
