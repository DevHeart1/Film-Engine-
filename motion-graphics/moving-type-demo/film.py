#!/usr/bin/env python3
"""Moving type, demonstrated on the first lines of the Jingle Bells voiceover (18.7 s, 1080x1920, 30 fps).

    python3 film.py out/demo.mp4 [mix.wav]   python3 film.py --stills out/st 40 125 168   python3 film.py --check out/demo.mp4
Frames in the comments are voice frames (30 fps); nothing here is typed in by hand twice: every word asks the voice when it is said.
"""
import math, os, random, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parents[1] / '.claude/skills/cines-engine/scripts'))
from moving_type import *                                                                                          # noqa: E402,F403
import moving_type as M

film, voice = Film(), Voice(HERE / 'audio/timing.json'); W, H = film.size; SECONDS = 560 / 30; fr = lambda n: n / 30
REDS, BLUES, GREENS, CREAMS = (0xFFC41E2A, 0xFFD52B35), (0xFF1450B8, 0xFF1D62D4), (0xFF0A7A5E, 0xFF0E8C6C), (0xFFFFF0CC, 0xFFFFE6AE)
fill = lambda c, a=True: sk.Paint(AntiAlias=a, Color=c)
pen = lambda c, w: sk.Paint(AntiAlias=True, Color=c, Style=sk.Paint.kStroke_Style, StrokeWidth=w, StrokeCap=sk.Paint.kRound_Cap, StrokeJoin=sk.Paint.kRound_Join)

def rays(c, tones, turn, cx=540, cy=900, n=14):
    c.drawColor(tones[0]); p = sk.Path()
    for i in range(n):
        a = 2 * math.pi * i / n + turn; b = a + math.pi / n; p.moveTo(cx, cy); p.lineTo(cx + 2200 * math.cos(a), cy + 2200 * math.sin(a)); p.lineTo(cx + 2200 * math.cos(b), cy + 2200 * math.sin(b)); p.close()
    c.drawPath(p, fill(tones[1]))
R = random.Random(4); FLAKES = [(R.random() * W, R.random() * H, 5 + 12 * R.random() ** 2, R.random() * 6.28) for _ in range(70)]
def snow(c, t, wind=0.):
    for x, y, r, a in FLAKES: c.drawCircle((x + 26 * math.sin(t * 1.3 + a) + wind * t * r) % (W + 40) - 20, (y + t * (90 + 26 * r)) % (H + 40) - 20, r, fill(0xE6FFFFFF))

# ---------------------------------------------------------------- 1. the question: letters hang and ring like bells
ask = Say(film, voice, 'Ever noticed that', ['Ever noticed that'], y=398, size=84)
bells = Say(film, voice, 'Jingle Bells', ['JINGLE', 'BELLS'], top=506, width=800, gap=64, tracking=.05, verify=False)
never = Say(film, voice, 'never mentions', ['never mentions'], y=1052, size=98)
xmas = Say(film, voice, 'Christmas', ['CHRISTMAS?'], y=1216, width=838, colour=SPOKEN)
nope = Say(film, voice, 'Not once.', ['NOT ONCE.'], y=1222, width=800, after=3.5)
hit = voice.at('Not once', 3.5); hit = film.snap(hit); film.blur(hit, .8, 12); film.blur(bells.start, .5, 12); film.blur(bells.start + .5, .8, 6); film.blur(0, bells.start, 4)
KICK = [(R.uniform(-260, 260), R.uniform(-1000, -450), R.uniform(-6, 6), R.uniform(1590, 1730)) for _ in range(10)]
HILL = lambda x: 1560 + 46 * math.sin(x / 210 + .6) + 18 * math.sin(x / 90)
def swung(w, age):
    """The word's letters, each hanging from its own top like a bell; the swing runs along the word so they never collide."""
    for i, k in enumerate(w['letters']):
        l, a, r, b = k.ink; swing = (.21 * math.exp(-age * 1.5) + .03) * math.sin(age * 13 - i * .55) * min(1, age * 12); u = kt._remaining(age, .045)
        yield moved(k.path, 0, .16 * w['size'] * u, 1 + .14 * u, (l + r) / 2, a - 26, swing)
