import cv2, numpy as np, sys, os
D = sys.argv[1]
os.chdir(D)
# --- 1. shadow alpha from G2 frame (e_026), in G2 pixel coords ---
g = cv2.imread('g2/e_026.png').astype(np.float32)
L = cv2.cvtColor(g.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
x0, x1, y0, y1 = 380, 1188, 360, 958
roi = L[y0:y1, x0:x1]
lit = (roi > 80).astype(np.float32)
num = cv2.GaussianBlur(roi * lit, (0, 0), 60); den = cv2.GaussianBlur(lit, (0, 0), 60) + 1e-3
Lw = num / den
k0 = 29.5 / 131.0
a = np.clip((Lw - roi) / (Lw * (1 - k0)), 0, 1)
a[a < 0.15] = 0
# keep the largest connected component (the reindeer)
m = (a > 0.4).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
keep = cv2.dilate((lab == big).astype(np.uint8), np.ones((9, 9), np.uint8))
a = a * keep
alpha_g2 = np.zeros_like(L); alpha_g2[y0:y1, x0:x1] = a
cv2.imwrite('alpha_g2.png', (alpha_g2 * 255).astype(np.uint8))
# --- 2. map to G3a f6 coords: G2 trim edge 1140 -> 1185, G2 wall bottom 910 -> 815, scale s ---
s = float(sys.argv[2]) if len(sys.argv) > 2 else 0.8
M = np.float32([[s, 0, 1185 - 1140 * s], [0, s, 815 - 910 * s]])
alpha_ref = cv2.warpAffine(alpha_g2, M, (1920, 1080), flags=cv2.INTER_AREA)
alpha_ref[:, 1222:] = 0               # nothing beyond the door opening
alpha_ref = cv2.GaussianBlur(alpha_ref, (0, 0), 5)   # softer, like the girl's own shadow
alpha_ref[:, 1222:] = 0
np.save('alpha_ref.npy', alpha_ref)
cv2.imwrite('alpha_ref.png', (alpha_ref * 255).astype(np.uint8))
# --- 3. camera tracking: similarity transforms f6 -> f_t (t = 5..80) ---
frames = {t: cv2.imread(f'g3a/f_{t:03d}.png') for t in range(5, 81)}
gray = {t: cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for t, f in frames.items()}
def est(a_, b_):
    p = cv2.goodFeaturesToTrack(a_, 1500, 0.005, 12)
    q, st_, err = cv2.calcOpticalFlowPyrLK(a_, b_, p, None, winSize=(31, 31), maxLevel=4)
    ok = st_.ravel() == 1
    A, inl = cv2.estimateAffinePartial2D(p[ok], q[ok], method=cv2.RANSAC, ransacReprojThreshold=1.5, maxIters=5000)
    return A, int(inl.sum()), int(ok.sum())
T = {6: np.eye(3)}
for t in range(7, 81):
    A, ni, nt = est(gray[t - 1], gray[t])
    T[t] = np.vstack([A, [0, 0, 1]]) @ T[t - 1]
    if t % 10 == 0: print(t, 'inliers', ni, '/', nt, 'dx,dy,scale', round(T[t][0, 2], 1), round(T[t][1, 2], 1), round(np.hypot(T[t][0, 0], T[t][1, 0]), 4))
A, ni, nt = est(gray[6], gray[5]); T[5] = np.vstack([A, [0, 0, 1]])
np.save('T.npy', np.array([T[t] for t in range(5, 81)]))
print('done')
