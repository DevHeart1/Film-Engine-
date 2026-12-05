#!/usr/bin/env python3
"""Paper theatre: characters and props as paper cut-outs, and a visual-novel layer drawn as paper too.

The format test (film/proof_format.py) uses it; the treatment is design/FORMAT.md. Everything is drawn in code from
the approved pictures in refs/, with no generation:
  - cutout(): a character's casting image (a figure on a plain background) cut out with GrabCut;
  - card(): the cut-out made into a paper card: a white border cut with scissors (straight facets, not a smooth
    outline), paper grain, a darker rim where the card's edge catches the light;
  - place(): a card put on a picture with a 2D transform and a soft cast shadow, the way a paper figure stands a
    little in front of its backdrop;
  - Rig: a jointed puppet, pieces pinned at pivots like a real cut-out puppet (with brass split pins), posed by
    angles; motion is meant to be stepped on twos (12 poses a second), as cut-out animation is;
  - the visual-novel pieces (dialogue box, character card, codex note) as papyrus and Pompeian-red paper, with type.
Images are float32 RGB in 0..1; cards are premultiplied RGBA. Coordinates are pixels, x right, y down; angles are
degrees, positive turning anticlockwise on screen.
"""
import os
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = f'{ROOT}/out/cache/paper'
PAPER = np.array([0.955, 0.93, 0.865], np.float32)      # the card's white
PAPYRUS = np.array([0.90, 0.83, 0.68], np.float32)
POMPEII_RED = np.array([0.55, 0.13, 0.10], np.float32)
INK = np.array([0.17, 0.10, 0.07], np.float32)
CREAM = np.array([0.97, 0.91, 0.78], np.float32)
FONT_CAPS = '/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf'
FONT_TEXT = '/usr/share/fonts/X11/Type1/c0648bt_.pfb'        # Bitstream Charter, made for legibility
FONT_ITALIC = '/usr/share/fonts/X11/Type1/c0649bt_.pfb'