def whole(paths): p = sk.Path(); [p.addPath(q) for q in paths]; return p
for w in bells.words: film.expect(w['ink'].text, w['on'], whole(swung(w, .25 / 30)))
def ringing(c, t):
    paths = []
    for word, now, age, w in bells.at(t):
        paths += [(p, now) for p in swung(w, age)]
        l, a, r, b = w['ink'].ink                                                                                  # sound lines, thrown out on the hit
        if age < .4:
            for s in (-1, 1):
                for n in (-1, 0, 1): x, y, q = (l if s < 0 else r) + s * (26 + 190 * age), (a + b) / 2 + n * 56, 1 - age / .4; c.drawLine(x, y, x + s * 58 * q, y + n * 24 * q, pen(INK, 26 * q + 1)); c.drawLine(x, y, x + s * 58 * q, y + n * 24 * q, pen(SPOKEN, 11 * q))
    for p, _ in paths: ink(c, p, INK, film.line)
    for p, now in paths: c.drawPath(p, fill(SPOKEN if now else WHITE))
def bell(c, x, y, r, turn, dx=0., dy=0., k=1.):
    """A round sleigh bell on its ribbon, swinging from the top of the frame."""
    c.save(); c.translate(dx, dy); c.translate(x, -60); c.rotate(math.degrees(turn)); c.translate(0, 60)
    if not dx and not dy: c.drawLine(0, -200, 0, y - r, pen(INK, 34)); c.drawLine(0, -200, 0, y - r, pen(0xFFFFFFFF, 16))
    c.translate(0, y); c.scale(k, k); p = sk.Path(); p.addCircle(0, 0, r); ink(c, p, 0xFFFFC21F, 11); c.save(); c.clipPath(p, doAntiAlias=True)
    c.drawCircle(r * .28, r * .3, r * 1.02, pen(0x55A85A00, r * .5)); c.drawRect(sk.Rect.MakeLTRB(-r, -r * .1, r, r * .16), fill(0xFFE59A00)); c.drawLine(-r, -r * .1, r, -r * .1, pen(INK, 8)); c.drawLine(-r, r * .16, r, r * .16, pen(INK, 8))
    c.drawLine(0, r * .45, 0, r * 1.1, pen(INK, 24)); c.drawCircle(0, r * .45, 26, fill(INK)); c.drawOval(sk.Rect.MakeLTRB(-r * .68, -r * .72, -r * .22, -r * .34), fill(0xCCFFFFFF)); c.restore()
    for s in (-1, 1): q = sk.Path(); q.moveTo(0, -r); q.cubicTo(s * r * .3, -r * 1.75, s * r * 1.1, -r * 1.6, s * r * .85, -r * 1.05); q.cubicTo(s * r * .7, -r * .75, s * r * .3, -r * .85, 0, -r); q.close(); ink(c, q, 0xFF17915F, 9, drop=0)
    c.drawCircle(0, -r, r * .2, fill(INK)); c.drawCircle(0, -r, r * .2 - 8, fill(0xFF20B477)); c.restore()
def opening(c, t):                                                                                                 # two bells ring from the first frame; the word JINGLE knocks them away
    q = t - bells.start
    for i, (x, y, r) in enumerate(((345, 960, 168), (735, 1010, 190))):
        if q < 0: bell(c, x, y, r, .085 * math.sin(t * 9.5 + i * .9))
        elif q < .5: s = -1 if i == 0 else 1; bell(c, x, y, r, s * q * 2.2, s * 1900 * q, -500 * q + 3600 * q * q + .1, 1)
def fallen(k, kick, q):
    """Where a letter is q seconds after the knock: thrown up, down onto the snow, one small bounce, then still, half sunk."""
    vx, vy, w, floor = kick; l, a, r, b = k.ink; y0 = (a + b) / 2; g_ = 5200; T = (-vy + math.sqrt(vy * vy + 2 * g_ * (floor - y0))) / g_
    if q < T: return moved(k.path, vx * q, vy * q + g_ / 2 * q * q, 1, (l + r) / 2, y0, w * q)
    u = min(q - T, .16); return moved(k.path, vx * (T + u * .5), floor - y0 - 900 * u * (1 - u / .16), 1, (l + r) / 2, y0, w * (T + u * .4))
