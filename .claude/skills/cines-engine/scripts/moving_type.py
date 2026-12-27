#!/usr/bin/env python3
"""Moving type on a voice: Cinetic Studio 3.1 (scripts/cinetic) set up for this repo's films.

    from moving_type import Film, Voice, Say, Window, Ride, Reel, Captions
    film  = Film()                                  # 1080x1920 at 30 fps; Film((1920, 1080), 24) for a wide film
    voice = Voice('timing.json')                    # word times from word_times.py (or a Whisper list)
    title = Say(film, voice, 'one horse open sleigh', ['ONE', 'HORSE', 'OPEN', 'SLEIGH'], top=360, width=840)
    def scene(canvas, t): canvas.clear(PAPER); title.draw(canvas, t)
    film.render(scene, 'out/type.mp4', 12.0, audio='out/mix.wav')

What each piece does
  Say       rows of words; every word appears on the frame it is spoken and is yellow while it is spoken
  Window    video playing inside those words, which then opens to the whole frame
  Ride      words bent along a moving curve, each one landing when it is spoken
  Reel      a year or a number that spins and locks digit by digit on the voice
  Captions  the burned-in style: one to three bold words, the spoken one yellow; silent where Say or Ride is on
  Film.check(mp4)   measures, in the finished file, that every word really arrives on its frame

Rules built in: text that is not in the recording is refused; the voice is only read, never changed; words stay inside the
part of a phone screen that apps leave free; type arrives whole on its frame and is still while it is read.
Needs: pip install numpy scipy opencv-python-headless skia-python uharfbuzz; ffmpeg.
"""
import gc, json, math, os, re, subprocess, sys, tempfile, traceback
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / 'cinetic' / 'scripts'))
import cv2, numpy as np, skia as sk                                                                                # noqa: E402
import footage as ft, graphic as g, kinetic as kt, lettering as lt, motion, stage                                  # noqa: E402,F401

__all__ = ['Film', 'Voice', 'Say', 'Window', 'Ride', 'Reel', 'Captions', 'report', 'ink', 'moved', 'wave', 'arch', 'cover', 'clamp', 'smooth', 'INK', 'WHITE', 'SPOKEN',
           'PAPER', 'RED', 'sk', 'np', 'ft', 'g', 'kt', 'lt', 'motion', 'stage']
FACE = HERE.parent / 'assets' / 'fonts' / 'Montserrat-ExtraBold.ttf'
INK, WHITE, SPOKEN, PAPER, RED = 0xFF0B0A10, 0xFFFFFFFF, 0xFFFFD23A, 0xFFFFF3D6, 0xFFE5262B
clamp = lambda x, a=0., b=1.: max(a, min(b, x))
smooth = lambda x: (lambda u: u * u * (3 - 2 * u))(clamp(x))
plain = lambda s: re.sub(r"[^a-z0-9]", '', s.lower().replace('’', "'"))


