"""build.py -- "First Lights" as a stop-motion claymation set (style slug: clay).

Builds the whole miniature set and puppet from nothing (primitives, signed-distance
"sculpts", tubes, lathes), poses it for any held frame, and renders with Cycles on CPU.

  venv-bpy/bin/python build.py --frames 0 11 --out ../../out/clay/frames   # held frames k=0..11 (t = k/12 s)
  venv-bpy/bin/python build.py --still wide --out ../../out/clay            # still_wide.png (held frame 35, t=2.917)
  venv-bpy/bin/python build.py --still cu   --out ../../out/clay            # still_cu.png (t = 2.95)
  options: --res 1920 1080  --samples 48  --blend out.blend  --test (low-res quick look)

Everything is deterministic: geometry and texture seeds are fixed, per-frame variation
(the "boil") is seeded by the held-frame index only.
"""
import bpy, bmesh, json, math, os, sys, time, argparse, random
import numpy as np
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, 'scene_data.json')))
PAL = DATA['pal']

S = 0.6 / 1920          # metres per pixel on the puppet plane (frame = 60 cm wide there)
D = 0.9                 # camera -> puppet plane distance (m)
LIFT = 10               # puppet raised 10 px so she sits ON the 3D coping
LEDGE_PX = 800          # coping top, in frame pixels at depth 0
Z_LEDGE = (540 - LEDGE_PX) * S
R_HEAD = 55 * S

# depth planes (m behind the puppet) -> forced perspective so the layout matches the shared scene
DEP = dict(roof=0.20, birds=0.30, mid=0.45, far=0.75, back=1.10)


def kf(dep):
    return (D + dep) / D


def pp(x, y, dep=0.0):
    """puppet point: shared-scene pixels -> world metres (puppet plane, lifted)."""
    return Vector(((x - 960) * S, dep, (540 - y + LIFT) * S))


def wp(x, y, dep):
    """set point at a depth plane, scaled so it lands on the same frame pixel."""
    k = kf(dep)
    return Vector(((x - 960) * S * k, dep, (540 - y) * S * k))


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)


def scale_col(c, f):
    return tuple(min(1.0, v * f) for v in c)


def rgba(c):
    return (c[0], c[1], c[2], 1.0)


COLL = None


def link(ob):
    COLL.objects.link(ob)
    return ob


# ------------------------------------------------------------------ mesh helpers
def make_mesh(name, verts, faces, mat=None, smooth=True, rest=True, recalc=True):
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in verts]
    for f in faces:
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:
            pass
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    if mat:
        me.materials.append(mat)
    if rest:
        set_rest(me)
    return me


def set_rest(me, arr=None):
    if arr is None:
        arr = np.zeros(len(me.vertices) * 3)
        me.vertices.foreach_get('co', arr)
    a = me.attributes.get('rest') or me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', np.asarray(arr, dtype=np.float32).ravel())


def obj(name, me, parent=None):
    ob = bpy.data.objects.new(name, me)
    link(ob)
    if parent:
        ob.parent = parent
    return ob


def subsurf(ob, lv=1):
    m = ob.modifiers.new('sub', 'SUBSURF')
    m.levels = 0
    m.render_levels = lv
    return ob


def vnormals(me):
    me.update()
    n = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get('normal', n)
    return n.reshape(-1, 3)


def get_co(me):
    a = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def set_co(me, a):
    me.vertices.foreach_set('co', np.asarray(a, dtype=np.float64).ravel())
    me.update()


def lump(me, amp, freq, seed, dents=0, dent_r=0.003, dent_d=0.00022, rng=None):
    """sculpt-like irregularity: low-frequency lumps along the normal + a few thumb dents."""
    co = get_co(me)
    nr = vnormals(me)
    off = np.array([seed * 7.31, seed * 3.17, seed * 5.53])
    d = np.array([noise.noise(Vector(p * freq + off)) for p in co])
    d2 = np.array([noise.noise(Vector(p * freq * 2.7 + off * 1.3)) for p in co])
    disp = (d + 0.35 * d2) * amp
    if dents and rng is not None:
        for _ in range(dents):
            c = co[rng.randrange(len(co))]
            dist = np.linalg.norm(co - c, axis=1)
            disp -= dent_d * np.clip(1 - (dist / dent_r) ** 2, 0, 1) ** 2
    set_co(me, co + nr * disp[:, None])
    set_rest(me, co)


# ------------------------------------------------------------------ signed distance sculpting
def sd_ell(p, c, r):
    q = p - np.asarray(c)
    r = np.asarray(r)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-12)


def sd_cap(p, a, b, r):
    a = np.asarray(a); b = np.asarray(b)
    pa = p - a; ba = b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return np.linalg.norm(pa - h[:, None] * ba, axis=-1) - r


def sd_rbox(p, c, b, r):
    q = np.abs(p - np.asarray(c)) - np.asarray(b) + r
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(np.max(q, axis=-1), 0) - r


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def ssub(a, b, k):  # a minus b, smooth
    return -smin(-a, b, k)


_ICO = {}


def ico(sub):
    if sub not in _ICO:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
        v = np.array([x.co[:] for x in bm.verts])
        f = [[x.index for x in fc.verts] for fc in bm.faces]
        bm.free()
        _ICO[sub] = (v / np.linalg.norm(v, axis=1)[:, None], f)
    return _ICO[sub]


def sdf_mesh(name, fn, center, tmax, sub=5, mat=None, amp=0.0, freq=300, seed=0, dents=0, dent_r=0.003, rng=None):
    dirs, faces = ico(sub)
    c = np.asarray(center, float)
    steps = 56
    T = np.linspace(tmax, 0.0, steps)
    pts = c + dirs[:, None, :] * T[None, :, None]
    d = fn(pts.reshape(-1, 3)).reshape(len(dirs), steps)
    idx = np.argmax(d < 0, axis=1)
    t_in = T[idx]; t_out = T[np.maximum(idx - 1, 0)]
    for _ in range(22):
        tm = 0.5 * (t_in + t_out)
        ins = fn(c + dirs * tm[:, None]) < 0
        t_in = np.where(ins, tm, t_in); t_out = np.where(ins, t_out, tm)
    verts = c + dirs * (0.5 * (t_in + t_out))[:, None]
    me = make_mesh(name, verts.tolist(), faces, mat)
    if amp > 0 or dents:
        lump(me, amp, freq, seed, dents=dents, dent_r=dent_r, rng=rng)
    return me


def rounded_box_mesh(name, half, r, cuts, mat=None, amp=0.0, freq=200, seed=0, taper=0.0, rng=None, dents=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    v = np.array([x.co[:] for x in bm.verts])
    f = [[x.index for x in fc.verts] for fc in bm.faces]
    bm.free()
    half = np.asarray(half, float)
    p = v * half
    inner = half - r
    q = np.clip(p, -inner, inner)
    n = p - q
    ln = np.linalg.norm(n, axis=1)
    ln[ln < 1e-12] = 1
    p = q + n / ln[:, None] * r
    if taper:
        p[:, 0] *= 1 + taper * p[:, 2] / half[2]
    me = make_mesh(name, p.tolist(), f, mat)
    if amp > 0 or dents:
        lump(me, amp, freq, seed, dents=dents, rng=rng)
    return me


# ------------------------------------------------------------------ tubes (limbs, snakes, ribbons)
def catmull(ctrl, per=14):
    ctrl = np.asarray(ctrl, float)
    n = len(ctrl)
    P = lambda i: ctrl[max(0, min(n - 1, i))]
    out, par = [], []
    for i in range(n - 1):
        p0, p1, p2, p3 = P(i - 1), P(i), P(i + 1), P(i + 2)
        for k in range(per):
            t = k / per; t2 = t * t; t3 = t2 * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
            par.append(i + t)
    out.append(ctrl[-1]); par.append(n - 1)
    return np.array(out), np.array(par)


class Tube:
    """a clay snake along a spine with elliptical sections (rx in the picture plane, ry in depth)."""

    def __init__(self, name, n_along=24, n_around=16, cap=4, mat=None, parent=None, lump_amp=0.0, lump_freq=400,
                 seed=0, cap_scale=1.0, sub=1, open_start=False):
        self.n, self.m, self.cap, self.cs = n_along, n_around, cap, cap_scale
        self.lump_amp, self.lump_freq, self.seed = lump_amp, lump_freq, seed
        self.name, self.mat, self.parent, self.sub = name, mat, parent, sub
        self.ob = None

    def _geom(self, ctrl, rx, ry, up):
        dense, par = catmull(ctrl)
        seg = np.linalg.norm(np.diff(dense, axis=0), axis=1)
        s = np.concatenate([[0], np.cumsum(seg)])
        L = max(s[-1], 1e-6)
        st = np.linspace(0, L, self.n)
        C = np.stack([np.interp(st, s, dense[:, j]) for j in range(3)], 1)
        pr = np.interp(st, s, par)
        RX = np.interp(pr, np.arange(len(rx)), rx)
        RY = np.interp(pr, np.arange(len(ry)), ry)
        T = np.gradient(C, axis=0)
        T /= np.maximum(np.linalg.norm(T, axis=1), 1e-12)[:, None]
        up = np.asarray(up, float)
        N = up - (T @ up)[:, None] * T
        bad = np.linalg.norm(N, axis=1) < 1e-6
        N[bad] = np.array([1.0, 0, 0])
        N /= np.linalg.norm(N, axis=1)[:, None]
        B = np.cross(T, N)
        a = np.linspace(0, 2 * np.pi, self.m, endpoint=False)
        ca, sa = np.cos(a), np.sin(a)
        rings, rest, radial = [], [], []
        rc0 = self.cs * 0.5 * (RX[0] + RY[0]); rc1 = self.cs * 0.5 * (RX[-1] + RY[-1])
        for c in range(self.cap, 0, -1):
            ph = c / (self.cap + 1) * np.pi / 2
            cen = C[0] - T[0] * rc0 * np.sin(ph)
            rad = B[0][None] * ca[:, None] * RX[0] + N[0][None] * sa[:, None] * RY[0]
            rings.append(cen + rad * np.cos(ph)); radial.append(rad / np.maximum(np.linalg.norm(rad, axis=1), 1e-12)[:, None])
            rest.append(np.stack([np.full(self.m, -rc0 * np.sin(ph)), ca * RX[0] * np.cos(ph), sa * RY[0] * np.cos(ph)], 1))
        for i in range(self.n):
            rad = B[i][None] * ca[:, None] * RX[i] + N[i][None] * sa[:, None] * RY[i]
            rings.append(C[i] + rad); radial.append(rad / np.maximum(np.linalg.norm(rad, axis=1), 1e-12)[:, None])
            rest.append(np.stack([np.full(self.m, st[i]), ca * RX[i], sa * RY[i]], 1))
        for c in range(1, self.cap + 1):
            ph = c / (self.cap + 1) * np.pi / 2
            cen = C[-1] + T[-1] * rc1 * np.sin(ph)
            rad = B[-1][None] * ca[:, None] * RX[-1] + N[-1][None] * sa[:, None] * RY[-1]
            rings.append(cen + rad * np.cos(ph)); radial.append(rad / np.maximum(np.linalg.norm(rad, axis=1), 1e-12)[:, None])
            rest.append(np.stack([np.full(self.m, L + rc1 * np.sin(ph)), ca * RX[-1] * np.cos(ph), sa * RY[-1] * np.cos(ph)], 1))
        v = np.concatenate(rings)
        rad = np.concatenate(radial)
        rest = np.concatenate(rest)
        p0 = C[0] - T[0] * rc0; p1 = C[-1] + T[-1] * rc1
        v = np.concatenate([[p0], v, [p1]])
        rad = np.concatenate([[-T[0]], rad, [T[-1]]])
        rest = np.concatenate([[[-rc0, 0, 0]], rest, [[L + rc1, 0, 0]]])
        return v, rad, rest

    def update(self, ctrl, rx, ry, up=(0, 1, 0)):
        v, rad, rest = self._geom(ctrl, rx, ry, up)
        if self.ob is None:
            nr = len(v) - 2; m = self.m; rings = nr // m
            faces = []
            for r in range(rings - 1):
                for j in range(m):
                    a = 1 + r * m + j; b = 1 + r * m + (j + 1) % m
                    faces.append([a, a + m, b + m, b])
            for j in range(m):
                faces.append([0, 1 + (j + 1) % m, 1 + j])
                last = 1 + (rings - 1) * m
                faces.append([len(v) - 1, last + j, last + (j + 1) % m])
            me = make_mesh(self.name, v.tolist(), faces, self.mat, rest=False)
            set_rest(me, rest)
            self.rest = rest
            if self.lump_amp > 0:
                off = np.array([self.seed * 3.1, self.seed * 1.7, self.seed * 2.3])
                self.lumps = np.array([noise.noise(Vector(p * self.lump_freq + off)) for p in rest]) * self.lump_amp
            else:
                self.lumps = np.zeros(len(v))
            self.ob = obj(self.name, me, self.parent)
            if self.sub:
                subsurf(self.ob, self.sub)
        set_co(self.ob.data, v + rad * self.lumps[:, None])
        return self.ob


# ------------------------------------------------------------------ materials
def new_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return m, nt


def N(nt, kind, **kw):
    n = nt.nodes.new(kind)
    for k, v in kw.items():
        if k == 'inputs':
            for ik, iv in v.items():
                n.inputs[ik].default_value = iv
        else:
            setattr(n, k, v)
    return n


def L_(nt, a, b):
    nt.links.new(a, b)


def math_node(nt, op, a, b=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    n.use_clamp = clamp
    for i, x in enumerate((a, b)):
        if x is None:
            continue
        if isinstance(x, (int, float)):
            n.inputs[i].default_value = x
        else:
            nt.links.new(x, n.inputs[i])
    return n.outputs[0]


BOIL = None  # the shared value node: per held frame, every clay surface re-settles a touch


def clay_detail_group():
    """node group: the hand-made surface of plasticine, in rest coordinates (locked to the clay).
    Outputs Height (metres, for Bump), Press (thumb-pressed areas), Mottle, Speck."""
    global BOIL
    g = bpy.data.node_groups.new('ClayDetail', 'ShaderNodeTree')
    for nm, kind, dv in (('Prints', 'NodeSocketFloat', 1.0), ('Tool', 'NodeSocketFloat', 1.0), ('Lumps', 'NodeSocketFloat', 1.0),
                         ('PrintCell', 'NodeSocketFloat', 110.0), ('PrintDensity', 'NodeSocketFloat', 0.55), ('Boil', 'NodeSocketFloat', 0.0)):
        s = g.interface.new_socket(nm, in_out='INPUT', socket_type=kind)
        s.default_value = dv
    for nm in ('Height', 'Press', 'Mottle', 'Speck'):
        g.interface.new_socket(nm, in_out='OUTPUT', socket_type='NodeSocketFloat')
    nt = g
    gi = N(nt, 'NodeGroupInput'); go = N(nt, 'NodeGroupOutput')
    at = N(nt, 'ShaderNodeAttribute', attribute_name='rest', attribute_type='GEOMETRY')
    oi = N(nt, 'ShaderNodeObjectInfo')
    sc = N(nt, 'ShaderNodeVectorMath', operation='SCALE', inputs={0: (0.137, 0.271, 0.053)})
    L_(nt, oi.outputs['Random'], sc.inputs['Scale'])
    P = N(nt, 'ShaderNodeVectorMath', operation='ADD')
    L_(nt, at.outputs['Vector'], P.inputs[0]); L_(nt, sc.outputs[0], P.inputs[1])
    Pv = P.outputs[0]
    BOIL = N(nt, 'ShaderNodeValue'); BOIL.name = 'boil'; BOIL.outputs[0].default_value = 0.0
    boilw = math_node(nt, 'MULTIPLY', BOIL.outputs[0], gi.outputs['Boil'])
    # mottle (pigment not perfectly kneaded)
    mot = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 140.0, 'Detail': 3.0, 'Roughness': 0.55})
    L_(nt, Pv, mot.inputs['Vector'])
    # specks of dust / other colours picked up from the animator's fingers
    vs = N(nt, 'ShaderNodeTexVoronoi', inputs={'Scale': 1600.0})
    L_(nt, Pv, vs.inputs['Vector'])
    sep = N(nt, 'ShaderNodeSeparateColor')
    L_(nt, vs.outputs['Color'], sep.inputs[0])
    dmask = N(nt, 'ShaderNodeMapRange', inputs={1: 0.03, 2: 0.10, 3: 1.0, 4: 0.0}, clamp=True)
    L_(nt, vs.outputs['Distance'], dmask.inputs[0])
    sel = math_node(nt, 'LESS_THAN', sep.outputs[0], 0.18)
    speck = math_node(nt, 'MULTIPLY', dmask.outputs[0], sel)
    # fingerprints: concentric whorled ridges around random centres, with a shallow thumb dent
    wn = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 260.0, 'Detail': 2.0})
    L_(nt, Pv, wn.inputs['Vector'])
    wsub = N(nt, 'ShaderNodeVectorMath', operation='SUBTRACT', inputs={1: (0.5, 0.5, 0.5)})
    L_(nt, wn.outputs['Color'], wsub.inputs[0])
    wsc = N(nt, 'ShaderNodeVectorMath', operation='SCALE', inputs={'Scale': 0.0016})
    L_(nt, wsub.outputs[0], wsc.inputs[0])
    pd = N(nt, 'ShaderNodeVectorMath', operation='ADD')
    L_(nt, Pv, pd.inputs[0]); L_(nt, wsc.outputs[0], pd.inputs[1])
    pst = N(nt, 'ShaderNodeMapping', inputs={'Scale': (1.0, 1.55, 1.25), 'Rotation': (0.4, 0.7, 0.2)})
    L_(nt, pd.outputs[0], pst.inputs['Vector'])
    vf = N(nt, 'ShaderNodeTexVoronoi', inputs={'Randomness': 0.9})
    L_(nt, pst.outputs[0], vf.inputs['Vector']); L_(nt, gi.outputs['PrintCell'], vf.inputs['Scale'])
    dist_m = math_node(nt, 'DIVIDE', vf.outputs['Distance'], gi.outputs['PrintCell'])
    ph = math_node(nt, 'MULTIPLY', dist_m, 2 * math.pi / 0.00056)
    ph2 = math_node(nt, 'ADD', ph, math_node(nt, 'MULTIPLY', boilw, 0.35))
    ridge = math_node(nt, 'SINE', ph2)
    fsep = N(nt, 'ShaderNodeSeparateColor')
    L_(nt, vf.outputs['Color'], fsep.inputs[0])
    has = math_node(nt, 'LESS_THAN', fsep.outputs[0], gi.outputs['PrintDensity'])
    fall = N(nt, 'ShaderNodeMapRange', inputs={1: 0.0052, 2: 0.0016, 3: 0.0, 4: 1.0}, clamp=True, interpolation_type='SMOOTHSTEP')
    L_(nt, dist_m, fall.inputs[0])
    part = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 260.0, 'Detail': 1.0})
    L_(nt, Pv, part.inputs['Vector'])
    pmr = N(nt, 'ShaderNodeMapRange', inputs={1: 0.38, 2: 0.55, 3: 0.0, 4: 1.0}, clamp=True)
    L_(nt, part.outputs['Fac'], pmr.inputs[0])
    press = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', fall.outputs[0], has), pmr.outputs[0])
    fp_h = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', ridge, 0.000016), -0.00010)
    fp_h = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', fp_h, press), gi.outputs['Prints'])
    # tool marks: modelling-tool drags (stretched streaks) in patches
    mp = N(nt, 'ShaderNodeMapping', inputs={'Scale': (70.0, 900.0, 900.0)})
    L_(nt, Pv, mp.inputs['Vector'])
    st = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 1.0})
    L_(nt, mp.outputs[0], st.inputs['Vector'])
    patch = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 70.0, 'Detail': 1.0})
    L_(nt, Pv, patch.inputs['Vector'])
    pm = N(nt, 'ShaderNodeMapRange', inputs={1: 0.5, 2: 0.62, 3: 0.0, 4: 1.0}, clamp=True)
    L_(nt, patch.outputs['Fac'], pm.inputs[0])
    tool_h = math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', st.outputs['Fac'], 0.5), 0.00009)
    tool_h = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', tool_h, pm.outputs[0]), gi.outputs['Tool'])
    # lumps (slow) and the living micro-surface (4D noise, W = boil: re-settles every held frame)
    lu = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 90.0, 'Detail': 2.0})
    L_(nt, Pv, lu.inputs['Vector'])
    lu_h = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', lu.outputs['Fac'], 0.5), 0.00045), gi.outputs['Lumps'])
    mi = N(nt, 'ShaderNodeTexNoise', noise_dimensions='4D', inputs={'Scale': 700.0, 'Detail': 2.0})
    L_(nt, Pv, mi.inputs['Vector']); L_(nt, boilw, mi.inputs['W'])
    mi_h = math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', mi.outputs['Fac'], 0.5), 0.000022)
    h = math_node(nt, 'ADD', math_node(nt, 'ADD', fp_h, tool_h), math_node(nt, 'ADD', lu_h, mi_h))
    L_(nt, h, go.inputs['Height'])
    L_(nt, press, go.inputs['Press'])
    L_(nt, mot.outputs['Fac'], go.inputs['Mottle'])
    L_(nt, speck, go.inputs['Speck'])
    return g