def hill(c, dy=0):
    p = sk.Path(); p.moveTo(-30, H + 40); [p.lineTo(x, HILL(x) + dy) for x in range(-30, W + 40, 20)]; p.lineTo(W + 40, H + 40); p.close(); ink(c, p, 0xFFF4F8FF, 9, drop=0)
def one(c, t):
    rays(c, REDS, t * .12, cy=760); snow(c, t); hill(c); q = t - hit
    if q >= 0: [ink(c, fallen(k, kick, q), SPOKEN) for k, kick in zip(xmas.words[0]['letters'], KICK)]              # NOT lands on the word and knocks its letters into the snow
    p = sk.Path(); p.moveTo(-30, H + 40); [p.lineTo(x, HILL(x) + 190 + 14 * math.sin(x / 50)) for x in range(-30, W + 40, 15)]; p.lineTo(W + 40, H + 40); p.close(); c.drawPath(p, fill(0xFFD5E6F8))
    opening(c, t); ask.draw(c, t); ringing(c, t); never.draw(c, t); (xmas if q < 0 else nope).draw(c, t)

# ---------------------------------------------------------------- 2. the year: drums lock on "eighteen", "fifty", "seven"
y18, y50, y7 = (h[1] for h in voice.find('eighteen fifty seven')); T2 = fr(141)
said_in = Say(film, voice, 'In', ['IN'], y=560, size=190, after=4.9); year = Reel(film, '1857', 272, 905, [y18, y18, y50, y7], T2, until=voice.end('eighteen fifty seven'))
def two(c, t):
    left = 169 * clamp((y7 - t) / (y7 - T2)) ** 1.6; at = 1857 + left; rays(c, BLUES, -left * .05 - t * .1, cy=905); said_in.draw(c, t)
    c.drawRect(sk.Rect.MakeLTRB(-20, 1250, W + 20, 1530), fill(INK)); c.drawRect(sk.Rect.MakeLTRB(-20, 1262, W + 20, 1518), fill(PAPER))            # the ruler of years runs back with it
    for n in range(int(at) - 14, int(at) + 16):
        x = 540 + (n - at) * 66; ten = n % 10 == 0; c.drawLine(x, 1264, x, 1320 + 50 * ten, pen(INK, 13 if ten else 6))
        if ten: c.drawPath(lt.shape(film.face, str(n)).place(78, x, 1440, align=.5, center_ink=True).path, fill(INK))
    p = sk.Path(); p.moveTo(540, 1346); p.lineTo(488, 1236); p.lineTo(592, 1236); p.close(); ink(c, p, RED, 8); year.draw(c, t)

# ---------------------------------------------------------------- 3. the songwriter: words ride the stave like boats
sp = voice.at('James Lord'); T3 = voice.at('an American'); T4 = voice.at('published')
lines = [(Ride(film, voice, 'AN AMERICAN', 112), 590, 0), (Ride(film, voice, 'SONGWRITER', 116), 940, .32), (Ride(film, voice, 'NAMED', 120), 1290, .6)]
names = [(Ride(film, voice, 'JAMES LORD', 124), 740, .1), (Ride(film, voice, 'PIERPONT', 148), 1140, .45)]
def stave(c, t, y, ph, shift=0., gap=44):
    for i in range(-2, 3):
        pts = wave(-60, W + 60, y + i * gap, 44, 1050, t * .55 + ph); p = sk.Path(); p.addPoly([sk.Point(float(a) + shift, float(b)) for a, b in pts], False); c.drawPath(p, pen(0xFF06382C, 9))
    for n in range(3):                                                                                             # notes float past between the words
        x = (n * 460 + 1500 - t * 330 + ph * 900) % 1400 - 160; k = (n * 2 + int(ph * 10)) % 4 - 2; yy = y + k * gap + 44 * math.sin(2 * math.pi * (x / 1050 - t * .55 - ph)); c.save(); c.translate(x + shift, yy); c.rotate(-18)
        c.drawOval(sk.Rect.MakeLTRB(-32, -23, 32, 23), fill(0xFF06382C)); c.rotate(18); c.drawLine(28, -8, 28, -140, pen(0xFF06382C, 10)); c.restore()
