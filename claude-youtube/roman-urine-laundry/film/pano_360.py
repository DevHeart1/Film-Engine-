#!/usr/bin/env python3
"""The fullonica in 360: a camera turning all the way round the room, filmed from her panorama, no video model.

Her panorama (refs/ENV_fullonica_360.png, 2172x724) is equirectangular: 360 degrees across, 120 down (60 above and
below eye level), 6.03 pixels a degree. It is upscaled 4x first (tools/upscale.py, Real-ESRGAN, run here), so a
70-degree view has as many pixels as the frame. Each frame:
  1. the room comes alive in the panorama's own pixels, with the effects of film/motion.py: the jet from the spout
     and the two sheets over the basin lips pour, boil white where they land, throw spray and ring across the basins;
     steam drifts off the water, smoke rises from the brazier under the wicker frame and its fire flickers; sunlight
     and dust come down through the roof opening; the drying cloths sway and drip;
  2. a camera stands in the middle of the room and turns, like a camera on a head: it opens on the street door,
     pans along the jars and the brazier to the treading stalls, tilts up to the roof opening and the light, comes
     down the cascade to the fuller's earth, and goes on past the shelves and the far door back to the street door,
     a full turn in 42 s. Each output pixel is a ray from the camera, looked up in the panorama, so straight lines
     stay straight as it turns. It is a real camera: a slight float, motion blur from five samples across a
     180-degree shutter, then the lens finish;
  3. the last frame looks where the first one does, so the shot also loops.

Coordinates below are panorama pixels (2172x724), measured on it, and scaled to the upscaled plate. Yaw is degrees
right of the panorama's centre column, pitch degrees above eye level (its middle row).

    python3 tools/upscale.py refs/ENV_fullonica_360.png out/cache/ENV_fullonica_360_x4.png   (once, about 6 min)
    python3 film/pano_360.py                  render out/pano_fullonica_360.mp4 (4 processes)
    python3 film/pano_360.py --stills 0 21 27 write stills at those seconds to out/ instead
"""
import os
import sys
import numpy as np
import cv2
from scipy.interpolate import PchipInterpolator
from PIL import Image
from motion import (OUT_H, OUT_W, FPS, SHUTTER, Churn, ClothSway, Drips, Dust, Lens, LightShaft, Noise, Pool, Region,
                    Smoke, Spray, Stream, encoder, load_plate, screen, smooth, to_bytes)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLATE = f'{ROOT}/out/cache/ENV_fullonica_360_x4.png'
OUT = f'{ROOT}/out'
S = 4            # the plate is the panorama upscaled 4x
DURATION = 42.0
TAU = 2 * np.pi


def P(*pts):
    """Panorama pixels to plate pixels."""
    return [(x * S, y * S) for x, y in pts]


# ---------------------------------------------------------------- the plate
plate = load_plate(PLATE)
H, W = plate.shape[:2]
PX_PER_RAD = W / TAU
LAT_MAX = np.degrees((H / 2) / PX_PER_RAD)  # 60 degrees

# The panorama's two edges meet in the back corner but do not quite match in colour: spread the difference over
# 256 plate pixels each side, so the turn crosses the seam without a line.
d = cv2.GaussianBlur(plate[:, :1] - plate[:, -1:], (0, 0), sigmaX=0.1, sigmaY=12)
ramp = (1 - np.arange(256, dtype=np.float32) / 256)[None, :, None]
plate[:, :256] -= 0.5 * d * ramp
plate[:, -256:] += 0.5 * d * ramp[:, ::-1]


