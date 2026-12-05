"""2.5D motion from one painted still, with no video model (look.md, Motion).

A shot is a painted plate from refs/ plus its depth map (film/depth/, made by tools/depth.py). Each frame:
  1. effects are painted onto a copy of the plate in its own pixel space, so they sit in the scene and move with it:
     the painted water itself carried along its course (Stream), rings and shimmer on the basins (Pool), white water
     where it lands (Churn), spray, cloth swaying, light shafts, haze and steam, dust, drips;
  2. the plate is cut into depth layers (Layers), each with the background hidden behind nearer things filled in,
     and a camera (Rig) films them: framing, roll, a dolly and a sideways move with real parallax (near layers slide
     over far ones instead of stretching), with motion blur and depth of field;
  3. a lens finish (Lens): bloom, a little chromatic aberration, vignette and film grain.
Everything is a function of the frame time t and fixed seeds, so every frame can be rebuilt exactly.
Sizes are plate pixels unless they say otherwise; speeds are per second.
"""
import subprocess
import numpy as np
import cv2
from PIL import Image

OUT_W, OUT_H, FPS = 1920, 1080, 24
SHUTTER = 0.5 / FPS  # a 180-degree shutter


# ---------------------------------------------------------------- small helpers
def smooth(x):
    """Smootherstep 0..1."""
    x = np.clip(x, 0.0, 1.0)
    return x * x * x * (x * (6 * x - 15) + 10)


def lerp(a, b, t):
    return a + (b - a) * t


def load_plate(path):
    return np.asarray(Image.open(path).convert('RGB'), dtype=np.float32) / 255.0


def load_depth(path, size, blur=1.0):
    """The 16-bit depth map, resized to the plate (0 far .. 1 near)."""
    d = np.asarray(Image.open(path), dtype=np.float32) / 65535.0
    d = cv2.resize(d, size, interpolation=cv2.INTER_CUBIC)
    return cv2.GaussianBlur(d, (0, 0), blur) if blur else d


def poly_mask(shape, polys, feather=0.0):
    """A soft mask from polygons in plate pixels."""
    m = np.zeros(shape[:2], np.float32)
    for p in polys:
        cv2.fillPoly(m, [np.asarray(p, np.int32)], 1.0)
    return cv2.GaussianBlur(m, (0, 0), feather) if feather else m


def screen(img, layer):
    """Screen blend: light added without blowing out."""
    return 1.0 - (1.0 - img) * (1.0 - np.clip(layer, 0, 1))


def blur(img, sigma):
    """Gaussian blur; wide ones are done at half size."""
    if sigma <= 0:
        return img
    if sigma < 2.5:
        return cv2.GaussianBlur(img, (0, 0), sigma)
    h, w = img.shape[:2]
    small = cv2.resize(img, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(small, (0, 0), sigma / 2), (w, h), interpolation=cv2.INTER_LINEAR)


