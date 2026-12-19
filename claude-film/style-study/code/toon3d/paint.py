#!/usr/bin/env python3
"""paint.py: the painted background cards for the toon3d style (anime BG-art look).

    python3 paint.py <scene.json> <outdir>

Everything is painted procedurally with numpy + PIL from the shared layout (scene.json),
deterministically (seeded noise only). Coordinates are the shared scene's frame pixels ("ref px");
each card covers a ref-px rectangle and is painted at S px per ref px. Cards:
  sky.png        opaque  gradient sky, painted clouds (lit from below), horizon glow
  sky_glow.png   opaque  what of the sky feeds the bloom (the hot horizon band)
  far.png        RGBA    far skyline: pale, atmospheric, thin backlit rims
  mid.png        RGBA    mid skyline: dark facades, window grid, water tower, rooftop rims
  mid_glow.png   RGB     lit windows only (bloom source)
  roof.png       RGBA    the neighbour's roof, chimney, laundry pole
  bricks.png     RGB     the parapet wall (bricks, mortar, cap shadow)
  cap.png        RGB     the parapet cap (front face + top)
Each also gets a *_soft.png (pre-blurred) used by the close-up, where the BG is thrown out of focus
the way anime compositing does it (BG art blurred, cels sharp).
"""
import json, os, sys, math
import numpy as np
from PIL import Image, ImageDraw

S = 2  # px per ref px
RNG_SEED = 1234


def hexc(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], np.float32)


def to_lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# ------------------------------------------------------------------ noise
def hash2(ix, iy, seed):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 2147483647) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF).astype(np.float32) / float(0xFFFFFF)


def vnoise(x, y, seed=0):
    xi = np.floor(x); yi = np.floor(y); xf = x - xi; yf = y - yi
    u = xf * xf * (3 - 2 * xf); v = yf * yf * (3 - 2 * yf)
    xi = xi.astype(np.int64); yi = yi.astype(np.int64)
    a = hash2(xi, yi, seed); b = hash2(xi + 1, yi, seed); c = hash2(xi, yi + 1, seed); d = hash2(xi + 1, yi + 1, seed)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v


def fbm(x, y, seed=0, oct=4):
    v = 0; amp = 0.5; f = 1.0; n = 0
    for i in range(oct):
        v = v + amp * vnoise(x * f, y * f, seed + i * 17); n += amp; amp *= 0.5; f *= 2.03
    return v / n


# ------------------------------------------------------------------ raster helpers
class Card:
    """A canvas covering ref-px rect [x0,x1]x[y0,y1] at S px per ref px."""

    def __init__(self, x0, y0, x1, y1):
        self.x0, self.y0, self.x1, self.y1 = x0, y0, x1, y1
        self.W = int(round((x1 - x0) * S)); self.H = int(round((y1 - y0) * S))
        ys, xs = np.mgrid[0:self.H, 0:self.W].astype(np.float32)
        self.X = xs / S + x0; self.Y = ys / S + y0  # ref-px coords of each pixel centre

    def mask(self, polys, ss=3, lines=None, width=1.0):
        """anti-aliased mask of polygons (ref px) and optional polylines (ref px, width in ref px)"""
        im = Image.new('L', (self.W * ss, self.H * ss), 0); d = ImageDraw.Draw(im)
        k = S * ss
        for p in polys:
            pts = [((x - self.x0) * k, (y - self.y0) * k) for x, y in p]
            if len(pts) >= 3: d.polygon(pts, fill=255)
        for l in (lines or []):
            pts = [((x - self.x0) * k, (y - self.y0) * k) for x, y in l]
            d.line(pts, fill=255, width=max(1, int(round(width * k))), joint='curve')
        im = im.resize((self.W, self.H), Image.BOX)
        return np.asarray(im, np.float32) / 255.0

    def local(self, poly, ss=4, pad=2):
        """AA mask of one polygon in its own bbox: returns (slice_y, slice_x, mask) or None"""
        xs = [(x - self.x0) * S for x, y in poly]; ys = [(y - self.y0) * S for x, y in poly]
        x0 = max(0, int(math.floor(min(xs))) - pad); x1 = min(self.W, int(math.ceil(max(xs))) + pad)
        y0 = max(0, int(math.floor(min(ys))) - pad); y1 = min(self.H, int(math.ceil(max(ys))) + pad)
        if x1 <= x0 or y1 <= y0: return None
        im = Image.new('L', ((x1 - x0) * ss, (y1 - y0) * ss), 0)
        ImageDraw.Draw(im).polygon([((x - x0) * ss, (y - y0) * ss) for x, y in zip(xs, ys)], fill=255)
        im = im.resize((x1 - x0, y1 - y0), Image.BOX)
        return slice(y0, y1), slice(x0, x1), np.asarray(im, np.float32) / 255.0

    def ellipses(self, ells, ss=3):
        im = Image.new('L', (self.W * ss, self.H * ss), 0); d = ImageDraw.Draw(im); k = S * ss
        for cx, cy, rx, ry in ells:
            d.ellipse([(cx - rx - self.x0) * k, (cy - ry - self.y0) * k, (cx + rx - self.x0) * k, (cy + ry - self.y0) * k], fill=255)
        im = im.resize((self.W, self.H), Image.BOX)
        return np.asarray(im, np.float32) / 255.0


