#!/usr/bin/env python3
"""Real-talk test, last step: moving type laid into the rendered picture. Words stand behind the person, follow his head, and hold the shot itself.

    python3 film.py FRAMES MATTE --stills OUTDIR 40 90 115      python3 film.py FRAMES MATTE OUT.mp4 [mix.wav]      ... --check OUT.mp4
FRAMES, MATTE: folders written by render.mjs. Needs moving_type.py (cines-engine skill, on main); set CINES to its scripts folder if it is elsewhere.
"""
import json, math, os, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, os.environ.get('CINES', str(HERE.parents[3] / '.claude/skills/cines-engine/scripts')))
from moving_type import *                                                                                          # noqa: E402,F403
import cv2
A = sys.argv[1:]; FR, MT = Path(A[0]), Path(A[1]); FRAMES = 405; SECONDS = FRAMES / 30
film = Film(); voice = Voice(HERE / 'words.json'); W, H = film.size; HEAD = {int(k): v for k, v in json.load(open(HERE / 'head.json')).items()}
CREAM, RUST, PAGE = 0xFFFFF6E2, 0xFFD8261E, 0xFF7E1218; fill = lambda c: sk.Paint(AntiAlias=True, Color=c); num = lambda t: min(FRAMES - 1, int(t * 30 + 1e-6))
rem = lambda t, k: math.exp(-max(0, t) / k)