CLAY_GROUP = None


def clay(name, hexcol, rough=0.55, sss=0.10, sss_rad=(1.0, 0.45, 0.3), sss_scale=0.0012, prints=1.0, tool=1.0,
         lumps=1.0, mottle=0.09, spec=0.42, sheen=0.06, obj_color=False, density=0.55, cell=110.0, speck_amt=0.5, ribs=0.0, boil=0.0):
    m, nt = new_mat(name)
    base = lin(hexcol) if isinstance(hexcol, str) else hexcol
    g = N(nt, 'ShaderNodeGroup'); g.node_tree = CLAY_GROUP
    g.inputs['Prints'].default_value = prints; g.inputs['Tool'].default_value = tool
    g.inputs['Lumps'].default_value = lumps; g.inputs['PrintDensity'].default_value = density
    g.inputs['PrintCell'].default_value = cell
    g.inputs['Boil'].default_value = boil
    bsdf = N(nt, 'ShaderNodeBsdfPrincipled')
    bsdf.subsurface_method = 'BURLEY'
    out = N(nt, 'ShaderNodeOutputMaterial')
    L_(nt, bsdf.outputs[0], out.inputs['Surface'])
    # colour: mottled kneaded pigment, then specks
    mix = N(nt, 'ShaderNodeMix', data_type='RGBA')
    if obj_color:
        oi = N(nt, 'ShaderNodeObjectInfo')
        lo = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY', inputs={'Factor': 1.0})
        hi = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY', inputs={'Factor': 1.0})
        L_(nt, oi.outputs['Color'], lo.inputs[6]); lo.inputs[7].default_value = rgba((1 - mottle,) * 3)
        L_(nt, oi.outputs['Color'], hi.inputs[6]); hi.inputs[7].default_value = (1 + mottle * 0.8, 1 + mottle * 0.7, 1 + mottle * 0.5, 1)
        L_(nt, lo.outputs[2], mix.inputs[6]); L_(nt, hi.outputs[2], mix.inputs[7])
    else:
        mix.inputs[6].default_value = rgba(scale_col(base, 1 - mottle))
        mix.inputs[7].default_value = rgba(tuple(min(1, b * f) for b, f in zip(base, (1 + mottle * 0.8, 1 + mottle * 0.7, 1 + mottle * 0.5))))
    mr = N(nt, 'ShaderNodeMapRange', inputs={1: 0.3, 2: 0.7}, clamp=True)
    L_(nt, g.outputs['Mottle'], mr.inputs[0]); L_(nt, mr.outputs[0], mix.inputs[0])
    sp = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    L_(nt, mix.outputs[2], sp.inputs[6]); sp.inputs[7].default_value = (0.35, 0.3, 0.3, 1)
    L_(nt, math_node(nt, 'MULTIPLY', g.outputs['Speck'], speck_amt), sp.inputs[0])
    L_(nt, sp.outputs[2], bsdf.inputs['Base Color'])
    # pressed areas are smoother and a little shinier (finger grease on plasticine)
    r = math_node(nt, 'SUBTRACT', rough, math_node(nt, 'MULTIPLY', g.outputs['Press'], 0.14))
    L_(nt, r, bsdf.inputs['Roughness'])
    bump = N(nt, 'ShaderNodeBump', inputs={'Strength': 1.0, 'Distance': 1.0})
    hgt = g.outputs['Height']
    if ribs:
        at = N(nt, 'ShaderNodeAttribute', attribute_name='rest')
        sx = N(nt, 'ShaderNodeSeparateXYZ'); L_(nt, at.outputs['Vector'], sx.inputs[0])
        # knit: a pressed groove every 1.7 mm across the strip, with a little chevron from the side coordinate
        jn = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 400.0, 'Detail': 2.0})
        L_(nt, at.outputs['Vector'], jn.inputs['Vector'])
        ph = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', sx.outputs['X'], 2 * math.pi / 0.0017),
                       math_node(nt, 'MULTIPLY', math_node(nt, 'ABSOLUTE', sx.outputs['Z']), 2 * math.pi / 0.0034))
        ph = math_node(nt, 'ADD', ph, math_node(nt, 'MULTIPLY', jn.outputs['Fac'], 4.0))
        rb = math_node(nt, 'POWER', math_node(nt, 'ABSOLUTE', math_node(nt, 'SINE', ph)), 0.35)
        hgt = math_node(nt, 'ADD', hgt, math_node(nt, 'MULTIPLY', rb, ribs))
    L_(nt, hgt, bump.inputs['Height'])
    L_(nt, bump.outputs[0], bsdf.inputs['Normal'])
    bsdf.inputs['Subsurface Weight'].default_value = sss
    bsdf.inputs['Subsurface Radius'].default_value = sss_rad
    bsdf.inputs['Subsurface Scale'].default_value = sss_scale
    bsdf.inputs['Specular IOR Level'].default_value = spec
    bsdf.inputs['Sheen Weight'].default_value = sheen
    bsdf.inputs['Sheen Roughness'].default_value = 0.45
    return m


def simple(name, hexcol, rough=0.5, metallic=0.0, spec=0.5, emit=None, emit_str=0.0, sss=0.0, coat=0.0, alpha=1.0):
    m, nt = new_mat(name)
    b = N(nt, 'ShaderNodeBsdfPrincipled')
    o = N(nt, 'ShaderNodeOutputMaterial')
    L_(nt, b.outputs[0], o.inputs['Surface'])
    b.inputs['Base Color'].default_value = rgba(lin(hexcol) if isinstance(hexcol, str) else hexcol)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Coat Weight'].default_value = coat
    if sss:
        b.subsurface_method = 'BURLEY'
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Scale'].default_value = 0.001
    if emit:
        b.inputs['Emission Color'].default_value = rgba(lin(emit))
        b.inputs['Emission Strength'].default_value = emit_str
    return m


