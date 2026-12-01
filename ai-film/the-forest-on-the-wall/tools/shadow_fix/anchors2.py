import cv2, numpy as np, os, sys
os.chdir(sys.argv[1])
A = np.load('anchors.npy')            # t, ex, top, sk
d = {int(r[0]): list(r[1:]) for r in A}
ts = sorted(d)
ex = np.array([d[t][0] for t in ts]); top = np.array([d[t][1] for t in ts]); sk = np.array([d[t][2] for t in ts])
tt = np.array(ts, float)
# skirting: replace the bad stretch 29..41 by interpolation between 28 and 42
bad = (tt >= 29) & (tt <= 41)
sk[bad] = np.interp(tt[bad], tt[~bad], sk[~bad])
# light smoothing
def sm(v, w=2):
    out = v.copy()
    for i in range(len(v)):
        lo, hi = max(0, i - w), min(len(v), i + w + 1); out[i] = v[lo:hi].mean()
    return out
ex_s, top_s, sk_s = sm(ex, 1), sm(top, 2), sm(sk, 2)
s = (sk_s - top_s) / (sk_s[ts.index(6)] - top_s[ts.index(6)])
anc = {t: (ex_s[i], sk_s[i], s[i]) for i, t in enumerate(ts)}
# frame 5: same as 6 (cut-in frame, almost identical)
anc[5] = anc[6]
# beyond the last measured frame: chain feature-based similarity steps (girl excluded by RANSAC)
last = max(ts)
g = lambda t: cv2.cvtColor(cv2.imread(f'g3a/f_{t:03d}.png'), cv2.COLOR_BGR2GRAY)
prevg = g(last)
for t in range(last + 1, 81):
    cur = g(t)
    p = cv2.goodFeaturesToTrack(prevg, 2500, 0.003, 9)
    q, st, _ = cv2.calcOpticalFlowPyrLK(prevg, cur, p, None, winSize=(31, 31), maxLevel=4)
    ok = st.ravel() == 1
    M, inl = cv2.estimateAffinePartial2D(p[ok], q[ok], method=cv2.RANSAC, ransacReprojThreshold=1.0, maxIters=5000)
    e, k_, sc = anc[t - 1]
    pt = M @ np.array([e, k_, 1.0])
    anc[t] = (pt[0], pt[1], sc * np.hypot(M[0, 0], M[1, 0]))
    prevg = cur
out = np.array([[t, *anc[t]] for t in range(5, 81)])
np.save('anc_final.npy', out)
for r in out[::5]: print(int(r[0]), [round(v, 1) for v in r[1:3]], round(r[3], 3))
