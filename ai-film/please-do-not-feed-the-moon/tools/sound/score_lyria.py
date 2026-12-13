"""Generate the score's Lyria 3.5 takes (audio/score_plan.json `takes`), one request per take.

  python3 tools/sound/score_lyria.py [--only D1,D2] [--dry-run]

Adapted from claude-film/one-too-many/tools/lyria.py. The request JSON is written by Python to
audio/gen/score/req/<id>.json and sent with curl --data-binary @file to
  POST https://generativelanguage.googleapis.com/v1beta/interactions   {"model": "lyria-3.5", "input": "<prompt>"}
with the header `x-goog-api-key: dummy`: the environment's proxy injects the real key, so no key is in this code, its
files or its output. The MP3 (SynthID-watermarked) is the base64 `data` of the `audio` content in the `model_output`
step; it goes to audio/gen/score/takes/<id>.mp3 with a sidecar <id>.json (model, prompt, any text the model returned).
Every request, answered or not, is counted in audio/gen/score/lyria_log.json against the plan's `budget_requests`.
A prompt the filter blocks is logged and never retried as is: reword it in the plan under a new take id.
Connection drops (curl exit codes, HTTP 5xx/429) are retried, and those retries are counted too.
"""
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score_common import plan, GEN, TAKES

URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
LOG = os.path.join(GEN, 'lyria_log.json')


def log_load():
    return json.load(open(LOG)) if os.path.exists(LOG) else {'requests': 0, 'entries': []}


def send(req_f, resp_f):
    r = subprocess.run(['curl', '-sS', '-m', '600', '-o', resp_f, '-w', '%{http_code}', '-X', 'POST', URL,
                        '-H', 'Content-Type: application/json', '-H', 'x-goog-api-key: dummy',
                        '--data-binary', '@' + req_f], capture_output=True, text=True)
    code = r.stdout.strip()[-3:] if r.stdout else ''
    return r.returncode, code, r.stderr.strip()[:200]


def audio_of(resp):
    text, out = [], None
    for st in resp.get('steps', []):
        if st.get('type') != 'model_output': continue
        for c in st.get('content', []):
            if c.get('type') == 'audio' and out is None: out = (base64.b64decode(c['data']), c.get('mime_type', 'audio/mpeg'))
            elif c.get('type') == 'text': text.append(c.get('text', ''))
    return (out[0], out[1], '\n'.join(text)) if out else (None, None, '\n'.join(text))


def main():
    a = sys.argv[1:]
    only = set(a[a.index('--only') + 1].split(',')) if '--only' in a else None
    P = plan(); budget = P.get('budget_requests', 30)
    takes = [t for t in P['takes'] if not only or t['id'] in only]
    if '--dry-run' in a:
        for t in takes: print(f"{t['id']:4s} {t['family']:9s} {t['prompt'][:120]}...")
        print(f'{len(takes)} takes; {log_load()["requests"]} of {budget} requests used'); return
    os.makedirs(TAKES, exist_ok=True); os.makedirs(os.path.join(GEN, 'req'), exist_ok=True)
    L = log_load(); failed = []
    for t in takes:
        dst = os.path.join(TAKES, t['id'] + '.mp3')
        if os.path.exists(dst): print(f"{t['id']}: have it"); continue
        if any(e['id'] == t['id'] and e.get('outcome') == 'blocked' for e in L['entries']):
            print(f"{t['id']}: blocked before; reword it under a new id"); failed.append(t['id']); continue
        req_f = os.path.join(GEN, 'req', t['id'] + '.json'); resp_f = os.path.join(GEN, 'req', t['id'] + '.resp.json')
        json.dump({'model': t['model'], 'input': t['prompt']}, open(req_f, 'w'))
        outcome = None
        for wait in (0, 15, 45):
            if L['requests'] >= budget: print(f'budget of {budget} requests reached'); outcome = 'budget'; break
            time.sleep(wait); t0 = time.time()
            rc, code, err = send(req_f, resp_f); L['requests'] += 1
            ent = {'id': t['id'], 'at': time.strftime('%Y-%m-%d %H:%M:%S'), 'curl_rc': rc, 'http': code, 'secs': round(time.time() - t0, 1)}
            if rc != 0 or code in ('429', '500', '502', '503', '504', ''):
                ent['outcome'] = 'retry'; ent['err'] = err; L['entries'].append(ent); json.dump(L, open(LOG, 'w'), indent=1)
                print(f"{t['id']}: curl {rc} HTTP {code} {err[:120]}; retrying"); continue
            try: resp = json.load(open(resp_f))
            except Exception: resp = {}
            if code != '200':
                msg = json.dumps(resp)[:300]; ent['outcome'] = 'blocked' if code == '400' and ('safety' in msg.lower() or 'block' in msg.lower()) else f'http_{code}'
                ent['err'] = msg; L['entries'].append(ent); json.dump(L, open(LOG, 'w'), indent=1)
                print(f"{t['id']}: HTTP {code}: {msg}"); outcome = ent['outcome']; break
            data, mime, text = audio_of(resp)
            if not data:
                ent['outcome'] = 'blocked'; ent['err'] = (text or json.dumps(resp))[:300]; L['entries'].append(ent); json.dump(L, open(LOG, 'w'), indent=1)
                print(f"{t['id']}: no audio (blocked or empty): {ent['err']}"); outcome = 'blocked'; break
            ext = '.wav' if 'wav' in (mime or '') else '.mp3'
            open(dst[:-4] + ext, 'wb').write(data)
            json.dump({'id': t['id'], 'family': t['family'], 'model': t['model'], 'prompt': t['prompt'], 'mime_type': mime,
                       'model_text': text, 'synthid': True}, open(os.path.join(TAKES, t['id'] + '.json'), 'w'), indent=1)
            ent['outcome'] = 'ok'; ent['kb'] = len(data) // 1024; L['entries'].append(ent); json.dump(L, open(LOG, 'w'), indent=1)
            print(f"{t['id']}: {len(data) // 1024} KB {mime} in {ent['secs']} s"); outcome = 'ok'; break
        if os.path.exists(resp_f): os.remove(resp_f)      # the base64 audio is in the mp3 now
        if outcome != 'ok': failed.append(t['id'])
    print(f"requests used: {L['requests']} of {budget}")
    if failed: print('not made:', ' '.join(failed)); sys.exit(1)


if __name__ == '__main__':
    main()