def three(c, t):
    rays(c, GREENS, t * .1, cx=200, cy=1500); q = clamp((t - (sp - .2)) / .2 + 1e-6); swap = -1300 * q * q
    for r, y, ph in (lines if q < 1 else names):
        s = swap if q < 1 else 0; stave(c, t, y, ph, s)
        c.save(); c.translate(s, 0); r.draw(c, t, wave(-400, W + 400, y, 44, 1050, t * .55 + ph), 400 + film.cx + 14 * math.sin(t * 2 + ph * 9)); c.restore()
film.blur(sp - .2, .2, 16)

# ---------------------------------------------------------------- 4. the title: the film plays inside the words, then the words open
small = Say(film, voice, 'published a song titled', ['PUBLISHED', 'A SONG TITLED'], top=300, size=92, gap=44, colour=WHITE)
title = Say(film, voice, 'One Horse Open Sleigh.', ['ONE', 'HORSE', 'OPEN', 'SLEIGH'], top=578, width=838, gap=44); T5 = title.start; OPEN = voice.end('One Horse Open Sleigh.') - .10
def sheet(c, t):
    rays(c, CREAMS, t * .08, cy=1000); far = (t - T4) / .95 * 1500                                                 # the tune prints itself across the page
    for j, y in enumerate((700, 960, 1220, 1480, 1740)):
        for i in range(-2, 3): c.drawLine(40, y + i * 30, W - 40, y + i * 30, pen(0xFFDDBB74, 5))
        for n in range(9):
            x = 110 + n * 108; d = far - x - j * 60; k = clamp(d / 70); pop = k * (1 + .5 * math.sin(k * math.pi)); yy = y + ((n * 5 + j * 3) % 7 - 3) * 15
            if d > 0: c.save(); c.translate(x, yy); c.scale(pop, pop); c.drawLine(20, -4, 20, -88, pen(0xFF9A6A2E, 7)); c.rotate(-18); c.drawOval(sk.Rect.MakeLTRB(-23, -16, 23, 16), fill(0xFF9A6A2E)); c.restore()
    small.draw(c, t)

# ---------------------------------------------------------------- 5. words along the arc of the Earth, then the plain captions
OUT = voice.at('impressing'); arcs = [(Ride(film, voice, 'IT WAS ABOUT', 88, fall=.7), 1330), (Ride(film, voice, 'RACING', 150, fall=.6), 1190), (Ride(film, voice, 'HORSE-DRAWN', 96, fall=.7), 1045), (Ride(film, voice, 'SLEIGHS', 140, fall=.6), 910)]
caps = Captions(film, voice, y=640, size=104, off=[(0, OUT), (voice.at('snowbank'), 99)]); film.blur(OUT - .02, .34, 14)
bank = voice.at('snowbank'); end = Say(film, voice, 'snowbank.', ['SNOW', 'BANK!'], top=318, width=780, gap=50, colour=WHITE); PUFF = [(R.uniform(-60, W + 60), R.uniform(0, 1), R.uniform(16, 60)) for _ in range(44)]
DRIFT = lambda x: 1262 + 52 * math.sin(x / 170 + 1.2) + 22 * math.sin(x / 71)
film.blur(bank - .1, .9, 10); film.blur(voice.at('crashing'), .6, 4)
def rainbow(c, t):
    gone = clamp((t - OUT) / .3)
    if t >= arcs[0][0].on[0] and gone < 1:
        for n, (r, rad) in enumerate(arcs):
            pts = arch(film.cx, 1690, rad, -178, -2); mid = motion.Polyline(pts).length / 2; r.draw(c, t, pts, mid + 34 * math.sin(t * 1.7 + n * .8) + (-1) ** n * 1700 * gone ** 2)
