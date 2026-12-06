#!/usr/bin/env python3
"""The fuller as a Synfig puppet.

His painted casting picture (refs/CHAR_fuller.jpg) is cut into paper pieces — head, torso, far arm, the two legs and
the jar in his hand — each a card with the scissor-cut white border of the paper theatre (only where the piece meets
the air: a cut between two pieces has no border, so the joins read as one figure). The pieces hang on a Synfig
skeleton (anim/sif.py): hips → torso → head, torso → arm → jar, hips → each leg. Actions are angles over time,
stepped on twos like cut-out animation; Synfig renders them to PNG frames with alpha for the Blender stage.

  python3 film/rig_fuller.py parts            # cut the pieces into out/cache/rig/fuller/
  python3 film/rig_fuller.py walk 4           # a 4-second walk → out/cache/rig/fuller_walk/
  python3 film/rig_fuller.py sniff 2.6        # the latrine close-up action

The head may be an image list (.lst) of expression drawings timed in OpenToonz (anim/toonz.py): see FACES below.
Source coordinates are pixels of the 1744 × 2336 picture, y down.
"""
import os
import sys
import math
import numpy as np
import cv2
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path[:0] = [HERE, ROOT]
import paper as P          # noqa: E402
from anim import sif       # noqa: E402

OUT = f'{ROOT}/out/cache/rig/fuller'
SEED = 11
BORDER = 26                # source pixels: about 8 px on screen when he is 700 px tall

# The skeleton, in source pixels (rest pose = the casting picture).
BONES = [  # name, parent, joint
    ('hips', None, (850, 1400)),
    ('torso', 'hips', (850, 1400)),
    ('head', 'torso', (832, 338)),
    ('arm', 'torso', (588, 700)),
    ('jar', 'arm', (500, 1255)),
    ('leg_back', 'hips', (705, 1450)),
    ('leg_front', 'hips', (948, 1345)),
]
# drawing order, back to front
ORDER = ['jar', 'arm', 'leg_back', 'leg_front', 'head', 'torso']
# the hem: legs are below this line, the tunic above
HEM = [(380, 1590), (600, 1585), (700, 1592), (770, 1585), (830, 1565), (860, 1540), (880, 1480), (905, 1440),
       (950, 1425), (1000, 1425), (1060, 1450), (1300, 1470)]
ARM = [(560, 640), (616, 640), (612, 700), (606, 800), (598, 900), (578, 1000), (566, 1080), (546, 1140),
       (546, 1345), (395, 1345), (395, 1000), (470, 850), (520, 700)]
NECK_Y = 336               # the head is cut here; the torso's neck is feathered over it


def _poly_mask(shape, pts):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 1)
    return m.astype(np.float32)


def _below(shape, line):
    """1 below a polyline (y down), 0 above."""
    h, w = shape
    xs = np.arange(w)
    lx, ly = zip(*line)
    y_line = np.interp(xs, lx, ly)
    return (np.arange(h)[:, None] > y_line[None, :]).astype(np.float32)


def _stub(rgb, a, x0, x1, y_from, y_to):
    """Extend a piece upward under the piece in front of it (hidden at rest, there when it turns): each column's
    topmost painted pixel smeared up to y_to."""
    for x in range(x0, x1):
        col = np.nonzero(a[:, x] > 0.6)[0]
        col = col[col >= y_to]
        if len(col) == 0 or col[0] > y_from + 40:
            continue
        top = col[0]
        rgb[y_to:top, x] = rgb[min(top + 3, rgb.shape[0] - 1), x]
        a[y_to:top, x] = 1.0


def masks(src):
    h, w = src.shape[:2]
    alpha = src[..., 3]
    yy, xx = np.mgrid[0:h, 0:w]
    legs = _below((h, w), HEM) * (alpha > 0.02)
    arm = _poly_mask((h, w), ARM) * (1 - legs)
    head = (yy < NECK_Y + 70) * (xx > 690) * (xx < 975) * (1 - arm)
    feather = np.clip((yy - NECK_Y) / 10.0 + 0.5, 0, 1)           # torso's neck edge, 10 px soft
    m = {
        'leg_back': legs * (xx < 830),
        'leg_front': legs * (xx >= 830),
        'arm': arm,
        'head': head.astype(np.float32),
        'torso': (1 - legs) * (1 - arm) * feather,
    }
    return {k: (v * alpha).astype(np.float32) for k, v in m.items()}


def _card_from(rgb, a_part, outer_part, grain, rimf):
    """Paper card colours for one piece: the painting where it is, paper where its border is. Grain and the dark
    rim come from the whole figure, so a cut between two pieces shows neither a seam in the paper nor a rim."""
    col = (rgb * a_part[..., None] + P.PAPER * (1 - a_part[..., None])) * grain * rimf
    return np.dstack([np.clip(col, 0, 1), outer_part]).astype(np.float32)   # straight alpha, for PNG