# ---------------------------------------------------------------- cutting out
def cutout(path, cache=None, scale=0.5):
    """RGBA float32 of a figure on a plain background (the casting images): GrabCut, seeded by the distance from each
    row's background colour, the largest piece kept and small holes filled."""
    if cache and os.path.exists(cache):
        return np.asarray(Image.open(cache), np.float32) / 255.0
    im = cv2.cvtColor(cv2.imread(path), cv2.COLOR_BGR2RGB)
    h, w = im.shape[:2]
    s = cv2.resize(im, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    sh, sw = s.shape[:2]
    mask = np.full((sh, sw), cv2.GC_PR_BGD, np.uint8)
    b = 8
    mask[:b] = mask[-b:] = cv2.GC_BGD
    mask[:, :b] = mask[:, -b:] = cv2.GC_BGD
    lab = cv2.cvtColor(s, cv2.COLOR_RGB2LAB).astype(np.float32)
    rowbg = np.median(np.concatenate([lab[:, :40], lab[:, -40:]], 1), axis=1)
    dist = cv2.GaussianBlur(np.linalg.norm(lab - rowbg[:, None, :], axis=2), (0, 0), 1.5)
    inner = mask != cv2.GC_BGD
    mask[(dist > 28) & inner] = cv2.GC_PR_FGD
    mask[(dist > 55) & inner] = cv2.GC_FGD
    bgm, fgm = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(s, mask, None, bgm, fgm, 6, cv2.GC_INIT_WITH_MASK)
    m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        m = (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    n, lbl, st, _ = cv2.connectedComponentsWithStats(1 - m)
    for k in range(1, n):
        x, y, ww, hh, a = st[k]
        if a < 0.002 * sh * sw and x > 0 and y > 0 and x + ww < sw and y + hh < sh:
            m[lbl == k] = 1
    a = cv2.resize(m.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    a = np.clip((cv2.GaussianBlur(a, (0, 0), 1.2) - 0.5) * 3 + 0.5, 0, 1)
    rgba = np.dstack([im.astype(np.float32) / 255.0, a])
    if cache:
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        Image.fromarray((rgba * 255 + 0.5).astype(np.uint8)).save(cache)
    return rgba


# ---------------------------------------------------------------- paper
def grain(h, w, seed, strength=0.05):
    """Paper fibre: fine noise, stretched a little one way, as a multiplier around 1."""
    rng = np.random.default_rng(seed)
    n = rng.standard_normal((h, w)).astype(np.float32)
    f = cv2.GaussianBlur(n, (0, 0), sigmaX=2.2, sigmaY=0.7) * 1.6 + cv2.GaussianBlur(n, (0, 0), 0.6) * 0.5
    blot = cv2.GaussianBlur(rng.standard_normal((h // 16 + 1, w // 16 + 1)).astype(np.float32), (0, 0), 1.5)
    f += cv2.resize(blot, (w, h), interpolation=cv2.INTER_CUBIC) * 2.0
    return 1.0 + strength * f / (f.std() + 1e-6)


def scissor(mask, border, seed, facet=0.5):
    """The card's outline: the figure grown by `border`, then cut as scissors cut, in straight facets."""
    k = int(round(border))
    big = cv2.dilate(mask.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1)))
    cs, _ = cv2.findContours(big, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    rng = np.random.default_rng(seed)
    S = 4
    acc = np.zeros((mask.shape[0] * S, mask.shape[1] * S), np.uint8)
    for c in cs:
        p = cv2.approxPolyDP(c, max(1.0, facet * border), True).astype(np.float32)
        p += rng.uniform(-0.18, 0.18, p.shape).astype(np.float32) * border   # a hand, not a machine
        cv2.fillPoly(acc, [np.round(p * S).astype(np.int32)], 255, lineType=cv2.LINE_8)
    return cv2.resize(acc, (mask.shape[1], mask.shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0


class Card:
    """A paper cut-out: premultiplied RGBA, its pivot in its own pixels, and how source pixels map onto it."""

    def __init__(self, rgba, pivot, x0=0.0, y0=0.0, scale=1.0, m=0):
        self.rgba, self.pivot = rgba, np.array(pivot, np.float32)
        self.x0, self.y0, self.scale, self.m = x0, y0, scale, m

    def at(self, x, y):
        """A source pixel, in this card's pixels."""
        return np.array([(x - self.x0) * self.scale + self.m, (y - self.y0) * self.scale + self.m], np.float32)


def card(src, scale, border, seed, pivot=None, keep=None, box=None, tint=None, rim=0.22):
    """A paper card from an RGBA cut-out (float32 0..1), resized by `scale`, with a border `border` card pixels wide.
    `keep` is an optional mask (source-sized) choosing a piece; `box` (x0, y0, x1, y1, source pixels) fixes the crop,
    so the pieces of one puppet share coordinates; `pivot` is in source pixels (default: the bottom centre)."""
    a = src[..., 3] * (keep if keep is not None else 1.0)
    if box is None:
        ys, xs = np.nonzero(a > 0.02)
        pad = int(border / scale) + 4
        box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, src.shape[1]),
               min(ys.max() + pad + 1, src.shape[0]))
    x0, y0, x1, y1 = box
    rgb = src[y0:y1, x0:x1, :3]
    a = a[y0:y1, x0:x1]
    w, h = max(1, int(round((x1 - x0) * scale))), max(1, int(round((y1 - y0) * scale)))
    m = 8 + int(border)  # margin round the card
    rgb = cv2.resize(rgb, (w, h), interpolation=cv2.INTER_AREA)
    a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    rgb = cv2.copyMakeBorder(rgb, m, m, m, m, cv2.BORDER_REPLICATE)
    a = cv2.copyMakeBorder(a, m, m, m, m, cv2.BORDER_CONSTANT, value=0)
    if tint is not None:
        rgb = rgb * np.asarray(tint, np.float32)
    outer = np.maximum(scissor(a > 0.5, border, seed), a)
    g = grain(*a.shape, seed=seed + 1)[..., None]
    col = (rgb * a[..., None] + PAPER * (1 - a[..., None])) * g
    inner = cv2.erode(outer, np.ones((3, 3), np.uint8), iterations=max(1, int(border * 0.12)))
    col *= (1 - rim * np.clip(outer - inner, 0, 1))[..., None]
    rgba = np.dstack([np.clip(col, 0, 1) * outer[..., None], outer]).astype(np.float32)
    c = Card(rgba, (0, 0), x0, y0, scale, m)
    c.pivot = c.at(*pivot) if pivot is not None else np.array([m + w / 2, m + h], np.float32)
    return c


# ---------------------------------------------------------------- placing
def T(tx=0.0, ty=0.0):
    return np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1]], np.float32)


def R(deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]], np.float32)   # anticlockwise on screen (y down)


def Sc(sx, sy=None):
    return np.array([[sx, 0, 0], [0, sx if sy is None else sy, 0], [0, 0, 1]], np.float32)


