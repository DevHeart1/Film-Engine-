"""2.5D motion from one painted still, with no video model (look.md, Motion).

A shot is a painted plate from refs/ plus its depth map (film/depth/, made by tools/depth.py). Each frame:
  1. effects are painted onto a copy of the plate in its own pixel space (so they sit in the scene and move with it):
     cloth sway, flowing and rippling water, light shafts, haze and smoke, dust, drips;
  2. a camera warps it to 1920x1080: framing (centre and width) plus parallax, where near pixels move further
     than far ones (a sideways shift and a dolly that grows near things faster than far ones).
Everything is a function of the frame time t and fixed seeds, so every frame can be rebuilt exactly.
"""
import subprocess
import numpy as np
import cv2
from PIL import Image

OUT_W, OUT_H, FPS = 1920, 1080, 24


# ---------------------------------------------------------------- small helpers
def smooth(x):
    """Smootherstep 0..1."""
    x = np.clip(x, 0.0, 1.0)
    return x * x * x * (x * (6 * x - 15) + 10)


def lerp(a, b, t):
    return a + (b - a) * t


def load_plate(path):
    return np.asarray(Image.open(path).convert('RGB'), dtype=np.float32) / 255.0


def load_depth(path, size, blur=6.0):
    """The 16-bit depth map, resized to the plate and softened, so edges stretch rather than tear."""
    d = np.asarray(Image.open(path), dtype=np.float32) / 65535.0
    d = cv2.resize(d, size, interpolation=cv2.INTER_CUBIC)
    return cv2.GaussianBlur(d, (0, 0), blur)


def poly_mask(shape, polys, feather=0.0):
    """A soft mask from polygons in plate pixels."""
    m = np.zeros(shape[:2], np.float32)
    for p in polys:
        cv2.fillPoly(m, [np.asarray(p, np.int32)], 1.0)
    return cv2.GaussianBlur(m, (0, 0), feather) if feather else m


def line_mask(shape, path, width, feather):
    m = np.zeros(shape[:2], np.float32)
    cv2.polylines(m, [np.asarray(path, np.int32)], False, 1.0, int(width), lineType=cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), feather)


def screen(img, layer):
    """Screen blend: light added without blowing out."""
    return 1.0 - (1.0 - img) * (1.0 - np.clip(layer, 0, 1))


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

    def __init__(self, x0, y0, x1, y1):
        self.x0, self.y0, self.x1, self.y1 = int(x0), int(y0), int(x1), int(y1)
        self.ys, self.xs = np.mgrid[self.y0:self.y1, self.x0:self.x1].astype(np.float32)

    @property
    def sl(self):
        return np.s_[self.y0:self.y1, self.x0:self.x1]


def displace(img, region, dx, dy):
    """Move the pixels of a region by a displacement field (pixels), sampling from the original image."""
    mx = region.xs - dx
    my = region.ys - dy
    img[region.sl] = cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


class ClothSway:
    """Hanging cloth swinging on its line: the displacement grows from the top edge down, in the cloth's mask."""

    def __init__(self, plate, box, top, amp, period, seed):
        x0, y0, x1, y1 = box
        pad = 24
        self.r = Region(max(x0 - pad, 0), max(y0 - pad, 0), min(x1 + pad, plate.shape[1]), min(y1 + pad, plate.shape[0]))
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


class WaterFall:
    """A stream of water pouring along a path: bright streaks that run downwards, and a churn where it lands."""

    def __init__(self, plate, path, width, speed, seed, strength=0.22):
        p = np.asarray(path, np.float32)
        pad = width * 3
        self.r = Region(max(p[:, 0].min() - pad, 0), max(p[:, 1].min() - pad, 0),
                        min(p[:, 0].max() + pad, plate.shape[1]), min(p[:, 1].max() + pad, plate.shape[0]))
        sub = [(x - self.r.x0, y - self.r.y0) for x, y in path]
        self.mask = line_mask((self.r.y1 - self.r.y0, self.r.x1 - self.r.x0), sub, width, width * 0.35)
        end = sub[-1]
        yy, xx = np.mgrid[0:self.mask.shape[0], 0:self.mask.shape[1]]
        self.splash = np.exp(-(((xx - end[0]) / (width * 1.6)) ** 2 + ((yy - end[1]) / (width * 0.7)) ** 2)).astype(np.float32)
        self.noise = Noise(seed, size=256, octaves=4, base=4)
        self.speed, self.strength = speed, strength

    def apply(self, img, t):
        xs = (self.r.xs - self.r.x0) * 2.2
        ys = (self.r.ys - self.r.y0) * 0.22 - t * self.speed  # stretched along the fall: streaks, moving down
        n = self.noise.sample(xs, ys)
        streak = smooth((n - 0.45) / 0.35)
        churn = self.noise.sample(xs * 0.7 + 97, (self.r.ys - self.r.y0) * 1.3 + t * 40)
        light = self.strength * (streak * self.mask + 0.8 * churn * self.splash)
        img[self.r.sl] = screen(img[self.r.sl], light[..., None] * np.array([0.95, 0.97, 1.0], np.float32))