def build_parts(out=OUT, head_rgb=None, only=None):
    """Cut the pieces. Each piece's PNG and its rest box (source pixels) go to `out`; returns {name: box}."""
    os.makedirs(out, exist_ok=True)
    src = P.cutout(f'{ROOT}/refs/CHAR_fuller.jpg', cache=f'{ROOT}/out/cache/paper/fuller.png')
    if head_rgb is not None:
        src = src.copy()
        src[..., :3] = head_rgb
    h, w = src.shape[:2]
    rgb = src[..., :3].copy()
    mk = masks(src)
    # the paper silhouette of the whole figure, shared out to the nearest piece: borders only where there is air
    full = src[..., 3]
    outer = np.maximum(P.scissor(full > 0.5, BORDER, SEED), full)
    zone = np.clip(outer - full, 0, 1)
    grain = P.grain(h, w, seed=SEED + 1)[..., None]
    inner = cv2.erode(outer, np.ones((3, 3), np.uint8), iterations=3)
    rimf = (1 - 0.22 * np.clip(outer - inner, 0, 1))[..., None]
    names = [n for n in ORDER if n != 'jar']
    dist = np.stack([cv2.distanceTransform((mk[n] < 0.5).astype(np.uint8), cv2.DIST_L2, 5) for n in names])
    owner = np.argmin(dist, axis=0)
    boxes = {}
    for i, n in enumerate(names):
        if only and n not in only:
            continue
        a = mk[n].copy()
        r = rgb.copy()
        if n == 'leg_back':
            _stub(r, a, 630, 805, 1600, 1440)
        elif n == 'leg_front':
            _stub(r, a, 868, 1040, 1500, 1330)
        elif n == 'arm':
            _stub(r, a, 556, 618, 760, 640)
        if n != 'torso':          # a stub lives only where the torso hides it
            a = np.where((a > mk[n]) & (mk['torso'] < 0.5), mk[n], a)
        op = np.maximum(a, zone * (owner == i))
        if n == 'torso':          # keep the feathered neck soft: no border along the cut
            op = np.where(np.arange(h)[:, None] < NECK_Y + 6, a, op)
        rgba = _card_from(r, np.maximum(full, a), op, grain, rimf)   # colour: paint wherever there is paint
        ys, xs = np.nonzero(op > 0.01)
        x0, y0, x1, y1 = max(xs.min() - 2, 0), max(ys.min() - 2, 0), min(xs.max() + 3, w), min(ys.max() + 3, h)
        Image.fromarray((rgba[y0:y1, x0:x1] * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/{n}.png')
        boxes[n] = (int(x0), int(y0), int(x1), int(y1))
    if only and 'jar' not in only:
        return boxes
    # the jar: its own card, hung by its handle from his hand
    jar = P.cutout(f'{ROOT}/out/cache/paper/src_jar.jpg', cache=f'{ROOT}/out/cache/paper/jar.png', scale=1.0)
    js = 0.52                     # one-handed: about 45 cm against his 1.75 m
    c = P.card(jar, js, BORDER * js, SEED + 2, pivot=(560, 150))
    rgba = c.rgba.copy()
    rgba[..., :3] = rgba[..., :3] / np.maximum(rgba[..., 3:], 1e-6)          # premultiplied → straight
    Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/jar.png')
    hx, hy = BONES[4][2]
    px, py = c.pivot
    boxes['jar'] = (hx - px, hy - py, hx - px + rgba.shape[1], hy - py + rgba.shape[0])
    np.save(f'{out}/boxes.npy', boxes)
    return boxes


def load_boxes(out=OUT):
    if not os.path.exists(f'{out}/boxes.npy'):
        return build_parts(out)
    return np.load(f'{out}/boxes.npy', allow_pickle=True).item()


# ---------------------------------------------------------------- rig and actions
def rig(seconds, scale=0.5, size=(1000, 1300), feet_at=None, head_file=None, parts=OUT, rel=None):
    """A sif.Rig of the fuller. `scale` canvas px per source px; `feet_at` the canvas pixel (x, y down) where the
    point between his feet (850, 2250) stands. `rel`: the folder the .sif will be saved in (paths are relative)."""
    W, H = size
    fx, fy = feet_at or (W / 2, H - 40)
    ppu = 60.0
    ax_u, ay_u = (fx - W / 2) / ppu, (H / 2 - fy) / ppu

    def U(x, y):
        return sif.px_to_units(x, y, 0, 0, scale, (850, 2250), (ax_u, ay_u), ppu)

    r = sif.Rig(width=W, height=H, seconds=seconds, px_per_unit=ppu)
    r.interp = 'constant'
    joints = {n: j for n, _, j in BONES}
    for n, p, j in BONES:
        if p is None:
            r.bone(n, None, U(*j), length=1.0)
        else:
            jx, jy = U(*j)
            px, py = U(*joints[p])
            r.bone(n, p, (jx - px, jy - py), length=1.0)
    boxes = load_boxes(parts)
    rel = rel or parts
    for z, n in enumerate(ORDER):
        x0, y0, x1, y1 = boxes[n]
        f = os.path.relpath(f'{parts}/{n}.png', rel)
        if n == 'head' and head_file:
            f = os.path.relpath(head_file, rel)
        r.part(n, n, f, U(x0, y0), U(x1, y1), z=z)
    return r


def on_twos(seconds, fps=24):
    return [i / fps for i in range(0, int(round(seconds * fps)) + 1, 2)]


def act_walk(r, seconds, period=1.0, start_phase=0.0, scale=0.5):
    """A cut-out walk: legs swing about the hips, the far arm against the far leg, the jar lagging behind the hand,
    a rock of the torso, the head steadying itself, and a bob at the passing position."""
    ts = on_twos(seconds)
    s = [math.sin(2 * math.pi * (start_phase + t / period)) for t in ts]
    c = [math.sin(2 * math.pi * (start_phase + t / period) - 0.9) for t in ts]
    keys = lambda f: [(t, f(i)) for i, t in enumerate(ts)]           # noqa: E731
    B = {b.name: b for b in r.bones}
    B['leg_back'].angle = keys(lambda i: 17 * s[i])
    B['leg_front'].angle = keys(lambda i: -17 * s[i])
    B['arm'].angle = keys(lambda i: -9 * s[i])
    B['jar'].angle = keys(lambda i: 9 * s[i] * 0.75 - 6 * c[i])       # hangs plumb-ish, swinging late
    B['torso'].angle = keys(lambda i: 1.6 * s[i])
    B['head'].angle = keys(lambda i: -1.4 * s[i] + 0.8 * math.sin(4 * math.pi * ts[i] / period))
    bob = 2253 * scale * 0.014 / 60.0                                  # units
    r.root_offset = [(t, (0.0, bob * (1 - abs(s[i])))) for i, t in enumerate(ts)]
    return r


def act_sniff(r, seconds, beats):
    """The latrine close-up: he leans in to the smell, recoils, then shrugs it off. `beats` gives the times
    (lean, recoil, shrug) in seconds."""
    lean, recoil, shrug = beats
    B = {b.name: b for b in r.bones}
    ts = on_twos(seconds)

    def env(t):
        # torso lean (deg, + leans left toward the latrine), head tilt, arm lift
        k1 = P.ease_back(np.clip((t - lean) / 0.45, 0, 1), 1.2)
        k2 = P.ease_back(np.clip((t - recoil) / 0.25, 0, 1), 2.4)
        k3 = np.clip((t - shrug) / 0.5, 0, 1)
        k3 = k3 * k3 * (3 - 2 * k3)
        torso = 4.5 * k1 - 9.0 * k2 + 4.5 * k3
        head = 3.0 * k1 - 9.0 * k2 + 7.0 * k3 + 0.6 * math.sin(2 * math.pi * t * 0.7)
        arm = -4.0 * k1 + 10.0 * k2 - 6.0 * k3
        return torso, head, arm

    B['torso'].angle = [(t, env(t)[0]) for t in ts]
    B['head'].angle = [(t, env(t)[1]) for t in ts]
    B['arm'].angle = [(t, env(t)[2]) for t in ts]
    B['jar'].angle = [(t, -0.8 * env(t)[2] + 2 * math.sin(2 * math.pi * (t * 1.3))) for t in ts]
    return r


def render_action(name, seconds, out_dir, rig_kw=None, act_kw=None):
    os.makedirs(out_dir, exist_ok=True)
    r = rig(seconds, rel=out_dir, **(rig_kw or {}))
    {'walk': act_walk, 'sniff': act_sniff}[name](r, seconds, **(act_kw or {}))
    path = r.save(f'{out_dir}/{name}.sif', name=f'fuller_{name}')
    sif.render(path, f'{out_dir}/frames/{name}.png')
    return path


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'parts'
    if cmd == 'parts':
        print(build_parts())
    elif cmd == 'walk':
        sec = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
        print(render_action('walk', sec, f'{ROOT}/out/cache/rig/fuller_walk'))
    elif cmd == 'sniff':
        sec = float(sys.argv[2]) if len(sys.argv) > 2 else 2.6
        print(render_action('sniff', sec, f'{ROOT}/out/cache/rig/fuller_sniff',
                            rig_kw=dict(scale=1.0, size=(1300, 1500), feet_at=(650, 2300)),
                            act_kw=dict(beats=(0.3, 1.2, 1.9))))
