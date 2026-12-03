"""Whisper word times for the narration: python tools/whisper_words.py openai/whisper-small.en audio/vo/voice_words_whisper.json full audio/vo/voice.mp3

  python whisper_check.py MODEL OUT.json full
  python whisper_check.py MODEL OUT.json clip a-b [a-b ...] [--prompt "text"]
"""
import json, sys, time
import numpy as np, librosa, torch
from transformers import pipeline

NARR = sys.argv[4] if len(sys.argv) > 4 else ''
model, out, mode = sys.argv[1], sys.argv[2], sys.argv[3]
args = sys.argv[4:]
prompt = None
if '--prompt' in args:
    i = args.index('--prompt'); prompt = args[i + 1]; args = args[:i] + args[i + 2:]
torch.set_num_threads(4)
x, sr = librosa.load(NARR, sr=16000, mono=True)
asr = pipeline('automatic-speech-recognition', model=model, dtype=torch.float32, device='cpu')
gk = {'max_new_tokens': 160, 'num_beams': 1}
if 'large' in model:
    gk['language'] = 'en'; gk['task'] = 'transcribe'
if prompt:
    gk['prompt_ids'] = torch.tensor(asr.tokenizer.get_prompt_ids(prompt))
res = []
t = time.time()
if mode == 'full':
    # 28 s windows with 4 s overlap, words kept from each window's middle part
    step, win = 24.0, 28.0
    s = 0.0
    while s < len(x) / sr:
        seg = x[int(s * sr):int((s + win) * sr)]
        r = asr({'raw': seg, 'sampling_rate': sr}, return_timestamps='word', generate_kwargs=gk)
        lo = 0 if s == 0 else 2.0
        hi = win - 2.0
        for c in r['chunks']:
            a, b = c['timestamp']
            if a is None: continue
            if lo <= a < hi or (s + win >= len(x) / sr and a >= lo):
                res.append({'w': c['text'].strip(), 't0': round(s + a, 2), 't1': round(s + (b if b is not None else a + 0.3), 2)})
        print(f'{s:.0f} s done ({time.time() - t:.0f} s)', file=sys.stderr, flush=True)
        s += step
else:
    for span in args:
        a, b = map(float, span.split('-'))
        seg = x[int(a * sr):int(b * sr)]
        r = asr({'raw': seg, 'sampling_rate': sr}, return_timestamps='word', generate_kwargs=gk)
        words = [{'w': c['text'].strip(), 't0': round(a + c['timestamp'][0], 2),
                  't1': round(a + (c['timestamp'][1] or c['timestamp'][0] + 0.3), 2)} for c in r['chunks']]
        res.append({'span': span, 'text': r['text'].strip(), 'words': words})
        print(f"{span}: {r['text'].strip()}", flush=True)
json.dump(res, open(out, 'w'), indent=0)