class WaterSurface:
    """Still water that shimmers: a small rippling displacement and moving glints."""

    def __init__(self, plate, poly, amp, seed, glint=0.12):
        p = np.asarray(poly)
        self.r = Region(p[:, 0].min() - 8, p[:, 1].min() - 8, p[:, 0].max() + 8, p[:, 1].max() + 8)
        sub = [[(x - self.r.x0, y - self.r.y0) for x, y in poly]]
        self.mask = poly_mask((self.r.y1 - self.r.y0, self.r.x1 - self.r.x0), sub, 5)
        self.noise = Noise(seed, size=256, octaves=3, base=8)
        self.amp, self.glint = amp, glint

    def apply(self, img, t):
        xs, ys = (self.r.xs - self.r.x0) * 0.9, (self.r.ys - self.r.y0) * 3.0
        a = self.noise.sample(xs + t * 18, ys)
        b = self.noise.sample(xs * 0.8 - t * 13 + 50, ys + 120)
        displace(img, self.r, (a - 0.5) * 2 * self.amp * self.mask, (b - 0.5) * 2 * self.amp * 0.6 * self.mask)
        g = smooth((a * b - 0.42) / 0.2) * self.mask * self.glint
        img[self.r.sl] = screen(img[self.r.sl], g[..., None])


class LightShaft:
    """Sunlight falling in shafts through haze: streaks along the light's direction, drifting slowly."""

    def __init__(self, plate, poly, direction, colour, strength, seed, feather=60):
        p = np.asarray(poly)
        self.r = Region(max(p[:, 0].min(), 0), max(p[:, 1].min(), 0), min(p[:, 0].max(), plate.shape[1]), min(p[:, 1].max(), plate.shape[0]))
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

    def apply(self, img, t):
        rays = self.noise.sample(self.across * 0.35 + t * 2.0, self.along * 0.012)
        rays = smooth((rays - 0.35) / 0.5)
        haze = self.haze.sample(self.r.xs * 0.25 + t * 6, self.r.ys * 0.25 - t * 9)
        breathe = 0.9 + 0.1 * np.sin(t * 0.9)
        light = self.strength * breathe * self.mask * (0.55 * rays + 0.45 * haze)
        img[self.r.sl] = screen(img[self.r.sl], light[..., None] * self.colour)


class Smoke:
    """Rising smoke or steam: noise scrolling upwards inside a soft column or area that widens as it rises."""

    def __init__(self, plate, box, colour, strength, rise, seed, column=None):
        self.r = Region(*box)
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
        img[r.sl] = screen(img[r.sl], (self.strength * layer)[..., None] * np.array([1.0, 0.92, 0.78], np.float32))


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


# ---------------------------------------------------------------- the camera
class Camera:
    """Frames the plate and adds parallax. At time t (0..1 of the shot, eased by the caller):
    centre and half_w frame the plate (pixels); shift is how far the nearest things move on screen (plate pixels);
    dolly is how much faster the nearest things grow than the farthest; focus is the depth that holds still."""

    def __init__(self, depth, focus):
        self.depth, self.focus = depth, focus
        u = ((np.arange(OUT_W) + 0.5) / OUT_W * 2 - 1).astype(np.float32)
        v = ((np.arange(OUT_H) + 0.5) / OUT_H * 2 - 1).astype(np.float32)
        self.u, self.v = np.meshgrid(u, v)

    def render(self, img, centre, half_w, shift=(0.0, 0.0), dolly=0.0, iters=3):
        half_h = half_w * OUT_H / OUT_W
        cx, cy, hw, hh = (np.float32(v) for v in (centre[0], centre[1], half_w, half_h))
        sx, sy, dl = np.float32(shift[0]), np.float32(shift[1]), np.float32(dolly)
        bx = cx + self.u * hw
        by = cy + self.v * hh
        qx, qy = bx, by
        for _ in range(iters):  # find the source pixel whose own depth puts it here
            d = cv2.remap(self.depth, qx, qy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) - np.float32(self.focus)
            qx = bx - d * (sx + dl * (bx - cx))
            qy = by - d * (sy + dl * (by - cy))
        return cv2.remap(img, qx, qy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


# ---------------------------------------------------------------- output
def encoder(path, fps=FPS):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OUT_W}x{OUT_H}',
                             '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
                             '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path], stdin=subprocess.PIPE)


def to_bytes(frame):
    return (np.clip(frame, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()