class Film:
    """The frame: size, rate, typeface, and the box phones leave free of buttons and titles."""

    def __init__(s, size=(1080, 1920), fps=30, face=FACE, safe=None, line=None):
        s.size, s.fps, s.face, (w, h) = tuple(size), fps, str(face), size
        s.safe = safe or ((120, 270, 960, 1500) if h > w else (.05 * w, .06 * h, .95 * w, .94 * h))
        s.cx = (s.safe[0] + s.safe[2]) / 2
        s.line = line or min(w, h) / 1080 * 9              # ink outline, half its drawn width
        s.hot, s.cues, s.late = [], [], []                 # spans that need motion blur; words to verify in the file

    def frame(s, seconds): return int(math.floor(seconds * s.fps + 1e-6))   # never later than the sound
    def snap(s, seconds): return s.frame(seconds) / s.fps

    def size_for(s, text, width=None, height=None, tracking=0.):
        """The type size at which this line is exactly so wide (or its capitals so tall)."""
        l, t, r, b = lt.shape(s.face, text, tracking=tracking).place(100, 0, 0).ink
        return min(100 * a / b for a, b in ((width, r - l), (height, b - t)) if a)

    def row(s, text, size, y, x=None, tracking=0., free=False):
        """One line, centred by its visible ink. Refuses to leave the safe box instead of quietly shrinking."""
        run = lt.shape(s.face, text, tracking=tracking).place(size, s.cx if x is None else x, y, align=.5, center_ink=True)
        if not free and not run.fits(tuple(v + d for v, d in zip(s.safe, (-1, -1, 1, 1)))):
            raise ValueError(f'"{text}" at {size:.0f} px leaves the safe box {s.safe}: ink {[round(v) for v in run.ink]}. Split the row or use size_for().')
        return run

    # ---------------------------------------------------------------- pictures out
    def _surface(s, scene, t, alpha=False):
        w, h = s.size; a = np.zeros((h, w, 4), np.uint8)
        srf = sk.Surface.MakeRasterDirect(sk.ImageInfo.Make(w, h, sk.kRGBA_8888_ColorType, sk.kPremul_AlphaType), a)
        with srf as c:
            if not alpha: c.clear(INK)
            scene(c, t)
        srf.flushAndSubmit(); return a

    def samples(s, t):
        """Motion blur only while something travels; words being read stay sharp."""
        return max([n for a, b, n in s.hot if a - 1e-6 <= t < b - 1e-6], default=1)

    def expect(s, word, seconds, path, colour=SPOKEN):
        """For words your own scene code draws: where the ink should be on its frame, so check() can look."""
        s.cues.append((word, s.frame(seconds), path, colour))

    def blur(s, start, seconds, n=8): s.hot.append((s.snap(start), start + seconds, n))

    def still(s, scene, t, path):
        """One finished frame, with its motion blur. Look at these before rendering."""
        i = s.frame(t); im = stage.expose(lambda q, _: s._surface(scene, q)[..., :3], i, s.fps, s.samples, .5, cut=True)
        cv2.imwrite(str(path), cv2.cvtColor(im, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 93]); return path

    def render(s, scene, out, seconds, audio=None, crf=16, start=0, stop=None, jobs=None):
        """MP4. The shutter opens on the frame, so a cut or a new word is never half seen. Splits the film over the CPU cores."""
        out = Path(out); out.parent.mkdir(parents=True, exist_ok=True); total = round(seconds * s.fps); stop = stop or total; w, h = s.size
        jobs = max(1, min(jobs or os.cpu_count() or 1, (stop - start) // s.fps or 1)) if os.path.isdir('/proc/self/fd') else 1
        with tempfile.TemporaryDirectory(dir=out.parent) as td:
            def part(n):
                a, b = (start + (stop - start) * k // jobs for k in (n, n + 1))
                stage.render(lambda t, i: s._surface(scene, t)[..., :3], Path(td) / f'p{n}.mp4', seconds, w, h, s.fps, s.samples, .5, crf, a, b, cuts=range(total), threads=max(1, 4 // jobs))
            if jobs == 1: part(0)
            else:
                kids = []
                for n in range(jobs):
                    if (pid := os.fork()) == 0:
                        code = 1
                        try:
                            for o in gc.get_objects():                                                              # open clips again: forked copies would share one read position
                                if isinstance(o, ft._Frames): o._file = open(f'/proc/self/fd/{o._file.fileno()}', 'rb'); o._last = None
                            part(n); code = 0
                        except BaseException: traceback.print_exc()
                        finally: sys.stderr.flush(); os._exit(code)
                    kids.append(pid)
                if any([os.waitpid(pid, 0)[1] for pid in kids]): raise RuntimeError('A part of the picture failed; see above.')
            (Path(td) / 'list.txt').write_text(''.join(f"file 'p{n}.mp4'\n" for n in range(jobs)))
            sound = ['-ss', str(start / s.fps), '-i', str(Path(audio).resolve())] if audio else []; keep = ['-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', str((stop - start) / s.fps)] if audio else []
            subprocess.run(['ffmpeg', '-v', 'error', '-f', 'concat', '-i', 'list.txt', *sound, '-map', '0:v', '-c:v', 'copy', *keep, '-movflags', '+faststart', 'film.mp4'], check=True, cwd=td); os.replace(Path(td) / 'film.mp4', out)
        return out

    def layer(s, scene, out, seconds):
        """The type alone on a transparent ground (ProRes 4444 .mov), to lay over footage with ffmpeg overlay."""
        w, h = s.size; out = Path(out); out.parent.mkdir(parents=True, exist_ok=True)
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{w}x{h}', '-r', str(s.fps), '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709',
            '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', str(out)], stdin=subprocess.PIPE)
        for i in range(round(seconds * s.fps)):
            n = s.samples(i / s.fps); a = sum(s._surface(scene, q, True).astype(np.float32) for q in stage.shutter_times(i, s.fps, n, .5, True)) / n
            k = a[..., 3:]; a = np.concatenate([np.where(k > 0, a[..., :3] * 255 / np.maximum(k, 1e-3), 0), k], 2)
            p.stdin.write(np.clip(a + .5, 0, 255).astype(np.uint8).tobytes())
        p.stdin.close()
        if p.wait(): raise RuntimeError('ffmpeg failed')
        return out

    # ---------------------------------------------------------------- measured, not assumed
    def check(s, movie, scene=None, offset=0):
        """Read the finished file back. For every word: how much of its ink is there on its frame, and how much one frame early.
        Pass the scene too, and words on curves and captions are measured as well. A word filled with video has no colour of its
        own, so for it the first figure is how much of the ink changed on that frame."""
        w, h = s.size; want = [(word, f, path, colour) for word, f, path, colour in s.cues]
        for thing in s.late if scene else []:
            for i, on in enumerate(thing.on):
                thing.seen = {}; s._surface(scene, on + .25 / s.fps)
                want.append((thing.text[i], s.frame(on), thing.seen.get(i), thing.spoken))                          # None: said, but not on screen
        need = {f + offset + d for _, f, *_ in want for d in (-1, 0)}; pics = {}; i = 0
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', str(movie), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        while len(b := p.stdout.read(w * h * 3)) == w * h * 3:
            if i in need: pics[i] = np.frombuffer(b, np.uint8).reshape(h, w, 3).astype(np.int16)
            i += 1
        p.wait(); rows = []
        for word, f, path, colour in sorted(want, key=lambda q: q[1]):
            if f + offset >= i: continue                                                                           # spoken after this file ends
            if path is None: rows.append((word, f, 0., 0., False)); continue
            m = np.zeros((h, w), np.uint8); srf = sk.Surface.MakeRasterDirect(sk.ImageInfo.Make(w, h, sk.kAlpha_8_ColorType, sk.kPremul_AlphaType), m)
            with srf as c: c.drawPath(path, sk.Paint(AntiAlias=False, Color=WHITE))
            srf.flushAndSubmit(); m = cv2.erode((m > 0).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0; k = f + offset
            if not m.any() or k not in pics: rows.append((word, f, 0., 0., False)); continue
            rgb = None if colour is None else np.array([colour >> 16 & 255, colour >> 8 & 255, colour & 255]); near = lambda a, b: float((np.abs(a - b).max(1) < 80).mean())
            old = pics.get(k - 1, pics[k] * 0 - 999)[m]; before = near(old, pics[k][m] if rgb is None else rgb); on = 1 - before if rgb is None else near(pics[k][m], rgb)
            rows.append((word, f, on, before, on > .55 and before < .5 * on))
        return rows


class Voice:
    """Word times of a finished recording. Reads word_times.py output, or a list of {word|text|w, start|s, end|e} or [text, start, end]."""

    def __init__(s, source, offset=0.):
        d = json.load(open(source)) if isinstance(source, (str, Path)) else source
        d = d['words'] if isinstance(d, dict) else d; s.words = []
        for w in d:
            if isinstance(w, dict): w = (w.get('disp') or w.get('word') or w.get('text') or w['w'], w.get('s', w.get('start')), w.get('e', w.get('end')))
            s.words.append((w[0].strip(), float(w[1]) + offset, float(w[2]) + offset))

    def find(s, phrase, after=0.):
        """[(word, start, end)] of this phrase as it was spoken, the first time after a moment. Refuses what was not said."""
        # Compared letter by letter: "fifty-seven" may be one word in the recording and two on screen, or the other way round.
        want = [plain(x) for x in phrase.split() if plain(x)]; run = ''.join(want); keys = [plain(w) for w, *_ in s.words]
        for i, (_, a, _) in enumerate(s.words):
            if a < after - 1e-6 or not ''.join(keys[i:i + len(run)]).startswith(run): continue
            when = [(a + (e - a) * n / len(k), a + (e - a) * (n + 1) / len(k)) for k, (_, a, e) in zip(keys[i:], s.words[i:i + len(run)]) for n in range(len(k))]
            out, n = [], 0
            for x in want: out.append((x, when[n][0], when[n + len(x) - 1][1])); n += len(x)
            return out
        raise ValueError(f'"{phrase}" is not in the recording after {after:.2f} s. Put the spoken words on screen, or draw it as a label with film.row().')

    def at(s, phrase, after=0.): return s.find(phrase, after)[0][1]
    def end(s, phrase, after=0.): return s.find(phrase, after)[-1][2]


def ink(canvas, path, fill, line=9, edge=INK, drop=None):
    """The house letter: flat colour, round ink outline, a hard drop below it. fill is ARGB or a function that paints the path."""
    st = sk.Paint(AntiAlias=True, Color=edge, Style=sk.Paint.kStroke_Style, StrokeWidth=2 * line, StrokeJoin=sk.Paint.kRound_Join)
    if line:
        if drop is None: drop = line * .9
        if drop:
            canvas.save(); canvas.translate(0, drop); canvas.drawPath(path, st); canvas.restore()
        canvas.drawPath(path, st)
    fill(canvas, path) if callable(fill) else canvas.drawPath(path, sk.Paint(AntiAlias=True, Color=fill))


def moved(path, dx=0., dy=0., k=1., cx=0., cy=0., turn=0.):
    """A copy scaled by k and turned about (cx, cy), then shifted."""
    c, q = k * math.cos(turn), k * math.sin(turn); out = sk.Path()
    path.transform(sk.Matrix.MakeAll(c, -q, cx + dx - c * cx + q * cy, q, c, cy + dy - q * cx - c * cy, 0, 0, 1), out); return out


class Say:
    """Rows of words that arrive on the voice.

    rows: strings, or (string, size). width sets every unsized row to that width, so short words become the big ones.
    Each word is whole on its first frame, a little large and low, and lands in about four frames.
    """
    def __init__(s, film, voice, phrase, rows, top=None, y=None, width=None, size=None, gap=None, after=0., land=.045, colour=WHITE, spoken=SPOKEN, tracking=0., verify=True):
        s.film, s.colour, s.spoken, s.land = film, colour, spoken, land
        rows = [r if isinstance(r, tuple) else (r, film.size_for(r, width, tracking=tracking) if width else size) for r in rows]
        shown = [w for r, _ in rows for w in r.split()]
        if plain(phrase) != plain(''.join(shown)): raise ValueError(f'The rows show {shown}, but the phrase is "{phrase}".')
        hit = voice.find(' '.join(shown), after)
        tall = [z / film.size_for('H', height=1) for _, z in rows]; gap = gap if gap is not None else 34 * min(film.size) / 1080
        total = sum(tall) + gap * (len(rows) - 1); q = top if top is not None else (y if y is not None else (film.safe[1] + film.safe[3]) / 2) - total / 2
        s.words, n = [], 0
        for (r, z), k in zip(rows, tall):
            base = q + k; x = lt.shape(film.face, r, tracking=tracking)
            run = x.place(z, film.cx, base, align=.5); l, _, R, _ = run.ink; run = x.place(z, film.cx + film.cx - (l + R) / 2, base, align=.5)
            if not run.fits(tuple(v + d for v, d in zip(film.safe, (-1, -1, 1, 1)))): raise ValueError(f'"{r}" at {z:.0f} px leaves the safe box: ink {[round(v) for v in run.ink]}.')
            for part in kt.Phrase(run).parts:
                on, off = film.snap(hit[n][1]), hit[n][2]; s.words.append(dict(ink=part, on=on, end=off, size=z, letters=[c for c in run.clusters if part.start <= c.start < part.start + len(part.text)])); film.blur(on, .14, 10)
                l, _, R, B = part.ink; u = kt._remaining(.25 / film.fps, land)
                if verify: film.expect(part.text, hit[n][1], moved(part.path, 0, .16 * z * u, 1 + .14 * u, (l + R) / 2, B), spoken)
                n += 1
            q += k + gap
        s.start, s.end = s.words[0]['on'], s.words[-1]['end']

    def at(s, t):
        """[(path, is it being spoken, seconds since it arrived, word)] for the words said so far."""
        out = []
        for i, w in enumerate(s.words):
            if t < w['on'] - 1e-6: break
            u = kt._remaining(t - w['on'], s.land); l, a, r, b = w['ink'].ink; nxt = s.words[i + 1]['on'] if i + 1 < len(s.words) else w['end']
            out.append((moved(w['ink'].path, 0, .16 * w['size'] * u, 1 + .14 * u, (l + r) / 2, b) if u else w['ink'].path, t < nxt - 1e-6, t - w['on'], w))
        return out

    def draw(s, canvas, t, fill=None, line=None):
        for path, now, _, _ in s.at(t): ink(canvas, path, fill or (s.spoken if now else s.colour), line or s.film.line)

    def path(s, t):
        p = sk.Path()
        for q, *_ in s.at(t): p.addPath(q)
        return p


class Window:
    """Video inside words. The film behind stays put while the letters are holes in the page; then one stroke of one letter
    grows until it is the whole frame, so the title turns into the shot without a cut.

    clip: footage.clip(...) (open it with `with`). start: the second of this film at which the clip begins.
    focus, zoom: which part of the clip sits behind the words, eased out to the plain frame while the window opens.
    through: the word whose stroke we go through (its thickest one); opens at `open` for `seconds`.
    """
    def __init__(s, say, clip, start, open, seconds=.5, through=None, focus=(.5, .5), pin=(.5, .5), zoom=1.):
        s.say, s.clip, s.start, s.open, s.seconds, s.focus, s.pin, s.zoom, f = say, clip, start, say.film.snap(open), seconds, focus, pin, zoom, say.film
        f.cues = [q[:3] + (None,) if any(q[1] == f.frame(w['on']) and q[0] == w['ink'].text for w in say.words) else q for q in f.cues]
        words = [w for w in say.words if through is None or plain(w['ink'].text) == plain(through)]; w = words[-1]
        l, t, r, b = w['ink'].ink; k = 400 / (b - t); m = np.zeros((int((b - t) * k) + 8, int((r - l) * k) + 8), np.uint8)
        srf = sk.Surface.MakeRasterDirect(sk.ImageInfo.Make(m.shape[1], m.shape[0], sk.kAlpha_8_ColorType, sk.kPremul_AlphaType), m)
        with srf as c: c.translate(4, 4); c.scale(k, k); c.translate(-l, -t); c.drawPath(w['ink'].path, sk.Paint(Color=WHITE))
        srf.flushAndSubmit(); d = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5); mid = np.abs(np.arange(m.shape[1]) - m.shape[1] / 2)[None] / m.shape[1]
        i = np.unravel_index(np.argmax(d * (1 - .3 * mid)), d.shape); s.eye = ((i[1] - 4) / k + l, (i[0] - 4) / k + t); radius = d[i] / k
        far = max(math.dist(s.eye, p) for p in ((0, 0), (f.size[0], 0), (0, f.size[1]), f.size)); s.full = far / radius * 1.08; f.blur(s.open, seconds, 18)

    def picture(s, canvas, t, path=None):
        w, h = s.say.film.size; im = s.clip.at(max(0., t - s.start)); p = smooth((t - s.open) / s.seconds)
        shot = dict(box=(0, 0, w, h), focus=tuple(a + (.5 - a) * p for a in s.focus), pin=tuple(a + (.5 - a) * p for a in s.pin), zoom=s.zoom ** (1 - p))
        if path is None: canvas.drawRect(sk.Rect.MakeWH(w, h), ft.paint(im, **shot))
        else: ft.fill(canvas, im, path, **shot)

    def draw(s, canvas, t):
        """Call after the ground is drawn. Returns True once the video fills the frame."""
        q = (t - s.open) / s.seconds
        if q >= 1: s.picture(canvas, t); return True
        k = s.full ** (clamp(q) ** 1.7); line = s.say.film.line * min(k, 3.)
        paths = [moved(p, k=k, cx=s.eye[0], cy=s.eye[1]) if k > 1 else p for p, *_ in s.say.at(t)]
        for p in paths: ink(canvas, p, INK, line)
        for p in paths: s.picture(canvas, t, p)
        return False


class Ride:
    """Words bent along a curve, letter by letter, each landing on the curve when it is spoken.

    draw(canvas, t, curve, distance): curve is a list of points or motion.Polyline, and may be a new one every frame.
    distance is where the middle of the line sits along the curve; move it and the line travels.
    """
    def __init__(s, film, voice, text, size, after=0., fall=.9, colour=WHITE, spoken=SPOKEN, spoke=None, land=.05):
        s.film, s.size, s.colour, s.spoken, s.fall, s.land = film, size, colour, spoken, fall, land
        s.run = lt.shape(film.face, text).place(size, 0, 0, center_ink=True); s.line = g.TypeOnPath(s.run); s.width = s.line.width
        spans = [m.span() for m in re.finditer(r'\S+', text)]; s.word = [next(i for i, (a, b) in enumerate(spans) if a <= p.start < b) for p in s.line.parts]
        hit = voice.find(spoke or text, after) if voice else [(w, after, after) for w in text.split()]
        if len(hit) != len(spans): raise ValueError('Give every word on the curve its own spoken word (use spoke= for a different spelling).')
        s.on = [film.snap(h[1]) for h in hit]; s.end = hit[-1][2]; s.text = text.split(); s.seen = {}; [film.blur(a, .16, 10) for a in s.on]
        if voice: film.late.append(s)

    def draw(s, canvas, t, curve, distance=None, line=None, extend=True, fill=None):
        s.seen = {}; curve = curve if isinstance(curve, motion.Polyline) else motion.Polyline(curve); now = sum(t >= a - 1e-6 for a in s.on) - 1; seen = []
        for (_, p), i in zip(s.line.pieces(curve, distance, extend=extend), s.word):
            if i > now: continue
            u = kt._remaining(t - s.on[i], s.land); q = moved(p, 0, -s.fall * s.size * u) if u else p; seen.append((q, i == now and t < s.end)); s.seen.setdefault(i, sk.Path()).addPath(q)
        for p, _ in seen: ink(canvas, p, INK, line or s.film.line)                     # all outlines first: letters never cut into each other
        for p, hot in seen: (fill(canvas, p) if fill else canvas.drawPath(p, sk.Paint(AntiAlias=True, Color=s.spoken if hot else s.colour)))
        return now


def cover(size, turn, cx=None, cy=None):
    """The least zoom at which a picture turned about (cx, cy) still fills the frame: no dark corners in a shake."""
    w, h = size; cx, cy = w / 2 if cx is None else cx, h / 2 if cy is None else cy; c, q = math.cos(turn), math.sin(turn); k = 1.
    for x, y in ((0, 0), (w, 0), (0, h), (w, h)):
        X, Y = c * (x - cx) + q * (y - cy), c * (y - cy) - q * (x - cx); k = max(k, X / (w - cx) if X > 0 else -X / cx, Y / (h - cy) if Y > 0 else -Y / cy)
    return k


def wave(x0, x1, y, high, length, phase, step=12): return [(x, y + high * math.sin(2 * math.pi * (x / length - phase))) for x in np.arange(x0, x1 + step, step)]
def arch(cx, cy, r, a=-160, b=-20, step=1.): return [(cx + r * math.cos(math.radians(q)), cy + r * math.sin(math.radians(q))) for q in np.arange(a, b + step, step)]


class Reel:
    """A number on drums, like a date counter: spins, then each group of digits slams home on its own spoken word."""

    def __init__(s, film, text, size, y, locks, start, speed=16., down=True, colour=WHITE, spoken=SPOKEN, until=None):
        s.film, s.text, s.size, s.y, s.speed, s.down, s.colour, s.spoken, s.start = film, text, size, y, speed, 1 if down else -1, colour, spoken, start
        s.locks = [film.snap(a) for a in locks]; s.until = until or max(locks) + .5; assert len(s.locks) == len(text), 'one lock time per digit'
        s.digit = [lt.shape(film.face, c).place(size, 0, 0, align=.5, center_ink=True) for c in '0123456789']; s.pitch = max(d.ink[2] - d.ink[0] for d in s.digit) * 1.10; s.tall = max(d.ink[3] - d.ink[1] for d in s.digit)
        s.x = [film.cx + (i - (len(text) - 1) / 2) * s.pitch for i in range(len(text))]; film.blur(start, max(s.locks) - start + .1, 16)
        if s.x[0] - s.pitch / 2 < film.safe[0] - 1 or s.x[-1] + s.pitch / 2 > film.safe[2] + 1: raise ValueError(f'{text} leaves the safe box; the largest size that fits is {size * (film.safe[2] - film.safe[0]) / (s.pitch * len(text)):.0f}.')
        for c, x, a in zip(text, s.x, s.locks): film.expect(c, a, moved(s.digit[int(c)].path, x, y), spoken)

    def draw(s, canvas, t, window=WHITE):
        hh = s.tall * .74
        for c, x, a in zip(s.text, s.x, s.locks):
            box = sk.Rect.MakeLTRB(x - s.pitch * .47, s.y - hh, x + s.pitch * .47, s.y + hh); rr = sk.RRect.MakeRectXY(box, 26, 26); age = t - a
            canvas.save(); canvas.translate(0, 0 if age < 0 else 26 * math.exp(-age * 11) * math.sin(age * 42) * s.down)
            canvas.drawRRect(rr, sk.Paint(AntiAlias=True, Color=INK, Style=sk.Paint.kStrokeAndFill_Style, StrokeWidth=2 * s.film.line)); canvas.drawRRect(rr, sk.Paint(AntiAlias=True, Color=window))
            canvas.save(); canvas.clipRRect(rr, doAntiAlias=True); far = max(0., -age) * s.speed + int(c); step = s.tall * 1.45
            for n in (math.floor(far), math.floor(far) + 1):
                p = moved(s.digit[n % 10].path, x, s.y + (far - n) * step * -s.down); col = (SPOKEN if s.spoken is None else s.spoken) if age >= 0 and t < s.until else s.colour
                ink(canvas, p, col, s.film.line * .8, drop=0)
            canvas.restore(); canvas.restore()


class Captions:
    """The burned-in caption for stretches where the picture is not made of words. off: [(start, end)] where kinetic type is on."""

    def __init__(s, film, voice, y=1300, size=92, most=3, letters=17, off=(), upper=True):
        s.film, s.y, s.size, s.cards, s.spoken, card = film, y, size, [], SPOKEN, []
        for i, (w, a, b) in enumerate(voice.words):
            if any(p <= a < q for p, q in off):
                if card: s.cards.append(card); card = []
                continue
            if card and (len(card) >= most or a - card[-1][2] > .25 or re.search(r'[.!?,;:]$', card[-1][0]) or len(' '.join(c[0] for c in card) + w) + 1 > letters): s.cards.append(card); card = []
            card.append((w, a, b))
        if card: s.cards.append(card)
        s.made = []
        for n, c in enumerate(s.cards):
            words = [re.sub(r'[.,;:]+$', '', w) for w, *_ in c]; words = [w.upper() if upper else w for w in words]; line = ' '.join(words)
            z = min(size, film.size_for(line, film.safe[2] - film.safe[0])); run = film.row(line, z, y)
            s.made.append((film.snap(c[0][1]), film.snap(min([c[-1][2] + .25] + [q[0][1] for q in s.cards[n + 1:n + 2]] + [p for p, _ in off if p > c[0][1]])), kt.Phrase(run).parts, [film.snap(a) for _, a, _ in c]))

        s.on = [q for m in s.made for q in m[3]]; s.text = [p.text for m in s.made for p in m[2]]; s.seen = {}; film.late.append(s)

    def draw(s, canvas, t):
        base = 0
        for a, b, parts, on in s.made:
            if a - 1e-6 <= t < b - 1e-6:
                now = sum(t >= q - 1e-6 for q in on) - 1; u = kt._remaining(t - a, .04)
                for p in parts: ink(canvas, moved(p.path, k=1 + .1 * u, cx=s.film.cx, cy=s.y), INK, s.film.line)
                for i, p in enumerate(parts): canvas.drawPath(moved(p.path, k=1 + .1 * u, cx=s.film.cx, cy=s.y), sk.Paint(AntiAlias=True, Color=SPOKEN if i == now else WHITE)); s.seen[base + i] = moved(p.path, k=1 + .1 * u, cx=s.film.cx, cy=s.y)
                return
            base += len(parts)


def report(rows):
    bad = [r for r in rows if not r[4]]
    for w, f, on, before, ok in rows: print(f"{'ok  ' if ok else 'LOOK'} {w:14s} frame {f:5d}  {on:4.0%} there on its frame, {before:4.0%} one frame early")
    print(f'{len(rows) - len(bad)} of {len(rows)} words arrive on their frame'); return not bad