def fabric(name, hexcol, rough=0.85):
    """tiny real fabric, starched stiff: weave bump + sheen."""
    m, nt = new_mat(name)
    b = N(nt, 'ShaderNodeBsdfPrincipled'); o = N(nt, 'ShaderNodeOutputMaterial')
    L_(nt, b.outputs[0], o.inputs['Surface'])
    base = lin(hexcol)
    at = N(nt, 'ShaderNodeAttribute', attribute_name='rest')
    w1 = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', inputs={'Scale': 1.0, 'Distortion': 0.6, 'Detail': 1.0})
    w2 = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z', inputs={'Scale': 1.0, 'Distortion': 0.6, 'Detail': 1.0})
    mp = N(nt, 'ShaderNodeMapping', inputs={'Scale': (2600.0, 2600.0, 2600.0)})
    L_(nt, at.outputs['Vector'], mp.inputs['Vector'])
    L_(nt, mp.outputs[0], w1.inputs['Vector']); L_(nt, mp.outputs[0], w2.inputs['Vector'])
    h = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', w1.outputs['Fac'], w2.outputs['Fac']), 0.00002)
    nz = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 300.0, 'Detail': 3.0})
    L_(nt, at.outputs['Vector'], nz.inputs['Vector'])
    h = math_node(nt, 'ADD', h, math_node(nt, 'MULTIPLY', nz.outputs['Fac'], 0.00025))
    bump = N(nt, 'ShaderNodeBump', inputs={'Strength': 1.0, 'Distance': 1.0})
    L_(nt, h, bump.inputs['Height']); L_(nt, bump.outputs[0], b.inputs['Normal'])
    cm = N(nt, 'ShaderNodeMix', data_type='RGBA')
    cm.inputs[6].default_value = rgba(scale_col(base, 0.9)); cm.inputs[7].default_value = rgba(base)
    L_(nt, nz.outputs['Fac'], cm.inputs[0]); L_(nt, cm.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Sheen Weight'].default_value = 0.6
    b.inputs['Sheen Roughness'].default_value = 0.4
    b.inputs['Specular IOR Level'].default_value = 0.2
    b.subsurface_method = 'BURLEY'
    b.inputs['Subsurface Weight'].default_value = 0.25
    b.inputs['Subsurface Scale'].default_value = 0.002
    return m


def card(name, hexcol, stroke=0.06, rough=0.9):
    """painted card flat: matte, visible brush strokes (vertical-ish), paper tooth."""
    m, nt = new_mat(name)
    b = N(nt, 'ShaderNodeBsdfPrincipled'); o = N(nt, 'ShaderNodeOutputMaterial')
    L_(nt, b.outputs[0], o.inputs['Surface'])
    base = lin(hexcol)
    at = N(nt, 'ShaderNodeAttribute', attribute_name='rest')
    mp = N(nt, 'ShaderNodeMapping', inputs={'Scale': (260.0, 30.0, 18.0), 'Rotation': (0.0, 0.25, 0.0)})
    L_(nt, at.outputs['Vector'], mp.inputs['Vector'])
    st = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 4.0, 'Roughness': 0.6})
    L_(nt, mp.outputs[0], st.inputs['Vector'])
    cm = N(nt, 'ShaderNodeMix', data_type='RGBA')
    cm.inputs[6].default_value = rgba(scale_col(base, 1 - stroke)); cm.inputs[7].default_value = rgba(scale_col(base, 1 + stroke))
    L_(nt, st.outputs['Fac'], cm.inputs[0]); L_(nt, cm.outputs[2], b.inputs['Base Color'])
    tooth = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 2500.0, 'Detail': 2.0})
    L_(nt, at.outputs['Vector'], tooth.inputs['Vector'])
    h = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', st.outputs['Fac'], 0.00006), math_node(nt, 'MULTIPLY', tooth.outputs['Fac'], 0.00001))
    bump = N(nt, 'ShaderNodeBump', inputs={'Strength': 1.0, 'Distance': 1.0})
    L_(nt, h, bump.inputs['Height']); L_(nt, bump.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = 0.25
    return m


# ------------------------------------------------------------------ the set
def build_backdrop():
    """painted sky backdrop: gradient laid in with a wide brush, lit from behind (translight)."""
    m, nt = new_mat('backdrop')
    em = N(nt, 'ShaderNodeEmission'); o = N(nt, 'ShaderNodeOutputMaterial')
    L_(nt, em.outputs[0], o.inputs['Surface'])
    k = kf(DEP['back'])
    tc = N(nt, 'ShaderNodeTexCoord')
    sep = N(nt, 'ShaderNodeSeparateXYZ'); L_(nt, tc.outputs['Object'], sep.inputs[0])
    # frame y in px from world z, then brush-stroke wobble
    ypx = math_node(nt, 'SUBTRACT', 540.0, math_node(nt, 'DIVIDE', sep.outputs['Z'], S * k))
    xpx = math_node(nt, 'ADD', 960.0, math_node(nt, 'DIVIDE', sep.outputs['X'], S * k))
    cxy = N(nt, 'ShaderNodeCombineXYZ')
    L_(nt, xpx, cxy.inputs['X']); L_(nt, ypx, cxy.inputs['Y'])
    m1 = N(nt, 'ShaderNodeMapping', inputs={'Scale': (1 / 260.0, 1 / 9.0, 1.0)})
    L_(nt, cxy.outputs[0], m1.inputs['Vector'])
    s1 = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 3.0, 'Roughness': 0.6})
    L_(nt, m1.outputs[0], s1.inputs['Vector'])
    m2 = N(nt, 'ShaderNodeMapping', inputs={'Scale': (1 / 60.0, 1 / 3.0, 1.0), 'Location': (3.1, 7.7, 0)})
    L_(nt, cxy.outputs[0], m2.inputs['Vector'])
    s2 = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 2.0})
    L_(nt, m2.outputs[0], s2.inputs['Vector'])
    wob = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', s1.outputs['Fac'], 0.5), 60.0),
                    math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', s2.outputs['Fac'], 0.5), 26.0))
    fac = math_node(nt, 'DIVIDE', math_node(nt, 'ADD', ypx, wob), 800.0, clamp=True)
    ramp = N(nt, 'ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.interpolation = 'B_SPLINE'
    stops = [(0.0, PAL['skyTop']), (0.38, PAL['skyMid']), (0.66, PAL['skyLow']), (0.86, PAL['skyGlow']), (1.0, PAL['horizon'])]
    cr.elements[0].position = 0.0; cr.elements[0].color = rgba(lin(stops[0][1]))
    cr.elements[1].position = 1.0; cr.elements[1].color = rgba(lin(stops[-1][1]))
    for pos, h in stops[1:-1]:
        e = cr.elements.new(pos); e.color = rgba(lin(h))
    L_(nt, fac, ramp.inputs['Fac'])
    # paint value variation along the strokes + a warm sun glow low on the right
    # bristle streaks: fine horizontal value variation inside each stroke
    m3 = N(nt, 'ShaderNodeMapping', inputs={'Scale': (1 / 90.0, 1 / 1.2, 1.0), 'Location': (11.0, 2.0, 0)})
    L_(nt, cxy.outputs[0], m3.inputs['Vector'])
    s3 = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 1.0})
    L_(nt, m3.outputs[0], s3.inputs['Vector'])
    v = math_node(nt, 'ADD', math_node(nt, 'ADD', 0.9, math_node(nt, 'MULTIPLY', s2.outputs['Fac'], 0.14)), math_node(nt, 'MULTIPLY', s3.outputs['Fac'], 0.08))
    dx = math_node(nt, 'DIVIDE', math_node(nt, 'SUBTRACT', xpx, 1560.0), 700.0)
    dy = math_node(nt, 'DIVIDE', math_node(nt, 'SUBTRACT', ypx, 780.0), 330.0)
    rr = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', dx, dx), math_node(nt, 'MULTIPLY', dy, dy))
    glow = math_node(nt, 'MULTIPLY', math_node(nt, 'EXPONENT', math_node(nt, 'MULTIPLY', rr, -1.6)), 0.55)
    mixg = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='ADD')
    L_(nt, ramp.outputs['Color'], mixg.inputs[6]); mixg.inputs[7].default_value = rgba(lin('#ffb070'))
    L_(nt, glow, mixg.inputs[0])
    mc = N(nt, 'ShaderNodeMapping', inputs={'Scale': (1 / 420.0, 1 / 22.0, 1.0), 'Location': (5.0, 1.0, 0)})
    L_(nt, cxy.outputs[0], mc.inputs['Vector'])
    cn = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 3.0, 'Roughness': 0.55})
    L_(nt, mc.outputs[0], cn.inputs['Vector'])
    band = N(nt, 'ShaderNodeMapRange', inputs={1: 230.0, 2: 330.0, 3: 0.0, 4: 1.0}, clamp=True, interpolation_type='SMOOTHSTEP')
    L_(nt, ypx, band.inputs[0])
    band2 = N(nt, 'ShaderNodeMapRange', inputs={1: 560.0, 2: 470.0, 3: 0.0, 4: 1.0}, clamp=True, interpolation_type='SMOOTHSTEP')
    L_(nt, ypx, band2.inputs[0])
    cl = N(nt, 'ShaderNodeMapRange', inputs={1: 0.56, 2: 0.70, 3: 0.0, 4: 0.55}, clamp=True)
    L_(nt, cn.outputs['Fac'], cl.inputs[0])
    cloud = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', cl.outputs[0], band.outputs[0]), band2.outputs[0])
    mixc = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    L_(nt, mixg.outputs[2], mixc.inputs[6]); mixc.inputs[7].default_value = rgba(lin('#c76a8a'))
    L_(nt, cloud, mixc.inputs[0])
    vm = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY', inputs={'Factor': 1.0})
    L_(nt, mixc.outputs[2], vm.inputs[6])
    cv = N(nt, 'ShaderNodeCombineColor'); L_(nt, v, cv.inputs[0]); L_(nt, v, cv.inputs[1]); L_(nt, v, cv.inputs[2])
    L_(nt, cv.outputs[0], vm.inputs[7])
    L_(nt, vm.outputs[2], em.inputs['Color'])
    em.inputs['Strength'].default_value = 1.0
    me = bpy.data.meshes.new('backdrop')
    W, H = 2.2, 1.4
    me.from_pydata([(-W / 2, 0, -H / 2), (W / 2, 0, -H / 2), (W / 2, 0, H / 2), (-W / 2, 0, H / 2)], [], [(0, 1, 2, 3)])
    me.materials.append(m)
    ob = obj('backdrop', me)
    ob.location = (0, DEP['back'], 0)
    ob.visible_shadow = False
    return ob


def poly_flat(name, poly_px, dep, thick, mat, rim_mat=None, k=None, yaw=0.0, bevel=0.0):
    k = k or kf(dep)
    pts = [((x - 960) * S * k, 0.0, (540 - y) * S * k) for x, y in poly_px]
    # drop consecutive duplicates
    clean = []
    for p in pts:
        if not clean or (abs(p[0] - clean[-1][0]) > 1e-7 or abs(p[2] - clean[-1][2]) > 1e-7):
            clean.append(p)
    if abs(clean[0][0] - clean[-1][0]) < 1e-7 and abs(clean[0][2] - clean[-1][2]) < 1e-7:
        clean.pop()
    me = bpy.data.meshes.new(name)
    me.from_pydata(clean, [], [list(range(len(clean)))])
    me.update()
    cx = sum(p[0] for p in clean) / len(clean)
    ob = obj(name, me)
    ob.location = (0, dep, 0)
    me.materials.append(mat)
    if rim_mat:
        me.materials.append(rim_mat)
    set_rest(me)
    so = ob.modifiers.new('solid', 'SOLIDIFY')
    so.thickness = thick
    so.offset = -1.0  # extrude away from camera (toward +y)
    if rim_mat:
        so.material_offset_rim = 1
    if bevel:
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = bevel; bv.segments = 2; bv.limit_method = 'ANGLE'
    if yaw:
        ob.rotation_euler = (0, 0, yaw)
    # normal must face the camera (-y): from_pydata order decides; fix if needed
    me.update()
    if me.polygons[0].normal.y > 0:
        me.flip_normals()
    return ob


class SetRig:
    pass


def build_city(R):
    rng = random.Random(7)
    n0 = set(bpy.data.objects.keys())
    far_mat = card('city_far', PAL['cityFar'], stroke=0.07)
    far_rim = simple('card_core', '#cfc3c8', rough=0.9)
    mid_mat = clay('city_mid', PAL['cityMid'], rough=0.6, sss=0.03, prints=0.7, tool=1.4, lumps=0.8, mottle=0.12)
    for i, b in enumerate(DATA['city']['layers'][0]['blocks']):
        poly_flat('far_%02d' % i, b['poly'], DEP['far'] + i * 0.0015 + 0.004 * (i % 3), 0.0022, far_mat, far_rim,
                  yaw=(rng.random() - 0.5) * 0.06)
    mids = []
    for i, b in enumerate(DATA['city']['layers'][1]['blocks']):
        ob = poly_flat('mid_%02d' % i, b['poly'], DEP['mid'] + (i % 2) * 0.003, 0.009, mid_mat, bevel=0.0012)
        mids.append(ob)
        if b['antenna']:
            (x0, y0), (x1, y1) = b['antenna']
            a = wp(x0, y0 + 2, DEP['mid']); c = wp(x1, y1, DEP['mid'])
            t = Tube('antenna_%d' % i, n_along=4, n_around=6, cap=1, mat=R.wire_mat, sub=0)
            t.update([a + Vector((0, 0.004, 0)), c + Vector((0, 0.004, 0))], [0.0006, 0.0005], [0.0006, 0.0005])
        # a roof parapet strip on flat roofs: a thin snake of clay laid along the top edge
        if b['kind'] == 'flat' and b['w'] > 70 and i % 3 != 1:
            a = wp(b['x'] + 2, b['top'] + 2, DEP['mid'] - 0.001); c = wp(b['x'] + b['w'] - 2, b['top'] + 2, DEP['mid'] - 0.001)
            t = Tube('parapet_%d' % i, n_along=8, n_around=8, cap=2, mat=R.mid_edge_mat, lump_amp=0.0003, lump_freq=300, seed=i, sub=1)
            t.update([a, (a + c) / 2, c], [0.0018, 0.0018, 0.0018], [0.0016, 0.0016, 0.0016])
    # windows: one mesh, a quad per window; per-face attributes switch them on
    wins = DATA['city']['wins']
    verts, faces, uvs = [], [], []
    k = kf(DEP['mid'])
    for w in wins:
        x0, y0, x1, y1 = w['x'], w['y'], w['x'] + w['w'], w['y'] + w['h']
        base = len(verts)
        for (x, y) in ((x0, y1), (x1, y1), (x1, y0), (x0, y0)):
            verts.append(((x - 960) * S * k, -0.0006, (540 - y) * S * k))
        faces.append((base, base + 1, base + 2, base + 3))
        uvs += [(0, 0), (1, 0), (1, 1), (0, 1)]
    me = bpy.data.meshes.new('windows')
    me.from_pydata(verts, [], faces)
    uvl = me.uv_layers.new(name='UVMap')
    uvl.data.foreach_set('uv', np.array(uvs, dtype=np.float32).ravel())
    on = me.attributes.new('on', 'FLOAT', 'FACE')
    tint = me.attributes.new('tint', 'FLOAT', 'FACE')
    curtain = me.attributes.new('curtain', 'FLOAT', 'FACE')
    tint.data.foreach_set('value', [rng.random() for _ in wins])
    curtain.data.foreach_set('value', [rng.random() for _ in wins])
    on.data.foreach_set('value', [1.0 if w['lit'] else 0.0 for w in wins])
    me.materials.append(window_mat())
    ob = obj('windows', me)
    ob.location = (0, DEP['mid'], 0)
    R.windows = me
    # the water tower: clay tank, card roof, matchstick legs
    tw = DATA['city']['tower']
    if tw:
        tk = tw['tank']
        cx = (tk[0][0] + tk[1][0]) / 2
        dep = DEP['mid'] + 0.005
        kk = kf(dep)
        rad = (tk[1][0] - tk[0][0]) / 2 * S * kk
        ztop = (540 - tk[0][1]) * S * kk; zbot = (540 - tk[2][1]) * S * kk
        prof = [(0, zbot), (rad * 0.97, zbot), (rad, zbot + 0.001), (rad, ztop - 0.001), (rad * 0.97, ztop), (0, ztop)]
        tank = lathe('tower_tank', prof, 40, R.tower_mat)
        tob = obj('tower_tank', tank)
        tob.location = ((cx - 960) * S * kk, dep, 0)
        lump(tank, 0.0004, 160, 11)
        subsurf(tob, 1)
        rf = tw['roof']
        zr0 = (540 - rf[0][1]) * S * kk; zr1 = (540 - rf[1][1]) * S * kk
        rr = (rf[2][0] - rf[0][0]) / 2 * S * kk
        roof = lathe('tower_roof', [(0, zr0), (rr, zr0), (rr * 0.98, zr0 + 0.0012), (0.0008, zr1), (0, zr1 + 0.0004)], 40, R.tower_roof_mat)
        rob = obj('tower_roof', roof); rob.location = tob.location
        for j, ((ax, ay), (bx, by)) in enumerate(tw['legs']):
            t = Tube('tower_leg_%d' % j, n_along=4, n_around=6, cap=1, mat=R.wood_mat, sub=0)
            t.update([wp(ax, ay, dep - 0.004), wp(bx, by, dep - 0.004)], [0.0011, 0.0011], [0.0011, 0.0011])
        # hoops of wire round the tank
        for j, frac in enumerate((0.25, 0.7)):
            z = zbot + (ztop - zbot) * frac
            ring = [Vector(((cx - 960) * S * kk + math.cos(a) * rad * 1.01, dep + math.sin(a) * rad * 1.01, z)) for a in np.linspace(0, 2 * math.pi, 33)]
            t = Tube('tower_hoop_%d' % j, n_along=40, n_around=5, cap=0, mat=R.wire_mat, sub=0)
            t.update(ring, [0.00045] * len(ring), [0.00045] * len(ring), up=(0, 0, 1))
    R.city_objs = [bpy.data.objects[k] for k in bpy.data.objects.keys() if k not in n0]
    return mids


