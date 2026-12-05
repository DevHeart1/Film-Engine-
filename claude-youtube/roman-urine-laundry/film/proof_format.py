#!/usr/bin/env python3
"""Format test (design/FORMAT.md): Scene 5 on her take, as paper theatre, the 360 room and a visual-novel screen.

Her direction (5 December 2026): people move as paper cut-outs, like the paper-cut prologues of film openings; the
story moves into her 360 panorama of the fullonica; characters such as the emperor appear the way a visual novel
shows them. This is one scene, made to judge the idea, from her take AUD-20261205-WA0071 (Scene 5, word for word,
24.5 s). Nothing generated; every picture is from refs/.

  0.0   "You ask the public."                        A painted street as a backdrop. The public pops up, paper
                                                     figures hinged at the feet.
  2.25  "Fullers set up collection jars …"            The fuller, a jointed paper puppet with a brass pin at the
                                                     knee, walks in with his jar; paper jars pop up by the doors.
  4.9   "… and gathered from the public latrines,"   The latrine drops in like a theatre flat; the backdrop scrolls
                                                     past him (a moving panorama).
  7.0   "turning everyday waste into …"              The workshop front drops in; a chain of carriers heads for the
                                                     door: the supply chain.
  9.6   (wipe)                                       A sheet of papyrus wipes across into the 360 room.
  10.0  "Something people normally discarded …"      Inside the fullonica, the camera turning (her panorama). A codex
                                                     note names the place. The paper fuller stands at the cascade.
  14.5  "And in business, there's one universal rule"  He pours his jar into the top basin.
  17.5  "the moment something starts making money,"  Paper coins pop out of the water and rise, spinning.
  19.4  "somebody at the top notices."               The camera follows them up to the roof opening and the light.
  21.4  "In Rome, that somebody was… the emperor."    A visual-novel screen: the palace behind, the line typed into a
                                                     papyrus box, Vespasian slides in, his card stamps on.

    python3 film/proof_format.py                     render out/proof_format_scene5.mp4 (4 processes, about 10 min)
    python3 film/proof_format.py --stills 1 3.6 …    write stills at those seconds to out/
"""
import os
import sys
import subprocess
import numpy as np
import cv2
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paper as P
from motion import OUT_W, OUT_H, FPS, SHUTTER, Lens, encoder, to_bytes, smooth

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/out'
C = f'{OUT}/cache/paper'
TAKE = f'{OUT}/cache/scene5_take_WA0071.mp3'   # her file, AUD-20261205-WA0071.mp3
END = 25.3
N = int(round(END * FPS))
SW, SH = 2112, 1188          # the paper stage, 1.1x the frame, so the camera can move over it

# word times in her take (silences measured on it)
T_FULLER, T_LATRINE, T_CHAIN = 2.25, 4.90, 7.00
T_WIPE_IN, T_WIPE_OUT = 9.62, 9.92
T_PANO = 9.85
T_POUR = (14.6, 17.6)
T_COINS = (18.05, 18.35, 18.60, 18.85, 19.10)
T_VN = 21.40
TYPE = [('In Rome, ', 21.47, 22.10), ('that somebody was… ', 22.20, 23.45), ('the emperor.', 23.60, 24.30)]
T_SPRITE, T_CARD = 23.55, 23.85


# ---------------------------------------------------------------- assets (built once per process)
def crop_cut(path, box, name):
    src = f'{C}/src_{name}.jpg'
    if not os.path.exists(src):
        os.makedirs(C, exist_ok=True)
        Image.open(path).convert('RGB').crop(box).save(src, quality=96)
    return P.cutout(src, cache=f'{C}/{name}.png', scale=1.0)


def char(name):
    return P.cutout(f'{ROOT}/refs/CHAR_{name}.jpg', cache=f'{C}/{name}.png')


