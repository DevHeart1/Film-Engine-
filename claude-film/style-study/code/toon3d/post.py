"""toon3d post: the 'compositing' pass of an anime pipeline, done in numpy (deterministic, no clock/random).

per held frame (characters on twos):   outer silhouette ink (thicker than interior hull lines) + bloom
per output frame (camera/lights on ones): hero windows switching on, star twinkle, slow push-in, grade
"""
import json, os, sys, time
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
B = os.path.join(ROOT, 'out', 'toon3d', 'build')
OW, OH = 1920, 1080
OFF = np.array([64.0, 36.0])           # ref px -> wide render px (2048x1152 overscan)
CU = {'cx': 640.0, 'cy': 500.0, 'zoom': 2.35}


def hexc(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], np.float32)


def lin(a): return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def load(path):
    return np.asarray(Image.open(path).convert('RGB'), np.float32) / 255.0


def blur(img, sigma):
    """gaussian blur via downsample -> PIL blur -> upsample (bloom does not need full precision)"""
    from PIL import ImageFilter
    h, w = img.shape[:2]
    k = max(1, int(sigma / 3))
    sm = Image.fromarray(np.clip(img * 255, 0, 255).astype(np.uint8)).resize((max(1, w // k), max(1, h // k)), Image.BILINEAR)
    sm = sm.filter(ImageFilter.GaussianBlur(sigma / k))
    return np.asarray(sm.resize((w, h), Image.BILINEAR), np.float32) / 255.0


def dilate(m, r):
    ri = int(np.ceil(r))
    pm = np.pad(m, ri, mode='edge')            # no wrap-around at the frame edges
    H, W = m.shape
    out = m.copy()
    for dy in range(-ri, ri + 1):
        for dx in range(-ri, ri + 1):
            d = np.hypot(dx, dy)
            if d == 0 or d > r + 0.5: continue
            w = np.clip(r + 0.5 - d, 0, 1)  # soft outer ring = anti-aliased stroke
            sh = pm[ri - dy:ri - dy + H, ri - dx:ri - dx + W] * w
            np.maximum(out, sh, out=out)
    return out


def held_pass(img, mask, glow, ink_r, bloom_k=1.0):
    sil = lin(mask[..., 0])
    ring = np.clip(dilate(sil, ink_r) - sil, 0, 1)
    ink = hexc('#1a0e1c')
    img = img * (1 - ring[..., None]) + ink * ring[..., None]
    g = glow
    bl = 0.30 * blur(g, 5 * bloom_k) + 0.26 * blur(g, 16 * bloom_k) + 0.20 * blur(g, 46 * bloom_k)
    img = 1 - (1 - img) * (1 - np.clip(bl, 0, 1))      # screen
    return img


WIN_COL = hexc('#ffd27a')


def window_sprite(w, h, scale):
    """lit window + halo, in a local patch (premultiplied colour, alpha)"""
    pad = int(24 * scale)
    W = int(np.ceil(w * scale)) + 2 * pad; H = int(np.ceil(h * scale)) + 2 * pad
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x0, y0 = pad, pad; x1, y1 = pad + w * scale, pad + h * scale
    cov = np.clip(np.minimum(xx + 1 - x0, x1 - xx), 0, 1) * np.clip(np.minimum(yy + 1 - y0, y1 - yy), 0, 1)
    g = np.clip((yy - y0) / (y1 - y0), 0, 1)
    col = WIN_COL[None, None, :] * (1.06 - 0.22 * g[..., None])
    halo = blur(np.repeat(cov[..., None], 3, 2), 7 * scale)[..., 0]
    return col, cov, halo, pad


def add_windows(img, city, wins, values, to_px, scale):
    for w, v in zip(wins, values):
        if v <= 0: continue
        col, cov, halo, pad = window_sprite(w['w'], w['h'], scale)
        px, py = to_px(w['x'], w['y'])
        x0 = int(np.floor(px)) - pad; y0 = int(np.floor(py)) - pad
        H, W = cov.shape
        ys = slice(max(0, y0), min(img.shape[0], y0 + H)); xs = slice(max(0, x0), min(img.shape[1], x0 + W))
        if ys.start >= ys.stop or xs.start >= xs.stop: continue
        ly = slice(ys.start - y0, ys.stop - y0); lx = slice(xs.start - x0, xs.stop - x0)
        cm = city[ys, xs]
        a = (cov[ly, lx] * v * cm)[..., None]
        img[ys, xs] = img[ys, xs] * (1 - a) + col[ly, lx] * a
        hl = (halo[ly, lx] * v * 0.55)[..., None] * WIN_COL
        img[ys, xs] = 1 - (1 - img[ys, xs]) * (1 - hl * cm[..., None] * 0.9)
    return img


def add_star(img, sky, x, y, a, scale=1.0):
    r = int(10 * scale)
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32)
    core = np.exp(-(xx ** 2 + yy ** 2) / (2 * (0.9 * scale) ** 2))
    arms = (np.exp(-(yy ** 2) / (2 * (0.45 * scale) ** 2)) * np.exp(-np.abs(xx) / (2.6 * scale)) +
            np.exp(-(xx ** 2) / (2 * (0.45 * scale) ** 2)) * np.exp(-np.abs(yy) / (2.6 * scale)))
    halo = np.exp(-(xx ** 2 + yy ** 2) / (2 * (3.5 * scale) ** 2))
    s = np.clip(core + 0.55 * arms + 0.25 * halo, 0, 1) * a
    xi, yi = int(round(x)), int(round(y))
    ys = slice(yi - r, yi + r + 1); xs = slice(xi - r, xi + r + 1)
    m = (s * sky[ys, xs])[..., None]
    img[ys, xs] = 1 - (1 - img[ys, xs]) * (1 - m * hexc('#fff3dc'))
    return img


def grade(img):
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = (xx / w - 0.47) * 1.0; ny = (yy / h - 0.45) * 1.15
    r2 = nx * nx + ny * ny
    vig = 1 - 0.30 * np.clip(r2, 0, 1) ** 1.25
    img = img * vig[..., None]
    # a touch of warm in the lights, cool in the darks (keeps the cel blocks flat)
    lum = img.mean(2, keepdims=True)
    img = img + (lum - 0.5) * 0.04 * hexc('#ff9a60') - (0.5 - lum).clip(0) * 0.03 * hexc('#ffc890')
    return np.clip(img, 0, 1)


def push(f, n):
    """slow push-in on ones: 4.5% over the shot, drifting toward her face; smoothstep ease"""
    u = f / (n - 1)
    e = u * u * (3 - 2 * u)
    z = 1 + 0.045 * e
    cx = 960 - 60 * e; cy = 540 - 15 * e
    w = OW / z; h = OH / z
    return (cx + OFF[0] - w / 2, cy + OFF[1] - h / 2, cx + OFF[0] + w / 2, cy + OFF[1] + h / 2)


def to_u8(img): return Image.fromarray(np.clip(img * 255 + 0.5, 0, 255).astype(np.uint8))


def wide_frame(src, D, f_float, frames_out):
    """src: dir with img/mask/glow; yields final images for output frames (each a float f)"""
    img = load(os.path.join(src, 'img.png')); mask = load(os.path.join(src, 'mask.png'))
    glow = load(os.path.join(src, 'glow.png'))
    base = held_pass(img, mask, glow, ink_r=1.6)
    city = lin(mask[..., 1]); sky = lin(mask[..., 2])
    wins = [w for w in D['city']['wins'] if w['hero']]
    outs = []
    for f in frames_out:
        o = D['ones'][min(len(D['ones']) - 1, int(round(f)))]
        im = base.copy()
        im = add_windows(im, city, wins, o['wins'], lambda x, y: (x + OFF[0], y + OFF[1]), 1.0)
        st = o['star']; im = add_star(im, sky, st['x'] + OFF[0], st['y'] + OFF[1], st['a'])
        box = push(f, D['frames'])
        pil = to_u8(im).resize((OW, OH), Image.LANCZOS, box=box)
        outs.append(grade(np.asarray(pil, np.float32) / 255.0))
    return outs


def cu_frame(src, D):
    img = load(os.path.join(src, 'img.png')); mask = load(os.path.join(src, 'mask.png'))
    glow = load(os.path.join(src, 'glow.png'))
    im = held_pass(img, mask, glow, ink_r=2.4, bloom_k=1.6)
    city = lin(mask[..., 1])
    t = D['cams']['cu']['t']; o = D['ones'][int(round(t * 24))]
    wins = [w for w in D['city']['wins'] if w['hero']]
    z = CU['zoom']
    im = add_windows(im, city, wins, o['wins'], lambda x, y: ((x - CU['cx']) * z + 960, (y - CU['cy']) * z + 540), z)
    return grade(im)


def main():
    D = json.load(open(os.path.join(B, 'scene.json')))
    raw = os.path.join(B, 'raw'); out = os.path.join(B, 'post'); os.makedirs(out, exist_ok=True)
    final = os.path.join(ROOT, 'out', 'toon3d')
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    t0 = time.time()
    if only in ('all', 'video') or only.startswith('video:'):
        lo, hi = (0, D['frames'] - 1) if ':' not in only else [int(x) for x in only[6:].split('-')]
        for h in range(lo - lo % 2, hi + 1, 2):
            src = os.path.join(raw, 'f%04d' % h)
            fs = [h, h + 1] if h + 1 < D['frames'] else [h]
            for f, im in zip(fs, wide_frame(src, D, h, fs)):
                to_u8(im).save(os.path.join(out, 'f%04d.png' % f), compress_level=1)
        print('post video %.1fs' % (time.time() - t0))
    if only in ('all', 'stills'):
        im = wide_frame(os.path.join(raw, 'wide_2.90'), D, 2.9 * 24, [2.9 * 24])[0]
        to_u8(im).save(os.path.join(final, 'still_wide.png'))
        to_u8(cu_frame(os.path.join(raw, 'cu'), D)).save(os.path.join(final, 'still_cu.png'))
        print('post stills done')
    if only == 'test':
        tdir = os.path.join(B, 'test')
        im = wide_frame(os.path.join(tdir, 'wide_2.90'), D, 69.6, [69.6])[0]
        to_u8(im).save(os.path.join(tdir, 'post_wide.png'))
        to_u8(cu_frame(os.path.join(tdir, 'cu'), D)).save(os.path.join(tdir, 'post_cu.png'))
        print('test %.1fs' % (time.time() - t0))


if __name__ == '__main__':
    main()