def window_mat():
    m, nt = new_mat('windows')
    b = N(nt, 'ShaderNodeBsdfPrincipled'); o = N(nt, 'ShaderNodeOutputMaterial')
    L_(nt, b.outputs[0], o.inputs['Surface'])
    on = N(nt, 'ShaderNodeAttribute', attribute_name='on')
    tint = N(nt, 'ShaderNodeAttribute', attribute_name='tint')
    cur = N(nt, 'ShaderNodeAttribute', attribute_name='curtain')
    uv = N(nt, 'ShaderNodeUVMap')
    sep = N(nt, 'ShaderNodeSeparateXYZ'); L_(nt, uv.outputs[0], sep.inputs[0])
    # tracing-paper diffuser glow: brighter in the middle (a grain-of-wheat bulb behind)
    du = math_node(nt, 'SUBTRACT', sep.outputs['X'], 0.5); dv = math_node(nt, 'SUBTRACT', sep.outputs['Y'], 0.45)
    r2 = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', du, du), math_node(nt, 'MULTIPLY', dv, dv))
    hot = math_node(nt, 'ADD', 0.55, math_node(nt, 'MULTIPLY', math_node(nt, 'EXPONENT', math_node(nt, 'MULTIPLY', r2, -9.0)), 0.8))
    # mullions and a sill frame (pressed in with a tool)
    fu = math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', du), 0.06)
    fv = math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', sep.outputs['Y'], 0.55)), 0.045)
    edge = math_node(nt, 'GREATER_THAN', math_node(nt, 'MAXIMUM', math_node(nt, 'ABSOLUTE', du), math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', sep.outputs['Y'], 0.5))), 0.42)
    frame = math_node(nt, 'MAXIMUM', math_node(nt, 'MAXIMUM', fu, fv), edge)
    # some windows have a half-drawn curtain
    curt = math_node(nt, 'MULTIPLY', math_node(nt, 'GREATER_THAN', cur.outputs['Fac'], 0.6),
                     math_node(nt, 'LESS_THAN', sep.outputs['X'], math_node(nt, 'ADD', 0.25, math_node(nt, 'MULTIPLY', cur.outputs['Fac'], 0.3))))
    lightf = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', hot, math_node(nt, 'SUBTRACT', 1.0, math_node(nt, 'MULTIPLY', curt, 0.55))),
                       math_node(nt, 'SUBTRACT', 1.0, math_node(nt, 'MULTIPLY', frame, 0.9)))
    col = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs[6].default_value = rgba(lin('#ffc865')); col.inputs[7].default_value = rgba(lin('#ffe2a6'))
    L_(nt, tint.outputs['Fac'], col.inputs[0])
    strength = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', on.outputs['Fac'], lightf), 5.0)
    L_(nt, col.outputs[2], b.inputs['Emission Color'])
    L_(nt, strength, b.inputs['Emission Strength'])
    dark = N(nt, 'ShaderNodeMix', data_type='RGBA')
    dark.inputs[6].default_value = rgba(lin(PAL['windowOff'])); dark.inputs[7].default_value = rgba(lin('#2a2036'))
    L_(nt, frame, dark.inputs[0])
    L_(nt, dark.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.35
    return m


def lathe(name, prof, seg, mat):
    verts, faces = [], []
    n = len(prof)
    for j in range(seg):
        a = 2 * math.pi * j / seg
        for (r, z) in prof:
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for j in range(seg):
        j2 = (j + 1) % seg
        for i in range(n - 1):
            faces.append((j * n + i, j2 * n + i, j2 * n + i + 1, j * n + i + 1))
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in verts]
    for f in faces:
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.shade_smooth()
    if mat:
        me.materials.append(mat)
    set_rest(me)
    return me


def build_ledge(R):
    rng = random.Random(21)
    # coping: five hand-rolled slabs butted together (the seams show)
    cope = clay('coping', '#857682', rough=0.72, sss=0.04, prints=1.9, tool=2.4, lumps=2.6, mottle=0.16, cell=70.0, density=0.7)
    xs = [-0.42, -0.25, -0.085, 0.07, 0.235, 0.42]
    for i in range(5):
        x0, x1 = xs[i] + 0.00015, xs[i + 1] - 0.00015
        me = rounded_box_mesh('coping_%d' % i, ((x1 - x0) / 2, 0.047, 0.0062), 0.0013, 40, cope, amp=0.0006, freq=60, seed=i, rng=rng, dents=10)
        ob = obj('coping_%d' % i, me)
        ob.location = ((x0 + x1) / 2, 0.0, Z_LEDGE - 0.0062 + (rng.random() - 0.5) * 0.0006)
        ob.rotation_euler = ((rng.random() - 0.5) * 0.006, (rng.random() - 0.5) * 0.004, (rng.random() - 0.5) * 0.004)
        subsurf(ob, 1)
    # mortar bed behind the bricks
    mort = clay('mortar', PAL['mortar'], rough=0.8, sss=0.02, prints=0.4, tool=0.5, lumps=1.4, mottle=0.12)
    me = bpy.data.meshes.new('mortar')
    zt = Z_LEDGE - 0.012
    me.from_pydata([(-0.45, 0, zt), (0.45, 0, zt), (0.45, 0, -0.3), (-0.45, 0, -0.3)], [], [(0, 1, 2, 3)])
    set_rest(me); me.materials.append(mort)
    mob = obj('mortar', me); mob.location = (0, -0.036, 0)
    # bricks: six hand-made variants, laid in stretcher bond, each rolled and pressed a little differently
    bm_ = clay('brick', PAL['brick'], rough=0.7, sss=0.04, prints=1.0, tool=0.8, lumps=1.0, mottle=0.1, obj_color=True)
    variants = [rounded_box_mesh('brickv%d' % i, (0.0174, 0.004, 0.0048), 0.0016, 8, bm_, amp=0.00028, freq=260, seed=40 + i,
                                 taper=(rng.random() - 0.5) * 0.04, rng=rng, dents=2) for i in range(6)]
    bw, bh, gap = 0.0356, 0.0100, 0.0019
    row = 0
    z = zt - 0.0012 - bh / 2
    dark, norm = lin(PAL['brickDark']), lin(PAL['brick'])
    while z > -0.2:
        off = (row % 2) * (bw + gap) / 2
        x = -0.43 + off
        while x < 0.45:
            ob = obj('brick_%d_%d' % (row, int((x + 1) * 1000)), variants[rng.randrange(6)])
            ob.location = (x + (rng.random() - 0.5) * 0.0008, -0.0395 + (rng.random() - 0.5) * 0.0006, z + (rng.random() - 0.5) * 0.0006)
            ob.rotation_euler = ((rng.random() - 0.5) * 0.03, (rng.random() - 0.5) * 0.04, (rng.random() - 0.5) * 0.03)
            ob.scale = (1 + (rng.random() - 0.5) * 0.06, 1, 1 + (rng.random() - 0.5) * 0.1)
            v = rng.random()
            c = dark if v < 0.3 else norm
            f = 0.82 + rng.random() * 0.34
            ob.color = (c[0] * f, c[1] * f * (0.9 + rng.random() * 0.2), c[2] * f * (0.9 + rng.random() * 0.2), 1)
            subsurf(ob, 1)
            x += bw + gap
        row += 1
        z -= bh + gap


def build_plant(R):
    PX = 190
    x = (PX - 960) * S
    dep = 0.006
    pot_mat = clay('pot', PAL['pot'], rough=0.7, sss=0.06, prints=1.0, tool=1.2)
    rim_mat = pot_mat
    zb = Z_LEDGE
    h = 76 * S
    prof = [(0, zb), (37 * S - 0.0012, zb), (37 * S, zb + 0.001), (47 * S, zb + h)]
    pot = lathe('pot', prof + [(44 * S, zb + h), (0, zb + h - 0.002)], 40, pot_mat)
    lump(pot, 0.0003, 150, 3)
    pob = obj('pot', pot); pob.location = (x, dep, 0); subsurf(pob, 1)
    # rim: a rolled band pressed on
    ring = [Vector((x + math.cos(a) * 50 * S, dep + math.sin(a) * 50 * S, zb + h + 0.0005)) for a in np.linspace(0, 2 * math.pi, 41)]
    t = Tube('pot_rim', n_along=48, n_around=10, cap=0, mat=rim_mat, lump_amp=0.0003, lump_freq=200, seed=5, sub=1)
    t.update(ring, [0.0026] * 41, [0.0022] * 41, up=(0, 0, 1))
    # soil: dark crumbly lumps
    soil = clay('soil', '#3a2418', rough=0.9, sss=0.0, prints=0.2, tool=0.2, lumps=2.0, mottle=0.2)
    rng = random.Random(9)
    sm = sdf_mesh('soil', lambda p: sd_ell(p, (0, 0, 0), (44 * S, 44 * S, 0.003)), (0, 0, 0), 0.03, sub=4, mat=soil,
                  amp=0.0006, freq=400, seed=8)
    so = obj('soil', sm); so.location = (x, dep, zb + h - 0.0015)
    R.leaves = []
    leaf_mat = clay('leaf', PAL['leaf'], rough=0.5, sss=0.12, sss_rad=(0.6, 1.0, 0.4), prints=0.9, tool=0.6, mottle=0.1, boil=1.0)
    leafd_mat = clay('leaf_dark', PAL['leafDark'], rough=0.5, sss=0.12, sss_rad=(0.6, 1.0, 0.4), prints=0.9, tool=0.6, mottle=0.1, boil=1.0)
    for i in range(8):
        t = Tube('leaf_%d' % i, n_along=18, n_around=12, cap=2, mat=leafd_mat if i % 2 else leaf_mat,
                 lump_amp=0.00015, lump_freq=500, seed=60 + i, cap_scale=0.6, sub=1)
        R.leaves.append(t)
    R.plant_dep = dep


def pose_plant(R, fd):
    tips_dep = [-0.010, 0.006, -0.004, 0.010, -0.008, 0.004, 0.012, -0.012]
    for i, (lf, t) in enumerate(zip(fd['plant'], R.leaves)):
        bx, by = lf['base']; tx, ty = lf['tip']
        b = wp(bx, by + 16, 0) + Vector((0, R.plant_dep, 0)); b.z += 0.0004
        tp = wp(tx, ty + 16, 0) + Vector((0, R.plant_dep + tips_dep[i], 0))
        d = tp - b
        side = Vector((d.z, 0, -d.x)).normalized() if d.length > 0 else Vector((1, 0, 0))
        mid = b + d * 0.5 + Vector((0, 0, 1)) * d.length * 0.08 + side * 0.0
        tip = tp + Vector((0, 0, -0.004 * (abs(d.x) / max(d.length, 1e-6))))
        w = (13 + (i % 3) * 3) * S
        ctrl = [b, b + d * 0.2 + Vector((0, 0, d.length * 0.05)), mid, b + d * 0.8 + Vector((0, 0, d.length * 0.03)), tip]
        t.update(ctrl, [0.0008, w * 0.75, w, w * 0.6, 0.0004], [0.0008, 0.0009, 0.0009, 0.0007, 0.0004],
                 up=(0.35 * ((i % 3) - 1), 1, 0.15))


def build_roof(R):
    dep = DEP['roof']
    k = kf(dep)
    roof_mat = clay('roof', PAL['roofR'], rough=0.7, sss=0.02, tool=1.3, mottle=0.1)
    me = rounded_box_mesh('roof', ((2000 - 1150) * S * k / 2, 0.03, (840 - 700) * S * k / 2), 0.002, 30, roof_mat, amp=0.0004, freq=80, seed=31)
    ob = obj('roof', me)
    ob.location = (((1150 + 2000) / 2 - 960) * S * k, dep + 0.03, (540 - (700 + 840) / 2) * S * k)
    subsurf(ob, 1)
    # a lighter coping line on the neighbour's roof edge
    a = wp(1150, 702, dep - 0.001); c = wp(2000, 702, dep - 0.001)
    t = Tube('roof_edge', n_along=20, n_around=8, cap=2, mat=R.mid_edge_mat, lump_amp=0.0003, lump_freq=200, seed=3, sub=1)
    t.update([a, (a + c) / 2, c], [0.0016] * 3, [0.002] * 3)
    # chimney: clay block, scored brick courses, a cap
    ch = DATA['laundryStatic']['chimney']; cc = DATA['laundryStatic']['chimneyCap']
    cdep = dep + 0.012; kk = kf(cdep)
    chm = clay('chimney', PAL['chimney'], rough=0.7, sss=0.02, tool=1.0, mottle=0.12)
    x0, x1 = ch[0][0], ch[2][0]; y0, y1 = ch[1][1], ch[0][1]
    me = rounded_box_mesh('chimney', ((x1 - x0) * S * kk / 2, 0.009, (y1 - y0) * S * kk / 2 + 0.01), 0.0015, 16, chm, amp=0.0003, freq=120, seed=33)
    cob = obj('chimney', me)
    cob.location = (((x0 + x1) / 2 - 960) * S * kk, cdep + 0.009, (540 - (y0 + y1) / 2) * S * kk - 0.01)
    subsurf(cob, 1)
    cx0, cx1 = cc[0][0], cc[1][0]; cy0, cy1 = cc[2][1], cc[0][1]
    me = rounded_box_mesh('chimney_cap', ((cx1 - cx0) * S * kk / 2, 0.011, (cy1 - cy0) * S * kk / 2), 0.0012, 12, R.mid_edge_mat, amp=0.0002, freq=150, seed=34)
    cpo = obj('chimney_cap', me)
    cpo.location = (((cx0 + cx1) / 2 - 960) * S * kk, cdep + 0.009, (540 - (cy0 + cy1) / 2) * S * kk)
    subsurf(cpo, 1)
    vent = lathe('vent', [(0, 0), (0.0042, 0), (0.0042, 0.030), (0.0058, 0.031), (0.0058, 0.036), (0, 0.037)], 24, R.mid_edge_mat)
    lump(vent, 0.0002, 200, 35)
    vo = obj('vent', vent); vo.location = wp(1640, 700, dep + 0.02); vo.location.z = (540 - 702) * S * kf(dep + 0.02); subsurf(vo, 1)
    hb = rounded_box_mesh('hatch', (0.016, 0.012, 0.009), 0.0012, 10, roof_mat, amp=0.0003, freq=150, seed=36)
    ho = obj('hatch', hb); ho.location = wp(1205, 690, dep + 0.025); ho.location.z = (540 - 700) * S * kf(dep + 0.025) + 0.006; subsurf(ho, 1)
    # laundry pole: a wooden dowel
    (px0, py0), (px1, py1) = DATA['laundryStatic']['pole']
    t = Tube('pole', n_along=6, n_around=10, cap=1, mat=R.wood_mat, sub=1)
    t.update([wp(px0, py0 + 30, dep - 0.002), wp(px1, py1 - 6, dep - 0.002)], [3.5 * S * k] * 2, [3.5 * S * k] * 2)
    # line, cloths, pegs (posed per frame)
    R.line = Tube('laundry_line', n_along=60, n_around=6, cap=1, mat=R.thread_mat, sub=0)
    sheet_m = fabric('sheet', PAL['sheet'])
    shirt_m = fabric('shirt', PAL['shirt'], rough=0.8)
    R.cloth_objs = []
    for c, mt in zip(DATA['held'][0]['laundry']['cloths'], (sheet_m, shirt_m)):
        rows, cols = len(c['grid']), len(c['grid'][0])
        verts = [(0, 0, 0)] * (rows * cols)
        faces = [(j * cols + i, j * cols + i + 1, (j + 1) * cols + i + 1, (j + 1) * cols + i) for j in range(rows - 1) for i in range(cols - 1)]
        me = bpy.data.meshes.new('cloth_' + c['mat'])
        me.from_pydata(verts, [], faces)
        me.materials.append(mt)
        me.shade_smooth()
        ob = obj('cloth_' + c['mat'], me)
        so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.0009; so.offset = 0
        subsurf(ob, 2)
        R.cloth_objs.append((ob, rows, cols))
    R.sleeves = [Tube('shirt_sleeve_%d' % i, n_along=8, n_around=10, cap=2, mat=shirt_m, sub=1) for i in range(2)]
    R.pegs = []
    for i in range(4):
        me = rounded_box_mesh('peg_%d' % i, (0.0009, 0.0008, 0.0026), 0.0004, 3, R.wood_mat)
        R.pegs.append(obj('peg_%d' % i, me))
    R.roof_k = k


def pose_laundry(R, fd):
    dep = DEP['roof']
    Ld = fd['laundry']
    line = [wp(x, y, dep) for x, y in Ld['line']]
    R.line.update(line, [0.00032] * len(line), [0.00032] * len(line))
    t = fd['t']
    for ci, (c, (ob, rows, cols)) in enumerate(zip(Ld['cloths'], R.cloth_objs)):
        g = c['grid']
        co = []
        for j in range(rows):
            v = j / (rows - 1)
            for i in range(cols):
                x, y = g[j][i]
                p = wp(x, y, dep)
                p.y += 0.006 * v * math.sin(t * 3.0 + i * 0.7 + ci * 2) + 0.003 * v * v - 0.001
                co.append(p[:])
        set_co(ob.data, co)
        if not ob.data.attributes.get('rest'):
            set_rest(ob.data, np.array(co) - np.array(co[0]))
        if c['mat'] == 'shirt':
            for s, (row_i, side) in enumerate(((0, 0), (0, cols - 1))):
                a = Vector(wp(*g[1][side], dep)); a.y -= 0.001
                out = Vector((-1 if side == 0 else 1, 0, 0))
                gust = Vector(wp(*g[2][side], dep)) - Vector(wp(*g[1][side], dep))
                b = a + out * 0.007 + Vector((0, 0, -0.007)) + gust * 0.5
                R.sleeves[s].update([a - out * 0.002, (a + b) / 2, b], [0.0042, 0.0036, 0.0032], [0.0009, 0.0009, 0.0009])
    for i, (x, y) in enumerate(Ld['pins']):
        p = wp(x, y, dep - 0.0012)
        R.pegs[i].location = p + Vector((0, 0, -0.0012))


# ------------------------------------------------------------------ the puppet
def build_puppet(R):
    rng = random.Random(101)
    P_ = PAL
    R.skin = clay('skin', P_['skin'], rough=0.5, sss=0.18, sss_rad=(1.0, 0.42, 0.28), sss_scale=0.0016, prints=1.0, tool=0.5, mottle=0.07, boil=1.0)
    R.skin_shade = clay('skin_shade', P_['skinShade'], rough=0.5, sss=0.15, sss_scale=0.0014, prints=1.0, tool=0.4, boil=1.0)
    R.lips = clay('lips', '#7a4232', rough=0.42, sss=0.12, prints=0.6, tool=0.2, mottle=0.05, boil=1.0)
    R.hair_m = clay('hair', P_['hair'], rough=0.45, sss=0.03, prints=0.6, tool=0.6, lumps=0.6, mottle=0.12, spec=0.5, boil=1.0)
    R.jacket = clay('jacket', P_['jacket'], rough=0.58, sss=0.08, prints=1.7, tool=1.5, lumps=1.6, mottle=0.13, boil=1.0)
    R.jacket_sh = clay('jacket_shade', '#9c4429', rough=0.6, sss=0.07, prints=1.6, tool=1.2, lumps=1.5, mottle=0.12, boil=1.0)
    R.scarf = clay('scarf', P_['scarf'], rough=0.6, sss=0.12, sss_rad=(1.0, 0.7, 0.3), prints=1.0, tool=0.6, mottle=0.08, ribs=0.00011, boil=1.0)
    R.trous = clay('trousers', P_['trousers'], rough=0.6, sss=0.05, prints=1.7, tool=1.5, lumps=1.6, mottle=0.14, boil=1.0)
    R.trous_sh = clay('trousers_far', '#2b3556', rough=0.62, sss=0.04, prints=1.6, tool=1.2, lumps=1.5, mottle=0.13, boil=1.0)
    R.shoe = clay('shoe', P_['shoe'], rough=0.5, sss=0.12, sss_rad=(1.0, 0.9, 0.8), prints=1.0, tool=0.8, mottle=0.05, speck_amt=1.0, boil=1.0)
    R.sole = clay('sole', P_['sole'], rough=0.65, sss=0.08, prints=0.6, tool=1.2, mottle=0.06, boil=1.0)
    R.mug_m = clay('mug', P_['mug'], rough=0.46, sss=0.06, prints=0.5, tool=0.6, mottle=0.07, spec=0.45, density=0.35, boil=1.0)
    R.eye_white = simple('eye_white', '#f4efe6', rough=0.16, spec=0.6, sss=0.1, coat=0.3)
    R.pupil = simple('pupil', '#0b0706', rough=0.12, spec=0.7, coat=0.6)
    R.iris_m = simple('iris', '#3d2317', rough=0.22, spec=0.6, coat=0.5)
    R.dark = clay('dark_snake', '#2a1712', rough=0.45, sss=0.03, prints=0.2, tool=0.2, boil=1.0)
    R.gold = simple('gold', '#e8b84a', rough=0.22, metallic=1.0)
    R.tea = simple('tea', '#2b150b', rough=0.08, spec=0.6)
    R.cotton = cotton_mat()

    # --- head: sculpted from blobs (cranium, jaw, chin, cheeks, brow, nose, philtrum, nape) ---
    r = R_HEAD

    def head_sdf(p):
        q = p / r
        d = sd_ell(q, (-0.04, 0, 0.12), (0.84, 0.76, 0.92))
        d = smin(d, sd_ell(q, (0.30, 0, -0.36), (0.58, 0.58, 0.56)), 0.25)
        d = smin(d, sd_ell(q, (0.64, 0, -0.72), (0.22, 0.26, 0.21)), 0.16)
        d = smin(d, sd_ell(q, (0.50, -0.36, -0.22), (0.3, 0.24, 0.26)), 0.15)
        d = smin(d, sd_ell(q, (0.50, 0.36, -0.22), (0.3, 0.24, 0.26)), 0.15)
        d = smin(d, sd_ell(q, (0.70, 0, 0.30), (0.14, 0.5, 0.10)), 0.12)
        d = smin(d, sd_cap(q, (0.76, 0, 0.18), (0.95, 0, -0.08), 0.085), 0.10)
        d = smin(d, sd_ell(q, (0.95, 0, -0.15), (0.10, 0.10, 0.09)), 0.06)
        d = smin(d, sd_ell(q, (0.84, -0.10, -0.19), (0.09, 0.06, 0.07)), 0.05)
        d = smin(d, sd_ell(q, (0.84, 0.10, -0.19), (0.09, 0.06, 0.07)), 0.05)
        d = smin(d, sd_ell(q, (0.82, 0, -0.38), (0.10, 0.22, 0.09)), 0.08)
        d = smin(d, sd_ell(q, (-0.40, 0, -0.50), (0.40, 0.50, 0.35)), 0.2)
        d = ssub(d, sd_ell(q, (0.62, -0.52, 0.05), (0.15, 0.18, 0.12)), 0.06)
        d = ssub(d, sd_ell(q, (0.93, -0.075, -0.225), (0.03, 0.03, 0.022)), 0.012)
        return d * r

    hm = sdf_mesh('head', head_sdf, (0.1 * r, 0, -0.1 * r), 1.6 * r, sub=6, mat=R.skin, amp=0.00018, freq=180, seed=1,
                  dents=4, dent_r=0.004, rng=rng)
    R.head = obj('head', hm)
    subsurf(R.head, 1)
    # cheek puff shape key (the blow): the animator adds a pinch of clay
    co = get_co(hm); nr = vnormals(hm)
    R.head.shape_key_add(name='Basis')
    sk = R.head.shape_key_add(name='puff')
    cpt = np.array([0.52, -0.42, -0.30]) * r
    w = np.exp(-np.sum(((co - cpt) / (np.array([0.24, 0.3, 0.22]) * r)) ** 2, axis=1))
    sk.data.foreach_set('co', (co + nr * (w * 0.07 * r)[:, None]).ravel())
    R.head_bvh = BVHTree.FromPolygons([tuple(v) for v in co], [tuple(p.vertices) for p in hm.polygons])

    # eye bead, pupil, replacement lids, lash, brow
    R.eye_c = Vector((0.63, -0.45, 0.05)) * r
    R.eye_r = 0.112 * r
    em = sdf_mesh('eye', lambda p: sd_ell(p, (0, 0, 0), (R.eye_r * 1.05, R.eye_r * 0.9, R.eye_r)), (0, 0, 0), 2 * R.eye_r, sub=4, mat=R.eye_white)
    R.eye = obj('eye', em, R.head); R.eye.location = R.eye_c
    # painted bead eye: a large dark iris and a black pupil, both thin caps lying on the bead, re-aimed every frame
    R.iris_o = obj('iris', make_mesh('iris', eye_cap(R, Vector((1, -0.6, 0)).normalized(), 41, 1.012), cap_faces(), R.iris_m, recalc=False), R.head)
    R.pupil_o = obj('pupil', make_mesh('pupil', eye_cap(R, Vector((1, -0.6, 0)).normalized(), 17, 1.022), cap_faces(), R.pupil, recalc=False), R.head)
    R.iris_o.location = R.eye_c; R.pupil_o.location = R.eye_c
    R.lids = {}
    R.lash = Tube('lash', n_along=14, n_around=8, cap=2, mat=R.dark, parent=R.head, sub=1)
    R.brow = Tube('brow', n_along=12, n_around=8, cap=3, mat=R.hair_m, parent=R.head, sub=1, lump_amp=0.0001, lump_freq=900, seed=4)
    R.lid_obj = None
    R.lid_lo = None
    # ear + gold hoop
    ear_c = np.array([-0.06, -0.70, -0.15]) * r
    def ear_sdf(p):
        q = p / r
        d = sd_ell(q, (0, 0, 0), (0.14, 0.065, 0.17))
        d = smin(d, sd_ell(q, (-0.02, 0, -0.12), (0.09, 0.06, 0.08)), 0.04)
        d = ssub(d, sd_ell(q, (0.02, -0.075, 0.02), (0.07, 0.045, 0.10)), 0.025)
        return d * r
    erm = sdf_mesh('ear', ear_sdf, (0, 0, 0), 0.4 * r, sub=4, mat=R.skin, amp=0.00006, freq=700, seed=6)
    R.ear = obj('ear', erm, R.head); R.ear.location = Vector(ear_c); R.ear.rotation_euler = (0, 0.1, 0)
    hoop = Tube('hoop', n_along=40, n_around=8, cap=0, mat=R.gold, parent=R.head, sub=1)
    hc = Vector((-0.08, -0.80, -0.50)) * r
    ring = [hc + Vector((math.cos(a) * 0.12 * r, 0, math.sin(a) * 0.12 * r)) for a in np.linspace(math.pi / 2, math.pi / 2 + 2 * math.pi, 41)]
    hoop.update(ring, [0.026 * r] * 41, [0.026 * r] * 41)

    # hair: a dark mass, then ~150 rolled clay coils and balls pressed on
    def hair_sdf(p):
        q = (p - np.array([-0.15, 0, 0.35]) * r) / (1.1 * r) + np.array([-0.15, 0, 0.35])
        d = sd_ell(q, (0.05, 0, 0.74), (0.56, 0.86, 0.55))
        d = smin(d, sd_ell(q, (-0.45, 0, 0.62), (0.62, 0.94, 0.62)), 0.15)
        d = smin(d, sd_ell(q, (-0.74, 0, 0.10), (0.44, 0.86, 0.52)), 0.15)
        d = smin(d, sd_ell(q, (-0.70, 0, -0.30), (0.30, 0.70, 0.22)), 0.12)
        d = smin(d, sd_ell(q, (0.36, 0, 0.56), (0.26, 0.8, 0.22)), 0.12)
        return d * r * 1.1
    hmm = sdf_mesh('hair_mass', hair_sdf, (-0.3 * r, 0, 0.45 * r), 1.8 * r, sub=5, mat=R.hair_m, amp=0.0002, freq=300, seed=7)
    R.hair_mass = obj('hair_mass', hmm, R.head)
    subsurf(R.hair_mass, 1)
    hco = get_co(hmm); hnr = vnormals(hmm)
    curl_meshes = make_curls(R.hair_m)
    R.curls = []
    picks = []
    tries = 0
    while len(picks) < 130 and tries < 20000:
        tries += 1
        i = rng.randrange(len(hco))
        p = hco[i] / r
        if p[0] > 0.50 and p[2] < 0.66:
            continue
        if p[2] < -0.42:
            continue
        if any(np.linalg.norm(hco[i] - hco[j]) < 0.23 * r for j in picks):
            continue
        picks.append(i)
    for n, i in enumerate(picks):
        p = Vector(hco[i]); nrm = Vector(hnr[i]).normalized()
        s = (0.19 + rng.random() * 0.11) * r
        kind = rng.choice((0, 0, 0, 1, 2))
        ob = obj('curl_%03d' % n, curl_meshes[kind], R.head)
        rot = nrm.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rng.random() * 6.283, 4, 'Z')
        ob.matrix_basis = Matrix.Translation(p + nrm * s * 0.42) @ rot @ Matrix.Scale(s, 4)
        ob.pass_index = n
        if kind != 1:
            subsurf(ob, 1)
        R.curls.append((ob, ob.matrix_basis.copy(), rng.random()))

    # face replacement pieces (made per frame)
    R.lip_up = Tube('lip_upper', n_along=10, n_around=10, cap=3, mat=R.lips, parent=R.head, sub=1)
    R.lip_lo = Tube('lip_lower', n_along=10, n_around=10, cap=3, mat=R.lips, parent=R.head, sub=1)
    R.mouth = Tube('mouth_line', n_along=14, n_around=8, cap=2, mat=R.dark, parent=R.head, sub=1)

    # --- body: snakes of clay on an armature ---
    R.neck = Tube('neck', 10, 18, 2, R.skin, lump_amp=0.0001, lump_freq=400, seed=11)
    R.torso = Tube('torso', 28, 28, 5, R.jacket, lump_amp=0.0004, lump_freq=140, seed=12)
    R.arm = Tube('arm', 26, 18, 4, R.jacket, lump_amp=0.00025, lump_freq=260, seed=13)
    R.cuff = Tube('cuff', 6, 18, 2, R.jacket_sh, lump_amp=0.0002, lump_freq=300, seed=14)
    R.arm_far = Tube('arm_far', 18, 14, 3, R.jacket_sh, lump_amp=0.0002, lump_freq=260, seed=15)
    R.thigh = Tube('thigh', 20, 20, 4, R.trous, lump_amp=0.0003, lump_freq=200, seed=16)
    R.shin = Tube('shin', 20, 18, 3, R.trous, lump_amp=0.0003, lump_freq=200, seed=17)
    R.leg_far = Tube('leg_far', 30, 18, 4, R.trous_sh, lump_amp=0.0003, lump_freq=200, seed=18)
    R.hem = Tube('hem', 30, 10, 0, R.trous, lump_amp=0.0002, lump_freq=300, seed=19)
    R.hem_far = Tube('hem_far', 30, 10, 0, R.trous_sh, lump_amp=0.0002, lump_freq=300, seed=20)
    R.scarf_wrap = Tube('scarf_wrap', 48, 16, 0, R.scarf, lump_amp=0.0004, lump_freq=260, seed=21)
    R.scarf_wrap2 = Tube('scarf_wrap2', 48, 14, 0, R.scarf, lump_amp=0.0004, lump_freq=260, seed=22)
    R.tail = Tube('scarf_tail', 40, 16, 3, R.scarf, lump_amp=0.00012, lump_freq=400, seed=23, cap_scale=0.4)
    R.fringe_m = clay('scarf_fringe', scale_col(lin(P_['scarf']), 1.3), rough=0.55, sss=0.02, prints=0.0, tool=0.3, mottle=0.06, boil=1.0)
    R.fringe = [Tube('fringe_%d' % i, 8, 8, 2, R.fringe_m, sub=1) for i in range(8)]
    # seam groove on the jacket (a line drawn with a modelling tool)

    # --- shoes: sculpted once (rigid) ---
    def shoe_sdf(p):
        q = p / S  # in px units, shoe-local: x forward, z up
        d = sd_ell(q, (24, 0, -1), (44, 14, 12))
        d = smin(d, sd_ell(q, (-4, 0, 3), (18, 14, 16)), 6)
        d = smin(d, sd_ell(q, (52, 0, -3), (18, 13, 9)), 6)
        return d * S

    def sole_sdf(p):
        q = p / S
        return sd_rbox(q, (22, 0, -11), (46, 15.5, 3.4), 3.0) * S

    R.shoe_mesh = sdf_mesh('shoe', shoe_sdf, (20 * S, 0, 0), 80 * S, sub=5, mat=R.shoe, amp=0.0001, freq=500, seed=24, dents=2, rng=rng)
    R.sole_mesh = sdf_mesh('sole', sole_sdf, (22 * S, 0, -11 * S), 70 * S, sub=5, mat=R.sole, amp=0.00006, freq=600, seed=25)
    for nm in ('near', 'far'):
        so = obj('shoe_' + nm, R.shoe_mesh); sl = obj('sole_' + nm, R.sole_mesh, so)
        subsurf(so, 1); subsurf(sl, 1)
        setattr(R, 'shoe_' + nm, so)
        # laces: three snakes of sole-white pressed across the instep, and a toe-cap seam
        for i in range(3):
            x = (14 + i * 8) * S
            t = Tube('lace_%s_%d' % (nm, i), 6, 6, 1, R.sole, parent=so, sub=1)
            t.update([Vector((x, -8 * S, 8.4 * S)), Vector((x + 1 * S, 0, 10.9 * S)), Vector((x + 2 * S, 8 * S, 8.4 * S))], [0.0006] * 3, [0.0005] * 3)
        t = Tube('toecap_%s' % nm, 10, 6, 1, R.sole, parent=so, sub=1)
        t.update([Vector((58 * S, -12.2 * S, -6 * S)), Vector((50 * S, -12.6 * S, 2 * S)), Vector((54 * S, 0, 6.6 * S)), Vector((50 * S, 12.6 * S, 2 * S))], [0.0004] * 4, [0.0004] * 4)
    # the far foot: relaxed, toe up and falling outward
    f = Vector((0.12, 0.55, 0.83)).normalized()
    s_ = Vector((1, 0, 0)) - Vector((1, 0, 0)).dot(f) * f; s_.normalize()
    z = -s_; y = z.cross(f)
    R.far_shoe_rot = Matrix((f, y, z)).transposed().to_euler()

    # --- the mug and the hand that holds it (a rigid replacement piece) ---
    R.mug_rig = bpy.data.objects.new('mug_rig', None); link(R.mug_rig)
    prof = [(0, -0.0078), (0.0052, -0.0078), (0.0058, -0.0075), (0.0061, -0.0068), (0.0068, 0.0076), (0.0068, 0.0082),
            (0.0064, 0.0086), (0.0059, 0.0083), (0.0057, 0.0050), (0, 0.0048)]
    mm = lathe('mug', prof, 48, R.mug_m)
    lump(mm, 0.00012, 400, 26)
    mo = obj('mug', mm, R.mug_rig); subsurf(mo, 1)
    hd = Tube('mug_handle', 16, 12, 3, R.mug_m, parent=R.mug_rig, lump_amp=0.0001, lump_freq=600, seed=27)
    hd.update([Vector((0.0060, 0, 0.0047)), Vector((0.0097, 0, 0.0045)), Vector((0.0114, 0, 0.0004)), Vector((0.0099, 0, -0.0036)),
               Vector((0.0058, 0, -0.0042))], [0.0016, 0.0017, 0.0017, 0.0017, 0.0016], [0.0013] * 5)
    tm = lathe('tea', [(0, 0.0058), (0.0058, 0.0058), (0.0058, 0.0052), (0, 0.0052)], 40, R.tea)
    obj('tea', tm, R.mug_rig)
    palm = sdf_mesh('palm', lambda p: smin(sd_ell(p, (0, 0, 0), (0.0052, 0.0033, 0.0046)), sd_ell(p, (-0.003, 0.0004, -0.001), (0.004, 0.003, 0.0038)), 0.002),
                    (0, 0, 0), 0.02, sub=4, mat=R.skin, amp=0.00008, freq=700, seed=28)
    po = obj('palm', palm, R.mug_rig); po.location = (-0.0066, -0.0040, -0.0040); po.rotation_euler = (0.2, 0.3, -0.5)
    subsurf(po, 1)
    for i, (z, a0, a1, rad) in enumerate(((-0.0050, 200, 262, 0.00155), (-0.0019, 196, 270, 0.0016), (0.0012, 200, 266, 0.00155), (0.0040, 206, 252, 0.0014))):
        rr = 0.0067 + 0.0012
        pts = [Vector((math.cos(math.radians(a)) * rr, math.sin(math.radians(a)) * rr, z + 0.0003 * math.sin(i + a))) for a in np.linspace(a0, a1, 6)]
        t = Tube('finger_%d' % i, 12, 10, 3, R.skin, parent=R.mug_rig, lump_amp=0.00005, lump_freq=900, seed=30 + i)
        t.update(pts, [rad] * 6, [rad * 0.92] * 6, up=(0, 0, 1))
    th = Tube('thumb', 10, 10, 3, R.skin, parent=R.mug_rig, lump_amp=0.00005, lump_freq=900, seed=35)
    th.update([Vector((-0.0072, -0.0046, -0.0010)), Vector((-0.0071, -0.0049, 0.0030)), Vector((-0.0058, -0.0047, 0.0062))], [0.0019, 0.0017, 0.0015], [0.0017, 0.0015, 0.0013])
    fh = sdf_mesh('hand_far', lambda p: sd_ell(p, (0, 0, 0), (0.0045, 0.003, 0.0042)), (0, 0, 0), 0.02, sub=3, mat=R.skin_shade)
    fo = obj('hand_far', fh, R.mug_rig); fo.location = (0.0030, 0.0068, -0.0015)
    R.steam = [Tube('steam_%d' % i, 30, 12, 3, R.cotton, sub=0) for i in range(3)]
    for t in R.steam:
        pass