def ride(c, t, window):
    b = voice.at('crashing'); q = clamp((t - b) / (bank - b)); h = t - bank; c.save()
    if q > 0:                                                                                                      # it tips and rushes at us, then stops dead in the snow
        k, turn, j = (1 + .5 * q * q, -8 * q * q, 10 * q) if h < 0 else (1.02 + .4 * math.exp(-h * 16), -3 - 5 * math.exp(-h * 5) * math.cos(h * 24), 34 * math.exp(-h * 7))
        k = max(k, cover(film.size, math.radians(turn), 540, 1150) * (1.02 + j / 540)); c.translate(540 + j * math.sin(t * 71), 1150 + j * math.sin(t * 59)); c.rotate(turn); c.scale(k, k); c.translate(-540, -1150)
    window.picture(c, t); c.restore(); rainbow(c, t)
    caps.draw(c, t)
    if h > -.1:
        up = 1 - clamp((h + .1) / .14); lift = 800 * up ** 2 - 90 * math.exp(-max(h, 0) * 7) * math.sin(max(h, 0) * 20); p = sk.Path(); p.moveTo(-40, H + 900)
        [p.lineTo(x, DRIFT(x) + lift) for x in range(-40, W + 60, 20)]; p.lineTo(W + 60, H + 900); p.close(); ink(c, p, 0xFFF4F8FF, 10, drop=0)
        p = sk.Path(); p.moveTo(-40, H + 900); [p.lineTo(x, DRIFT(x + 90) + 250 + lift) for x in range(-40, W + 60, 20)]; p.lineTo(W + 60, H + 900); p.close(); c.drawPath(p, fill(0xFFD5E6F8))
        for i, (x, u, r) in enumerate(PUFF):                                                                       # lumps thrown up by the crash fall back into the drift
            vx, vy = (x - 540) * 1.5, -900 - 1500 * u; X, Y = x + vx * max(h, 0), DRIFT(x) + vy * max(h, 0) + 2700 * max(h, 0) ** 2
            if h > 0 and Y < DRIFT(clamp(X, 0, W)) + 30: c.drawCircle(X, Y, r + 8, fill(INK)); c.drawCircle(X, Y, r, fill(0xFFF4F8FF))
        end.draw(c, t)

def make(clip):
    window = Window(title, clip, T5, OPEN, .4, through='SLEIGH', focus=(.49, .635), pin=(.5, .545), zoom=1.3)
    def edge(c, p, draw, t):                                                                                       # the next picture comes in behind a wavy edge
        x = W + 90 - (W + 260) * p; q = sk.Path(); q.moveTo(W + 400, -50); [q.lineTo(x + 60 * math.sin(y / 150 + t * 9), y) for y in range(-50, H + 60, 30)]; q.lineTo(W + 400, H + 60); q.close()
        c.save(); c.clipPath(q, doAntiAlias=True); draw(c, t); c.restore(); q2 = sk.Path(); q2.addPoly([sk.Point(x + 60 * math.sin(y / 150 + t * 9), y) for y in range(-50, H + 60, 30)], False); c.drawPath(q2, pen(INK, 20))
    def scene(c, t):
        if t < T2: one(c, t)
        elif t < T3 + .02: two(c, t)
        elif t < T4 - .2: three(c, t)
        elif t < T4 - 1e-6:
            three(c, t); p = 1 - (1 - clamp((t - T4 + .2) / .2)) ** 3; c.save(); c.translate(0, (H + 60) * (1 - p)); c.drawRect(sk.Rect.MakeLTRB(-20, -22, W + 20, 0), fill(INK)); c.clipRect(sk.Rect.MakeWH(W, H)); sheet(c, t); c.restore()
        elif t < T5: sheet(c, t)
        elif t < OPEN + .4: sheet(c, t); window.draw(c, t); rainbow(c, t)
        else: ride(c, t, window)
        if T3 - .2 < t < T3 + .02: edge(c, smooth((t - T3 + .2) / .22), three, t)
    return scene
film.blur(T3 - .2, .25, 16); film.blur(T4 - .2, .2, 16)

if __name__ == '__main__':
    with ft.clip(HERE / 'footage/ride.mp4', 0, 250, max_mib=2400) as clip:
        scene = make(clip)
        if sys.argv[1] == '--check': M.report(film.check(sys.argv[2], scene))
        elif sys.argv[1] == '--stills':
            os.makedirs(sys.argv[2], exist_ok=True); [film.still(scene, fr(int(n)), f'{sys.argv[2]}/f{int(n):04d}.jpg') for n in sys.argv[3:]]
        else:
            film.render(scene, sys.argv[1], SECONDS, audio=sys.argv[2] if len(sys.argv) > 2 else None); M.report(film.check(sys.argv[1], scene))
