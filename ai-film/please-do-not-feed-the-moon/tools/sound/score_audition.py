"""Audition with earshot (models loaded once, never downloaded): choose a window across takes, or check spans of a file.

  flock /tmp/pdnftm-heavy.lock env HF_HUB_OFFLINE=1 EARSHOT_THREADS=3 <earshot venv>/bin/python tools/sound/score_audition.py \
      takes NAME --win 4.0 --query "..." P4 P5 C6 ...      # find's best windows in each take, then match each against ALTS
  ... score_audition.py spans NAME FILE 0.0-9.9 65.7-68.8 OTHER@1.0-2.0 ...   # describe + forced choice of each span

Writes audio/gen/score/audition_<NAME>.json. "p_dark" is earshot's forced choice of SCARY against ALTS (the same
query and alternatives score_listen.py uses), so a window or a span is kept only if it reads dark, not heroic or sad.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score_common import GEN, TAKES
from score_listen import SCARY, ALTS, summ
from earshot import api


def forced(m):
    s = summ(m, 900); g = re.search(r"Forced choice vs your alternatives: (.*?)\. It sounds", s)
    pairs = re.findall(r"'([^']*)' (<?\d+)%", g.group(1)) if g else []
    return {q.split(',')[0]: (0.5 if p.startswith('<') else float(p)) for q, p in pairs}


def mood(d):
    g = re.search(r"mood \(wrong[^)]*\): (.*?)\. (Sounds|Other)", summ(d, 900))
    return g.group(1)[:120] if g else ''


def main():
    a = sys.argv[1:]; mode, name = a[0], a[1]; rest = a[2:]
    out = {'mode': mode, 'name': name, 'query': SCARY, 'alts': ALTS, 'results': []}
    if mode == 'takes':
        win = float(rest[rest.index('--win') + 1]); q = rest[rest.index('--query') + 1]
        top = int(rest[rest.index('--top') + 1]) if '--top' in rest else 3
        ids = [x for i, x in enumerate(rest) if not x.startswith('--') and rest[i - 1] not in ('--win', '--query', '--top')]
        out['find_query'] = q; out['win'] = win
        for tid in ids:
            f = os.path.join(TAKES, tid + '.mp3')
            r = api.find(f, q, win=win, hop=0.5, top=top, kind='texture')
            for sgm in (r.get('segments') or r.get('results') or [])[:top]:
                s = float(sgm.get('start', 0)); e = s + win
                m = api.match(f, SCARY, alts=ALTS, start=s, end=e); d = api.describe(f, start=s, end=e)
                fc = forced(m)
                row = {'take': tid, 'start': round(s, 2), 'end': round(e, 2), 'find_z': sgm.get('z'), 'z': m.get('z'),
                       'verdict': m.get('verdict'), 'forced': fc, 'mood': mood(d)}
                out['results'].append(row)
                print(f"{tid:3s} {s:6.2f}-{e:6.2f} find z {sgm.get('z')}  match z {m.get('z')} {m.get('verdict'):8s} "
                      f"dark {fc.get('dark')} bright {fc.get('bright')} sad {fc.get('sad')} | {row['mood']}", flush=True)
    else:                                               # spans: FILE s-e s-e ... (a later FILE@s-e names its own file)
        f = rest[0]
        for sp in rest[1:]:
            if '@' in sp: f, sp = sp.split('@')
            s, e = (float(v) for v in sp.split('-'))
            m = api.match(f, SCARY, alts=ALTS, start=s, end=e); d = api.describe(f, start=s, end=e); fc = forced(m)
            row = {'file': os.path.relpath(f), 'start': s, 'end': e, 'z': m.get('z'), 'verdict': m.get('verdict'), 'forced': fc,
                   'mood': mood(d), 'describe': summ(d, 700)}
            out['results'].append(row)
            print(f"{os.path.basename(f)[:14]:14s} {s:6.2f}-{e:6.2f}  z {m.get('z')} {m.get('verdict'):8s} dark {fc.get('dark')} bright {fc.get('bright')} "
                  f"sad {fc.get('sad')} happy {fc.get('happy')} calm {fc.get('calm')} | {row['mood']} | {summ(d, 200)}", flush=True)
    json.dump(out, open(os.path.join(GEN, f'audition_{name}.json'), 'w'), indent=1, default=str)


if __name__ == '__main__':
    main()