# ---------------------------------------------------------------- the rendered picture, one frame at a time
_c = {}
def pic(kind, i):
    if (kind, i) not in _c:
        while len(_c) > 6: _c.pop(next(iter(_c)))
        if kind == 'man':
            a = cv2.imread(str(MT / f'f{i:05d}.jpg'), 0)
            if a is None: _c[kind, i] = None
            else:
                a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); a = np.clip((a - 14) / 226, 0, 1); b = cv2.cvtColor(cv2.resize(cv2.imread(str(FR / f'f{i:05d}.jpg')), (W, H), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
                _c[kind, i] = sk.Image.fromarray(np.ascontiguousarray(np.dstack([b, (a * 255 + .5).astype(np.uint8)])), colorType=sk.kRGBA_8888_ColorType, copy=True)
        else: _c[kind, i] = sk.Image.fromarray(np.ascontiguousarray(np.dstack([cv2.cvtColor(cv2.resize(cv2.imread(str(FR / f'f{i:05d}.jpg')), (W, H), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB), np.full((H, W), 255, np.uint8)])), colorType=sk.kRGBA_8888_ColorType, copy=True)
    return _c[kind, i]
class Shot:                                                                                                         # the same picture, for the letters to hold
    def at(s, t): return pic('all', num(t))

def tall(c, path, colour, up=1.):
    """Letters that stand in the yard: no outline, a soft shadow on what is behind them."""
    p = sk.Paint(AntiAlias=True, Color=0x99000000, MaskFilter=sk.MaskFilter.MakeBlur(sk.kNormal_BlurStyle, 22)); c.save(); c.translate(0, 16); c.drawPath(path, p); c.restore()
    e = sk.Paint(AntiAlias=True, Color=0x66000000, MaskFilter=sk.MaskFilter.MakeBlur(sk.kNormal_BlurStyle, 5)); c.save(); c.translate(0, 5); c.drawPath(path, e); c.restore(); c.drawPath(path, fill(colour))

# ---------------------------------------------------------------- 1. JINGLE BELLS stands behind him as he walks in; CHRISTMAS takes its place
jb = Say(film, voice, 'Jingle Bells', ['JINGLE', 'BELLS'], top=372, width=840, gap=40); xm = Say(film, voice, 'Christmas', ['CHRISTMAS?'], y=655, width=840)
T_OUT = film.snap(xm.start - .14); film.blur(T_OUT, .2, 14); NOT, ONCE = (film.snap(voice.at(w, 3.5)) for w in ('Not once', 'once')); no = Say(film, voice, 'Not once.', ['NOT ONCE.'], y=455, width=760, after=3.5)
DROP = film.snap(ONCE + .10); film.blur(NOT, .2, 14); film.blur(DROP, .75, 12)
def behind_one(c, t):
    q = (t - T_OUT) / .15
    if q < 1:
        for p, now, age, w in jb.at(t):                                                                              # a slow drift against the camera, then they shoot up out of the way
            l, a, r, b = w['ink'].ink; up = -1500 * clamp(q) ** 2; tall(c, moved(p, 0, up, 1 + .035 * (1 - rem(age, .6)), 540, 600), SPOKEN if now and q <= 0 else CREAM)
    if xm.start <= t:
        g = max(0, t - DROP)
        for p, now, age, w in xm.at(t):
            if g < .8:
                for i, k in enumerate(w['letters']):                                                                 # crossed out, then each letter drops behind him
                    if not g: break
                    l, a, r, b = k.ink; h = max(0, g - .028 * ((i * 7) % 10)); tall(c, moved(k.path, (i - 4.5) * 46 * h, 5200 / 2 * h * h - 240 * h, 1, (l + r) / 2, (a + b) / 2, (i % 3 - 1) * 2.6 * h), 0xFFE9D3C4)
                if not g: tall(c, p, SPOKEN if now else CREAM)
            if NOT <= t and g < .8:
                l, a, r, b = w['ink'].ink; u = clamp((t - NOT) / .11) ** .7; s = sk.Path(); x1 = l - 40 + (r - l + 80) * u; y0 = (a + b) / 2 + 26; y1 = y0 - 60 * u
                s.moveTo(l - 40, y0 - 15); s.lineTo(x1, y1 - 17); s.lineTo(x1 + 10, y1 + 12); s.lineTo(l - 34, y0 + 17); s.close(); c.save(); c.translate(0, 5200 / 2 * g * g - 200 * g); c.rotate(-14 * g, 540, y0); tall(c, s, RUST); c.restore()
    if NOT <= t < T18 - .5:
        out = clamp((t - (T18 - .62)) / .12)
        for p, now, *_ in no.at(t): tall(c, moved(p, 0, -900 * out * out), SPOKEN if now else CREAM)

# ---------------------------------------------------------------- 2. the year spins above his finger and locks on the voice
y18, y50, y7 = (h[1] for h in voice.find('eighteen fifty seven')); T18 = film.snap(4.95); inn = Say(film, voice, 'In', ['IN'], y=326, size=138, after=4.9); film.blur(T18 - .62, .14, 12)
year = Reel(film, '1857', 258, 586, [y18, y18, y50, y7], T18 - .28, speed=20, until=voice.end('eighteen fifty seven'), colour=INK, spoken=RUST); CUT = 194 / 30
def behind_two(c, t):
    a = T18 - .28
    if not a <= t < CUT: return
    u = rem(t - a, .05); c.save(); c.translate(0, -620 * u * (t - a < .3)); year.draw(c, t, window=CREAM); c.restore()
    for p, now, *_ in inn.at(t): tall(c, p, SPOKEN if now else CREAM)

# ---------------------------------------------------------------- 3. his name rides on a curve round the head and moves with it
name = Ride(film, voice, 'JAMES LORD PIERPONT', 86, after=7.8, colour=CREAM); GO = film.snap(voice.at('published')); film.blur(GO - .02, .24, 14)
cap = Captions(film, voice, y=1432, size=104, off=[(0.85, 1.70), (2.6, 6.46), (7.95, 9.40), (10.6, 60)])
def front(c, t):
    f = num(t)
    if name.on[0] <= t < GO + .24:
        hx, hy = np.mean([HEAD[max(194, min(319, f + d))][:2] for d in range(-3, 4)], axis=0); q = clamp((t - GO) / .22); r = 402 + 900 * q * q
        name.draw(c, t, arch(hx + (540 - hx) * .5, hy + 6, r, -205, 25), distance=math.radians(115) * r + 26 * (1 - rem(t - name.on[0], .9)) - 13 , line=8)
    cap.draw(c, t)

# ---------------------------------------------------------------- 4. the shot plays inside the title, then one stroke opens into it
SL = voice.end('One Horse Open Sleigh', 10.5); title = Say(film, voice, 'One Horse Open Sleigh.', ['ONE', 'HORSE', 'OPEN', 'SLEIGH.'], y=876, width=840, gap=38, after=10.5)
win = Window(title, Shot(), 0, SL - .30, .5, through='open', zoom=1.12, focus=(.5, .40), pin=(.5, .47))
def last(c, t):
    c.clear(PAGE); s = sk.GradientShader.MakeRadial((540, 800), 1250, [0xFFB3202A, 0xFF7E1218, 0xFF4E0A10], [0, .6, 1]); c.drawPaint(sk.Paint(Shader=s)); q = clamp((t - win.open) / win.seconds)
    if q >= 1: win.picture(c, t); return
    k = win.full ** (q ** 1.7); w = min(k, 3.); paths = [moved(p, k=k, cx=win.eye[0], cy=win.eye[1]) for p, *_ in title.at(t)]
    for p in paths: ink(c, p, CREAM, 17 * w, edge=0xFF2A0508, drop=9 * w)                                             # cream rim, then the picture, a little brighter than life until it fills the frame
    for p in paths: c.drawPath(p, sk.Paint(AntiAlias=True, Color=CREAM, Style=sk.Paint.kStroke_Style, StrokeWidth=22 * w, StrokeJoin=sk.Paint.kRound_Join))
    for p in paths: win.picture(c, t, p); c.drawPath(p, sk.Paint(AntiAlias=True, Color=(int(46 * (1 - q)) << 24) | 0xFFF6E2, BlendMode=sk.BlendMode.kPlus))

def scene(c, t):
    i = num(t)
    if t >= title.start - 1e-6: last(c, t); return
    c.drawImage(pic('all', i), 0, 0); behind_one(c, t); behind_two(c, t); man = pic('man', i) if i < 194 else None
    if man is not None and t >= jb.start: c.drawImage(man, 0, 0)
    front(c, t)

if __name__ == '__main__':
    if A[2] == '--stills': [film.still(scene, int(n) / 30 + 1e-4, Path(A[3]) / f's{int(n):03d}.jpg') for n in A[4:]]
    elif A[2] == '--check': sys.exit(not report(film.check(A[3], scene)))
    else: print(film.render(scene, A[2], SECONDS, audio=A[3] if len(A) > 3 else None, crf=15))