def make_curls(mat):
    """three rolled-clay curl shapes at unit size: a coiled snake, a ball, a C-bend."""
    out = []
    pts = []
    for th in np.linspace(0, 3.4 * math.pi, 40):
        rr = 0.18 + 0.62 * th / (3.4 * math.pi)
        pts.append(Vector((math.cos(th) * rr, math.sin(th) * rr, 0.22 * (1 - th / (3.4 * math.pi)))))
    pts = pts[::-1]
    t = Tube('_curl_coil', 60, 8, 2, mat, sub=0)
    t.update(pts, [0.2] * 40, [0.2] * 40, up=(0, 0, 1))
    out.append(t.ob.data); t.ob.hide_render = True; t.ob.hide_viewport = True
    COLL.objects.unlink(t.ob)
    me = sdf_mesh('_curl_ball', lambda p: sd_ell(p, (0, 0, 0), (0.75, 0.75, 0.6)), (0, 0, 0), 2, sub=3, mat=mat, amp=0.05, freq=3, seed=2)
    out.append(me)
    pts = [Vector((math.cos(a) * 0.55, math.sin(a) * 0.55, 0.0)) for a in np.linspace(0, 4.0, 10)]
    t = Tube('_curl_c', 16, 8, 2, mat, sub=0)
    t.update(pts, [0.27] * 10, [0.27] * 10, up=(0, 0, 1))
    out.append(t.ob.data)
    COLL.objects.unlink(t.ob)
    return out


