"""Listen to the rendered score with earshot (one process, models loaded once) and write audio/gen/score/listen_<clock>.json.

  flock /tmp/pdnftm-heavy.lock env HF_HUB_OFFLINE=1 EARSHOT_THREADS=2 <earshot venv>/bin/python tools/sound/score_listen.py --clock v3 [--no-timeline]

1. Every cue as placed (the stem cut at the cue's span, from out/sound/score_<clock>.json's layers, plus the arc's
   sections): `describe` (words and AudioSet tags: any Speech / Singing words?), and `match` of "dark, tense, menacing,
   scary horror film music" against bright-heroic, sad-pretty and other alternatives it must beat.
2. Each Lyria window: `find` over its chosen take for the cue's `listen_for`, with the cue's span: is the window the
   plan chose among earshot's best (rank and z of the chosen start)?
3. Takes: `rank` within each family against the family query.
4. `timeline` of the whole stem with --video (the cut), for the transcript, sections and sync to the picture's cuts.
Models are never downloaded here (HF_HUB_OFFLINE=1): they come from the shared cache.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score_common import GEN, OUT, TAKES, VIDEO, plan, events, t_of
from earshot import api

SCARY = 'dark, tense, menacing, scary horror film music'
ALTS = ['bright, epic, heroic orchestral music', 'sad, pretty, gentle music', 'happy, upbeat music', 'calm, peaceful ambient music']


def summ(r, n=700):
    return (r.get('summary', '') if isinstance(r, dict) else str(r))[:n]


def main():
    a = sys.argv[1:]
    clock = a[a.index('--clock') + 1] if '--clock' in a else 'v3'
    P = plan(); E = events(clock); R = json.load(open(os.path.join(OUT, f'score_{clock}.json')))
    stem = os.path.join(OUT, f'score_{clock}.wav')
    out = {'clock': clock, 'stem': os.path.relpath(stem), 'cues': {}, 'arc': {}, 'windows': {}, 'rank': {}}
    spans = {}
    for c in P['cues']:
        if c.get('kind') == 'hits':
            ts = [t_of(x, E) for x in c['at']]; spans[c['id']] = (min(ts) - 0.05, max(ts) + 3.0)
        else: spans[c['id']] = (t_of(c['start'], E), t_of(c['end'], E))
    for L in P['synth']:
        if 'start' in L: spans[L['id']] = (t_of(L['start'], E), t_of(L['end'], E))
    for lid, (s, e) in spans.items():
        d = api.describe(stem, start=s, end=e); m = api.match(stem, SCARY, alts=ALTS, start=s, end=e)
        out['cues'][lid] = {'span': [round(s, 2), round(e, 2)], 'describe': summ(d, 900), 'match': summ(m, 500), 'z': m.get('z'),
                            'verdict': m.get('verdict'), 'p_vs_alts': m.get('p_vs_alts')}
        print(f"{lid:4s} {s:6.2f}-{e:6.2f}  z {m.get('z')}  {m.get('verdict')}  | {summ(d, 160)}", flush=True)
    for sec in P['arc']:
        s, e = t_of(sec['from'], E), t_of(sec['to'], E)
        if e - s < 1.0 or sec['target_lufs_st'] is None: continue
        d = api.describe(stem, start=s, end=e); m = api.match(stem, SCARY, alts=ALTS, start=s, end=e)
        out['arc'][str(sec['n'])] = {'span': [round(s, 2), round(e, 2)], 'describe': summ(d, 900), 'match': summ(m, 500), 'z': m.get('z'), 'verdict': m.get('verdict')}
        print(f"arc {sec['n']:2d} {s:6.2f}-{e:6.2f}  z {m.get('z')} {m.get('verdict')} | {summ(d, 160)}", flush=True)
    for c in P['cues']:
        if c.get('kind') == 'hits' or 'anchor' not in c: continue
        span = t_of(c['end'], E) - t_of(c['start'], E)
        src_in = c['src_s'] if c['anchor'] == 'start' else c['src_s'] - span
        f = os.path.join(TAKES, P['chosen_takes'][c['family']]['take'] + '.mp3')
        r = api.find(f, c['listen_for'], win=span, hop=0.5, top=5, kind='texture')
        segs = r.get('segments') or r.get('results') or []
        starts = [round(float(x.get('start', 0)), 2) for x in segs]
        near = [i for i, x in enumerate(starts) if abs(x - src_in) <= max(1.0, span * 0.25)]
        out['windows'][c['id']] = {'chosen_src_in': round(src_in, 2), 'find_top': [[round(float(x.get('start', 0)), 2), x.get('z')] for x in segs],
                                   'chosen_rank': (near[0] + 1) if near else None, 'query': c['listen_for']}
        print(f"window {c['id']}: chosen {src_in:.2f}  find top {out['windows'][c['id']]['find_top'][:3]}  chosen rank {out['windows'][c['id']]['chosen_rank']}", flush=True)
    for fam, fq in P['families'].items():
        fs = [os.path.join(TAKES, t['id'] + '.mp3') for t in P['takes'] if t['family'] == fam]
        r = api.rank(fs, fq['query'])
        out['rank'][fam] = summ(r, 800)
        print(f"rank {fam}: {summ(r, 300)}", flush=True)
    if '--no-timeline' not in a and os.path.exists(VIDEO[clock]):
        tl = api.timeline(stem, video=VIDEO[clock], detail='normal')
        out['timeline'] = summ(tl, 6000)
        json.dump(tl, open(os.path.join(GEN, f'timeline_{clock}.json'), 'w'), indent=1, default=str)
        print(summ(tl, 2500))
    json.dump(out, open(os.path.join(GEN, f'listen_{clock}.json'), 'w'), indent=1, default=str)


if __name__ == '__main__':
    main()