def disk(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


class Noise:
    """A seeded, tileable fractal noise texture (0..1), sampled with offsets and scales; wraps at the edges."""

    def __init__(self, seed, size=512, octaves=5, base=4, persistence=0.55):
        rng = np.random.default_rng(seed)
        acc = np.zeros((size, size), np.float32)
        amp, tot = 1.0, 0.0
        for o in range(octaves):
            n = base * 2 ** o
            g = rng.random((n, n)).astype(np.float32)
            g = np.pad(g, 2, mode='wrap')
            s = size / n
            up = cv2.resize(g, (int(round((n + 4) * s)),) * 2, interpolation=cv2.INTER_CUBIC)
            k = int(round(2 * s))
            acc += amp * up[k:k + size, k:k + size]
            tot += amp
            amp *= persistence
        acc /= tot
        self.tex = (acc - acc.min()) / (acc.max() - acc.min())
        self.size = size

    def sample(self, xs, ys):
        """Sample at texture coordinates (arrays, in texels; wrap)."""
        return cv2.remap(self.tex, (xs % self.size).astype(np.float32), (ys % self.size).astype(np.float32),
                         cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


# ---------------------------------------------------------------- effects, in plate pixels
class Region:
    """A rectangle of the plate an effect works in, with its pixel grid."""

    def __init__(self, x0, y0, x1, y1, shape=None):
        if shape is not None:
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, shape[1]), min(y1, shape[0])
        self.x0, self.y0, self.x1, self.y1 = int(x0), int(y0), int(x1), int(y1)
        self.ys, self.xs = np.mgrid[self.y0:self.y1, self.x0:self.x1].astype(np.float32)

    @property
    def sl(self):
        return np.s_[self.y0:self.y1, self.x0:self.x1]


def displace(img, region, dx, dy):
    """Move the pixels of a region by a displacement field (pixels), sampling from the image as it was."""
    img[region.sl] = cv2.remap(img, region.xs - dx, region.ys - dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


class Stream:
    """Water running along its painted course: a spout's jet, or a sheet pouring over a basin's lip.

    The painted water itself moves: the plate is unrolled along the course (s along it, n across it), its fine
    detail (streaks, glints, the gaps where the stone shows through) is split from its broad shading, and that
    detail is carried down the course, speeding up as it falls (v = sqrt(v0^2 + 2 a s)). The broad shading stays
    as painted, so the stream keeps its place and its light. To run for ever the detail is made seamless along the
    course, two copies half a cycle apart blended by position (not crossfaded in time, so nothing pulses), and
    narrow lanes across the stream run out of step so no repeat shows. Three samples across the shutter give the
    streaking of fast water on film.
    """

    def __init__(self, plate, path, half_width, v0, accel, seed, gain=1.2, feather=2.0, env_sigma=7.0):
        path = np.asarray(path, np.float32)
        knots = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(path, axis=0).T))])
        S = float(knots[-1])
        ss = np.arange(0, np.ceil(S) + 1, dtype=np.float32)
        px = np.interp(ss, knots, path[:, 0]).astype(np.float32)
        py = np.interp(ss, knots, path[:, 1]).astype(np.float32)
        if len(ss) > 12:  # round the polyline's corners
            k = np.ones(9, np.float32) / 9
            px[4:-4], py[4:-4] = np.convolve(px, k, 'valid'), np.convolve(py, k, 'valid')
        tx, ty = np.gradient(px), np.gradient(py)
        tl = np.hypot(tx, ty)
        tx, ty = tx / tl, ty / tl
        nx, ny = ty, -tx  # across the stream (for water falling straight down, +n points left)
        hw0, hw1 = half_width if isinstance(half_width, (tuple, list)) else (half_width, half_width)
        W = int(np.ceil(max(hw0, hw1) + 2 * feather + 3))
        nn = np.arange(-W, W + 1, dtype=np.float32)
        tile = cv2.remap(plate, px[None, :] + nn[:, None] * nx[None, :], py[None, :] + nn[:, None] * ny[None, :],
                         cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        ks = int(env_sigma * 6) | 1
        env = cv2.GaussianBlur(tile, (ks, 1), env_sigma, borderType=cv2.BORDER_REFLECT)
        self.detail = (tile - env).astype(np.float32)  # rows: n + W, columns: s
        # every plate pixel near the course, in course coordinates
        self.r = Region(px.min() - W - 2, py.min() - W - 2, px.max() + W + 3, py.max() + W + 3, plate.shape)
        X, Y = self.r.xs.ravel(), self.r.ys.ravel()
        best = np.full(X.shape, np.inf, np.float32)
        idx = np.zeros(X.shape, np.int32)
        for i in range(len(ss)):
            d2 = (X - px[i]) ** 2 + (Y - py[i]) ** 2
            b = d2 < best
            best[b], idx[b] = d2[b], i
        dx, dy = X - px[idx], Y - py[idx]
        s = (ss[idx] + dx * tx[idx] + dy * ty[idx]).reshape(self.r.xs.shape)
        n = (dx * nx[idx] + dy * ny[idx]).reshape(self.r.xs.shape)
        self.s = np.clip(s, 0, S).astype(np.float32)
        self.row = (n + W).astype(np.float32)
        hw = hw0 + (hw1 - hw0) * self.s / S
        self.mask = (smooth((hw - np.abs(n)) / (2 * feather) + 0.5) * smooth(s / 4.0 + 0.5) *
                     smooth((S - s) / 4.0 + 0.5)).astype(np.float32)
        self.v0, self.a, self.S = float(v0), float(accel), S
        self.T = float(self.tau(S))
        self.tau_s = self.tau(self.s).astype(np.float32)
        rng = np.random.default_rng(seed)
        lanes = rng.random(64).astype(np.float32)
        u = self.row / 4.0  # lanes about 4 px wide
        i0 = np.floor(u).astype(np.int32) % 64
        f = smooth(u - np.floor(u))
        self.lane = lerp(lanes[i0], lanes[(i0 + 1) % 64], f).astype(np.float32)
        self.D0 = cv2.remap(self.detail, self.s, self.row, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        self.gain = gain

    def tau(self, s):
        """Seconds the water takes to run s pixels from the start of the course."""
        return (np.sqrt(self.v0 ** 2 + 2 * self.a * s) - self.v0) / self.a

    def s_at(self, tau):
        return (self.v0 * tau + 0.5 * self.a * tau * tau).astype(np.float32)

    def apply(self, img, t):
        T = self.T
        acc = np.zeros(self.D0.shape, np.float32)
        for ts in (t - SHUTTER / 2, t, t + SHUTTER / 2):
            phase = T * (self.lane + 0.08 * np.sin(0.7 * ts + 6.283 * self.lane))
            ta = np.mod(self.tau_s - ts + phase, T)
            w = 1 - np.abs(2 * ta / T - 1)
            tb = np.mod(ta + T / 2, T)
            da = cv2.remap(self.detail, self.s_at(ta), self.row, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            db = cv2.remap(self.detail, self.s_at(tb), self.row, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            acc += (w[..., None] * da + (1 - w)[..., None] * db) / np.sqrt(w * w + (1 - w) ** 2)[..., None]
        img[self.r.sl] += (self.gain * self.mask)[..., None] * (acc / 3 - self.D0)


class Pool:
    """A basin's still water: the painted reflections drift and shimmer, and rings spread from where streams land.

    rings: (x, y, flatten, wavelength, speed, amplitude, reach) per landing point; flatten is the ellipse's height
    over its width (the water is seen at a low angle). Rings are a displacement of the painted surface, so they bend
    its reflections, with a faint light on each crest.
    """

    def __init__(self, plate, poly, seed, drift=(0.0, 0.0), shimmer=0.8, rings=(), crest=0.10, feather=4):
        p = np.asarray(poly)
        self.r = Region(p[:, 0].min() - 8, p[:, 1].min() - 8, p[:, 0].max() + 8, p[:, 1].max() + 8, plate.shape)
        sub = [[(x - self.r.x0, y - self.r.y0) for x, y in poly]]
        self.mask = poly_mask((self.r.y1 - self.r.y0, self.r.x1 - self.r.x0), sub, feather)
        self.noise = Noise(seed, size=256, octaves=4, base=8)
        self.wobble = Noise(seed + 7, size=128, octaves=3, base=4)
        self.drift, self.shimmer, self.rings, self.crest = drift, shimmer, rings, crest

    def apply(self, img, t):
        X, Y = self.r.xs, self.r.ys
        xs, ys = (X - self.r.x0) * 0.55, (Y - self.r.y0) * 2.2  # waves foreshortened: squashed vertically
        a = self.noise.sample(xs - self.drift[0] * t, ys - self.drift[1] * t)
        b = self.noise.sample(xs * 0.8 + 0.7 * self.drift[0] * t + 61, ys + 1.3 * t * 9 + 120)
        dx = (a - 0.5) * 2 * self.shimmer
        dy = (b - 0.5) * 2 * self.shimmer * 0.5
        light = np.zeros_like(dx)
        for cx, cy, flat, lam, speed, amp, reach in self.rings:
            rx, ry = X - cx, (Y - cy) / flat
            r = np.sqrt(rx * rx + ry * ry) + 1e-3
            ang = np.arctan2(ry, rx)
            jit = self.wobble.sample(ang * 20.0 + 64, r * 0.05 - t * 2.0)  # rings uneven round their edge
            ph = 6.283 * (r - speed * t) / lam + 2.5 * jit
            env = np.exp(-r / reach) * smooth(r / (0.6 * lam)) * (0.55 + 0.9 * jit)
            w = amp * np.sin(ph) * env
            dx += w * rx / r
            dy += w * ry / r * flat
            light += env * np.maximum(np.cos(ph), 0) ** 6
        displace(img, self.r, dx * self.mask, dy * self.mask)
        img[self.r.sl] = screen(img[self.r.sl], (self.crest * light * self.mask)[..., None] *
                                np.array([1.0, 0.98, 0.95], np.float32))


class Churn:
    """White water where a stream lands: the painted foam boils (a quick, uneven displacement) and flickers."""

    def __init__(self, plate, centre, radii, seed, amp=2.2, strength=0.16, rate=1.0):
        cx, cy = centre
        rx, ry = radii
        self.r = Region(cx - 2 * rx, cy - 2.5 * ry, cx + 2 * rx, cy + 2 * ry, plate.shape)
        e = ((self.r.xs - cx) / rx) ** 2 + ((self.r.ys - cy) / ry) ** 2
        self.mask = np.exp(-1.4 * e).astype(np.float32)
        self.noise = Noise(seed, size=256, octaves=4, base=8)
        self.amp, self.strength, self.rate = amp, strength, rate

    def apply(self, img, t):
        k = t * self.rate
        xs, ys = (self.r.xs - self.r.x0) * 1.5, (self.r.ys - self.r.y0) * 3.0
        a = self.noise.sample(xs + 70 * k, ys - 35 * k)
        b = self.noise.sample(xs - 55 * k + 90, ys - 50 * k + 40)
        displace(img, self.r, (a - 0.5) * 2 * self.amp * self.mask, (b - 0.5) * self.amp * self.mask)
        foam = smooth((a * b - 0.22) / 0.2) * self.mask * self.strength
        img[self.r.sl] = screen(img[self.r.sl], foam[..., None] * np.array([0.96, 0.97, 1.0], np.float32))


class Spray:
    """Droplets thrown up where water lands, falling back: short bright streaks (their motion in one exposure)."""

    def __init__(self, sources, rate, seed, life=(0.15, 0.4), up=(40, 150), side=60, gravity=1600, strength=0.75):
        self.sources = sources  # (x, y, half spread)
        self.rate, self.seed, self.life, self.up, self.side = rate, seed, life, up, side
        self.g, self.strength = gravity, strength

    def apply(self, img, t):
        for j, (x0, y0, spread) in enumerate(self.sources):
            pad = 90
            r = Region(x0 - spread - pad, y0 - pad, x0 + spread + pad, y0 + 30, img.shape)
            layer = np.zeros((r.y1 - r.y0, r.x1 - r.x0), np.float32)
            for k in range(int(np.floor((t - self.life[1]) * self.rate)), int(np.floor(t * self.rate)) + 1):
                rng = np.random.default_rng([self.seed, j, k + 1_000_000])
                t0 = (k + rng.random()) / self.rate
                life = rng.uniform(*self.life)
                age = t - t0
                if not 0 <= age <= life:
                    continue
                sx = x0 + rng.uniform(-spread, spread)
                vx, vy = rng.uniform(-self.side, self.side), -rng.uniform(*self.up)
                pts = []
                for a in (age - SHUTTER / 2, age + SHUTTER / 2):
                    a = max(a, 0.0)
                    pts.append(((sx + vx * a - r.x0) * 4, (y0 + vy * a + 0.5 * self.g * a * a - r.y0) * 4))
                k_a = self.strength * (1 - age / life) * rng.uniform(0.5, 1.0)
                cv2.line(layer, tuple(int(v) for v in pts[0]), tuple(int(v) for v in pts[1]), float(k_a),
                         1 + int(rng.random() < 0.3), lineType=cv2.LINE_AA, shift=2)
            layer = cv2.GaussianBlur(layer, (0, 0), 0.6)
            img[r.sl] = screen(img[r.sl], layer[..., None] * np.array([0.95, 0.97, 1.0], np.float32))


class ClothSway:
    """Hanging cloth swinging on its line: the displacement grows from the top edge down, in the cloth's mask."""

    def __init__(self, plate, box, top, amp, period, seed):
        x0, y0, x1, y1 = box
        pad = 24
        self.r = Region(x0 - pad, y0 - pad, x1 + pad, y1 + pad, plate.shape)
        crop = plate[self.r.sl]
        hsv = cv2.cvtColor((crop * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32) / 255.0
        # cloth: pale and low in saturation, against ochre plaster and dark timber
        m = smooth((hsv[..., 2] - 0.42) / 0.25) * smooth((0.42 - hsv[..., 1]) / 0.2)
        box_m = np.zeros_like(m)
        box_m[y0 - self.r.y0:y1 - self.r.y0, x0 - self.r.x0:x1 - self.r.x0] = 1
        m = cv2.dilate(m * box_m, np.ones((9, 9), np.uint8))
        self.mask = cv2.GaussianBlur(m, (0, 0), 6)
        self.prof = smooth((self.r.ys - top) / max(y1 - top, 1)) ** 1.2
        self.amp, self.period = amp, period
        self.phase = np.random.default_rng(seed).random() * 6.283

    def apply(self, img, t):
        w = 6.283 * t / self.period + self.phase
        lag = (self.r.ys - self.r.y0) * 0.012  # the hem lags behind the top, so the cloth ripples
        dx = self.amp * self.prof * (np.sin(w - lag) + 0.35 * np.sin(2.3 * w + 1.7 - lag)) * self.mask
        dy = 0.25 * self.amp * self.prof * np.sin(2 * w - lag) * self.mask
        displace(img, self.r, dx, dy)


class LightShaft:
    """Sunlight falling in shafts through haze: streaks along the light's direction, drifting slowly, dimming a
    little now and then as if thin cloud passed the sun."""

    def __init__(self, plate, poly, direction, colour, strength, seed, feather=60):
        p = np.asarray(poly)
        self.r = Region(p[:, 0].min(), p[:, 1].min(), p[:, 0].max(), p[:, 1].max(), plate.shape)
        sub = [[(x - self.r.x0, y - self.r.y0) for x, y in poly]]
        self.mask = poly_mask((self.r.y1 - self.r.y0, self.r.x1 - self.r.x0), sub, feather)
        d = np.asarray(direction, np.float32)
        d /= np.linalg.norm(d)
        self.along = (self.r.xs * d[0] + self.r.ys * d[1])
        self.across = (self.r.xs * -d[1] + self.r.ys * d[0])
        self.noise = Noise(seed, size=512, octaves=4, base=4)
        self.haze = Noise(seed + 1, size=512, octaves=5, base=4)
        self.colour = np.array(colour, np.float32)
        self.strength = strength

    def level(self, t):
        return 0.88 + 0.08 * np.sin(t * 0.55 + 1.0) + 0.04 * np.sin(t * 1.37 + 2.0)

    def apply(self, img, t):
        rays = self.noise.sample(self.across * 0.35 + t * 2.0, self.along * 0.012)
        rays = smooth((rays - 0.35) / 0.5)
        haze = self.haze.sample(self.r.xs * 0.25 + t * 6, self.r.ys * 0.25 - t * 9)
        light = self.strength * self.level(t) * self.mask * (0.55 * rays + 0.45 * haze)
        img[self.r.sl] = screen(img[self.r.sl], light[..., None] * self.colour)


class Smoke:
    """Rising smoke or steam: noise scrolling upwards inside a soft column or area that widens as it rises."""

    def __init__(self, plate, box, colour, strength, rise, seed, column=None):
        self.r = Region(*box, shape=plate.shape)
        h, w = self.r.y1 - self.r.y0, self.r.x1 - self.r.x0
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        if column:  # (x of the source, y of the source, width at the source, width at the top)
            cx, cy, w0, w1 = column
            k = np.clip((cy - self.r.y0 - yy) / max(cy - self.r.y0, 1), 0, 1)
            width = w0 + (w1 - w0) * k
            self.mask = np.exp(-((xx - (cx - self.r.x0)) / width) ** 2) * smooth(k * 4) * (1 - smooth((k - 0.6) / 0.4))
        else:
            self.mask = np.sin(np.pi * xx / w) * np.sin(np.pi * yy / h)
        self.mask = self.mask.astype(np.float32)
        self.noise = Noise(seed, size=256, octaves=5, base=4)
        self.colour = np.array(colour, np.float32)
        self.strength, self.rise = strength, rise

    def apply(self, img, t):
        xs, ys = (self.r.xs - self.r.x0) * 0.45, (self.r.ys - self.r.y0) * 0.45
        n = self.noise.sample(xs + np.sin(ys * 0.02 + t * 0.7) * 12, ys + t * self.rise)
        a = self.strength * self.mask * smooth((n - 0.4) / 0.45)
        img[self.r.sl] = img[self.r.sl] * (1 - a[..., None]) + self.colour * a[..., None]


class Dust:
    """Specks of dust drifting in the light: seeded particles, lit by the light's mask."""

    def __init__(self, plate, shaft, count, seed, size=(1.2, 2.6), strength=0.55):
        rng = np.random.default_rng(seed)
        self.shaft = shaft
        r = shaft.r
        self.p0 = np.stack([rng.uniform(r.x0, r.x1, count), rng.uniform(r.y0, r.y1, count)], 1).astype(np.float32)
        self.vel = np.stack([rng.normal(-3, 4, count), rng.normal(4, 3, count)], 1).astype(np.float32)
        self.wob = rng.uniform(0, 6.283, (count, 3)).astype(np.float32)
        self.size = rng.uniform(*size, count).astype(np.float32)
        self.strength = strength

    def apply(self, img, t):
        r = self.shaft.r
        layer = np.zeros((r.y1 - r.y0, r.x1 - r.x0), np.float32)
        pos = self.p0 + self.vel * t + 14 * np.stack([np.sin(t * 0.5 + self.wob[:, 0]), np.sin(t * 0.37 + self.wob[:, 1])], 1)
        w, h = r.x1 - r.x0, r.y1 - r.y0
        px = (pos[:, 0] - r.x0) % w
        py = (pos[:, 1] - r.y0) % h
        twinkle = 0.55 + 0.45 * np.sin(t * 2.1 + self.wob[:, 2])
        for x, y, s, k in zip(px, py, self.size, twinkle):
            lit = self.shaft.mask[int(y), int(x)]
            if lit > 0.03:
                cv2.circle(layer, (int(x * 4), int(y * 4)), int(s * 4), float(lit * k), -1, lineType=cv2.LINE_AA, shift=2)
        layer = cv2.GaussianBlur(layer, (0, 0), 0.8)
        img[r.sl] = screen(img[r.sl], (self.strength * self.shaft.level(t) * layer)[..., None] *
                           np.array([1.0, 0.92, 0.78], np.float32))


class Drips:
    """Drops falling from the hems of wet cloth, now and then."""

    def __init__(self, sources, every, fall, seed):
        rng = np.random.default_rng(seed)
        self.sources = [(x, y, rng.uniform(0, every)) for x, y in sources]
        self.every, self.fall = every, fall

    def apply(self, img, t):
        for x, y, off in self.sources:
            k = ((t + off) % self.every) / self.every
            if k > 0.5:
                continue
            k = k / 0.5
            yy = y + self.fall * k * k
            a = 0.5 * (1 - k)
            cv2.line(img, (int(x), int(yy)), (int(x), int(yy + 7)), (a + 0.5, a + 0.5, a + 0.52), 2, lineType=cv2.LINE_AA)


# ---------------------------------------------------------------- depth layers and the camera
def fill(values, valid, levels=9):
    """values where valid; elsewhere filled in smoothly from the valid neighbours (push-pull through an image pyramid,
    so every filled value is a weighted mean of real ones)."""
    w = valid.astype(np.float32)
    pyr = [(values * w, w)]
    for _ in range(levels):
        v, w = pyr[-1]
        if min(v.shape) < 4:
            break
        pyr.append((cv2.pyrDown(v), cv2.pyrDown(w)))
    v, w = pyr[-1]
    est = np.full(v.shape, float(values[valid].mean()), np.float32)
    est = np.where(w > 1e-4, v / np.maximum(w, 1e-4), est)
    for v, w in reversed(pyr[:-1]):
        up = cv2.pyrUp(est, dstsize=(v.shape[1], v.shape[0]))
        a = np.clip(w * 2, 0, 1)
        est = (a * (v / np.maximum(w, 1e-4)) + (1 - a) * up).astype(np.float32)
    return np.where(valid, values, est).astype(np.float32)


class Layer:
    def __init__(self, alpha, wdepth, hole, fill_img, box):
        self.alpha, self.wdepth, self.hole, self.fill, self.box = alpha, wdepth, hole, fill_img, box
        self.buf = None

    def rgba(self, img):
        """This layer's picture (straight, not premultiplied) with the background behind nearer things filled in,
        and its alpha, in one 4-channel buffer reused from frame to frame."""
        if self.buf is None:
            self.buf = np.empty(img.shape[:2] + (4,), np.float32)
            self.buf[..., 3] = self.alpha
        np.copyto(self.buf[..., :3], img)
        if self.hole is not None:
            y0, y1, x0, x1 = self.box
            h = self.hole[y0:y1, x0:x1, None]
            b = self.buf[y0:y1, x0:x1, :3]
            b += (self.fill[y0:y1, x0:x1] - b) * h
        return self.buf


class Layers:
    """The plate cut into depth slices at cuts (depth values, far to near) so near things slide over far things.

    Layer k holds everything at or nearer than its own slice (nearer layers are drawn over it). Where something
    nearer stands in front of it with a real step in depth (not a floor that runs smoothly from far to near), a band
    `band` pixels wide behind the nearer thing is inpainted, so a camera move reveals background instead of a smear.
    Each layer is warped by its own depth, filled outward from its slice, so its edges move with it.
    """

    def __init__(self, plate, depth, cuts, band=90, soft=0.008, step=0.025, warp_blur=4.0, ring=4):
        bounds = [-np.inf] + list(cuts) + [np.inf]
        plate8 = (np.clip(plate, 0, 1) * 255 + 0.5).astype(np.uint8)
        dmin = cv2.erode(depth, disk(5))
        self.layers = []
        for k in range(len(bounds) - 1):
            lo, hi = bounds[k], bounds[k + 1]
            valid = (depth > lo) & (depth <= hi)
            if valid.sum() < 2000:
                continue
            wd = cv2.GaussianBlur(fill(depth, valid), (0, 0), warp_blur)
            alpha = np.ones_like(depth) if k == 0 else smooth((depth - lo) / soft + 0.5).astype(np.float32)
            hole, fimg, box = None, None, None
            if np.isfinite(hi):
                # a real step: nearer than the cut, with something at least `step` farther within 5 px
                edge = ((depth > hi) & (dmin <= hi) & (depth - dmin > step)).astype(np.uint8)
                if edge.any():
                    region = cv2.dilate(edge, disk(band)) & (depth > hi).astype(np.uint8)
                    region |= cv2.dilate(edge, disk(ring))  # and a thin ring outside the step, to lose any halo
                    fimg = cv2.inpaint(plate8, region, 6, cv2.INPAINT_TELEA).astype(np.float32) / 255.0
                    hole = cv2.GaussianBlur(region.astype(np.float32), (0, 0), 1.5)
                    ys, xs = np.nonzero(hole > 0.001)
                    box = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1)
            self.layers.append(Layer(alpha, wd, hole, fimg, box))


def defocus(rgba, coc, levels=(0.0, 1.0, 2.0, 3.5, 6.0, 9.5)):
    """Depth of field on one premultiplied layer: each pixel takes the blur its circle of confusion (sigma, output
    pixels) calls for, between precomputed levels."""
    m = rgba[..., 3] > 0.002
    if not m.any():
        return rgba
    lv = np.asarray(levels, np.float32)
    pos = np.interp(np.clip(coc, 0, lv[-1]), lv, np.arange(len(lv))).astype(np.float32)  # fractional level
    lo, hi = float(pos[m].min()), float(pos[m].max())
    i0, i1 = int(np.floor(lo)), int(np.ceil(hi))
    if i1 - i0 == 0 or hi - lo < 0.15:
        return blur(rgba, float(np.interp((lo + hi) / 2, np.arange(len(lv)), lv)))
    pos = np.clip(pos, i0, i1)
    out = np.zeros_like(rgba)
    for i in range(i0, i1 + 1):
        w = np.maximum(1 - np.abs(pos - i), 0)
        out += w[..., None] * blur(rgba, float(lv[i]))
    return out


class Rig:
    """The camera. A pose is a dict: centre and half_w frame the plate (plate pixels); roll (radians); shift is how
    far things one unit of depth nearer than the pivot move on screen (plate pixels: a sideways or vertical move);
    dolly is how much faster they grow (a move forward); pivot is the depth that holds still in the framing.
    Each frame is the average of `samples` poses across the shutter (motion blur), each layer defocused by its
    distance from focus: blur sigma (output pixels) = aperture * |depth - focus|. The warp is worked out on a grid a
    quarter the size (it is smooth) and spread to every pixel."""

    GRID = 4

    def __init__(self, layers, samples=3):
        self.layers = layers.layers
        gw, gh = OUT_W // self.GRID, OUT_H // self.GRID
        u = ((np.arange(gw) + 0.5) / gw * 2 - 1).astype(np.float32)
        v = ((np.arange(gh) + 0.5) / gh * 2 - 1).astype(np.float32)
        self.u, self.v = np.meshgrid(u, v)
        self.samples = samples

    def maps(self, wd, centre, half_w, shift=(0.0, 0.0), dolly=0.0, roll=0.0, pivot=0.0, iters=4, **_):
        """Source pixel in the plate for every output pixel, and the depth found there."""
        f = np.float32
        hw, hh = f(half_w), f(half_w * OUT_H / OUT_W)
        cx, cy = f(centre[0]), f(centre[1])
        cr, sr = f(np.cos(roll)), f(np.sin(roll))
        ox, oy = self.u * hw, self.v * hh
        bx = cx + ox * cr - oy * sr
        by = cy + ox * sr + oy * cr
        sx, sy, dl = f(shift[0]), f(shift[1]), f(dolly)
        qx, qy = bx, by
        for _ in range(iters):  # find the source pixel whose own depth puts it here
            d = cv2.remap(wd, qx, qy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) - f(pivot)
            qx = bx - d * (sx + dl * (bx - cx))
            qy = by - d * (sy + dl * (by - cy))
        d = cv2.remap(wd, qx, qy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        up = lambda a: cv2.resize(a, (OUT_W, OUT_H), interpolation=cv2.INTER_LINEAR)
        return up(qx), up(qy), up(d)

    def render(self, img, pose_at, t, focus, aperture):
        times = [t + SHUTTER * (i / (self.samples - 1) - 0.5) for i in range(self.samples)] if self.samples > 1 else [t]
        poses = [pose_at(x) for x in times]
        mid = len(poses) // 2
        out = np.zeros((OUT_H, OUT_W, 3), np.float32)
        for L in self.layers:
            src = L.rgba(img)
            acc = np.zeros((OUT_H, OUT_W, 4), np.float32)
            for i, p in enumerate(poses):
                qx, qy, d = self.maps(L.wdepth, **p)
                w = cv2.remap(src, qx, qy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
                a = np.clip(w[..., 3:], 0, 1)
                acc[..., :3] += np.clip(w[..., :3], 0, None) * a
                acc[..., 3:] += a
                if i == mid:
                    dw = d
            acc /= len(poses)
            acc = defocus(acc, aperture * np.abs(dw - focus))
            out = out * (1 - acc[..., 3:]) + acc[..., :3]
        return out


class Lens:
    """The finish of a real lens and film: bloom round the highlights, a little colour fringing toward the corners,
    a soft vignette and fine grain that changes every frame."""

    def __init__(self, seed, bloom=0.16, threshold=0.66, vignette=0.24, fringe=1.1, grain=0.017):
        u = ((np.arange(OUT_W) + 0.5) - OUT_W / 2).astype(np.float32)
        v = ((np.arange(OUT_H) + 0.5) - OUT_H / 2).astype(np.float32)
        X, Y = np.meshgrid(u, v)
        r = np.sqrt(X * X + Y * Y) / np.hypot(OUT_W / 2, OUT_H / 2)
        self.vig = (1 - vignette * smooth(r * 1.05) ** 1.4).astype(np.float32)[..., None]
        k = fringe / np.hypot(OUT_W / 2, OUT_H / 2)  # pixels of fringe at the corner
        cx, cy = OUT_W / 2, OUT_H / 2
        self.red = ((X * (1 + k) + cx - 0.5).astype(np.float32), (Y * (1 + k) + cy - 0.5).astype(np.float32))
        self.blue = ((X * (1 - k) + cx - 0.5).astype(np.float32), (Y * (1 - k) + cy - 0.5).astype(np.float32))
        self.seed, self.bloom, self.threshold, self.grain = seed, bloom, threshold, grain

    def apply(self, img, frame):
        lum = img @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        hot = img * smooth((lum - self.threshold) / (1 - self.threshold))[..., None]
        small = cv2.resize(hot, (OUT_W // 4, OUT_H // 4), interpolation=cv2.INTER_AREA)
        glow = 0.6 * cv2.GaussianBlur(small, (0, 0), 5) + 0.4 * cv2.GaussianBlur(small, (0, 0), 20)
        glow = cv2.resize(glow, (OUT_W, OUT_H), interpolation=cv2.INTER_LINEAR)
        img = screen(img, self.bloom * glow * np.array([1.0, 0.93, 0.82], np.float32))
        img = cv2.merge([cv2.remap(img[..., 0], *self.red, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT),
                         img[..., 1],
                         cv2.remap(img[..., 2], *self.blue, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)])
        img = img * self.vig
        rng = np.random.default_rng([self.seed, frame])
        g = cv2.GaussianBlur(rng.standard_normal((OUT_H, OUT_W), dtype=np.float32), (0, 0), 0.65)
        g /= g.std()
        lum = np.clip(img @ np.array([0.2126, 0.7152, 0.0722], np.float32), 0, 1)
        amt = self.grain * (0.45 + 2.2 * lum * (1 - lum))  # grain shows most in the mid-tones
        return img + (g * amt)[..., None]


# ---------------------------------------------------------------- output
def encoder(path, fps=FPS):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OUT_W}x{OUT_H}',
                             '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
                             '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path], stdin=subprocess.PIPE)


def to_bytes(frame):
    return (np.clip(frame, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()