def cotton_mat():
    """cotton wool teased into wisps: a fibrous scattering volume."""
    m, nt = new_mat('cotton')
    o = N(nt, 'ShaderNodeOutputMaterial')
    vol = N(nt, 'ShaderNodeVolumePrincipled')
    tc = N(nt, 'ShaderNodeTexCoord')
    mp = N(nt, 'ShaderNodeMapping', inputs={'Scale': (900.0, 900.0, 260.0)})
    L_(nt, tc.outputs['Object'], mp.inputs['Vector'])
    n1 = N(nt, 'ShaderNodeTexNoise', inputs={'Scale': 1.0, 'Detail': 6.0, 'Roughness': 0.65, 'Distortion': 0.6})
    L_(nt, mp.outputs[0], n1.inputs['Vector'])
    mr = N(nt, 'ShaderNodeMapRange', inputs={1: 0.42, 2: 0.72, 3: 0.0, 4: 1.0}, clamp=True)
    L_(nt, n1.outputs['Fac'], mr.inputs[0])
    at = N(nt, 'ShaderNodeAttribute', attribute_name='dens', attribute_type='OBJECT')
    dens = math_node(nt, 'MULTIPLY', mr.outputs[0], at.outputs['Fac'])
    L_(nt, dens, vol.inputs['Density'])
    vol.inputs['Color'].default_value = rgba(lin('#fff6ee'))
    vol.inputs['Anisotropy'].default_value = 0.25
    L_(nt, vol.outputs[0], o.inputs['Volume'])
    return m


# ------------------------------------------------------------------ birds
def build_birds(R):
    bird_m = clay('bird', PAL['bird'], rough=0.45, sss=0.02, prints=0.6, tool=0.5, mottle=0.15, boil=1.0)
    beak_m = clay('beak', '#d8a030', rough=0.4, sss=0.05, prints=0.2)
    s = 22 * S  # bird scale unit (built at the largest bird size; others scaled)

    def body_sdf(p):
        q = p / s
        d = sd_ell(q, (0, 0, 0), (0.42, 0.17, 0.16))
        d = smin(d, sd_ell(q, (0.38, 0, 0.07), (0.14, 0.12, 0.12)), 0.08)
        d = smin(d, sd_ell(q, (-0.5, 0, 0.02), (0.2, 0.1, 0.035)), 0.06)
        return d * s
    body = sdf_mesh('bird_body', body_sdf, (0, 0, 0), 1.2 * s, sub=4, mat=bird_m, amp=0.00008, freq=900, seed=50)
    beak = sdf_mesh('bird_beak', lambda p: sd_ell(p / s, (0.55, 0, 0.06), (0.09, 0.03, 0.03)) * s, (0.55 * s, 0, 0.06 * s), 0.3 * s, sub=3, mat=beak_m)
    # replacement wings: up / mid / down (swapped frame by frame, like replacement mouths)
    wings = {}
    for key, ang, tipang in (('up', 0.75, 0.25), ('mid', 0.1, -0.1), ('down', -0.55, -0.35)):
        ms = []
        for side in (-1, 1):
            a = Vector((0.05, side * 0.08, 0.06)) * s
            e = a + Vector((-0.06, side * math.cos(ang) * 0.55, math.sin(ang) * 0.55)) * s
            tip = e + Vector((-0.2, side * math.cos(ang + tipang) * 0.55, math.sin(ang + tipang) * 0.55)) * s
            t = Tube('_wing_%s_%d' % (key, side), 12, 10, 2, bird_m, sub=0, cap_scale=0.5)
            t.update([a, e, tip], [0.17 * s, 0.16 * s, 0.05 * s], [0.03 * s, 0.025 * s, 0.018 * s], up=(0, 0, 1))
            ms.append(t.ob)
        # join the two wings into one mesh for swapping
        me = bpy.data.meshes.new('wings_' + key)
        bm = bmesh.new()
        for o in ms:
            bm.from_mesh(o.data)
            COLL.objects.unlink(o)
        bm.to_mesh(me); bm.free()
        me.materials.append(bird_m)
        wings[key] = me
    R.wings = wings
    R.birds = []
    wire_top = 0.36
    for i in range(3):
        root = bpy.data.objects.new('bird_%d' % i, None); link(root)
        b = obj('bird_body_%d' % i, body, root); subsurf(b, 1)
        obj('bird_beak_%d' % i, beak, root)
        w = obj('bird_wings_%d' % i, wings['mid'], root); subsurf(w, 1)
        wire = Tube('bird_wire_%d' % i, 4, 6, 0, R.wire_mat, sub=0)
        R.birds.append((root, w, wire))
    R.bird_wire_top = wire_top