class Fuller:
    """The fuller as a puppet: body, the near leg pinned at the knee, his jar hung from his hand by its handle."""
    BOX = (380, 0, 1240, 2336)

    def __init__(self, scale, seed=11, tint=None):
        src, jar = char('fuller'), crop_cut(f'{ROOT}/refs/PROP_collection_jar.jpg', (900, 250, 1540, 1150), 'jar')
        yy, xx = np.mgrid[0:src.shape[0], 0:src.shape[1]]
        leg = ((xx < 830) & (yy > 1575)).astype(np.float32)
        b = max(3.0, 26 * scale)
        self.body = P.card(src, scale, b, seed, pivot=(1000, 2250), keep=1 - leg, box=self.BOX, tint=tint)
        self.leg = P.card(src, scale, b, seed + 1, pivot=(715, 1590), keep=leg, box=self.BOX, tint=tint)
        self.jar = P.card(jar, scale * 0.70, b, seed + 2, pivot=(560, 150), tint=tint)
        self.rig = (P.Rig().add('body', self.body).add('leg', self.leg, 'body', pin_r=0.95 * b)
                    .add('jar', self.jar, 'body', joint=self.body.at(505, 1255)))
        self.height = 2253 * scale

    def walk(self, dst, x, y, phase, mirror=False, shadow=(10, 12, 8, 0.42), opacity=1.0, jar_angle=None, clip=None,
             order=('jar', 'leg', 'body')):
        """Feet at (x, y); phase in strides. Rock and bob about the planted foot, the leg swinging."""
        sw = np.sin(2 * np.pi * phase)
        bob = -abs(sw) * 0.012 * self.height
        M = P.T(x - self.body.pivot[0], y - self.body.pivot[1] + bob) @ P.about(P.R(2.5 * sw), self.body.pivot)
        if mirror:
            M = P.about(P.Sc(-1, 1), (x, y)) @ M
        ja = -6 * np.sin(2 * np.pi * phase + 0.6) if jar_angle is None else jar_angle
        return self.rig.draw(dst, M, {'leg': 18 * sw, 'jar': ja}, order=list(order), shadow=shadow,
                             opacity=opacity, clip=clip)