def shift(a, dx, dy):
    """shift array by integer px (dx right, dy down), edge-clamped"""
    out = np.roll(a, (dy, dx), axis=(0, 1))
    if dy > 0: out[:dy] = a[:1]
    elif dy < 0: out[dy:] = a[-1:]
    if dx > 0: out[:, :dx] = a[:, :1]
    elif dx < 0: out[:, dx:] = a[:, -1:]
    return out


def blur(a, sigma):
    if sigma <= 0.3: return a
    r = int(math.ceil(sigma * 3)); xs = np.arange(-r, r + 1); k = np.exp(-xs ** 2 / (2 * sigma ** 2)); k /= k.sum()
    out = a.astype(np.float32)
    for axis in (0, 1):
        acc = np.zeros_like(out)
        pad = [(0, 0)] * out.ndim; pad[axis] = (r, r)
        p = np.pad(out, pad, mode='edge')
        n = out.shape[axis]
        for i, w in enumerate(k):
            sl = [slice(None)] * out.ndim; sl[axis] = slice(i, i + n)
            acc += w * p[tuple(sl)]
        out = acc
    return out


def big_blur(a, sigma):
    """blur with a large sigma by working at 1/4 size"""
    H, W = a.shape[:2]; f = 4
    small = np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).resize((W // f, H // f), Image.BOX), np.float32) / 255
    small = blur(small, sigma / f)
    return np.asarray(Image.fromarray(np.clip(small * 255, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), np.float32) / 255


def ramp(y, stops):
    """vertical colour ramp: stops = [(y, '#hex'), ...] -> HxWx3"""
    ys = np.array([s[0] for s in stops], np.float32); cs = np.stack([hexc(s[1]) for s in stops])
    out = np.zeros(y.shape + (3,), np.float32)
    for c in range(3): out[..., c] = np.interp(y, ys, cs[:, c])
    return out


def over(dst, col, a):
    """paint colour (HxWx3 or 3,) with alpha a (HxW) over dst (HxWx3)"""
    a = a[..., None]
    return dst * (1 - a) + col * a


def save(arr, path, alpha=None):
    arr = np.clip(arr, 0, 1)
    if alpha is not None:
        img = np.concatenate([arr, np.clip(alpha, 0, 1)[..., None]], axis=2)
        Image.fromarray((img * 255 + 0.5).astype(np.uint8), 'RGBA').save(path)
    else:
        Image.fromarray((arr * 255 + 0.5).astype(np.uint8), 'RGB').save(path)


def save_soft(arr, path, alpha=None, sigma=3.0):
    """pre-blurred copy for the close-up (premultiplied blur so edges do not darken)"""
    if alpha is not None:
        pm = arr * alpha[..., None]
        pm = np.stack([blur(pm[..., c], sigma) for c in range(3)], -1); al = blur(alpha, sigma)
        col = pm / np.maximum(al[..., None], 1e-4)
        save(col, path, al)
    else:
        save(np.stack([blur(arr[..., c], sigma) for c in range(3)], -1), path)


# ------------------------------------------------------------------ cards
def paint_sky(D, out):
    c = Card(-120, -120, 2040, 1200)
    X, Y = c.X, c.Y
    stops = [(-120, '#141640'), (60, '#1c1d4d'), (210, '#2c2459'), (340, '#4a3170'), (450, '#74427f'),
             (545, '#a8507f'), (625, '#d4637a'), (690, '#ee8270'), (745, '#f8a46c'), (795, '#fcc679'), (860, '#ffe3a0'), (1200, '#ffe9b0')]
    # the glow sits a little higher where the sun went down (right of centre)
    sun_x = 1430.0
    lift = 34 * np.exp(-((X - sun_x) / 520.0) ** 2)
    sky = ramp(Y + lift, stops)
    # broad painted variation: long horizontal strokes, very low contrast (no grain)
    n1 = fbm(X / 420.0, Y / 70.0, 11, 3) - 0.5
    n2 = fbm(X / 160.0, Y / 24.0, 23, 2) - 0.5
    sky = sky * (1 + 0.035 * n1[..., None] + 0.018 * n2[..., None])
    # warm bloom of the set sun just above the horizon
    g = np.exp(-(((X - sun_x) / 420.0) ** 2 + ((Y - 800) / 150.0) ** 2))
    sky = sky + g[..., None] * hexc('#ffb070') * 0.22
    # --- painted clouds, cel-style: a cool shadow body, a scalloped warm underside lit by the
    #     afterglow, a hot bottom edge; soft-ish tops, crisp bottoms
    R = np.random.default_rng(RNG_SEED)
    clouds = [  # (cx, cy=base line, length, puff radius, body, lit, edge)
        (1580, 500, 840, 46, '#5b3973', '#f59a8c', '#ffd2a0'),
        (1110, 585, 360, 22, '#7d4479', '#ffad8a', '#ffe0a8'),
        (150, 432, 560, 34, '#4c3370', '#e98a96', '#ffc0a0'),
        (960, 335, 400, 17, '#33275f', '#c47c9e', '#eaa2a6'),
        (1820, 318, 330, 13, '#2a2259', '#b06f9a', '#d892a2'),
        (310, 238, 330, 11, '#201b4c', '#93628f', '#b97a98'),
        (1230, 210, 250, 9, '#1e1a4b', '#86598b', '#a46c92'),
    ]
    for ci, (cx, cy, ln, pr, body, lit, edgec) in enumerate(clouds):
        puffs = []
        n = max(5, int(ln / (pr * 0.9)))
        for i in range(n):
            u = i / max(1, n - 1)
            env = math.sin(math.pi * (0.03 + 0.94 * u)) ** 0.8
            r = pr * (0.45 + 0.75 * env) * R.uniform(0.75, 1.2)
            x = cx - ln / 2 + u * ln + R.uniform(-0.2, 0.2) * pr
            y = cy - r * R.uniform(0.35, 0.75) - env * pr * 0.35
            puffs.append((x, y, r))
        for i in range(int(n * 0.5)):  # a second, higher row of puffs in the middle of the bank
            u = R.uniform(0.25, 0.75); env = math.sin(math.pi * u)
            r = pr * (0.5 + 0.6 * env) * R.uniform(0.7, 1.0)
            puffs.append((cx - ln / 2 + u * ln, cy - pr * (0.9 + 0.5 * env) - r * 0.3, r))
        ells = [(x, y, r * 1.25, r) for x, y, r in puffs] + [(cx, cy - pr * 0.25, ln * 0.5, pr * 0.32)]
        M = c.ellipses(ells)
        M = M * np.clip((cy + 1.0 - Y) * S / 2.0 + 0.5, 0, 1)            # flat base
        lit_e = [(x + r * 0.15, y + r * 0.55, r * 1.05, r * 0.62) for x, y, r in puffs] + [(cx, cy - pr * 0.05, ln * 0.48, pr * 0.22)]
        Lm = c.ellipses(lit_e) * M
        E = np.clip(M - shift(M, 0, -max(2, int(pr * 0.12 * S))), 0, 1)
        soft = blur(M, 1.4 * S)
        A = np.clip(np.where(Y > cy - pr * 0.6, M, np.maximum(M * 0.85, soft)), 0, 1)
        g = np.clip((Y - (cy - pr * 2.2)) / (pr * 2.2), 0, 1)
        col = np.broadcast_to(hexc(body), sky.shape) * (0.92 + 0.16 * g[..., None])
        col = over(col, hexc(lit), blur(Lm, 0.5 * S))
        col = over(col, hexc(edgec), blur(E, 0.4 * S) * 0.9)
        col = col * (1 + 0.04 * (fbm(X / 40, Y / 10, 50 + ci, 2) - 0.5)[..., None])
        sky = over(sky, col, A * 0.97)
        # a few thin streaks drifting under the bank
        st = [(cx + R.uniform(-0.5, 0.5) * ln, cy + pr * R.uniform(0.35, 0.9), pr * R.uniform(1.2, 2.6), pr * R.uniform(0.07, 0.13)) for _ in range(int(ln / 220) + 1)]
        Sm = c.ellipses(st)
        sky = over(sky, hexc(lit) * 0.92 + hexc(body) * 0.08, blur(Sm, 0.6 * S) * 0.85)
    # the first star is drawn in post (it twinkles on ones); keep a faint base point here
    save(sky, os.path.join(out, 'sky.png'))
    save_soft(sky, os.path.join(out, 'sky_soft.png'), sigma=2.0 * S)
    # bloom source: the hot band near the horizon only
    lum = sky @ np.array([0.3, 0.55, 0.15], np.float32)
    glow = sky * np.clip((lum - 0.62) / 0.3, 0, 1)[..., None] * 0.55
    save(glow, os.path.join(out, 'sky_glow.png'))
    return c


def block_rect(b):
    return b['x'], b['top'], b['x'] + b['w'], b['base']


def paint_far(D, out):
    c = Card(-120, 200, 2040, 800)
    X, Y = c.X, c.Y
    blocks = D['city']['layers'][0]['blocks']
    m = c.mask([b['poly'] for b in blocks])
    # atmospheric colour: close to the sky behind, a little darker/cooler at the top, warm glow at the base
    col = ramp(Y, [(200, '#5b4479'), (420, '#6e4f84'), (560, '#86598a'), (680, '#a6668c'), (800, '#c47a8c')])
    col = col * (1 + 0.03 * (fbm(X / 90, Y / 300, 71, 3) - 0.5)[..., None])
    # each block gets its own slight value shift so the layer reads as separate buildings
    for i, b in enumerate(blocks):
        mb = (X >= b['x']) & (X < b['x'] + b['w'])
        col[mb] *= 0.96 + 0.08 * ((i * 0.618) % 1)
    # a lighter right-hand face strip on wider blocks (the glow wraps round)
    face = c.mask([[(b['x'] + b['w'] * 0.82, b['top'] + 4), (b['x'] + b['w'], b['top'] + 4), (b['x'] + b['w'], b['base']), (b['x'] + b['w'] * 0.82, b['base'])] for b in blocks if b['w'] > 70])
    col = over(col, col * np.array([1.08, 1.02, 1.0]), face * m * 0.8)
    # backlit rim: thin warm line along top edges (mask minus mask shifted down)
    rim = np.clip(m - shift(m, 0, 3), 0, 1)
    rimR = np.clip(m - shift(m, 2, 0), 0, 1)
    col = over(col, hexc('#ffb38a'), np.clip(rim * 0.75 + rimR * 0.35, 0, 1))
    # a few faint distant lights
    R = np.random.default_rng(7); dots = []
    for b in blocks:
        for k in range(int(b['w'] * (b['base'] - b['top']) / 9000)):
            x = b['x'] + 8 + R.uniform(0, max(1, b['w'] - 16)); y = b['top'] + 30 + R.uniform(0, max(1, b['base'] - b['top'] - 50))
            dots.append([(x, y), (x + 4, y), (x + 4, y + 5), (x, y + 5)])
    dm = c.mask(dots) * m
    col = over(col, hexc('#f7c98a'), dm * 0.55)
    save(col, os.path.join(out, 'far.png'), m)
    save_soft(col, os.path.join(out, 'far_soft.png'), m, sigma=2.5 * S)
    return c


def paint_mid(D, out):
    c = Card(-120, 300, 2040, 820)
    X, Y = c.X, c.Y
    blocks = D['city']['layers'][1]['blocks']; T = D['city']['tower']
    polys = [b['poly'] for b in blocks]
    ant = [b['antenna'] for b in blocks if b['antenna']]
    m = c.mask(polys, lines=ant, width=3)
    tower_polys = [T['tank'], T['roof']]
    legs = T['legs']
    mt = c.mask(tower_polys, lines=legs, width=5)
    m = np.maximum(m, mt)
    col = ramp(Y, [(300, '#2c2047'), (470, '#33264f'), (640, '#3d2c57'), (760, '#4a325d'), (820, '#523561')])
    col = col * (1 + 0.04 * (fbm(X / 70, Y / 220, 91, 3) - 0.5)[..., None] + 0.035 * (fbm(X / 5, Y / 60, 92, 2) - 0.5)[..., None])
    for i, b in enumerate(blocks):
        mb = (X >= b['x']) & (X < b['x'] + b['w']) & (Y >= b['top'] - 120)
        col[mb] *= 0.93 + 0.12 * ((i * 0.618 + 0.3) % 1)
    # facade structure: floor bands and pilasters, painted faintly
    fl = c.mask([[(b['x'], yy), (b['x'] + b['w'], yy), (b['x'] + b['w'], yy + 2.2), (b['x'], yy + 2.2)] for b in blocks for yy in np.arange(b['top'] + 10, b['base'], 34)])
    col = over(col, col * 0.86, fl * m * 0.7)
    # rooftop parapet lip: a slightly lighter band then a dark line under it
    lip = c.mask([[(b['x'], b['top']), (b['x'] + b['w'], b['top']), (b['x'] + b['w'], b['top'] + 6), (b['x'], b['top'] + 6)] for b in blocks])
    col = over(col, col * 1.18, lip * m * 0.8)
    # windows
    lit, off, lit_pol, glow_pol = [], [], [], []
    R = np.random.default_rng(3)
    win_cols = []
    for w in D['city']['wins']:
        r = [(w['x'], w['y']), (w['x'] + w['w'], w['y']), (w['x'] + w['w'], w['y'] + w['h']), (w['x'], w['y'] + w['h'])]
        if w['lit'] and not w['hero']:
            lit.append((w, r))
        else:
            off.append(r)
    mo = c.mask(off)
    col = over(col, ramp(Y, [(300, '#4a3a64'), (820, '#574470')]), mo * 0.95)
    # off-window glass: a darker lower half
    mo2 = c.mask([[(x, y + 0.5 * (r[2][1] - r[0][1])) for x, y in r] for r in off])
    col = over(col, hexc('#3b2e55'), mo2 * mo * 0.5)
    glow = np.zeros(m.shape + (3,), np.float32)
    palette = ['#ffd27a', '#ffd27a', '#ffc46a', '#ffdf9a', '#ffb860', '#fff0c8']
    for w, r in lit:
        k = int(w['flick'] * 997) % len(palette)
        cc = hexc(palette[k])
        L = c.local(r)
        if L is None: continue
        sy, sx, mw = L
        g = np.clip((Y[sy, sx] - w['y']) / max(1, w['h']), 0, 1)
        wc = cc[None, None, :] * (1.06 - 0.22 * g[..., None])
        col[sy, sx] = over(col[sy, sx], wc, mw)
        if w['flick'] > 0.72:  # a curtain drawn half across
            cur = c.local([(w['x'], w['y']), (w['x'] + w['w'] * 0.38, w['y']), (w['x'] + w['w'] * 0.3, w['y'] + w['h']), (w['x'], w['y'] + w['h'])])
            if cur: col[cur[0], cur[1]] = over(col[cur[0], cur[1]], cc * np.array([0.82, 0.62, 0.5]), cur[2] * 0.85)
        glow[sy, sx] += mw[..., None] * cc
    # hero windows: painted off here; post switches them on (lights on ones)
    # backlit rims on roof edges and the tower
    rim = np.clip(m - shift(m, 0, 3), 0, 1)
    rimR = np.clip(m - shift(m, 3, 0), 0, 1)
    col = over(col, hexc('#ff9f86'), np.clip(rim * 0.85 + rimR * 0.4, 0, 1))
    # water tower: staves on the tank
    tk = T['tank']; x0, x1 = tk[0][0], tk[1][0]; y0, y1 = tk[0][1], tk[2][1]
    st = c.mask([[(x0, yy), (x1, yy), (x1, yy + 1.6), (x0, yy + 1.6)] for yy in np.arange(y0 + 8, y1, 9)])
    col = over(col, col * 0.8, st * mt * 0.8)
    tr = c.mask([[(x1 - 12, y0), (x1, y0), (x1, y1), (x1 - 12, y1)]])
    col = over(col, col * 1.25 + hexc('#3a1a2a') * 0.1, tr * mt * 0.6)
    save(col, os.path.join(out, 'mid.png'), m)
    save_soft(col, os.path.join(out, 'mid_soft.png'), m, sigma=2.5 * S)
    save(glow * m[..., None], os.path.join(out, 'mid_glow.png'))
    return c


def paint_roof(D, out):
    c = Card(1100, 480, 2040, 820)
    X, Y = c.X, c.Y
    ls = D['laundryStatic']
    roof = [[1150, 700], [2060, 690], [2060, 830], [1150, 830]]
    mr = c.mask([roof]); mc = c.mask([ls['chimney'], ls['chimneyCap']])
    pole = ls['pole']
    mp = c.mask([], lines=[pole], width=7)
    m = np.maximum(np.maximum(mr, mc), mp)
    col = ramp(Y, [(480, '#3b2b4f'), (690, '#2e2245'), (830, '#241b39')])
    # roof parapet: a lit top edge
    edge = c.mask([[[1150, 700], [2060, 690], [2060, 696], [1150, 706]]])
    col = over(col, hexc('#5a3f66'), edge * 0.9)
    # chimney: bricks hinted, a lit left edge and cap rim
    ch = ls['chimney']; cx0, cx1 = ch[0][0], ch[2][0]; cy0 = ch[1][1]
    cm = c.mask([ch])
    col = over(col, ramp(Y, [(480, '#47335a'), (700, '#3a2a4c')]), cm)
    bl = []
    for j, yy in enumerate(np.arange(cy0 + 6, 702, 12)):
        bl.append([(cx0, yy), (cx1, yy), (cx1, yy + 1.5), (cx0, yy + 1.5)])
        off = 10 if j % 2 else 26
        for xx in np.arange(cx0 + off, cx1, 32):
            bl.append([(xx, yy - 12), (xx + 1.5, yy - 12), (xx + 1.5, yy), (xx, yy)])
    br = c.mask(bl)
    col = over(col, col * 0.78, br * cm * 0.7)
    lit = c.mask([[(cx1 - 9, cy0), (cx1, cy0), (cx1, 702), (cx1 - 9, 702)]])
    col = over(col, hexc('#6a4870'), lit * cm * 0.7)
    rim = np.clip(m - shift(m, 0, 3), 0, 1); rimR = np.clip(m - shift(m, 3, 0), 0, 1)
    col = over(col, hexc('#ff9f86'), np.clip(rim * 0.8 + rimR * 0.45, 0, 1))
    # the pole: dark, a lit right edge
    col = over(col, hexc('#1e1830'), mp)
    pr = c.mask([], lines=[[(pole[0][0] + 2.2, pole[0][1]), (pole[1][0] + 2.2, pole[1][1])]], width=1.6)
    col = over(col, hexc('#c77a86'), pr * 0.8)
    save(col, os.path.join(out, 'roof.png'), m)
    save_soft(col, os.path.join(out, 'roof_soft.png'), m, sigma=2.0 * S)
    return c


def paint_bricks(D, out):
    c = Card(-120, 826, 2040, 1200)
    X, Y = c.X, c.Y
    mortar = ramp(Y, [(826, '#8a6a70'), (1200, '#5e4652')])
    col = mortar.copy()
    for b in D['ledge']['bricks']:
        x, y, w, h, v = b['x'], b['y'], b['w'], b['h'], b['v']
        L = c.local([(x, y), (x + w, y), (x + w, y + h), (x, y + h)])
        if L is None: continue
        sy, sx, mb = L
        base = hexc('#7d4a4a') if v >= 0.3 else hexc('#62383d')
        base = base * (0.94 + 0.12 * ((v * 7.31) % 1))
        Xl, Yl = X[sy, sx], Y[sy, sx]
        bc = base[None, None, :] * (1 + 0.05 * (fbm(Xl / 18, Yl / 7, int(v * 1000), 2) - 0.5)[..., None])
        # painted bevel: light top edge, cool dark bottom edge
        topw = np.clip(1 - (Yl - y) / 3.0, 0, 1); botw = np.clip(1 - (y + h - Yl) / 4.0, 0, 1)
        bc = over(bc, base * np.array([1.25, 1.12, 1.18]), topw * 0.55)
        bc = over(bc, base * np.array([0.62, 0.55, 0.75]), botw * 0.6)
        col[sy, sx] = over(col[sy, sx], bc, mb)
    # extra bricks beyond the scene's list on the left/right edges
    # the cap's shadow on the top of the wall and a cool darkening toward the bottom of frame
    sh = np.clip((842 - Y) / 14.0, 0, 1)
    col = col * (1 - 0.45 * sh[..., None] * np.array([1.0, 1.05, 0.8]))
    dk = np.clip((Y - 900) / 300.0, 0, 1)
    col = col * (1 - 0.32 * dk[..., None] * np.array([1.0, 1.0, 0.75]))
    # warm bounce from the city glow on the upper bricks, very gentle
    col = col + hexc('#ff9a7a')[None, None, :] * 0.03 * (1 - dk[..., None])
    save(col, os.path.join(out, 'bricks.png'))
    save_soft(col, os.path.join(out, 'bricks_soft.png'), sigma=2.0 * S)
    return c


def paint_cap(D, out):
    """cap texture: u along x (ref px -120..2040), v across: 0..1 top face then front face"""
    c = Card(-120, 0, 2040, 100)  # y here is a texture coordinate: 0-30 top face, 30-100 front face
    X, Y = c.X, c.Y
    top = ramp(Y, [(0, '#b5a3ad'), (30, '#c2aeb3')])
    front = ramp(Y, [(30, '#9c8590'), (100, '#7e6878')])
    col = np.where((Y < 30)[..., None], top, front)
    n = fbm(X / 40, Y / 9, 300, 3) - 0.5
    col = col * (1 + 0.06 * n[..., None])
    # stains running down the front face
    st = np.clip(fbm(X / 12, Y / 90, 301, 3) - 0.62, 0, 1) * 2.5 * (Y > 30)
    col = col * (1 - 0.18 * st[..., None])
    # joints every ~2 m of cap
    j = c.mask([[(xx, 0), (xx + 1.6, 0), (xx + 1.6, 100), (xx, 100)] for xx in np.arange(-120, 2040, 230)])
    col = over(col, col * 0.75, j * 0.8)
    # warm rim on the front top edge
    e = np.clip(1 - np.abs(Y - 31.5) / 1.6, 0, 1)
    col = over(col, hexc('#ffc6a8'), e * 0.55)
    save(col, os.path.join(out, 'cap.png'))
    save_soft(col, os.path.join(out, 'cap_soft.png'), sigma=1.5 * S)
    return c


if __name__ == '__main__':
    D = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    meta = {}
    for name, fn in [('sky', paint_sky), ('far', paint_far), ('mid', paint_mid), ('roof', paint_roof), ('bricks', paint_bricks), ('cap', paint_cap)]:
        c = fn(D, out)
        meta[name] = [c.x0, c.y0, c.x1, c.y1]
        print('painted', name, c.W, 'x', c.H, flush=True)
    json.dump(meta, open(os.path.join(out, 'cards.json'), 'w'))
