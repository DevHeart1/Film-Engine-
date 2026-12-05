#!/usr/bin/env python3
"""In-betweens between two key poses: pose to pose, the way her storyboard asks for movement ("raise again, raise
again … combine everything and it looks like a proper movement").

Two painted poses of one shot, in the same framing (keys/K15 and K16, say), are joined by optical flow: OpenCV's DIS
flow, both ways, then each in-between warps both poses towards the moment t and blends them, trusting each pose where
the two flows agree (where they disagree, a part is hidden in one pose, so the other pose fills it). Only the region
that changes between the poses moves; the rest is pose A, so the room stays perfectly still. No downloads and no
weights: everything is in OpenCV.

Tested on the pose pairs (5 December 2026, at 1920 wide), flow carries small movements cleanly: Vespasian's smile
(K15 to K16, about 16 px at most). Larger ones ghost half-way, two images showing at once: the tunic lifted (K20 to
K21, about 100 px), the arm from the box to the chin (K11 to K12, about 100 px) and Titus drawing back (K13 to K14,
about 240 px). Those need a generated clip of that movement alone, or a cut on the action. motion() gives the figure
before rendering.

    from tween import Tween
    tw = Tween(a, b)          # float32 RGB images in 0..1, the same size
    frame = tw.at(t)          # t in 0..1, eased by the caller
"""
import numpy as np
import cv2

FLOW_W = 1344  # the flow is found at this width, then scaled up


def _gray(img, w):
    h = int(round(img.shape[0] * w / img.shape[1]))
    g = cv2.cvtColor((np.clip(img, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    return cv2.resize(g, (w, h), interpolation=cv2.INTER_AREA)


def _flow(a, b):
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    dis.setFinestScale(0)
    dis.setPatchSize(12)
    dis.setPatchStride(4)
    dis.setGradientDescentIterations(25)
    dis.setVariationalRefinementIterations(10)
    return dis.calc(a, b, None)


def _warp(img, flow):
    """Sample img at x + flow(x)."""
    h, w = flow.shape[:2]
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(img, gx + flow[..., 0], gy + flow[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


class Tween:
    def __init__(self, a, b, change=0.05, grow=40, feather=25):
        self.a, self.b = a.astype(np.float32), b.astype(np.float32)
        H, W = a.shape[:2]
        ga, gb = _gray(a, FLOW_W), _gray(b, FLOW_W)
        s = W / ga.shape[1]
        f01, f10 = _flow(ga, gb), _flow(gb, ga)
        up = lambda f: cv2.resize(f, (W, H), interpolation=cv2.INTER_LINEAR) * s
        self.f01, self.f10 = up(f01), up(f10)
        # forward-backward consistency: where following one flow and coming back by the other misses, that part is
        # hidden in one of the poses
        self.e0 = np.linalg.norm(self.f01 + _warp(self.f10, self.f01), axis=2)
        self.e1 = np.linalg.norm(self.f10 + _warp(self.f01, self.f10), axis=2)
        # the region that moves: where the poses differ, grown and feathered
        d = cv2.GaussianBlur(np.abs(self.a - self.b).max(axis=2), (0, 0), 3)
        m = (d > change).astype(np.uint8)
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1, 2 * grow + 1)))
        self.mask = cv2.GaussianBlur(m.astype(np.float32), (0, 0), feather)[..., None]

    def at(self, t):
        if t <= 0:
            return self.a.copy()
        if t >= 1:
            return self.b.copy()
        # the flow from the moment t back to each pose (the quadratic approximation of Super SloMo)
        ft0 = -(1 - t) * t * self.f01 + t * t * self.f10
        ft1 = (1 - t) * (1 - t) * self.f01 - t * (1 - t) * self.f10
        i0, i1 = _warp(self.a, ft0), _warp(self.b, ft1)
        v0 = np.exp(-(_warp(self.e0, ft0) / 2.0) ** 2)[..., None]
        v1 = np.exp(-(_warp(self.e1, ft1) / 2.0) ** 2)[..., None]
        w0, w1 = (1 - t) * v0 + 1e-4, t * v1 + 1e-4
        mid = (w0 * i0 + w1 * i1) / (w0 + w1)
        # outside the moving region, the poses agree: keep it still, easing from A to B
        still = (1 - t) * self.a + t * self.b
        return self.mask * mid + (1 - self.mask) * still

    def motion(self):
        """The largest movement in the moving region, in pixels: a rough guide to whether flow can carry it."""
        m = self.mask[..., 0] > 0.5
        return float(np.percentile(np.linalg.norm(self.f01, axis=2)[m], 99)) if m.any() else 0.0