def flat(name, height, mirror=False):
    im = cv2.cvtColor(cv2.imread(f'{ROOT}/refs/{name}.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    if mirror:
        im = im[:, ::-1]
    w = int(round(im.shape[1] * height / im.shape[0]))
    im = cv2.resize(im, (w, height), interpolation=cv2.INTER_AREA)
    return np.clip(im * P.grain(height, w, seed=height, strength=0.035)[..., None], 0, 1), height / 1520


class Assets:
    def __init__(self):
        self.street, self.k1 = flat('ENV_street_with_jars', int(SH * 1.08))
        self.latrine, self.k2 = flat('ENV_public_latrine', int(SH * 1.24))
        self.front, self.k3 = flat('ENV_fullonica_street_front', int(SH * 1.32), mirror=True)
        self.fuller = Fuller(0.36)
        self.carrier = Fuller(0.16, seed=41, tint=(0.86, 0.84, 0.82))
        jar = crop_cut(f'{ROOT}/refs/PROP_collection_jar.jpg', (900, 250, 1540, 1150), 'jar')
        self.jars = [P.card(jar, s, 7, 50 + i) for i, s in enumerate((0.22, 0.13, 0.19))]
        pub = [('citizen', 0.235, 61), ('woman', 0.25, 62), ('customer', 0.245, 63)]
        self.public = [P.card(char(n), s, 8, sd) for n, s, sd in pub]
        coin = crop_cut(f'{ROOT}/refs/PROP_denarius.jpg', (420, 430, 1000, 1020), 'coin_ob')
        back = coin[:, ::-1].copy()                  # the other face: printed on the back of the card, darker
        back[..., :3] *= 0.78
        self.coin_src, self.coin_back_src = coin, back
        vesp = char('vespasian')
        keep = np.zeros(vesp.shape[:2], np.float32)
        keep[:1560] = 1
        keep[1480:1560] *= np.linspace(1, 0, 80)[:, None]
        self.vesp = P.card(vesp, 0.70, 16, 71, keep=keep)
        im = cv2.cvtColor(cv2.imread(f'{ROOT}/refs/ENV_imperial_chamber.jpg'), cv2.COLOR_BGR2RGB)
        im = cv2.resize(im, (int(round(im.shape[1] * 1130 / im.shape[0])), 1130), interpolation=cv2.INTER_AREA)
        self.palace = cv2.GaussianBlur(im.astype(np.float32) / 255, (0, 0), 2.2) * 0.86
        self.ui = ui_cards()


def ui_cards():
    cap, txt, it = P.font(P.FONT_CAPS, 24), P.font(P.FONT_TEXT, 58), P.font(P.FONT_ITALIC, 38)
    d = {}
    # chapter tag
    c = P.panel(560, 112, P.PAPYRUS, 201, border=8, papyrus=True)
    d['chapter'] = P.with_text(c, P.text_rgba([(30, 16, 'SCENE V', cap, P.POMPEII_RED, 4),
                                               (30, 46, "Rome's Strangest Supply Chain", it, P.INK, 0)], 560, 112, None))
    # codex note
    c = P.panel(640, 196, P.PAPYRUS, 202, border=8, papyrus=True, rule=(P.POMPEII_RED, 12, 2))
    d['codex'] = P.with_text(c, P.text_rgba([(36, 26, 'CODEX · NEW ENTRY', cap, P.POMPEII_RED, 3),
                                             (34, 58, 'FULLONICA', P.font(P.FONT_CAPS, 60), P.INK, 5),
                                             (36, 128, 'A Roman laundry, where the fullers worked', P.font(P.FONT_TEXT, 29),
                                              P.INK, 0)], 640, 196, None))
    # the dialogue box, empty (the text is typed onto it per frame)
    d['box'] = P.panel(1640, 236, P.PAPYRUS, 203, border=10, papyrus=True, rule=(P.POMPEII_RED, 14, 2))
    # Vespasian's card
    c = P.panel(600, 160, P.POMPEII_RED, 204, border=8, rule=(P.CREAM * 0.9, 12, 2))
    d['vcard'] = P.with_text(c, P.text_rgba([(34, 24, 'VESPASIAN', P.font(P.FONT_CAPS, 74), P.CREAM, 7),
                                             (38, 108, 'EMPEROR OF ROME  ·  AD 69–79', P.font(P.FONT_CAPS, 25), P.CREAM, 3)],
                                            600, 160, None))
    d['vcard'].pivot = d['vcard'].pivot + np.array([300, 80], np.float32)   # it stamps on from its centre
    d['font'] = txt
    # the wipe: a sheet of papyrus bigger than the frame
    d['wipe'] = P.panel(OUT_W + 160, OUT_H + 160, P.PAPYRUS, 205, border=16, papyrus=True)
    return d


A = None


def assets():
    global A
    if A is None:
        A = Assets()
    return A


# ---------------------------------------------------------------- the paper stage (0 to 9.9 s)
def drop_y(t, t0, h, dur=0.42):
    """A flat flown in from above: it falls and bounces, on twos."""
    p = (P.on_twos(t) - t0) / dur
    return -h * (1 - P.ease_bounce(p)) if p < 1 else 0.0


def pop(t, t0, dur=0.30):
    """Hinged at the feet, a figure folds up from flat (0 before, 1 after), overshooting a little."""
    return float(np.clip(P.ease_back((P.on_twos(t) - t0) / dur), 0, 1.2)) if t >= t0 else 0.0


def put(dst, c, x, y, sy=1.0, sx=1.0, rot=0.0, shadow=(9, 11, 7, 0.40)):
    if sy <= 0.01 or abs(sx) <= 0.01:
        return
    M = P.T(x - c.pivot[0], y - c.pivot[1]) @ P.about(P.R(rot) @ P.Sc(sx, sy), c.pivot)
    P.place(dst, c, M, shadow)


def stage_street(dst, t, a):
    img = a.street
    x0, y0 = (SW - img.shape[1]) // 2, SH - img.shape[0]       # centred, standing on the stage floor
    dst[:] = img[-y0:, -x0:-x0 + SW]
    sx = lambda X: X * a.k1 + x0
    sy = lambda Y: Y * a.k1 + y0
    # paper jars by the doors: "collection jars across the city"
    for c, (X, Y), t0 in zip(a.jars, [(0.262, 0.925), (0.565, 0.79), (0.775, 0.90)], (3.20, 3.55, 3.90)):
        put(dst, c, X * SW, Y * SH, sy=pop(t, t0))
    # the public
    tq = P.on_twos(t)
    for c, X, Y, t0, ph in zip(a.public, (0.14, 0.70, 0.88), (0.905, 0.895, 0.91), (0.08, 0.30, 0.52), (0.0, 1.3, 2.1)):
        rot = 1.3 * np.sin(2 * np.pi * tq / 2.3 + ph)
        put(dst, c, X * SW, Y * SH, sy=pop(t, t0), rot=rot)


def scroll_flat(dst, img, xoff, yoff):
    """Paste a flat at (xoff, yoff) (its top-left on the stage, yoff <= 0 when it is falling), with a shadow under its
    lower edge on what is behind."""
    h, w = img.shape[:2]
    bottom = int(round(yoff + h))                     # stage row of its lower edge
    top = int(round(yoff))
    ys0, ys1 = max(top, 0), min(bottom, SH)
    if ys1 > ys0:
        xs = int(np.clip(round(-xoff), 0, w - SW))
        dst[ys0:ys1] = img[ys0 - top:ys1 - top, xs:xs + SW]
    if 0 < bottom < SH:
        band = np.clip(1 - (np.arange(SH - bottom) / 40.0), 0, 1)[:, None, None]
        dst[bottom:] *= 1 - 0.45 * band


def stage(t, a):
    dst = np.zeros((SH, SW, 3), np.float32)
    tq = P.on_twos(t)
    landed = lambda t0: t >= t0 + 0.45
    if not landed(T_LATRINE - 0.12):
        stage_street(dst, t, a)
    # the latrine flat, then the workshop front, each flown in and scrolling past (a moving panorama)
    V = 230.0
    if t >= T_LATRINE - 0.12 and not landed(T_CHAIN - 0.15):
        y = drop_y(t, T_LATRINE - 0.12, a.latrine.shape[0])
        x = -V * max(0.0, tq - T_LATRINE)
        scroll_flat(dst, a.latrine, x, (SH - a.latrine.shape[0]) + y)
    if t >= T_CHAIN - 0.15:
        y = drop_y(t, T_CHAIN - 0.15, a.front.shape[0])
        x = -V * max(0.0, tq - T_CHAIN)
        fy = (SH - a.front.shape[0]) + y
        scroll_flat(dst, a.front, x, fy)
        # the supply chain: carriers on the pavement heading for the door, each turning in at it
        door = (2688 - 1572) * a.k3          # the workshop's opening, in flat pixels (the flat is mirrored)
        for i in range(3, -1, -1):
            X = 40 + i * 260 + 180 * max(0.0, tq - T_CHAIN)    # flat pixels, walking towards the door
            if X > door:
                continue
            turn = float(np.clip((door - X) / 50.0, 0, 1))        # fades as he goes in
            ph = (tq - T_CHAIN) * 1.35 + i * 0.37
            a.carrier.walk(dst, X + x, 1085 * a.k3 + fy, ph, shadow=(6, 7, 5, 0.35), opacity=turn)
    # the fuller: walks in, then walks on the spot while the backdrops scroll past
    if t >= T_FULLER:
        ph = (tq - T_FULLER) * 1.25
        x = np.interp(tq, [T_FULLER, T_LATRINE], [-0.10 * SW, 0.36 * SW])
        a.fuller.walk(dst, x, 0.985 * SH, ph)
    return dst


def camera(stage_img, z, cx, cy, jolt=(0.0, 0.0)):
    k = OUT_W / SW * z
    M = np.array([[k, 0, OUT_W / 2 - cx * k + jolt[0]], [0, k, OUT_H / 2 - cy * k + jolt[1]]], np.float32)
    return cv2.warpAffine(stage_img, M, (OUT_W, OUT_H), flags=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_REFLECT)


def paper_frame(t, a):
    s = stage(t, a)
    z = float(np.interp(t, [0, 4.9, 9.9], [1.0, 1.045, 1.07]))
    cx = SW / 2 + 30 * np.sin(t * 0.35)
    cy = SH / 2 + 10
    jolt = (0.0, 0.0)
    for tl in (T_LATRINE - 0.12 + 0.30, T_CHAIN - 0.15 + 0.30):  # a flat landing shakes the stage a little
        if 0 <= t - tl < 0.17:
            jolt = (0.0, 5.0 * np.cos((t - tl) * 40) * np.exp(-(t - tl) * 18))
    img = camera(s, z, cx, cy, jolt)
    # chapter tag
    if 0.10 <= t < 4.75:
        c = a.ui['chapter']
        open_ = pop(t, 0.10, 0.28)
        close = 1 - smooth((t - 4.45) / 0.3) if t > 4.45 else 1
        put(img, c, 62, 52, sy=open_ * close, shadow=(6, 8, 6, 0.40))
    return img


# ---------------------------------------------------------------- the 360 room (9.85 to 21.4 s)
Z = None


def pano():
    global Z
    if Z is None:
        import pano_360 as Z_
        Z = Z_
        a = assets()
        Z.fuller = Fuller(0.152, seed=81)
        Z.coin = P.card(a.coin_src, 0.115, 3, 91, pivot=(290, 300))
        Z.coin_back = P.card(a.coin_back_src, 0.115, 3, 91, pivot=(290, 300))
    return Z


from scipy.interpolate import PchipInterpolator  # noqa: E402

PKEYS = [  # t, yaw, pitch, horizontal field of view: in through the door, round to the stalls, to the cascade, up
    (T_PANO, 8, -3, 84), (12.4, -32, -5, 78), (15.3, 28, -2, 64), (17.5, 26, 0, 56), (19.3, 26, 7, 58),
    (21.4, 24, 27, 70)]
_k = np.array(PKEYS, np.float64)
_yaw, _pitch, _fov = (PchipInterpolator(_k[:, 0], _k[:, i]) for i in (1, 2, 3))


def ppose(t):
    TAU = 2 * np.pi
    t = float(np.clip(t, _k[0, 0], _k[-1, 0]))
    fy = 0.22 * np.sin(TAU * 0.19 * t + 0.7) + 0.12 * np.sin(TAU * 0.43 * t + 2.1)
    fp = 0.16 * np.sin(TAU * 0.23 * t + 1.9) + 0.09 * np.sin(TAU * 0.51 * t + 0.3)
    roll = 0.16 * np.sin(TAU * 0.17 * t + 0.4)
    return (np.radians(float(_yaw(t)) + fy), np.radians(float(_pitch(t)) + fp), np.radians(float(_fov(t))),
            np.radians(roll))


FEET = (1215 * 4, 404 * 4)       # the paper fuller's feet in plate pixels: behind the top basin, left of the spout
LIP = 397 * 4                    # the top basin's back lip hides him below this row
JAR_POUR = 100.0                 # how far he tips the jar to pour (degrees)


def pano_props(img, t, Z):
    """The paper fuller at the cascade, pouring; the coins rising. Drawn into the plate so the camera films them."""
    tq = P.on_twos(t)
    x0, y0, x1, y1 = FEET[0] - 520, FEET[1] - 1500, FEET[0] + 700, FEET[1] + 60
    roi = img[y0:y1, x0:x1]
    clip = np.ones(roi.shape[:2], np.float32)
    clip[LIP - y0:] = 0
    clip = cv2.GaussianBlur(clip, (0, 0), 1.5)
    p = np.interp(tq, [T_POUR[0], T_POUR[0] + 0.7, T_POUR[1], T_POUR[1] + 0.5], [0, 1, 1, 0])
    jar = -6 + JAR_POUR * smooth(p) + 3 * np.sin(2 * np.pi * tq * 1.7) * (p > 0.9)
    f = Z.fuller
    mats = f.walk(roi, FEET[0] - x0, FEET[1] - y0, 0.0, mirror=True, shadow=(4, 5, 4, 0.30), jar_angle=jar, clip=clip,
                  order=('leg', 'body', 'jar'))
    if p > 0.75:   # a paper ribbon of liquid: out of the jar's mouth in an arc, down into the basin
        mouth = mats['jar'] @ np.array([*f.jar.at(316, 60), 1], np.float32)
        mx, my = mouth[0], mouth[1]
        dy = FEET[1] - y0 + 14 - my
        u = np.linspace(0, 1, 24)
        xs = mx + 120 * u + 2.5 * np.sin(u * 7 + tq * 11)
        ys = my - 8 * u + (dy + 8) * u * u
        half = (7.0 - 3.0 * u) * min(1.0, (p - 0.75) * 6)
        nx, ny = np.gradient(ys), -np.gradient(xs)
        nn = np.hypot(nx, ny) + 1e-6
        nx, ny = nx / nn, ny / nn
        left = np.stack([xs + nx * half, ys + ny * half], 1)
        right = np.stack([xs - nx * half, ys - ny * half], 1)
        poly = np.round(np.concatenate([left, right[::-1]]) * 4).astype(np.int32)
        edge = np.zeros(roi.shape[:2], np.uint8)
        cv2.fillPoly(edge, [poly], 255, cv2.LINE_AA, shift=2)
        e = cv2.dilate(edge, np.ones((3, 3), np.uint8), iterations=1).astype(np.float32)[..., None] / 255
        core = edge.astype(np.float32)[..., None] / 255
        roi[:] = roi * (1 - e) + P.PAPER * e
        roi[:] = roi * (1 - 0.92 * core) + np.array([0.88, 0.73, 0.36], np.float32) * 0.92 * core
    # coins
    for i, t0 in enumerate(T_COINS):
        if tq < t0:
            continue
        u = tq - t0
        X = 1290 * 4 + (i - 2) * 70 + 50 * np.sin(u * 1.3 + i)
        Y = 398 * 4 - (300 * (1 - np.exp(-u / 0.5)) + 170 * u)
        if Y < 150 * 4:
            continue
        lat = (Z.H / 2 - Y) / Z.PX_PER_RAD
        sx = np.cos(2 * np.pi * (u * 1.1 + i * 0.2))
        c = Z.coin if sx >= 0 else Z.coin_back
        s = pop(t, t0, 0.22) * (1.0 + 0.4 * i / 4)
        M = P.T(X - c.pivot[0], Y - c.pivot[1]) @ P.about(P.Sc(max(abs(sx), 0.06) * s / np.cos(lat), s), c.pivot)
        P.place(img, c, M, (5, 6, 4, 0.30))


def pano_frame(i, t):
    Z = pano()
    img = Z.plate.copy()
    for fx in Z.effects:
        fx.apply(img, t)
    pano_props(img, t, Z)
    acc = np.zeros((OUT_H, OUT_W, 3), np.float32)
    S = 5
    for k in range(S):
        mx, my, _ = Z.lookup(*ppose(t + SHUTTER * (k / (S - 1) - 0.5)))
        acc += cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    out = acc / S
    a = assets()
    if 10.55 <= t < 14.0:      # the codex note
        c = a.ui['codex']
        sy = pop(t, 10.55, 0.30)
        lift = -260 * smooth((t - 13.72) / 0.28) if t > 13.72 else 0
        put(out, c, 1240, 64 + lift, sy=sy, shadow=(7, 9, 7, 0.40))
    if t > 20.9:               # the light at the top floods the frame
        w = smooth((t - 20.9) / 0.5)
        out = out * (1 - 0.85 * w) + 0.98 * w
    return out


# ---------------------------------------------------------------- the visual novel (21.4 s to the end)
def typed(t):
    s = ''
    for text, t0, t1 in TYPE:
        if t >= t1:
            s += text
        elif t > t0:
            s += text[:int(len(text) * (t - t0) / (t1 - t0))]
    return s


def vn_frame(t):
    a = assets()
    z = 1.0 + 0.03 * smooth((t - T_VN) / (END - T_VN))
    bg = a.palace
    h, w = bg.shape[:2]
    k = z * max(OUT_H / h, OUT_W / w) * 1.02
    M = np.array([[k, 0, OUT_W / 2 - w / 2 * k - 40], [0, k, OUT_H / 2 - h / 2 * k]], np.float32)
    img = cv2.warpAffine(bg, M, (OUT_W, OUT_H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    tq = P.on_twos(t)
    # Vespasian slides in from the right on "the emperor"
    if t >= T_SPRITE:
        u = P.ease_back((tq - T_SPRITE) / 0.32, 1.4)
        c = a.vesp
        x = 2500 + (1440 - 2500) * u
        put(img, c, x, 1250 + 6 * np.sin(2 * np.pi * tq / 2.6), shadow=(12, 14, 10, 0.45))
    # the dialogue box, rising into place
    box = a.ui['box']
    rise = smooth((t - T_VN) / 0.18)
    bx, by = 140, 812 + (1 - rise) * 320
    put(img, box, bx, by, shadow=(8, 10, 8, 0.45))
    s = typed(t)
    if s:
        layer = P.text_rgba([(0, 0, s, a.ui['font'], P.INK, 0)], 1500, 80, None)
        roi = img[int(by) + 60:int(by) + 140, bx + 72:bx + 1572]
        al = layer[:roi.shape[0], :roi.shape[1], 3:4]
        roi[:] = roi * (1 - al) + layer[:roi.shape[0], :roi.shape[1], :3] * al
    if t > TYPE[-1][2] + 0.1 and int(t * 2.2) % 2 == 0:   # the ▼ to go on
        x, y = bx + 1560, int(by) + 186 + 4 * np.sin(t * 9)
        tri = np.array([[x - 14, y - 9], [x + 14, y - 9], [x, y + 9]], np.int32)
        cv2.fillPoly(img, [tri], tuple(float(v) for v in P.POMPEII_RED), cv2.LINE_AA)
    # his card stamps on
    if t >= T_CARD:
        c = a.ui['vcard']
        s_ = pop(t, T_CARD, 0.24)
        put(img, c, 640 + 300, 268 + 80, sy=s_, sx=s_, rot=-2.0, shadow=(8, 10, 8, 0.45))
    # out of the flash
    if t < T_VN + 0.35:
        w = 1 - smooth((t - T_VN) / 0.35)
        img = img * (1 - 0.85 * w) + 0.98 * w
    if t > END - 0.35:
        img *= 1 - smooth((t - (END - 0.35)) / 0.35)
    return img


# ---------------------------------------------------------------- the frame
lens = Lens(seed=91, grain=0.015)


def wipe(img, t):
    """A papyrus sheet slides in from the right and covers the frame (paper theatre), then slides off to the left
    over the 360 room."""
    c = assets().ui['wipe']
    if t < T_WIPE_IN + 0.24:
        x = OUT_W * (1 - smooth((t - T_WIPE_IN) / 0.24)) - 80
    elif t < T_WIPE_OUT:
        x = -80
    else:
        x = -80 - (OUT_W + 300) * smooth((t - T_WIPE_OUT) / 0.30)
    put(img, c, x, -80, shadow=(-14, 0, 12, 0.45))
    return img


def frame(i):
    t = i / FPS
    a = assets()
    if t < T_WIPE_IN:
        img = paper_frame(t, a)
    elif t < T_WIPE_IN + 0.24:
        img = wipe(paper_frame(t, a), t)
    elif t < T_WIPE_OUT:
        img = wipe(np.zeros((OUT_H, OUT_W, 3), np.float32), t)
    elif t < T_VN:
        img = pano_frame(i, t)
        if t < T_WIPE_OUT + 0.30:
            img = wipe(img, t)
    else:
        img = vn_frame(t)
    return lens.apply(np.clip(img, 0, 1), i)


def frame_bytes(i):
    return to_bytes(frame(i))


def _init():
    cv2.setNumThreads(1)


# ---------------------------------------------------------------- sound: her take, and paper sounds made in code
SR = 48000


def sfx():
    rng = np.random.default_rng(5)
    out = np.zeros(int(END * SR) + SR, np.float32)

    def add(t, x, g):
        i = int(t * SR)
        out[i:i + len(x)] += g * x[:max(0, len(out) - i)]

    def env(n, a, d):
        e = np.exp(-np.arange(n) / (d * SR))
        e[:int(a * SR)] *= np.linspace(0, 1, int(a * SR))
        return e

    def band(x, lo, hi):
        from scipy.signal import butter, sosfilt
        return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x).astype(np.float32)

    def pop_(f=1.0):  # a card snapping up
        n = int(0.09 * SR)
        x = band(rng.standard_normal(n), 900 * f, 5200) * env(n, 0.002, 0.018)
        t_ = np.arange(n) / SR
        return x + 0.6 * np.sin(2 * np.pi * 150 * f * t_) * env(n, 0.001, 0.03)

    def whoosh(d=0.4, lo=250, hi=2400):
        n = int(d * SR)
        x = band(rng.standard_normal(n), lo, hi)
        return x * np.sin(np.pi * np.linspace(0, 1, n)) ** 2

    def thud():
        n = int(0.25 * SR)
        t_ = np.arange(n) / SR
        return np.sin(2 * np.pi * (70 - 30 * t_) * t_) * env(n, 0.002, 0.07) + 0.3 * band(
            rng.standard_normal(n), 200, 1200) * env(n, 0.001, 0.03)

    def ting(f0):
        n = int(0.7 * SR)
        t_ = np.arange(n) / SR
        return sum(a_ * np.sin(2 * np.pi * f0 * r * t_) * np.exp(-t_ * dk) for r, a_, dk in
                   [(1, 1, 6), (2.76, 0.5, 9), (5.4, 0.25, 14), (8.9, 0.12, 20)]).astype(np.float32) * env(n, 0.001, 9)

    def step():
        n = int(0.06 * SR)
        return band(rng.standard_normal(n), 400, 3000) * env(n, 0.002, 0.012)

    for t0 in (0.08, 0.30, 0.52, 3.20, 3.55, 3.90):
        add(t0 + 0.04, pop_(rng.uniform(0.85, 1.2)), 0.22)
    for k in np.arange(T_FULLER, T_WIPE_IN, 0.4):
        add(k, step(), 0.05)
    for t0 in (T_LATRINE - 0.12, T_CHAIN - 0.15):
        add(t0 - 0.1, whoosh(0.45), 0.18)
        add(t0 + 0.30, thud(), 0.30)
    add(T_WIPE_IN - 0.05, whoosh(0.35, 400, 4000), 0.20)
    add(T_WIPE_OUT, whoosh(0.4, 400, 4000), 0.18)
    # the room: running water
    n = int((T_VN - T_PANO) * SR)
    w = band(rng.standard_normal(n), 300, 6000) * 0.5 + band(rng.standard_normal(n), 1200, 9000) * 0.3
    m = 0.75 + 0.25 * np.sin(2 * np.pi * np.arange(n) / SR * 0.4)
    fade = np.minimum(1, np.minimum(np.arange(n) / (0.6 * SR), (n - np.arange(n)) / (0.4 * SR)))
    add(T_PANO, w * m * fade, 0.05)
    n = int((T_POUR[1] - T_POUR[0]) * SR)
    add(T_POUR[0] + 0.5, band(rng.standard_normal(n), 900, 7000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.5, 0.05)
    add(10.55, pop_(1.3), 0.15)
    for k, t0 in enumerate(T_COINS):
        add(t0 + 0.04, ting(2300 + 180 * k), 0.07)
    # the light, and the palace
    n = int(0.9 * SR)
    t_ = np.arange(n) / SR
    add(20.5, np.sin(2 * np.pi * (500 + 900 * t_) * t_) * np.linspace(0, 1, n) ** 2 * 0.3 + whoosh(0.9, 2000, 9000), 0.10)
    n = int(3.6 * SR)
    t_ = np.arange(n) / SR
    add(T_VN, (np.sin(2 * np.pi * 55 * t_) + 0.5 * np.sin(2 * np.pi * 82.5 * t_)) * env(n, 0.02, 1.6), 0.16)
    for k in np.arange(TYPE[0][1], TYPE[-1][2], 0.055):
        if any(t0 <= k < t1 for _, t0, t1 in TYPE):
            add(k, band(rng.standard_normal(int(0.012 * SR)), 2000, 6000), 0.03)
    add(T_CARD, thud(), 0.14)          # under "the emperor": low, so it doesn't cover the word
    add(T_CARD, pop_(0.8), 0.08)
    return out[:int(END * SR)]


def mix(path):
    import soundfile as sf
    import pyloudnorm as pyln
    wav = f'{OUT}/cache/scene5_take_48k.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', TAKE, '-ac', '1', '-ar', str(SR), wav], check=True)
    v, _ = sf.read(wav, dtype='float32')
    voice = np.zeros(int(END * SR), np.float32)
    voice[:min(len(v), len(voice))] = v[:len(voice)]
    meter = pyln.Meter(SR)
    voice *= 10 ** ((-16.0 - meter.integrated_loudness(voice)) / 20)
    m = voice + sfx()
    # measured as it is written, two identical channels (which read 3 dB louder than the one)
    m *= 10 ** ((-14.0 - meter.integrated_loudness(np.stack([m, m], 1))) / 20)
    peak = np.abs(m).max()
    if peak > 10 ** (-1.5 / 20):                    # keep the peaks under -1 dBTP: a soft knee on the few that are over
        lim = 10 ** (-1.5 / 20)
        m = np.where(np.abs(m) > 0.7 * lim, np.sign(m) * (0.7 * lim + 0.3 * lim * np.tanh((np.abs(m) - 0.7 * lim) / (0.3 * lim))), m)
    sf.write(path, np.stack([m, m], 1), SR, subtype='PCM_24')
    print(f'mix: {meter.integrated_loudness(np.stack([m, m], 1)):.1f} LUFS, peak {20 * np.log10(np.abs(m).max()):.1f} dBFS')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if '--stills' in sys.argv:
        for s in sys.argv[sys.argv.index('--stills') + 1:]:
            i = min(int(round(float(s) * FPS)), N - 1)
            Image.fromarray((np.clip(frame(i), 0, 1) * 255 + 0.5).astype(np.uint8)).save(
                f'{OUT}/proof_format_{float(s):04.1f}s.png')
        sys.exit()
    import multiprocessing as mp
    silent = f'{OUT}/cache/proof_format_picture.mp4'
    enc = encoder(silent)
    with mp.get_context('spawn').Pool(4, initializer=_init) as pool:
        for i, b in enumerate(pool.imap(frame_bytes, range(N), chunksize=2)):
            enc.stdin.write(b)
            if i % 48 == 0:
                print(f'frame {i}/{N}', flush=True)
    enc.stdin.close()
    enc.wait()
    audio = f'{OUT}/cache/proof_format_mix.wav'
    mix(audio)
    final = f'{OUT}/proof_format_scene5.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', final], check=True)
    print('wrote', final)