# ---------------------------------------------------------------- the room, alive
class Fire:
    """The brazier's flames: they flicker and lick upwards, and their glow on the pot and the wall breathes."""

    def __init__(self, plate, centre, radius, seed):
        cx, cy = centre
        R = radius
        self.r = Region(cx - 3 * R, cy - 3.5 * R, cx + 3 * R, cy + 1.5 * R, plate.shape)
        crop = plate[self.r.sl]
        hsv = cv2.cvtColor((np.clip(crop, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32) / 255
        near = np.exp(-(((self.r.xs - cx) / (1.2 * R)) ** 2 + ((self.r.ys - cy) / (0.9 * R)) ** 2))
        self.flame = (smooth((hsv[..., 2] - 0.62) / 0.25) * smooth((hsv[..., 1] - 0.35) / 0.3) * near)[..., None]
        self.glow = np.exp(-(((self.r.xs - cx) / (2.6 * R)) ** 2 + ((self.r.ys - cy + 0.8 * R) / (2.2 * R)) ** 2))
        self.noise = Noise(seed, size=256, octaves=4, base=4)
        self.R = R

    def apply(self, img, t):
        k = float(self.noise.sample(np.array([[t * 3.1]]), np.array([[t * 2.3 + 40]]))[0, 0])
        flick = 0.75 + 0.5 * k
        xs, ys = self.r.xs - self.r.x0, self.r.ys - self.r.y0
        lick = self.noise.sample(xs * 0.08, ys * 0.08 + t * 14)
        dy = (lick - 0.5) * 0.5 * self.R * self.flame[..., 0]
        part = img[self.r.sl]
        moved = cv2.remap(part, xs.astype(np.float32), (ys + dy).astype(np.float32), cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_REFLECT)
        part = part * (1 - self.flame) + moved * self.flame * (0.85 + 0.3 * flick)
        img[self.r.sl] = screen(part, (0.10 * flick * self.glow)[..., None] * np.array([1.0, 0.55, 0.2], np.float32))


JET = P((1377.3, 342.7), (1373.3, 346.7), (1368.3, 355.0), (1363.3, 365.0), (1359.0, 378.3), (1355.0, 390.0),
        (1352.7, 399.3))
water = [
    # the basins' surfaces first, then the streams over them, then the white water where they land
    Pool(plate, P((1300, 401), (1452, 399), (1455, 410), (1300, 412)), seed=41, drift=(-10, 0), shimmer=0.7,
         rings=[(1352.7 * S, 401 * S, 0.22, 18, 44, 2.0, 140)], feather=8),
    Pool(plate, P((1200, 431), (1455, 430), (1458, 442), (1198, 443)), seed=42, drift=(-10, 0), shimmer=0.8,
         rings=[(1323.5 * S, 434 * S, 0.25, 22, 52, 2.4, 180)], feather=8),
    Pool(plate, P((1160, 483), (1480, 483), (1515, 505), (1505, 521), (1300, 522), (1170, 515), (1150, 500)),
         seed=43, drift=(-6, 1), shimmer=1.1, rings=[(1279 * S, 489 * S, 0.30, 28, 60, 3.2, 280)], feather=8),
    Stream(plate, JET, (20, 24), v0=240, accel=1400, seed=51, gain=1.25, feather=4.0, env_sigma=14.0),
    Stream(plate, P((1324.5, 407), (1324.0, 420), (1323.5, 433)), (68, 66), v0=110, accel=1400, seed=52,
           feather=4.0, env_sigma=14.0),
    Stream(plate, P((1282, 446), (1280, 466), (1279, 487)), (86, 84), v0=110, accel=1400, seed=53, feather=4.0,
           env_sigma=14.0),
    Churn(plate, (1352.7 * S, 400 * S), (20, 6), seed=54, amp=3.2, strength=0.18, rate=1.2),
    Churn(plate, (1323.5 * S, 434 * S), (60, 10), seed=55, amp=3.8),
    Churn(plate, (1279 * S, 489 * S), (80, 13), seed=56, amp=4.4),
    Spray([(1352.7 * S, 400 * S, 14), (1323.5 * S, 433 * S, 60), (1279 * S, 488 * S, 76)], rate=14, seed=57,
          up=(120, 440), side=120, gravity=3200),
]

shaft = LightShaft(plate, P((1200, 205), (1380, 205), (1380, 250), (1310, 420), (1120, 420), (1140, 300)),
                   direction=(-0.49, 0.87), colour=(1.0, 0.86, 0.62), strength=0.16, seed=11, feather=120)
effects = water + [
    Smoke(plate, (1150 * S, 370 * S, 1520 * S, 520 * S), colour=(0.93, 0.91, 0.87), strength=0.12, rise=48,
          seed=21),  # steam off the water
    Smoke(plate, (425 * S, 285 * S, 500 * S, 428 * S), colour=(0.86, 0.85, 0.83), strength=0.34, rise=60, seed=22,
          column=(460 * S, 421 * S, 16, 70)),  # smoke from the brazier, up through the wicker frame
    Fire(plate, (460 * S, 425 * S), 9 * S, seed=23),
    *[ClothSway(plate, tuple(v * S for v in box), top * S, amp, period, seed) for box, top, amp, period, seed in [
        ((412, 242, 494, 300), 246, 8, 5.1, 31), ((620, 218, 702, 318), 222, 10, 4.6, 32),
        ((698, 158, 880, 325), 168, 14, 5.6, 33), ((929, 259, 979, 336), 262, 8, 4.9, 34),
        ((973, 219, 1044, 305), 222, 10, 4.3, 35), ((1158, 262, 1217, 320), 264, 8, 5.3, 36),
        ((1302, 252, 1337, 340), 255, 7, 4.7, 37), ((1922, 330, 1968, 440), 334, 6, 4.4, 38)]],
    shaft,
    Dust(plate, shaft, count=150, seed=61, size=(1.4, 3.2), strength=0.42),
    Drips(P((790, 322), (940, 334), (1010, 303), (1190, 318), (660, 315)), every=2.4, fall=300, seed=71),
]


# ---------------------------------------------------------------- the camera
KEYS = [  # t (s), yaw, pitch, horizontal field of view (degrees)
    (0.0, -156, -2, 70),   # the street door, sunlit, from inside
    (6.0, -118, -6, 70),   # the amphorae and the brazier under its wicker frame
    (12.0, -60, -8, 72),   # the treading stalls
    (17.0, -20, 4, 72),    # the drying cloths
    (21.0, 22, 24, 70),    # up to the roof opening and the light
    (25.0, 44, -8, 62),    # the cascade, closer
    (28.5, 56, -20, 62),   # down it to the fuller's earth
    (32.0, 95, -6, 70),    # the shelves and the table
    (37.0, 150, -3, 70),   # the far door
    (42.0, 204, -2, 70),   # back to the street door: a full turn
]
_k = np.array(KEYS, np.float64)
_yaw, _pitch, _fov = (PchipInterpolator(_k[:, 0], _k[:, i]) for i in (1, 2, 3))

U, V = np.meshgrid((np.arange(OUT_W) + 0.5 - OUT_W / 2).astype(np.float32),
                   (np.arange(OUT_H) + 0.5 - OUT_H / 2).astype(np.float32))


def pose(t):
    t = float(np.clip(t, 0, DURATION))
    # a camera on a head, hand-guided: slow, uneven drift that never quite repeats
    fy = 0.22 * np.sin(TAU * 0.19 * t + 0.7) + 0.12 * np.sin(TAU * 0.43 * t + 2.1) + 0.04 * np.sin(TAU * 1.07 * t + 4)
    fp = 0.16 * np.sin(TAU * 0.23 * t + 1.9) + 0.09 * np.sin(TAU * 0.51 * t + 0.3) + 0.03 * np.sin(TAU * 1.31 * t + 5)
    roll = 0.16 * np.sin(TAU * 0.17 * t + 0.4) + 0.07 * np.sin(TAU * 0.41 * t + 2.5)
    return (np.radians(float(_yaw(t)) + fy), np.radians(float(_pitch(t)) + fp), np.radians(float(_fov(t))),
            np.radians(roll))


def lookup(yaw, pitch, fov, roll):
    """Where each output pixel's ray meets the panorama, in plate pixels (the lookup wraps round the seam)."""
    f = (OUT_W / 2) / np.tan(fov / 2)
    cr, sr = np.cos(roll), np.sin(roll)
    x = U * cr - V * sr
    y = -(U * sr + V * cr)  # up
    z = np.full_like(x, f)
    cp, sp = np.cos(pitch), np.sin(pitch)
    y, z = y * cp + z * sp, -y * sp + z * cp
    cy, sy = np.cos(yaw), np.sin(yaw)
    x, z = x * cy + z * sy, -x * sy + z * cy
    lon = np.arctan2(x, z)
    lat = np.arctan2(y, np.hypot(x, z))
    mx = (np.mod(lon / TAU + 0.5, 1.0) * W - 0.5).astype(np.float32)
    my = (H / 2 - lat * PX_PER_RAD - 0.5).astype(np.float32)
    return mx, my, float(np.degrees(np.abs(lat).max()))


lens = Lens(seed=81)
SAMPLES = 5


def frame(i):
    t = i / FPS
    img = plate.copy()
    for fx in effects:
        fx.apply(img, t)
    acc = np.zeros((OUT_H, OUT_W, 3), np.float32)
    for k in range(SAMPLES):
        mx, my, _ = lookup(*pose(t + SHUTTER * (k / (SAMPLES - 1) - 0.5)))
        acc += cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    return lens.apply(acc / SAMPLES, i)


def frame_bytes(i):
    return to_bytes(frame(i))


def _init():
    cv2.setNumThreads(1)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    n = int(DURATION * FPS)
    if '--check' in sys.argv or '--stills' in sys.argv:
        worst = max(lookup(*pose(i / FPS))[2] for i in range(0, n, 6))
        print(f'highest ray: {worst:.1f} degrees from eye level (the panorama reaches {LAT_MAX:.1f})')
    if '--stills' in sys.argv:
        for s in sys.argv[sys.argv.index('--stills') + 1:]:
            i = min(int(round(float(s) * FPS)), n - 1)
            Image.fromarray((np.clip(frame(i), 0, 1) * 255 + 0.5).astype(np.uint8)).save(
                f'{OUT}/pano_fullonica_360_{float(s):04.1f}s.png')
        sys.exit()
    if '--check' in sys.argv:
        sys.exit()
    import multiprocessing as mp
    enc = encoder(f'{OUT}/pano_fullonica_360.mp4')
    # spawn, not fork: OpenCV's thread pool, already running here, hangs in forked children
    with mp.get_context('spawn').Pool(4, initializer=_init) as pool:
        for i, b in enumerate(pool.imap(frame_bytes, range(n), chunksize=2)):
            enc.stdin.write(b)
            if i % 48 == 0:
                print(f'frame {i}/{n}', flush=True)
    enc.stdin.close()
    enc.wait()
    print('wrote', f'{OUT}/pano_fullonica_360.mp4')