def about(M, p):
    """M applied about the point p."""
    return T(*p) @ M @ T(-p[0], -p[1])


def place(dst, c, M, shadow=(9, 11, 7, 0.42), opacity=1.0, clip=None):
    """Draw card c on dst (float32 RGB, in place) with the 3x3 matrix M taking card pixels to dst pixels.
    shadow = (dx, dy, softness, strength) in dst pixels; clip, if given, is a dst-sized 0..1 mask that can hide it."""
    H, W = dst.shape[:2]
    h, w = c.rgba.shape[:2]
    corners = (M @ np.array([[0, w, w, 0], [0, 0, h, h], [1, 1, 1, 1]], np.float32))[:2]
    sdx, sdy, ssoft, sstr = shadow if shadow else (0, 0, 0, 0)
    g = int(3 * ssoft) + 2
    x0 = int(np.floor(min(corners[0].min(), corners[0].min() + sdx))) - g
    y0 = int(np.floor(min(corners[1].min(), corners[1].min() + sdy))) - g
    x1 = int(np.ceil(max(corners[0].max(), corners[0].max() + sdx))) + g
    y1 = int(np.ceil(max(corners[1].max(), corners[1].max() + sdy))) + g
    X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    if X1 <= X0 or Y1 <= Y0:
        return
    A = (T(-X0, -Y0) @ M)[:2]
    out = cv2.warpAffine(c.rgba, A, (X1 - X0, Y1 - Y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    roi = dst[Y0:Y1, X0:X1]
    cl = clip[Y0:Y1, X0:X1] if clip is not None else 1.0
    if sstr > 0:
        sh = cv2.warpAffine(c.rgba[..., 3], (T(sdx - X0, sdy - Y0) @ M)[:2], (X1 - X0, Y1 - Y0))
        if ssoft > 0:
            sh = cv2.GaussianBlur(sh, (0, 0), ssoft)
        roi *= (1 - sstr * opacity * sh * cl)[..., None]
    a = out[..., 3:4] * opacity * (cl[..., None] if clip is not None else 1.0)
    roi[:] = roi * (1 - a) + out[..., :3] * opacity * (cl[..., None] if clip is not None else 1.0)


def pin(dst, p, r):
    """A brass split pin at a joint."""
    x, y = p
    H, W = dst.shape[:2]
    R_ = int(r * 2.5) + 2
    X0, Y0, X1, Y1 = max(int(x) - R_, 0), max(int(y) - R_, 0), min(int(x) + R_ + 1, W), min(int(y) + R_ + 1, H)
    if X1 <= X0 or Y1 <= Y0:
        return
    yy, xx = np.mgrid[Y0:Y1, X0:X1].astype(np.float32)
    d = np.hypot(xx - x, yy - y)
    disc = np.clip(r - d + 0.5, 0, 1)
    shade = np.clip(1.0 - 0.55 * np.hypot(xx - (x - 0.35 * r), yy - (y - 0.35 * r)) / r, 0.35, 1.0)
    brass = np.array([0.80, 0.62, 0.30], np.float32) * shade[..., None]
    sh = np.clip(r * 1.1 - np.hypot(xx - x - 0.25 * r, yy - y - 0.3 * r) + 0.5, 0, 1) * 0.35
    roi = dst[Y0:Y1, X0:X1]
    roi *= (1 - sh)[..., None]
    roi[:] = roi * (1 - disc[..., None]) + brass * disc[..., None]


# ---------------------------------------------------------------- jointed puppet
class Rig:
    """Pieces of one cut-out, cut with the same box so they share coordinates, each turning about its own pivot (the
    joint) and carried by its parent. A pose gives each joint an angle; the whole puppet gets one matrix."""

    def __init__(self):
        self.parts = []  # (name, card, parent, joint, pin radius in card pixels)

    def add(self, name, c, parent=None, pin_r=0.0, joint=None):
        """joint: for a card cut from another picture (a prop), the point on the parent's card its pivot is pinned
        to; pieces cut with the parent's box need none."""
        self.parts.append((name, c, parent, joint, pin_r))
        return self

    def draw(self, dst, M, angles=None, order=None, shadow=(9, 11, 7, 0.42), opacity=1.0, clip=None):
        """Draw in `order` (names); returns each part's matrix."""
        angles = angles or {}
        mats = {}
        byname = {p[0]: p for p in self.parts}
        for name, c, parent, joint, _ in self.parts:           # parents come before children
            local = about(R(angles.get(name, 0.0)), c.pivot)
            if joint is not None:
                local = T(joint[0] - c.pivot[0], joint[1] - c.pivot[1]) @ local
            mats[name] = (M if parent is None else mats[parent]) @ local
        names = order or [p[0] for p in self.parts]
        for name in names:
            place(dst, byname[name][1], mats[name], shadow, opacity, clip)
        for name in names:            # the pins go through every layer, so they show on top
            _, c, parent, joint, pin_r = byname[name]
            if pin_r > 0 and opacity > 0.5:
                q = mats[name] @ np.array([c.pivot[0], c.pivot[1], 1], np.float32)
                pin(dst, q[:2], pin_r * np.sqrt(abs(np.linalg.det(mats[name][:2, :2]))))
        return mats


def on_twos(t, fps=24):
    """Time held for two frames: cut-out animation moves 12 times a second."""
    return np.floor(t * fps / 2) * 2 / fps


def ease_back(x, s=1.9):
    x = np.clip(x, 0, 1) - 1
    return 1 + x * x * ((s + 1) * x + s)


def ease_bounce(x):
    x = float(np.clip(x, 0, 1))
    n, d = 7.5625, 2.75
    if x < 1 / d:
        return n * x * x
    if x < 2 / d:
        x -= 1.5 / d
        return n * x * x + 0.75
    if x < 2.5 / d:
        x -= 2.25 / d
        return n * x * x + 0.9375
    x -= 2.625 / d
    return n * x * x + 0.984375


# ---------------------------------------------------------------- the visual-novel layer, in paper
def font(path, size):
    return ImageFont.truetype(path, size)


def text_rgba(lines, w, h, fill, anchor_xy=(0, 0)):
    """Text drawn with PIL into a float32 RGBA layer. lines: [(x, y, text, font, (r, g, b), tracking)]."""
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for x, y, s, f, col, track in lines:
        c = tuple(int(v * 255) for v in col) + (255,)
        if track:
            for ch in s:
                d.text((x, y), ch, font=f, fill=c)
                x += f.getlength(ch) + track
        else:
            d.text((x, y), s, font=f, fill=c)
    return np.asarray(im, np.float32) / 255.0


def panel(w, h, colour, seed, border=10, rule=None, papyrus=False):
    """A paper panel cut with scissors: a rounded box with faceted edges, grain (papyrus fibres crossing, if asked),
    and an optional inner rule (colour, inset, width)."""
    m = 8 + border
    mask = np.zeros((h + 2 * m, w + 2 * m), np.uint8)
    cv2.rectangle(mask, (m + border, m + border), (m + w - border, m + h - border), 1, -1)
    outer = scissor(mask, border, seed, facet=1.6)
    g = grain(*outer.shape, seed=seed + 7, strength=0.045)
    if papyrus:
        rng = np.random.default_rng(seed + 9)
        n = rng.standard_normal(outer.shape).astype(np.float32)
        fib = cv2.GaussianBlur(n, (0, 0), sigmaX=40, sigmaY=1.1) + cv2.GaussianBlur(n, (0, 0), sigmaX=1.1, sigmaY=40)
        g = g * (1 + 0.06 * fib / (fib.std() + 1e-6))
    col = np.ones(outer.shape + (3,), np.float32) * colour * g[..., None]
    if rule:
        rc, inset, rw = rule
        r = np.zeros(outer.shape, np.uint8)
        cv2.rectangle(r, (m + inset, m + inset), (m + w - inset, m + h - inset), 1, rw)
        col = np.where(r[..., None] > 0, rc, col)
    inner = cv2.erode(outer, np.ones((3, 3), np.uint8), iterations=2)
    col *= (1 - 0.2 * np.clip(outer - inner, 0, 1))[..., None]
    return Card(np.dstack([np.clip(col, 0, 1) * outer[..., None], outer]).astype(np.float32), (m, m), m=m)


def with_text(c, layer, at=(0, 0)):
    """A copy of card c with a text layer (straight RGBA) printed on it at `at` (card pixels from the panel's corner)."""
    rgba = c.rgba.copy()
    x, y = int(at[0] + c.pivot[0]), int(at[1] + c.pivot[1])
    h, w = layer.shape[:2]
    roi = rgba[y:y + h, x:x + w]
    a = layer[..., 3:4] * roi[..., 3:4]
    roi[..., :3] = roi[..., :3] * (1 - a) + layer[..., :3] * a
    return Card(rgba, c.pivot, m=c.m)
