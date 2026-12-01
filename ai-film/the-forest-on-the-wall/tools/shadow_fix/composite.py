import cv2, numpy as np, os, sys
from scipy import ndimage as ndi
os.chdir(sys.argv[1]); os.makedirs('out', exist_ok=True); os.makedirs('dbg', exist_ok=True)
K = 0.60                      # shadow darkness, matched to the girl's own shadow
alpha_ref = np.load('alpha_ref.npy').astype(np.float32)
plate6 = cv2.imread('g3a/f_006.png').astype(np.float32)
anc = {int(r[0]): r[1:] for r in np.load('anc_final.npy')}
EX6, SK6 = anc[6][0], anc[6][1]
prev_ex = anc[5][0]
for t in range(5, 81):
    f = cv2.imread(f'g3a/f_{t:03d}.png').astype(np.float32)
    ex, sk, s = anc[t]
    M = np.float32([[s, 0, ex - s * EX6], [0, s, sk - s * SK6]])
    a = cv2.warpAffine(alpha_ref, M, (1920, 1080), flags=cv2.INTER_LINEAR)
    xs = np.arange(1920)[None, :]
    a[:, :] *= (xs < ex - 39 * s)                  # ends at the door frame, as in G2
    # motion blur along the pan
    v = abs(ex - prev_ex) * 0.6; prev_ex = ex
    if v > 1.5:
        L = int(round(v)) | 1
        ker = np.ones((1, L), np.float32) / L
        a = cv2.filter2D(a, -1, ker)
    if a.max() < 0.01:
        cv2.imwrite(f'out/f_{t:03d}.png', f.astype(np.uint8)); continue
    ys, xs_ = np.where(a > 0.003)
    y0, y1 = max(0, ys.min() - 40), min(1080, ys.max() + 40)
    x0, x1 = max(0, xs_.min() - 40), min(1920, xs_.max() + 40)
    P = cv2.warpAffine(plate6, M, (1920, 1080), flags=cv2.INTER_LINEAR)[y0:y1, x0:x1]
    F = f[y0:y1, x0:x1]; A = a[y0:y1, x0:x1]
    lum = lambda im: 0.114 * im[..., 0] + 0.587 * im[..., 1] + 0.299 * im[..., 2]
    # slow colour/exposure drift of the generated video: a smooth per-channel gain field fitted on plain lit wall
    LFc = cv2.GaussianBlur(F, (0, 0), 10); LPc = cv2.GaussianBlur(P, (0, 0), 10)
    rc = LFc / np.maximum(LPc, 1)
    rl = lum(LFc) / np.maximum(lum(LPc), 1)
    med = np.percentile(rl, 75)   # the lit wall, not her shadow
    m = ((rl > med * 0.88) & (rl < med * 1.12)).astype(np.float32)
    for _ in range(2):
        den = cv2.GaussianBlur(m, (0, 0), 60) + 1e-4
        G = np.dstack([cv2.GaussianBlur(rc[..., c] * m, (0, 0), 60) / den for c in range(3)])
        Gl = lum(G)
        m = ((rl > Gl * 0.9) & (rl < Gl * 1.1)).astype(np.float32)
    if not np.isfinite(G).all(): G = np.nan_to_num(G, nan=1.0)
    Pc = P * G
    Lf = lum(LFc); Lp = lum(cv2.GaussianBlur(Pc, (0, 0), 10))
    gain = 1.0
    q = np.clip(Lf / np.maximum(Lp, 1), 0.0, 1.5)
    P = Pc
    # her body: clearly brighter than the lit wall, or a different colour (red plaid, skin), filled in
    cf = F / np.maximum(F.sum(2, keepdims=True), 1); cp = P / np.maximum(P.sum(2, keepdims=True), 1)
    cf = cv2.GaussianBlur(cf, (0, 0), 2); cp = cv2.GaussianBlur(cp, (0, 0), 6)
    chroma = np.abs(cf - cp).sum(2)
    Lf2 = cv2.GaussianBlur(lum(F), (0, 0), 2)
    q2 = Lf2 / np.maximum(Lp, 1)
    # texture: the knitted blanket and plaid are busy, plaster and shadow are smooth
    Lr = lum(F); hp = Lr - cv2.GaussianBlur(Lr, (0, 0), 1.5)
    E = cv2.GaussianBlur(hp * hp, (0, 0), 5)
    Lpr = lum(P); hpp = Lpr - cv2.GaussianBlur(Lpr, (0, 0), 1.5)
    Ep = cv2.GaussianBlur(hpp * hpp, (0, 0), 12)
    tex = (E > np.maximum(2.2 * Ep, 1.2)) & (Lf2 > 30)
    core_c = (chroma > 0.045) & (Lf2 > 25)
    core = ((q2 > 1.12) | core_c | tex).astype(np.uint8)
    core = cv2.morphologyEx(core, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(core)
    T_ = np.zeros_like(core)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 2500: T_[lab == i] = 1
    H = ndi.binary_fill_holes(cv2.morphologyEx(T_, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))).astype(np.uint8)
    H = cv2.morphologyEx(H, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    inner = cv2.erode(H, np.ones((3, 3), np.uint8)).astype(np.float32)
    band = cv2.dilate(H, np.ones((7, 7), np.uint8)).astype(np.float32)
    soft = np.clip((q2 - 1.02) / 0.35, 0, 1)
    keep = np.maximum(inner, soft * band)
    keep = cv2.GaussianBlur(keep, (0, 0), 1.2)
    # darkening factor: down to K where the wall is lit, nothing extra where her shadow already is
    target = 1 - A * (1 - K)
    fac = np.minimum(1.0, target / np.maximum(np.minimum(q, 1.0), 0.05))
    fac = fac * (1 - keep) + keep
    O = F * fac[..., None]
    out = f.copy(); out[y0:y1, x0:x1] = O
    cv2.imwrite(f'out/f_{t:03d}.png', np.clip(out, 0, 255).astype(np.uint8))
    if t % 5 == 0:
        dbg = np.hstack([F, np.dstack([keep * 255] * 3), np.dstack([A * 255] * 3), O])
        cv2.imwrite(f'dbg/d_{t:03d}.jpg', cv2.resize(np.clip(dbg, 0, 255).astype(np.uint8), None, fx=0.5, fy=0.5))
print('ok')