def pose_birds(R, fd):
    dep = DEP['birds']
    shown = {i: b for i, b in enumerate(fd['birds'])}
    # map data birds to slots by order (data lists only the visible ones, in k order)
    data = fd['birds']
    for i, (root, w, wire) in enumerate(R.birds):
        if i < len(data):
            b = data[i]
            p = wp(b['x'], b['y'], dep)
            sc = b['s'] / 22.0 * 2.6
            root.location = p
            root.rotation_euler = (0.25, -0.08 + 0.1 * b['wing'], 0.62)
            root.scale = (sc, sc, sc)
            wv = b['wing']
            w.data = R.wings['up' if wv > 0.35 else ('down' if wv < -0.35 else 'mid')]
            for o in [root] + list(root.children):
                o.hide_render = False
            top = Vector((p.x - 0.01, p.y, R.bird_wire_top))
            wire.update([p + Vector((0, 0, 0.003 * sc)), top], [0.00011, 0.00011], [0.00011, 0.00011])
            wire.ob.hide_render = True     # rig wire painted out: no lines above the birds
        else:
            for o in [root] + list(root.children):
                o.hide_render = True
            if wire.ob is None:
                wire.update([Vector((0, 0, 0)), Vector((0, 0, 0.01))], [0.0001] * 2, [0.0001] * 2)
            wire.ob.hide_render = True


# ------------------------------------------------------------------ posing the puppet
def H(R, v):
    return Vector(v) * R_HEAD


def snap(R, p_local, out=0.0):
    """project a head-local point onto the sculpted head surface (+ offset along the normal)."""
    loc, nrm, idx, dist = R.head_bvh.find_nearest(Vector(p_local))
    if loc is None:
        return Vector(p_local)
    return loc + nrm * out


CAP_RINGS, CAP_SEGS = 7, 32


def cap_faces():
    f = [(0, 1 + j, 1 + (j + 1) % CAP_SEGS) for j in range(CAP_SEGS)]      # wound to face outward
    for i in range(CAP_RINGS - 1):
        for j in range(CAP_SEGS):
            a = 1 + i * CAP_SEGS + j; b = 1 + i * CAP_SEGS + (j + 1) % CAP_SEGS
            f.append((a, a + CAP_SEGS, b + CAP_SEGS, b))
    return f


def eye_cap(R, g, deg, lift):
    """verts of a spherical-cap patch (angular radius deg) centred on gaze g, lying on the eye bead (an ellipsoid)
    at `lift` x its surface, in eye-local coordinates."""
    ax = (R.eye_r * 1.05, R.eye_r * 0.9, R.eye_r)
    q = g.to_track_quat('Z', 'Y').to_matrix()
    out = []
    dirs = [Vector((0, 0, 1))]
    for i in range(1, CAP_RINGS + 1):
        ph = math.radians(deg) * i / CAP_RINGS
        for j in range(CAP_SEGS):
            a = 2 * math.pi * j / CAP_SEGS
            dirs.append(Vector((math.sin(ph) * math.cos(a), math.sin(ph) * math.sin(a), math.cos(ph))))
    for d in dirs:
        u = q @ d
        t = 1.0 / math.sqrt((u.x / ax[0]) ** 2 + (u.y / ax[1]) ** 2 + (u.z / ax[2]) ** 2)
        out.append(tuple(u * t * lift))
    return out


def set_cap(ob, verts):
    me = ob.data
    me.vertices.foreach_set('co', [c for v in verts for c in v])
    me.update()


def lid_mesh(R, theta, tilt):
    """replacement eyelid: a shell of skin clay covering the bead from the top down to polar angle theta."""
    er = R.eye_r * 1.10
    rings, segs = 10, 24
    verts, faces = [], []
    for i in range(rings + 1):
        ph = theta * i / rings
        for j in range(segs):
            a = 2 * math.pi * j / segs
            verts.append((er * math.sin(ph) * math.cos(a), er * math.sin(ph) * math.sin(a) * 0.86, er * math.cos(ph)))
    for i in range(rings):
        for j in range(segs):
            a = i * segs + j; b = i * segs + (j + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    me = make_mesh('lid', verts, faces, R.skin, recalc=False)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-9)
    bm.to_mesh(me); bm.free()
    set_rest(me)
    return me


def pose_puppet(R, fd, k, jitter=True):
    P = fd['pose']; t = fd['t']
    rng = random.Random(1000 + k)
    jit = (lambda a: (rng.random() - 0.5) * 2 * a) if jitter else (lambda a: 0.0)
    br = P['breath']
    wBlow, wLook = P['wBlow'], P['wLook']
    # head
    C = fd['head']['C']; rot = fd['head']['rot']
    R.head.location = pp(C[0], C[1]) + Vector((jit(0.0001), jit(0.0001), jit(0.0001)))
    R.head.rotation_euler = (jit(0.002), rot + jit(0.0025), jit(0.002))
    R.head.data.shape_keys.key_blocks['puff'].value = P['puff']
    # eye: pupil looks forward, up when she watches the birds
    # the head tilt does most of the look; the eye only rolls a little up and is cheated toward the camera,
    # clamped so the iris always stays on the camera-facing side of the bead (never a blank white ball)
    gaze = Vector((1.0, -0.85, 0.04 + 0.26 * wLook - 0.08 * wBlow)).normalized()
    gaze.z = min(gaze.z, 0.26); gaze.y = min(gaze.y, -0.45); gaze.normalize()
    set_cap(R.iris_o, eye_cap(R, gaze, 49, 1.012))
    set_cap(R.pupil_o, eye_cap(R, gaze, 20, 1.022))
    lid = max(P['lid'], 1.0 if P['blink'] > 0.35 else P['blink'])   # a replacement blink: shut lids for the held frames
    theta = math.radians(76 - 14 * wLook + (180 - 76) * lid)     # the lid lifts a little in the look
    # replacement lids are cut in steps (like a real replacement set): quantise to 8 sizes
    theta = round(theta / math.radians(14)) * math.radians(14)
    key = round(math.degrees(theta))
    if key not in R.lids:
        R.lids[key] = lid_mesh(R, theta, 0)
    if R.lid_obj is None:
        R.lid_obj = obj('lid', R.lids[key], R.head); subsurf(R.lid_obj, 1)
    R.lid_obj.data = R.lids[key]
    R.lid_obj.location = R.eye_c
    R.lid_obj.rotation_euler = (0.0, -0.18, 0.12)
    # lower lid (cheek pushes it up in the smile)
    th2 = math.radians(34 + 26 * max(P['smile'], 0) * (1 - lid))
    th2 = round(th2 / math.radians(10)) * math.radians(10)
    key2 = -round(math.degrees(th2))
    if key2 not in R.lids:
        R.lids[key2] = lid_mesh(R, th2, 0)
    if R.lid_lo is None:
        R.lid_lo = obj('lid_lower', R.lids[key2], R.head); subsurf(R.lid_lo, 1)
    R.lid_lo.data = R.lids[key2]
    R.lid_lo.location = R.eye_c
    R.lid_lo.rotation_euler = (math.pi, -0.18, -0.12)
    # lash along the lid edge (camera side), brow above
    er = R.eye_r * 1.12
    Mlid = Euler((0.0, -0.18, 0.12)).to_matrix()
    lp = []
    for a in np.linspace(-175, -15, 9):
        ar = math.radians(a)
        v = Vector((er * math.sin(theta) * math.cos(ar), er * math.sin(theta) * math.sin(ar) * 0.86, er * math.cos(theta)))
        lp.append(R.eye_c + Mlid @ v)
    lp.append(lp[-1] + Vector((0.035, -0.01, 0.025)) * R_HEAD)
    R.lash.update(lp, [0.016 * R_HEAD] * len(lp), [0.016 * R_HEAD] * len(lp))
    lift = 0.06 * wLook - 0.02 * wBlow
    bp = [snap(R, H(R, (x, -0.52, z + lift)), 0.012 * R_HEAD) for x, z in ((0.40, 0.28), (0.52, 0.335), (0.64, 0.33), (0.74, 0.28))]
    R.brow.update(bp, [0.03 * R_HEAD, 0.04 * R_HEAD, 0.038 * R_HEAD, 0.026 * R_HEAD], [0.022 * R_HEAD] * 4)
    # mouth: replacement lips, quantised like a set of sculpted mouths
    purse = round(P['purse'] * 3) / 3
    smile = round(P['smile'] * 5) / 5
    fx = 0.05 * purse - 0.025
    corner = (0.74 + 0.05 * purse - 0.03 * max(smile, 0), -0.40 + 0.16 * purse, -0.45 + 0.11 * smile)
    up = [snap(R, H(R, (0.92 + fx, -0.02, -0.355)), 0.03 * R_HEAD), snap(R, H(R, (0.86 + fx * 0.8, -0.2 + 0.08 * purse, -0.37)), 0.025 * R_HEAD),
          snap(R, H(R, corner), 0.012 * R_HEAD)]
    lo = [snap(R, H(R, (0.88 + fx, -0.02, -0.49 + 0.03 * purse)), 0.03 * R_HEAD), snap(R, H(R, (0.83 + fx * 0.8, -0.18 + 0.08 * purse, -0.475)), 0.022 * R_HEAD),
          snap(R, H(R, (corner[0] + 0.02, corner[1] + 0.02, corner[2] - 0.02)), 0.01 * R_HEAD)]
    lr = 0.048 + 0.022 * purse
    R.lip_up.update(up, [lr * R_HEAD, lr * 0.8 * R_HEAD, 0.025 * R_HEAD], [lr * 0.9 * R_HEAD, lr * 0.7 * R_HEAD, 0.02 * R_HEAD])
    R.lip_lo.update(lo, [lr * 1.05 * R_HEAD, lr * 0.8 * R_HEAD, 0.025 * R_HEAD], [lr * 0.95 * R_HEAD, lr * 0.7 * R_HEAD, 0.02 * R_HEAD])
    mpts = [snap(R, H(R, (0.93 + fx, -0.03, -0.425)), 0.02 * R_HEAD), snap(R, H(R, (0.85 + fx * 0.8, -0.22 + 0.08 * purse, -0.43)), 0.015 * R_HEAD),
            snap(R, H(R, corner), 0.012 * R_HEAD),
            snap(R, H(R, (corner[0] - 0.04 - 0.03 * smile, corner[1] - 0.05, corner[2] + 0.09 * smile + 0.01)), 0.006 * R_HEAD)]
    R.mouth.update(mpts, [0.014 * R_HEAD, 0.016 * R_HEAD, 0.016 * R_HEAD, 0.011 * R_HEAD], [0.012 * R_HEAD] * 4)
    # hair curls tremble in the breeze and are re-pressed a hair's breadth each frame
    for n, (ob, M0, ph) in enumerate(R.curls):
        wob = math.sin(t * 5.1 + ph * 9) * 0.012 * R_HEAD
        d = Vector((wob + jit(0.00012), jit(0.00012), jit(0.00012) + 0.3 * wob))
        ob.matrix_basis = Matrix.Translation(d) @ M0

    # body (pixel joints from the shared scene)
    sx, sy = 562.0, 540.0 - br
    neck = (572.0, 520.0 - br)
    R.neck.update([pp(neck[0] - 4, neck[1] + 34), pp(neck[0] - 2, neck[1] + 4), pp(C[0] - 8, C[1] + 55 * 0.5)],
                  [24 * S, 20 * S, 17 * S], [21 * S, 18 * S, 16 * S])
    R.torso.update([pp(528, 782), pp(556, 692), pp(566, 612 - br * 0.5), pp(566, 556 - br), pp(567, 532 - br)],
                   [50 * S, 56 * S, 48 * S, 32 * S, 20 * S], [0.0175, 0.0185, 0.0190, 0.0170, 0.0080])
    hand = P['hand']; elbow = P['elbow']
    mug_dep = -0.017 + 0.010 * wBlow
    hand_dep = mug_dep - 0.004
    wrist = (hand[0] + (elbow[0] - hand[0]) * 0.2, hand[1] + (elbow[1] - hand[1]) * 0.2)
    R.arm.update([pp(sx - 2, sy + 12, -0.012), pp((sx + elbow[0]) / 2 - 6, (sy + elbow[1]) / 2 + 6, -0.0175), pp(elbow[0], elbow[1], -0.021),
                  pp(wrist[0], wrist[1], hand_dep - 0.001), pp(hand[0] - 2, hand[1] + 1, hand_dep)],
                 [23 * S, 22 * S, 20 * S, 16.5 * S, 15 * S], [22 * S, 21 * S, 19 * S, 15.5 * S, 14 * S])
    cuf0 = (wrist[0] + (elbow[0] - wrist[0]) * 0.22, wrist[1] + (elbow[1] - wrist[1]) * 0.22)
    R.cuff.update([pp(cuf0[0], cuf0[1], hand_dep - 0.0015), pp(wrist[0], wrist[1], hand_dep - 0.001)], [19 * S, 18.5 * S], [18 * S, 17.5 * S])
    handF = (hand[0] + 20, hand[1] - 6); elbowF = (elbow[0] + 22, elbow[1] - 8)
    R.arm_far.update([pp(576, 552 - br, 0.012), pp(elbowF[0], elbowF[1], 0.016), pp(handF[0], handF[1], 0.006)], [20 * S, 17 * S, 14 * S], [19 * S, 16 * S, 13 * S])
    # legs: knee up (near) and the far leg lying along the coping
    knee = (662, 606)
    R.thigh.update([pp(512, 782, -0.009), pp(600, 700, -0.010), pp(knee[0], knee[1], -0.011)], [39 * S, 33 * S, 28 * S], [0.0115, 0.0102, 0.0088])
    R.shin.update([pp(knee[0], knee[1], -0.011), pp(690, 700, -0.011), pp(704, 786, -0.011)], [28 * S, 23 * S, 21 * S], [0.0086, 0.0073, 0.0068])
    R.leg_far.update([pp(534, 778, 0.010), pp(620, 782, 0.010), pp(736, 786, 0.010), pp(840, 790, 0.010), pp(918, 792, 0.010)],
                     [34 * S, 30 * S, 25 * S, 21 * S, 18 * S], [0.0105, 0.0094, 0.0080, 0.0068, 0.0060])
    ring = lambda c, rx, ry, dep, ax: [c + Vector((math.cos(a) * rx * ax[0], math.sin(a) * ry + dep, math.cos(a) * rx * ax[1]))
                                       for a in np.linspace(0, 2 * math.pi, 31)]
    R.hem.update(ring(pp(703, 782), 23 * S, 0.0074, -0.011, (1.0, -0.12)), [0.0016] * 31, [0.0013] * 31, up=(0, 0, 1))
    R.hem_far.update(ring(pp(912, 791), 0.0064, 0.0066, 0.010, (0.08, 1.0)), [0.0014] * 31, [0.0012] * 31, up=(1, 0, 0))
    # shoes (rigid): near flat on the coping, far upright
    R.shoe_near.location = pp(706, 795, -0.011); R.shoe_near.rotation_euler = (0, 0, -0.22)
    R.shoe_far.location = pp(930, 786, 0.012); R.shoe_far.rotation_euler = R.far_shoe_rot
    # scarf: two wraps round the neck, the tail streaming in the breeze, a pressed fringe
    nc = pp(neck[0] + 2, neck[1] + 10)
    def wrap(cz, rx, ry, tilt, ph):
        pts = []
        for a in np.linspace(0, 2 * math.pi, 41):
            pts.append(nc + Vector((math.cos(a + ph) * rx, math.sin(a + ph) * ry, cz - tilt * math.cos(a + ph) + 0.0006 * math.sin(3 * a))))
        return pts
    w1 = wrap(0.0088, 0.0080, 0.0078, 0.0018, 0.3)
    R.scarf_wrap.update(w1, [0.0024] * 41, [0.0056] * 41, up=(0, 0, 1))
    w2 = wrap(0.0018, 0.0097, 0.0094, 0.0028, 1.1)
    R.scarf_wrap2.update(w2, [0.0026] * 41, [0.0058] * 41, up=(0, 0, 1))
    # tail: a flattened knitted strip hanging down and back from the knot (it drops ~150 px over its
    # length), swaying with the wind wave and lifting only a little while she blows
    tp = []
    n = 12
    tlift = 1.0 - 0.15 * wBlow
    for i in range(n):
        u = i / (n - 1)
        wave = math.sin(t * 6.2 - u * 5.5) * 10 * u + math.sin(t * 11.3 - u * 9) * 3.5 * u
        x = 550 - u * 112 + u * u * 8 + wave * 0.8
        y = 522 - br + (u * 122 + u * u * 30) * tlift + wave * 0.35
        tp.append(pp(x, y, 0.0015 * (1 - u) + 0.002 * u * math.sin(t * 6.2 - u * 5.5 + 1.0)))
    R.tail.update(tp, [12 * S, 11.6 * S, 11 * S, 10.5 * S, 10 * S], [0.0008, 0.00075, 0.0007, 0.00068, 0.00065])
    # fringe: eight separate rolled-clay threads, a little apart, hanging straight down with the tail, ragged lengths
    d = (tp[-1] - tp[-2]).normalized()
    gd = (d + Vector((0, 0, -0.6))).normalized()      # threads hang a little more than the strip
    side = Vector((-gd.z, 0, gd.x))
    nf = len(R.fringe)
    lens = (17, 23, 15, 25, 19, 14, 22, 18)
    for i in range(nf):
        o = (i - (nf - 1) / 2) / ((nf - 1) / 2)
        a = tp[-1] + side * o * 9.5 * S - d * 0.0005 + Vector((0, 0.0008 * (1 if i % 2 else -1), 0))
        ln = lens[i % len(lens)] * S
        ang = 0.04 * math.sin(i * 2.3 + 0.7) + 0.02 * o
        di = (gd * math.cos(ang) + side * math.sin(ang)).normalized()
        wv = math.sin(t * 9.0 - i * 1.1) * 1.2 * S
        b = a + di * ln + side * wv
        mf = a + di * ln * 0.5 + side * (wv * 0.4 + 0.25 * S * math.sin(i * 1.7))
        R.fringe[i].update([a, mf, b], [0.00032, 0.00029, 0.00025], [0.00030, 0.00027, 0.00023])
    # mug, hand, tea
    mc = fd['mug']['c']
    R.mug_rig.location = pp(mc[0], mc[1], mug_dep) + Vector((jit(0.00006), jit(0.00006), jit(0.00006)))
    R.mug_rig.rotation_euler = (0, fd['mug']['tilt'], 0)
    # steam: cotton wool teased on a wire, re-teased every frame
    for i, (s, tb) in enumerate(zip(fd['steam'], R.steam)):
        pts = [pp(x, y, mug_dep + 0.0006 * math.sin(j * 0.7 + i)) for j, (x, y) in enumerate(s['pts'])]
        n = len(pts)
        w = s['width'] * S * 0.62
        rx = [w * (0.55 + 0.6 * math.sin(math.pi * min(1, j / (n - 1) * 1.15)) ** 0.7) for j in range(n)]
        tb.update(pts, rx, [r_ * 0.9 for r_ in rx])
        tb.ob['dens'] = 1900.0 * s['alpha'] / 0.55


