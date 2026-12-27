#!/usr/bin/env python3
"""Word + mouth timing for a finished voiceover. The voice is never changed.

  python3 word_times.py VOICE.mp3 SCRIPT.txt OUT.json      (pip install pocketsphinx numpy; needs ffmpeg)

Writes: duration, frames, words [{w, disp, s, e, p:[[phone, s, e]...]}], sentences, env (loudness 0..1 per frame at 30 fps).
"""
import sys, re, json, subprocess, os, tempfile
import numpy as np
from pocketsphinx import Decoder, get_model_path

FPS = 30
EXTRA = {  # words the dictionary lacks (ARPAbet)
    'xmas': 'EH K S M AH S', 'xpmas': 'EH K S P IY M AH S', 'xtemmas': 'EH K S T EH M AH S',
    'christos': 'K R IH S T AO S', 'chi': 'K AY', "charlotte's": 'SH AA R L AH T S',
    "albert's": 'AE L B ER T S', "victoria's": 'V IH K T AO R IY AH Z', 'moustache': 'M AH S T AE SH',
    'windsor': 'W IH N Z ER', 'scribes': 'S K R AY B Z', 'coleridge': 'K OW L R IH JH',
    'byron': 'B AY R AH N', 'parchment': 'P AA R CH M AH N T', 'evergreens': 'EH V ER G R IY N Z',
    "wife's": 'W AY F S', 'x': 'EH K S',
    'blackface': 'B L AE K F EY S', 'horsedrawn': 'HH AO R S D R AO N', 'republished': 'R IY P AH B L IH SH T', 'sleighs': 'S L EY Z', 'snowbank': 'S N OW B AE NG K',
    'fiftyseven': 'F IH F T IY S EH V AH N', 'sixtyfive': 'S IH K S T IY F AY V', 'fortyeight': 'F AO R T IY EY T', 'fiftyone': 'F IH F T IY W AH N', 'twentyone': 'T W EH N T IY W AH N',
}

# relative length of each sound inside a word (vowels long, stops short)
VOWEL = dict(AA=1.5, AE=1.4, AH=1.0, AO=1.5, AW=1.8, AY=1.8, EH=1.2, ER=1.3, EY=1.6, IH=1.0, IY=1.4, OW=1.6, OY=1.8, UH=1.0, UW=1.4,
             S=1.0, SH=1.0, Z=0.9, M=0.8, N=0.7, T=0.5, D=0.5, K=0.6, P=0.6, B=0.6, G=0.6)

def tokens(script):
    """Return [(display, spoken, sentence_index)] with the [tags] removed."""
    out, si = [], 0
    for line in script.splitlines():
        line = re.sub(r'\[[^\]]*\]', '', line).strip()
        for raw in line.split():
            sp = re.sub(r"[^a-z']", '', raw.lower().replace('’', "'")).strip("'")
            if not sp:
                continue
            out.append((raw, sp, si))
            if re.search(r'[.!?…]["”\']?$', raw):
                si += 1
    return out

def main(voice, script, outp):
    toks = tokens(open(script, encoding='utf-8').read())
    with tempfile.TemporaryDirectory() as td:
        raw = os.path.join(td, 'v.raw')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', voice, '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1', '-ar', '16000', '-f', 's16le', raw], check=True)
        pcm = open(raw, 'rb').read()
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voice]))
    d = Decoder(lm=None, loglevel='FATAL', beam=1e-120, wbeam=1e-100, pbeam=1e-120)
    for w, ph in EXTRA.items():
        if d.lookup_word(w) is None:
            d.add_word(w, ph, True)
    missing = sorted({t[1] for t in toks if d.lookup_word(t[1]) is None})
    if missing:
        sys.exit(f'add to EXTRA: {missing}')
    d.set_align_text(' '.join(t[1] for t in toks))
    d.start_utt(); d.process_raw(pcm, full_utt=True); d.end_utt()
    segs = [(re.sub(r'\(\d+\)$', '', s.word), s.start_frame / 100, (s.end_frame + 1) / 100) for s in d.seg()]
    segs = [s for s in segs if not s[0].startswith(('<', '['))]
    words, i = [], 0
    for (name, ws, we), (disp, sp, si) in zip(segs, toks):
        assert sp == name, (sp, name)
        ph = [re.sub(r'\d', '', p) for p in d.lookup_word(sp).split()]
        wt = np.cumsum([0] + [VOWEL.get(p, 0.7) for p in ph]); wt = wt / wt[-1]
        words.append(dict(w=sp, disp=disp, si=si, s=ws, e=we,
                          p=[[p, round(ws + (we - ws) * wt[k], 3), round(ws + (we - ws) * wt[k + 1], 3)] for k, p in enumerate(ph)]))
        i += 1
    assert i == len(toks), (i, len(toks))
    a = np.frombuffer(pcm, np.int16).astype(float) / 32768
    n = round(dur * FPS); hop = 16000 / FPS
    env = np.array([np.sqrt(np.mean(a[int(k * hop):int((k + 1) * hop)] ** 2)) if int(k * hop) < len(a) else 0 for k in range(n)])
    env = np.clip(env / np.percentile(env, 95), 0, 1)
    json.dump(dict(duration=dur, frames=n, words=words, env=[round(float(x), 3) for x in env]), open(outp, 'w'))
    si = -1
    for w in words:
        if w['si'] != si:
            si = w['si']; print(f"\n{si:2d} {round(w['s']*FPS):5d}f {w['s']:6.2f}s  ", end='')
        print(w['disp'], end=' ')
    print(f'\nframes {n}')

main(*sys.argv[1:4])