# ------------------------------------------------------------------ lights, camera
def build_lights(R):
    def area(name, loc, target, energy, color, size, shape='DISK', spread=None):
        ld = bpy.data.lights.new(name, 'AREA')
        ld.energy = energy; ld.color = color; ld.shape = shape; ld.size = size
        if spread:
            ld.spread = spread
        ob = bpy.data.objects.new(name, ld); link(ob)
        ob.location = loc
        d = Vector(target) - Vector(loc)
        ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        return ob
    head = pp(590, 440)
    # warm key from the horizon side: screen right, low, a little in front
    R.key = area('key', (0.42, -0.30, 0.02), head + Vector((0, 0, -0.02)), 6.0, (1.0, 0.62, 0.38), 0.22)
    # soft warm rim behind her profile
    R.rim = area('rim', (0.10, 0.40, 0.16), head, 2.2, (1.0, 0.72, 0.55), 0.10)
    # cool fill from camera left (about a tenth of the key)
    R.fill = area('fill', (-0.70, -0.80, 0.06), head, 2.6, (0.55, 0.62, 1.0), 0.9)
    # set wash for the skyline flats: dusk-blue from the front-top, warm graze from the right
    R.wash = area('wash', (0.0, -0.4, 0.9), (0, 0.55, 0.0), 22.0, (0.62, 0.58, 1.0), 1.2, shape='RECTANGLE')
    R.graze = area('graze', (1.2, 0.45, -0.05), (0, 0.55, 0.0), 30.0, (1.0, 0.55, 0.35), 0.3)
    # the set lights only see the skyline (light linking), the puppet keeps her own key/fill/rim
    recv = bpy.data.collections.new('skyline_receivers')
    for o in R.city_objs:
        recv.objects.link(o)
    for o in (R.wash, R.graze):
        o.light_linking.receiver_collection = recv
    # world: deep dusk ambient
    w = bpy.data.worlds.new('world'); bpy.context.scene.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    if bg is None:
        bg = w.node_tree.nodes.new('ShaderNodeBackground')
        out = w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
        w.node_tree.links.new(bg.outputs[0], out.inputs['Surface'])
    bg.inputs['Color'].default_value = (0.010, 0.008, 0.020, 1)
    bg.inputs['Strength'].default_value = 1.0
    R.key_e = R.key.data.energy


def build_camera(R):
    cd = bpy.data.cameras.new('cam')
    cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36.0
    cd.clip_start = 0.02; cd.clip_end = 5.0
    cd.dof.use_dof = True
    cd.dof.aperture_blades = 7
    cam = bpy.data.objects.new('cam', cd); link(cam)
    bpy.context.scene.camera = cam
    R.cam = cam


def set_camera(R, mode):
    cd = R.cam.data
    if mode == 'cu':
        cu = DATA['cams']['cu']
        lens = 100.0
        dist = (1920 / cu['zoom']) * S * lens / 36.0
        R.cam.location = ((cu['cx'] - 960) * S, -dist, (540 - cu['cy'] + LIFT) * S)
        cd.lens = lens
        cd.dof.aperture_fstop = 5.6
        eye_w = R.head.matrix_world @ R.eye_c
        cd.dof.focus_distance = eye_w.y - R.cam.location.y
    else:
        cd.lens = 36.0 * D / 0.6
        R.cam.location = (0, -D, 0)
        cd.dof.aperture_fstop = 4.5
        cd.dof.focus_distance = D - 0.012
    R.cam.rotation_euler = (math.pi / 2, 0, 0)


def setup_render(res, samples):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    sc.cycles.denoising_prefilter = 'ACCURATE'
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 2
    sc.cycles.transmission_bounces = 2; sc.cycles.volume_bounces = 1; sc.cycles.transparent_max_bounces = 4
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 4.0
    sc.cycles.volume_step_rate = 1.0
    sc.cycles.seed = 7
    sc.cycles.use_animated_seed = False
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.use_persistent_data = True
    sc.render.use_motion_blur = False  # stop motion: every frame is a sharp still photograph
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '16'
    sc.render.image_settings.color_mode = 'RGB'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Punchy'
    sc.view_settings.exposure = 0.0
    sc.render.fps = 24


# ------------------------------------------------------------------ assembly
def build():
    global COLL, CLAY_GROUP
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    COLL = bpy.context.scene.collection
    CLAY_GROUP = clay_detail_group()

    class R_:
        pass
    R = R_()
    R.wire_mat = simple('wire', '#2a2430', rough=0.35, metallic=0.6)
    R.thread_mat = simple('thread', '#1e1a24', rough=0.7)
    R.wood_mat = clay('wood', '#8a6a4a', rough=0.75, sss=0.0, prints=0.0, tool=2.0, lumps=0.3, mottle=0.12)
    R.mid_edge_mat = clay('mid_edge', '#5a4670', rough=0.6, sss=0.02, prints=0.6, tool=0.8)
    R.tower_mat = clay('tower', '#4a3660', rough=0.65, sss=0.02, prints=0.8, tool=1.6, mottle=0.12)
    R.tower_roof_mat = card('tower_roof', '#3a2a4c', stroke=0.08)
    build_backdrop()
    # the first star: a pinhole in the backdrop with a bulb behind
    st = DATA['held'][0]['star']
    sm = sdf_mesh('star', lambda p: sd_ell(p, (0, 0, 0), (0.0012, 0.0006, 0.0012)), (0, 0, 0), 0.01, sub=2,
                  mat=simple('star', '#fff6d8', emit='#fff6d8', emit_str=12.0))
    R.star = obj('star', sm); R.star.location = wp(st['x'], st['y'], DEP['back'] - 0.002)
    build_city(R)
    build_roof(R)
    build_ledge(R)
    build_plant(R)
    build_puppet(R)
    build_birds(R)
    build_lights(R)
    build_camera(R)
    R.build_time = time.time() - t0
    return R


def apply_frame(R, fd, k, mode='wide'):
    BOIL.outputs[0].default_value = 0.37 * k        # the clay surface re-settles a touch each held frame
    lr = random.Random(5000 + k)
    R.key.data.energy = R.key_e * (1 + (lr.random() - 0.5) * 0.008)   # +-0.4%: hand-set lamps, never a flicker
    on = R.windows.attributes['on']
    vals = [(1.0 if w['lit'] else 0.0) for w in DATA['city']['wins']]
    for i, w in enumerate(DATA['city']['wins']):
        if w['hero']:
            vals[i] = fd['winsOn'][i]
    on.data.foreach_set('value', vals)
    R.windows.update()
    R.star.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 12.0 * fd['star']['a']
    pose_puppet(R, fd, k)
    pose_laundry(R, fd)
    pose_plant(R, fd)
    pose_birds(R, fd)
    bpy.context.view_layer.update()
    set_camera(R, mode)


def render_to(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--frames', nargs=2, type=int)
    ap.add_argument('--still', choices=['wide', 'cu'])
    ap.add_argument('--out', default=os.path.join(HERE, '../../out/clay'))
    ap.add_argument('--res', nargs=2, type=int, default=[1920, 1080])
    ap.add_argument('--samples', type=int, default=48)
    ap.add_argument('--blend')
    ap.add_argument('--name')
    ap.add_argument('--t', type=float, help='debug: render the held frame nearest this time')
    ap.add_argument('--border', nargs=4, type=float, help='x0 y0 x1 y1 as fractions (y from the top)')
    a = ap.parse_args()
    R = build()
    setup_render(a.res, a.samples)
    print('build %.1fs' % R.build_time, flush=True)
    os.makedirs(a.out, exist_ok=True)
    if a.border:
        sc = bpy.context.scene
        sc.render.use_border = True; sc.render.use_crop_to_border = True
        x0, y0, x1, y1 = a.border
        sc.render.border_min_x, sc.render.border_max_x = x0, x1
        sc.render.border_min_y, sc.render.border_max_y = 1 - y1, 1 - y0
    if a.blend:
        apply_frame(R, DATA['held'][35], 35)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.blend))
    if a.still:
        if a.still == 'cu':
            apply_frame(R, DATA['cu'], 35, 'cu')
        else:
            k = 35 if a.t is None else int(round(a.t * 12))
            apply_frame(R, DATA['held'][k], k, 'wide')
        t1 = time.time()
        render_to(os.path.join(a.out, a.name or ('still_%s.png' % a.still)))
        print('render %s %.1fs' % (a.still, time.time() - t1), flush=True)
    if a.frames:
        for k in range(a.frames[0], a.frames[1] + 1):
            path = os.path.join(a.out, 'f%03d.png' % k)
            if os.path.exists(path):
                continue
            apply_frame(R, DATA['held'][k], k)
            t1 = time.time()
            render_to(path)
            print('frame %d %.1fs' % (k, time.time() - t1), flush=True)


if __name__ == '__main__':
    main()
