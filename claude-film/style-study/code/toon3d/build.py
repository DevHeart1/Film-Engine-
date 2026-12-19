"""build.py: "First Lights" as cel-shaded 3D (anime 3D), built from nothing in Blender 5.3.

    venv-bpy/bin/python build.py -- --frames held|wide:2.9|cu|t1,t2,...  [--samples N] [--blend]

Pipeline: dump_scene.js (shared 2D layout -> scene.json) -> paint.py (painted BG cards) -> this script
(3D set + character, toon shading, ink hulls, AOV passes; renders raw passes per held frame) -> post.py
(bloom, outer silhouette ink, windows/star on ones, camera push-in on ones, grade) -> ffmpeg.

World: metres, Z up, camera looks along +Y. The shared layout's pixel coords (ref px) map onto the
plane Y=0 at K px per metre; anything at depth Y is scaled by s(Y) = (D+Y)/D so it projects where
the layout put it. Characters are rebuilt per held frame from the pose (on twos); nothing random.
"""
import bpy, bmesh, json, math, os, sys, time
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
from mathutils import geometry as mgeo

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'out', 'toon3d')
BUILD = os.path.join(OUT, 'build')
TEX = os.path.join(BUILD, 'tex')

# ------------------------------------------------------------------ framing
K = 480.0                       # ref px per metre on the plane Y = 0
RW, RH = 2048, 1152             # wide render (overscan 2048/1920 for the push-in done on ones in post)
FOCAL = 70.0                    # long lens: flat, drawn-looking perspective
D = (RW / K) * FOCAL / 36.0     # camera distance to Y = 0
ZC = (778 - 540) / K            # camera height (ledge top is Z = 0)


def s_at(y): return (D + y) / D


def P(px, py, y=0.0, z_off=0.0):
    """ref px -> world point at depth y"""
    s = s_at(y)
    return Vector(((px - 960) / K * s, y, ZC + (540 - py) / K * s + z_off))


def m_px(v): return v / K       # px length -> metres at Y = 0


def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def lerp(a, b, t): return a + (b - a) * t


def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))


def smoothstep(a, b, x):
    t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t)


def ease_io(t): return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def catmull(ctrl, per=8, closed=False):
    out = []; n = len(ctrl)
    Pn = (lambda i: ctrl[i % n]) if closed else (lambda i: ctrl[max(0, min(n - 1, i))])
    segs = n if closed else n - 1
    for i in range(segs):
        p0, p1, p2, p3 = Pn(i - 1), Pn(i), Pn(i + 1), Pn(i + 2)
        for k in range(per):
            t = k / per; t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(len(p1))))
    if not closed: out.append(tuple(ctrl[-1]))
    return out


# ------------------------------------------------------------------ scene / data
def new_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RW, RH, 100
    sc.render.fps = 24
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.dither_intensity = 0.0
    sc.render.film_transparent = False
    sc.eevee.taa_render_samples = 8
    sc.eevee.use_raytracing = False
    sc.eevee.use_shadows = True
    sc.eevee.shadow_resolution_scale = 1.0
    w = bpy.data.worlds.new('void'); sc.world = w
    try:
        w.use_nodes = True
        bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (0, 0, 0, 1); bg.inputs[1].default_value = 0
    except Exception:
        w.color = (0, 0, 0)
    return sc


def link(ob, coll=None):
    (coll or bpy.context.scene.collection).objects.link(ob); return ob


def mesh_obj(name, verts, faces, mats=(), smooth=True, parent=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate(); me.update()
    if smooth: me.shade_smooth()
    ob = bpy.data.objects.new(name, me); link(ob)
    for m in mats: me.materials.append(m)
    if parent: ob.parent = parent
    return ob


def set_mesh(ob, verts, faces=None, smooth=True):
    me = ob.data
    if faces is None and len(me.vertices) == len(verts):
        flat = [c for v in verts for c in v]
        me.vertices.foreach_set('co', flat); me.update()
    else:
        mats = list(me.materials)
        me.clear_geometry(); me.from_pydata([tuple(v) for v in verts], [], faces); me.validate(); me.update()
        if smooth: me.shade_smooth()
        if len(me.materials) == 0:
            for m in mats: me.materials.append(m)


def hull(ob, thickness, line_mat_index=1, vgroup=None):
    m = ob.modifiers.new('ink', 'SOLIDIFY')
    m.thickness = thickness; m.offset = 1.0; m.use_flip_normals = True; m.use_rim = False
    m.material_offset = line_mat_index; m.use_even_offset = False
    if vgroup: m.vertex_group = vgroup
    return m


# ------------------------------------------------------------------ materials
class NB:
    """tiny node-building helper"""

    def __init__(self, mat):
        try: mat.use_nodes = True
        except Exception: pass
        self.nt = mat.node_tree; self.nt.nodes.clear(); self.x = 0

    def n(self, typ, **kw):
        nd = self.nt.nodes.new(typ)
        for k, v in kw.items():
            if k.startswith('i_'):
                nd.inputs[int(k[2:]) if k[2:].isdigit() else k[2:].replace('__', ' ')].default_value = v
            else: setattr(nd, k, v)
        return nd

    def l(self, a, b):
        self.nt.links.new(a, b)

    def math(self, op, a=None, b=None, clampit=False):
        nd = self.n('ShaderNodeMath', operation=op, use_clamp=clampit)
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): nd.inputs[i].default_value = v
            else: self.l(v, nd.inputs[i])
        return nd.outputs[0]

    def vmath(self, op, a, b=None):
        nd = self.n('ShaderNodeVectorMath', operation=op)
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (tuple, list, Vector)): nd.inputs[i].default_value = tuple(v)[:3]
            else: self.l(v, nd.inputs[i])
        return nd.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else nd.outputs['Vector']

    def mix(self, fac, a, b):
        nd = self.n('ShaderNodeMix', data_type='RGBA', blend_type='MIX')
        for sock, v in ((nd.inputs[0], fac), (nd.inputs[6], a), (nd.inputs[7], b)):
            if isinstance(v, (int, float)): sock.default_value = v
            elif isinstance(v, tuple): sock.default_value = v
            else: self.l(v, sock)
        return nd.outputs[2]

    def aov(self, name, value=None, color=None):
        nd = self.n('ShaderNodeOutputAOV'); nd.aov_name = name
        if value is not None:
            if isinstance(value, (int, float)): nd.inputs['Value'].default_value = value
            else: self.l(value, nd.inputs['Value'])
        if color is not None:
            if isinstance(color, tuple): nd.inputs['Color'].default_value = color
            else: self.l(color, nd.inputs['Color'])

    def out(self, shader):
        o = self.n('ShaderNodeOutputMaterial', target='ALL'); self.l(shader, o.inputs['Surface'])


L_KEY = Vector((0.55, -0.50, 0.67)).normalized()      # key: warm afterglow from front-right, above
L_RIM = Vector((0.62, 0.58, 0.52)).normalized()       # rim: the horizon behind her, to the right
V_CAM = Vector((0.0, -1.0, 0.0))
H_SPEC = (L_KEY + V_CAM).normalized()
RIM_COL = '#ffc08a'
SUN_E = 3.0
MATS = {}


def toon_mat(name, lit, shade, line=None, rim=RIM_COL, rim_amt=0.9, thresh=0.12, rim_facing=0.45, sil=1.0,
             spec=None, tex=None, tex_shade=None, deep=None, glow_rim=0.18, vis=True):
    """cel material: Shader-to-RGB of the key light -> hard 2-tone (tinted shadow), crisp rim from the
    horizon side (facing x direction), optional hair-sheen band. Emission only: the picture is 'painted'."""
    m = bpy.data.materials.new(name); b = NB(m)
    dif = b.n('ShaderNodeBsdfDiffuse', i_0=(1, 1, 1, 1))
    s2r = b.n('ShaderNodeShaderToRGB'); b.l(dif.outputs[0], s2r.inputs[0])
    bw = b.n('ShaderNodeRGBToBW'); b.l(s2r.outputs[0], bw.inputs[0])
    g0 = b.n('ShaderNodeNewGeometry')
    ndl0 = b.vmath('DOT_PRODUCT', g0.outputs['Normal'], tuple(L_KEY))
    # terminator from the (edited) normal; cast shadows from the shadow map, judged as visibility
    # (Shader-to-RGB / expected unshadowed value) so grazing-angle acne never reaches the picture
    term = b.math('GREATER_THAN', ndl0, thresh)
    if vis:
        vis_n = b.math('GREATER_THAN', b.math('SUBTRACT', bw.outputs[0], b.math('MULTIPLY', ndl0, 0.45 * SUN_E / math.pi)), 0.0)
        lit_t = b.math('MULTIPLY', term, vis_n)
    else:
        lit_t = term
    if tex:
        img = b.n('ShaderNodeTexImage'); img.image = tex; img.interpolation = 'Linear'
        uv = b.n('ShaderNodeTexCoord'); b.l(uv.outputs['UV'], img.inputs[0])
        litc = b.mix(1.0, (0, 0, 0, 1), img.outputs[0])
        shc = b.n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); shc.inputs[0].default_value = 1.0
        b.l(img.outputs[0], shc.inputs[6]); shc.inputs[7].default_value = srgb(tex_shade or '#8a78b8')
        base = b.mix(lit_t, shc.outputs[2], litc)
    else:
        base = b.mix(lit_t, srgb(shade), srgb(lit))
        if deep:  # third tone: core shadow where the key is far below the terminator (N.L < -0.45)
            geo0 = b.n('ShaderNodeNewGeometry')
            ndl = b.vmath('DOT_PRODUCT', geo0.outputs['Normal'], tuple(L_KEY))
            dk = b.math('LESS_THAN', ndl, -0.42)
            base = b.mix(dk, base, srgb(deep))
    geo = b.n('ShaderNodeNewGeometry')
    ndv = b.math('ABSOLUTE', b.vmath('DOT_PRODUCT', geo.outputs['Normal'], geo.outputs['Incoming']))
    facing = b.math('SUBTRACT', 1.0, ndv)
    rimdir = b.vmath('DOT_PRODUCT', geo.outputs['Normal'], tuple(L_RIM))
    rim_m = b.math('MULTIPLY', b.math('GREATER_THAN', facing, rim_facing), b.math('GREATER_THAN', rimdir, 0.12))
    col = base
    if rim:
        rim_c = b.mix(0.35, srgb(rim), srgb(lit))
        col = b.mix(b.math('MULTIPLY', rim_m, rim_amt), col, rim_c)
    if spec:  # hair sheen: a band round the crown (object space) where the surface faces the half vector
        sc_, band_axis, lo, hi, hth = spec
        tc = b.n('ShaderNodeTexCoord')
        pn = b.vmath('NORMALIZE', tc.outputs['Object'])
        d = b.vmath('DOT_PRODUCT', pn, tuple(Vector(band_axis).normalized()))
        inband = b.math('MULTIPLY', b.math('GREATER_THAN', d, lo), b.math('LESS_THAN', d, hi))
        ndh = b.vmath('DOT_PRODUCT', geo.outputs['Normal'], tuple(H_SPEC))
        sp = b.math('MULTIPLY', inband, b.math('GREATER_THAN', ndh, hth))
        col = b.mix(sp, col, srgb(sc_))
    em = b.n('ShaderNodeEmission'); b.l(col, em.inputs['Color'])
    b.out(em.outputs[0])
    b.aov('sil', value=sil)
    if rim and glow_rim:
        g = b.n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); g.inputs[0].default_value = 1.0
        b.l(b.mix(b.math('MULTIPLY', rim_m, glow_rim), (0, 0, 0, 1), srgb(rim)), g.inputs[6]); g.inputs[7].default_value = (1, 1, 1, 1)
        b.aov('glow', color=g.outputs[2])
    m.use_backface_culling = False
    MATS[name] = m
    if line:
        ink_mat(name + '_ink', line, sil)
    return m


def ink_mat(name, colour, sil=1.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); b = NB(m)
    em = b.n('ShaderNodeEmission', i_0=srgb(colour)); b.out(em.outputs[0])
    b.aov('sil', value=sil)
    m.use_backface_culling = True
    try: m.use_backface_culling_shadow = True
    except Exception: pass
    MATS[name] = m
    return m


def flat_mat(name, colour, sil=0.0, glow=None):
    m = bpy.data.materials.new(name); b = NB(m)
    em = b.n('ShaderNodeEmission', i_0=srgb(colour)); b.out(em.outputs[0])
    b.aov('sil', value=sil)
    if glow: b.aov('glow', color=srgb(glow))
    MATS[name] = m
    return m


def card_mat(name, img_name, glow_name=None, aov=None, soft=False):
    m = bpy.data.materials.new(name); b = NB(m)
    tex = b.n('ShaderNodeTexImage'); tex.image = load_img(img_name, soft); tex.interpolation = 'Linear'; tex.extension = 'EXTEND'
    uv = b.n('ShaderNodeTexCoord'); b.l(uv.outputs['UV'], tex.inputs[0])
    em = b.n('ShaderNodeEmission'); b.l(tex.outputs[0], em.inputs[0]); b.out(em.outputs[0])
    b.aov('sil', value=0.0)
    if glow_name:
        g = b.n('ShaderNodeTexImage'); g.image = load_img(glow_name); g.interpolation = 'Linear'; g.extension = 'EXTEND'
        b.l(uv.outputs['UV'], g.inputs[0]); b.aov('glow', color=g.outputs[0])
    if aov: b.aov(aov, value=1.0)
    MATS[name] = m
    return m


IMGS = {}


def load_img(name, soft=False):
    fn = name.replace('.png', '_soft.png') if soft else name
    if fn in IMGS: return IMGS[fn]
    im = bpy.data.images.load(os.path.join(TEX, fn)); im.colorspace_settings.name = 'sRGB'
    IMGS[fn] = im; return im


# ------------------------------------------------------------------ geometry builders
def tube_geo(spine, ra, rb=None, ring=16, caps=(True, True), cap_rings=4, up=Vector((0, 1, 0))):
    """spine: list of Vector (dense); ra/rb: radius per spine point (in-plane / across depth).
    Returns verts, faces with fixed topology for a given (len(spine), ring, caps)."""
    rb = rb or ra; n = len(spine)
    V = []; F = []
    frames = []
    for i in range(n):
        t = (spine[min(n - 1, i + 1)] - spine[max(0, i - 1)]).normalized()
        bvec = (up - up.dot(t) * t)
        if bvec.length < 1e-6: bvec = Vector((1, 0, 0))
        bvec.normalize(); nvec = bvec.cross(t).normalized()
        frames.append((t, nvec, bvec))
    rings = []

    def add_ring(c, nv, bv, a, b2):
        idx = len(V)
        for k in range(ring):
            ph = 2 * math.pi * k / ring
            V.append(c + nv * (a * math.cos(ph)) + bv * (b2 * math.sin(ph)))
        rings.append(idx)
    if caps[0]:
        t, nv, bv = frames[0]
        for k in range(cap_rings, 0, -1):
            al = k / (cap_rings + 0.0) * math.pi / 2 * 0.98
            r0 = (ra[0] + rb[0]) / 2
            add_ring(spine[0] - t * (r0 * math.sin(al)), nv, bv, ra[0] * math.cos(al), rb[0] * math.cos(al))
    for i in range(n):
        t, nv, bv = frames[i]; add_ring(spine[i], nv, bv, ra[i], rb[i])
    if caps[1]:
        t, nv, bv = frames[-1]
        for k in range(1, cap_rings + 1):
            al = k / (cap_rings + 0.0) * math.pi / 2 * 0.98
            r0 = (ra[-1] + rb[-1]) / 2
            add_ring(spine[-1] + t * (r0 * math.sin(al)), nv, bv, ra[-1] * math.cos(al), rb[-1] * math.cos(al))
    for j in range(len(rings) - 1):
        a0, a1 = rings[j], rings[j + 1]
        for k in range(ring):
            k1 = (k + 1) % ring
            F.append((a0 + k, a0 + k1, a1 + k1, a1 + k))
    # poles
    if caps[0]:
        t, nv, bv = frames[0]; r0 = (ra[0] + rb[0]) / 2
        pi = len(V); V.append(spine[0] - t * r0)
        F += [(pi, rings[0] + (k + 1) % ring, rings[0] + k) for k in range(ring)]
    else:
        F.append(tuple(rings[0] + k for k in range(ring))[::-1])
    if caps[1]:
        t, nv, bv = frames[-1]; r0 = (ra[-1] + rb[-1]) / 2
        pi = len(V); V.append(spine[-1] + t * r0)
        F += [(pi, rings[-1] + k, rings[-1] + (k + 1) % ring) for k in range(ring)]
    else:
        F.append(tuple(rings[-1] + k for k in range(ring)))
    return V, F


def resample_spine(ctrl, radii_a, radii_b, per=6):
    """Catmull-Rom through control points (Vectors) with per-control radii -> dense lists"""
    pts = catmull([tuple(c) for c in ctrl], per)
    m = len(pts); ra = []; rb = []
    nc = len(ctrl)
    for i in range(m):
        u = i / (m - 1) * (nc - 1); k = min(nc - 2, int(u)); f = u - k
        ra.append(lerp(radii_a[k], radii_a[k + 1], f)); rb.append(lerp(radii_b[k], radii_b[k + 1], f))
    return [Vector(p) for p in pts], ra, rb


def ellipsoid_geo(c, rx, ry, rz, seg=24, rings=14, rot=None):
    V = []; F = []
    for i in range(1, rings):
        b = -math.pi / 2 + math.pi * i / rings
        for j in range(seg):
            a = 2 * math.pi * j / seg
            v = Vector((rx * math.cos(b) * math.cos(a), ry * math.cos(b) * math.sin(a), rz * math.sin(b)))
            if rot: v = rot @ v
            V.append(c + v)
    bot = len(V); V.append(c + (rot @ Vector((0, 0, -rz)) if rot else Vector((0, 0, -rz))))
    top = len(V); V.append(c + (rot @ Vector((0, 0, rz)) if rot else Vector((0, 0, rz))))
    for i in range(rings - 2):
        for j in range(seg):
            j1 = (j + 1) % seg; a = i * seg; b2 = (i + 1) * seg
            F.append((a + j, a + j1, b2 + j1, b2 + j))
    F += [(bot, j, (j + 1) % seg)[::-1] for j in range(seg)]
    last = (rings - 2) * seg
    F += [(top, last + (j + 1) % seg, last + j)[::-1] for j in range(seg)]
    return V, F


def poly2d_tris(pts2):
    tris = mgeo.tessellate_polygon([[Vector((x, y, 0)) for x, y in pts2]])
    return [tuple(t) for t in tris]


def stroke2d(pts, widths):
    """polyline (2D) with widths -> closed outline (2D), like a tapered brush stroke"""
    n = len(pts); left = []; right = []
    for i in range(n):
        a = Vector(pts[max(0, i - 1)]); b = Vector(pts[min(n - 1, i + 1)])
        d = (b - a); d = d.normalized() if d.length > 1e-9 else Vector((1, 0))
        nrm = Vector((-d.y, d.x))
        u = i / (n - 1) * (len(widths) - 1); k = min(len(widths) - 2, int(u)); w = lerp(widths[k], widths[k + 1], u - k) / 2
        left.append(Vector(pts[i]) + nrm * w); right.append(Vector(pts[i]) - nrm * w)
    return [tuple(p) for p in left + right[::-1]]


def ellipse2d(cx, cy, rx, ry, n=28, rot=0.0):
    out = []
    for k in range(n):
        a = 2 * math.pi * k / n
        x, y = rx * math.cos(a), ry * math.sin(a)
        out.append((cx + x * math.cos(rot) - y * math.sin(rot), cy + x * math.sin(rot) + y * math.cos(rot)))
    return out


def torus_geo(c, ax, ay, rminor, seg=40, ring=14, tilt=0.0, bulge=None):
    """elliptical torus around the Z axis (ax along X, ay along Y), tilted about Y; bulge(theta)->scale"""
    V = []; F = []
    R = Matrix.Rotation(tilt, 3, 'Y')
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ctr = Vector((ax * math.cos(a), ay * math.sin(a), 0))
        out = Vector((math.cos(a) / ax, math.sin(a) / ay, 0)).normalized()
        rm = rminor * (bulge(a) if bulge else 1.0)
        for k in range(ring):
            ph = 2 * math.pi * k / ring
            V.append(c + R @ (ctr + out * (rm * math.cos(ph)) + Vector((0, 0, rm * 1.15 * math.sin(ph)))))
    for i in range(seg):
        i1 = (i + 1) % seg
        for k in range(ring):
            k1 = (k + 1) % ring
            F.append((i * ring + k, i1 * ring + k, i1 * ring + k1, i * ring + k1))
    return V, F


def card_mesh(name, polys, rect, depth, mat, lines=None, line_w=3.0):
    """painted card: polygons (ref px) placed at depth, UVs from the painted rect"""
    x0, y0, x1, y1 = rect
    V = []; F = []; UV = []
    allp = list(polys) + [stroke2d(l, [line_w, line_w]) for l in (lines or [])]
    for poly in allp:
        if len(poly) < 3: continue
        base = len(V)
        for x, y in poly:
            V.append(P(x, y, depth)); UV.append(((x - x0) / (x1 - x0), 1 - (y - y0) / (y1 - y0)))
        for t in poly2d_tris([(x, -y) for x, y in poly]):
            F.append(tuple(base + i for i in t))
    ob = mesh_obj(name, V, F, [mat], smooth=False)
    uvl = ob.data.uv_layers.new(name='UVMap')
    for poly in ob.data.polygons:
        for li in poly.loop_indices:
            uvl.data[li].uv = UV[ob.data.loops[li].vertex_index]
    ob.visible_shadow = False
    return ob


def uv_project(ob, rect):
    """UVs that make a painted rect land where the layout put it (inverse of P per vertex)"""
    x0, y0, x1, y1 = rect
    me = ob.data; uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            s = s_at(v.y); px = 960 + v.x * K / s; py = 540 - (v.z - ZC) * K / s
            uvl.data[li].uv = ((px - x0) / (x1 - x0), 1 - (py - y0) / (y1 - y0))


def box_geo(xa, xb, ya, yb, za, zb):
    V = [Vector((x, y, z)) for z in (za, zb) for y in (ya, yb) for x in (xa, xb)]
    F = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    return V, F


# ================================================================== the set
def build_set(D_, cards, soft=False):
    o = {}
    # ---- sky (far card) and skyline cards
    r = cards['sky']
    o['sky'] = card_mesh('sky', [[(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])]], r, 160.0,
                         card_mat('m_sky', 'sky.png', 'sky_glow.png', aov='sky', soft=soft))
    far = D_['city']['layers'][0]['blocks']
    polys = [[(x, min(y, 800)) for x, y in b['poly']] for b in far]
    polys = [p + [(p[-1][0], 800), (p[0][0], 800)] if p[-1][1] < 800 else p for p in polys]
    o['far'] = card_mesh('city_far', [b['poly'] for b in far], cards['far'], 70.0, card_mat('m_far', 'far.png', soft=soft))
    mid = D_['city']['layers'][1]['blocks']; T = D_['city']['tower']
    o['mid'] = card_mesh('city_mid', [b['poly'] for b in mid] + [T['tank'], T['roof']], cards['mid'], 26.0,
                         card_mat('m_mid', 'mid.png', 'mid_glow.png', aov='city', soft=soft),
                         lines=[b['antenna'] for b in mid if b['antenna']] + T['legs'], line_w=4.0)
    ls = D_['laundryStatic']
    roof = [[1150, 700], [2060, 690], [2060, 830], [1150, 830]]
    o['roof'] = card_mesh('roof', [roof, ls['chimney'], ls['chimneyCap']], cards['roof'], 21.0,
                          card_mat('m_roof', 'roof.png', soft=soft), lines=[ls['pole']], line_w=7.0)
    # ---- the parapet (3D, cel-lit so her shadow lands on it; painted textures for colour)
    capm = toon_mat('m_cap', '#ffffff', '#ffffff', tex=load_img('cap.png', soft), tex_shade='#7d6aa6', rim=None, sil=0.0, thresh=0.04)
    brm = toon_mat('m_bricks', '#ffffff', '#ffffff', tex=load_img('bricks.png', soft), tex_shade='#8270ad', rim=None, sil=0.0, thresh=0.04)
    x_l = P(-200, 778, 0).x * 1.02; x_r = P(2200, 778, 0).x * 1.02
    capH = 0.08
    V, F = box_geo(x_l, x_r, -0.17, 0.17, -capH, 0.0)
    cap = mesh_obj('cap', V, F, [capm], smooth=False)
    # cap UVs: top face -> texture rows 0..30, front face -> rows 30..100 (painted strip, see paint.py)
    me = cap.data; uvl = me.uv_layers.new(name='UVMap')
    cr = cards['cap']
    for poly in me.polygons:
        nrm = poly.normal
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            s = s_at(v.y); px = 960 + v.x * K / s; u = (px - cr[0]) / (cr[2] - cr[0])
            if nrm.z > 0.5: vv = 1 - (0 + 30 * (v.y + 0.17) / 0.34) / 100.0
            elif nrm.y < -0.5: vv = 1 - (30 + 70 * (-v.z) / capH) / 100.0
            else: vv = 0.5
            uvl.data[li].uv = (u, vv)
    V, F = box_geo(x_l, x_r, -0.15, 0.15, -1.2, -capH)
    wall = mesh_obj('wall', V, F, [brm], smooth=False)
    uv_project(wall, cards['bricks'])
    o['cap'] = cap; o['wall'] = wall
    return o


# ================================================================== the character
R_HEAD = 55.0 / K   # head radius (m)
PROFILE = [(0.05, 1.04), (0.55, 0.88), (0.80, 0.52), (0.875, 0.20), (0.875, 0.05), (0.915, -0.05), (0.985, -0.145),
           (0.965, -0.205), (0.885, -0.245), (0.895, -0.325), (0.872, -0.385), (0.885, -0.445), (0.845, -0.525),
           (0.80, -0.645), (0.70, -0.745), (0.46, -0.735), (0.12, -0.60), (-0.20, -0.46), (-0.62, -0.30),
           (-0.90, 0.10), (-0.80, 0.60), (-0.45, 0.94)]


def _profile_polar(purse=0.0):
    pts = catmull(PROFILE, per=10, closed=True)
    pol = []
    for x, z in pts:
        th = math.atan2(z, x); rr = math.hypot(x, z)
        # lips push forward when blowing
        dth = (th - math.atan2(-0.40, 0.89))
        rr += purse * 0.075 * math.exp(-(dth / 0.11) ** 2)
        pol.append((th, rr))
    pol.sort()
    ths = [p[0] for p in pol]; rs = [p[1] for p in pol]
    ths = [ths[-1] - 2 * math.pi] + ths + [ths[0] + 2 * math.pi]; rs = [rs[-1]] + rs + [rs[0]]

    def R(th):
        th = (th + math.pi) % (2 * math.pi) - math.pi
        import bisect
        i = bisect.bisect_left(ths, th); i = max(1, min(len(ths) - 1, i))
        f = (th - ths[i - 1]) / (ths[i] - ths[i - 1] + 1e-12)
        return rs[i - 1] + (rs[i] - rs[i - 1]) * f
    return R


def head_W(th):
    return 0.66 - 0.13 * math.cos(th) - 0.08 * max(0.0, -math.sin(th))


NLON, NLAT = 192, 44


def head_geo(purse=0.0):
    R = _profile_polar(purse)
    V = []; N = []; F = []
    for i in range(1, NLAT):
        b = -math.pi / 2 + math.pi * i / NLAT
        for j in range(NLON):
            th = 2 * math.pi * j / NLON
            rr = R(th); w = head_W(th)
            V.append(Vector((rr * math.cos(b) * math.cos(th), w * math.sin(b), rr * math.cos(b) * math.sin(th))) * R_HEAD)
            N.append(Vector((math.cos(b) * math.cos(th) / 0.92, math.sin(b) / 0.72, math.cos(b) * math.sin(th) / 1.0)).normalized())
    s = len(V); V.append(Vector((0, -0.62 * R_HEAD, 0))); N.append(Vector((0, -1, 0)))
    n = len(V); V.append(Vector((0, 0.62 * R_HEAD, 0))); N.append(Vector((0, 1, 0)))
    for i in range(NLAT - 2):
        for j in range(NLON):
            j1 = (j + 1) % NLON; a = i * NLON; c = (i + 1) * NLON
            F.append((a + j, c + j, c + j1, a + j1))
    F += [(s, j, (j + 1) % NLON) for j in range(NLON)]
    last = (NLAT - 2) * NLON
    F += [(n, last + (j + 1) % NLON, last + j) for j in range(NLON)]
    return V, F, N


def head_surface(th, b, lift=0.0):
    R = _profile_polar(0.0)
    rr = R(th) + lift; w = head_W(th) + lift
    return Vector((rr * math.cos(b) * math.cos(th), w * math.sin(b), rr * math.cos(b) * math.sin(th))) * R_HEAD


class Decals:
    """flat 'drawn' shapes (eyes, brows, mouth...) projected onto the head from the camera side"""

    def __init__(self, head_ob, mats, parent):
        self.srcs = [head_ob]
        self.bvh = None
        self.ob = mesh_obj('face_decals', [Vector((0, 0, 0))] * 3, [(0, 1, 2)], mats, smooth=False, parent=parent)
        self.ob.visible_shadow = False
        self.items = []

    def add(self, pts2, mat, layer):
        """pts2: polygon in head units (x fwd, z up)"""
        self.items.append((pts2, mat, layer))

    def rebuild_bvh(self):
        V = []; F = []
        for ob in self.srcs:
            me = ob.data; base = len(V)
            V += [v.co.copy() for v in me.vertices]; F += [tuple(base + i for i in p.vertices) for p in me.polygons]
        self.bvh = BVHTree.FromPolygons(V, F)

    def flush(self):
        if self.bvh is None: self.rebuild_bvh()
        V = []; F = []; M = []
        lasty = -0.3 * R_HEAD
        for pts2, mat, layer in self.items:
            base = len(V)
            for x, z in pts2:
                o = Vector((x * R_HEAD, -2.0, z * R_HEAD))
                hit = self.bvh.ray_cast(o, Vector((0, 1, 0)))
                y = hit[0].y if hit[0] is not None else lasty
                lasty = y
                V.append(Vector((x * R_HEAD, y - (0.0007 + 0.00045 * layer), z * R_HEAD)))
            for t in poly2d_tris(pts2):
                F.append(tuple(base + i for i in t)); M.append(mat)
        self.items = []
        set_mesh(self.ob, V, F, smooth=False)
        self.ob.data.polygons.foreach_set('material_index', M)
        self.ob.data.update()


def eye_shapes(lid, look, smile):
    """the profile eye as flat shapes (head units, x forward, z up). lid 0 open .. 1 closed."""
    out = []  # (poly, mat, layer)
    ex0, ex1 = 0.47, 0.745           # back corner, front
    top = lambda x: 0.035 + 0.13 * math.sin(math.pi * clamp((x - ex0) / (ex1 - ex0 + 0.03))) ** 0.8   # upper lid curve
    bot = lambda x: 0.03 - 0.075 * math.sin(math.pi * clamp((x - ex0) / (ex1 - ex0))) ** 1.1          # lower lid curve
    lidz = lambda x: lerp(top(x), bot(x) + 0.01, lid)
    xs = [lerp(ex0, ex1, i / 16) for i in range(17)]
    if lid < 0.9:
        # sclera (lavender-white), between the lids
        up = [(x, lidz(x)) for x in xs]; lo = [(x, bot(x)) for x in reversed(xs)]
        out.append((up + lo, 'eyewhite', 0))
        # iris: tall narrow oval at the front, clipped by the lids
        icx, icz = 0.672, 0.055 + 0.03 * look
        irx, irz = 0.058, 0.118
        iris = []
        for k in range(40):
            a = 2 * math.pi * k / 40; x = icx + irx * math.cos(a); z = icz + irz * math.sin(a)
            z = min(z, lidz(x) - 0.004); z = max(z, bot(x) + 0.004)
            iris.append((x, z))
        out.append((iris, 'iris', 1))
        low = []
        for k in range(40):  # lighter lower half of the iris (anime gradient as a cel step)
            a = 2 * math.pi * k / 40; x = icx + irx * 0.82 * math.cos(a); z = icz - 0.035 + irz * 0.55 * math.sin(a)
            z = min(z, lidz(x) - 0.004, icz - 0.01); z = max(z, bot(x) + 0.004)
            low.append((x, z))
        out.append((low, 'irislow', 2))
        pup = [(icx + 0.024 * math.cos(2 * math.pi * k / 24), min(icz + 0.01 + 0.05 * math.sin(2 * math.pi * k / 24), lidz(icx) - 0.006)) for k in range(24)]
        out.append((pup, 'pupil', 3))
        if lid < 0.5:
            hz = min(icz + 0.06, lidz(icx + 0.012) - 0.03)
            out.append((ellipse2d(icx + 0.014, hz, 0.022, 0.03, 18), 'hilite', 4))
            out.append((ellipse2d(icx - 0.018, icz - 0.055, 0.01, 0.012, 12), 'hilite', 4))
        # upper lash: a heavy tapered stroke along the lid with a flick forward
        lash = [(x, lidz(x) + 0.008) for x in xs] + [(ex1 + 0.035, lidz(ex1) + 0.035 + 0.01 * (1 - lid))]
        out.append((stroke2d(lash, [0.022, 0.04, 0.05, 0.045, 0.02]), 'lash', 5))
        # a second little flick at the outer (back) corner
        out.append((stroke2d([(ex0 + 0.02, lidz(ex0 + 0.02) + 0.005), (ex0 - 0.025, lidz(ex0) + 0.03)], [0.02, 0.006]), 'lash', 5))
        # lower lid: thin warm line on the front half
        lo2 = [(x, bot(x) - 0.004) for x in xs[7:]]
        out.append((stroke2d(lo2, [0.004, 0.012, 0.008]), 'lowlid', 5))
    else:
        # closed: a soft downward arc with lashes
        arc = [(x, 0.05 - 0.05 * math.sin(math.pi * clamp((x - ex0) / (ex1 - ex0))) + (0.02 if smile > 0.5 else 0)) for x in xs]
        if smile > 0.5:  # happy closed eye arches up
            arc = [(x, 0.02 + 0.06 * math.sin(math.pi * clamp((x - ex0) / (ex1 - ex0)))) for x in xs]
        out.append((stroke2d(arc + [(ex1 + 0.03, arc[-1][1] + 0.025)], [0.015, 0.035, 0.035, 0.03, 0.012]), 'lash', 5))
    return out


# ------------------------------------------------------------------ palette (lit / shadow / ink)
def make_materials():
    T = toon_mat
    T('skin', '#a0664a', '#5e3a4a', line='#2e130e', rim='#ffbf8c', deep='#4a2b40', vis=False, rim_facing=0.38)
    T('skin_neck', '#7a4a45', '#5a3548', line='#2e130e', rim='#ffbf8c', thresh=2.0, vis=False)
    T('hair', '#3b2a28', '#170f1e', line='#070305', rim='#e88c6e', rim_amt=0.9,
      spec=('#6c4a4c', (0.3, 0.0, 0.95), 0.60, 0.72, 0.62))
    T('jacket', '#c4552f', '#7b3442', line='#33100f', rim='#ffb26e', deep='#5a2338')
    T('cuff', '#9a3e26', '#5e2434', line='#33100f', rim='#ffb26e')
    T('scarf', '#ebab2e', '#a4664a', line='#4e2c0a', rim='#ffe49a')
    T('scarf_stripe', '#c8492c', '#7a2a3c', line='#4e2c0a', rim='#ffb27a')
    T('trousers', '#37446e', '#20244a', line='#0d0f22', rim='#d8a0a0', deep='#191a3a')
    T('shoe', '#f3eee7', '#b2a3c6', line='#433953', rim='#fff1d8')
    T('sole', '#d2c3c0', '#8e7f9e', line='#433953', rim=None)
    T('mug', '#35a69b', '#1d5867', line='#0a2428', rim='#b8f6dc')
    T('tea', '#5a2a1e', '#3a1a1e', line='#0a2428', rim=None)
    T('earring', '#f6c84e', '#b0703a', line='#4a2a0a', rim='#fff4b8', rim_facing=0.3)
    T('leaf', '#56a061', '#2e5552', line='#11281a', rim='#d6e88a', sil=1.0)
    T('leaf2', '#3f8550', '#264646', line='#11281a', rim='#c8de84', sil=1.0)
    T('pot', '#cf7448', '#86494d', line='#3a160f', rim='#ffc58e')
    T('soil', '#3a2622', '#241820', line='#120808', rim=None)
    T('sheet', '#f5eee5', '#a597bc', line='#5a4868', rim='#ffe2c8', sil=0.0, thresh=0.05)
    T('shirt', '#d24c3d', '#7a2c4c', line='#3a0f1c', rim='#ffb08a', sil=0.0, thresh=0.05)
    flat_mat('pin', '#2a2236')
    flat_mat('wire', '#1c1628')
    flat_mat('bird', '#231a31')
    # face drawing inks
    flat_mat('eyewhite', '#efe4ef', sil=1.0); flat_mat('iris', '#3a1a16', sil=1.0); flat_mat('irislow', '#9a5634', sil=1.0)
    flat_mat('pupil', '#120707', sil=1.0); flat_mat('hilite', '#ffffff', sil=1.0); flat_mat('lash', '#160a0b', sil=1.0)
    flat_mat('lowlid', '#6a2e28', sil=1.0); flat_mat('brow', '#1d120f', sil=1.0); flat_mat('mouthline', '#4a1d1a', sil=1.0)
    flat_mat('nose', '#5a3030', sil=1.0); flat_mat('blush', '#b9574e', sil=1.0); flat_mat('earline', '#5a3030', sil=1.0)
    flat_mat('lips', '#7a3a32', sil=1.0)
    # steam: soft cel wisps (blended)
    m = bpy.data.materials.new('steam'); b = NB(m)
    attr = b.n('ShaderNodeAttribute'); attr.attribute_name = 'a'
    uv = b.n('ShaderNodeTexCoord')
    sep = b.n('ShaderNodeSeparateXYZ'); b.l(uv.outputs['UV'], sep.inputs[0])
    acr = b.math('ABSOLUTE', b.math('SUBTRACT', b.math('MULTIPLY', sep.outputs[1], 2.0), 1.0))
    core = b.math('LESS_THAN', acr, 0.45)
    edge = b.math('LESS_THAN', acr, 0.95)
    al = b.math('MULTIPLY', b.math('ADD', b.math('MULTIPLY', core, 0.55), b.math('MULTIPLY', edge, 0.45)), attr.outputs['Fac'])
    em = b.n('ShaderNodeEmission', i_0=srgb('#fff1ec'))
    tr = b.n('ShaderNodeBsdfTransparent')
    mx = b.n('ShaderNodeMixShader'); b.l(al, mx.inputs[0]); b.l(tr.outputs[0], mx.inputs[1]); b.l(em.outputs[0], mx.inputs[2])
    b.out(mx.outputs[0])
    m.surface_render_method = 'BLENDED'
    try: m.use_transparency_overlap = False
    except Exception: pass
    MATS['steam'] = m


def M(*names): return [MATS[n] for n in names]


def mats_ink(name): return [MATS[name], MATS[name + '_ink']]


LINE = 0.0056      # ink hull thickness on the character (m at Y = 0  ->  ~2.7 render px)


class Woman:
    def __init__(self):
        self.root = bpy.data.objects.new('woman', None); link(self.root)
        self.head = bpy.data.objects.new('head_ctrl', None); link(self.head)
        V, F, N = head_geo(0.0)
        self.head_mesh = mesh_obj('head', V, F, mats_ink('skin'), parent=self.head)
        self.head_mesh.data.normals_split_custom_set_from_vertices([tuple(n) for n in N])
        hull(self.head_mesh, LINE)
        self.decals = Decals(self.head_mesh, M('eyewhite', 'iris', 'irislow', 'pupil', 'hilite', 'lash', 'lowlid', 'brow',
                                                 'mouthline', 'nose', 'blush', 'earline', 'lips'), self.head)
        self.DM = {n: i for i, n in enumerate(['eyewhite', 'iris', 'irislow', 'pupil', 'hilite', 'lash', 'lowlid', 'brow',
                                                'mouthline', 'nose', 'blush', 'earline', 'lips'])}
        # ear: flattened ellipsoid on the camera side of the head
        ec = head_surface(math.radians(-104), math.radians(-72), lift=0.0) + Vector((0, -0.02 * R_HEAD, 0))
        V, F = ellipsoid_geo(ec, 0.12 * R_HEAD, 0.07 * R_HEAD, 0.19 * R_HEAD, 16, 10, rot=Matrix.Rotation(-0.25, 3, 'Y'))
        self.ear = mesh_obj('ear', V, F, mats_ink('skin'), parent=self.head); hull(self.ear, LINE * 0.7)
        self.ear_c = ec
        self.decals.srcs.append(self.ear)
        # earring: a gold hoop hanging from the lobe
        V, F = torus_geo(Vector((0, 0, 0)), 0.024, 0.024, 0.0032, 32, 8)
        V = [Matrix.Rotation(math.pi / 2, 3, 'X') @ v for v in V]
        self.earring = mesh_obj('earring', V, F, mats_ink('earring'))
        self.earring.parent = self.head
        # hair: stylised curl clumps over the crown and back
        self.build_hair()
        # body parts (geometry refreshed every pose)
        self.parts = {}
        for name, mat, th in [('torso', 'jacket', LINE), ('neck', 'skin_neck', LINE * 0.8), ('arm', 'jacket', LINE), ('cuff', 'cuff', LINE * 0.8),
                              ('armF', 'jacket', LINE), ('legN', 'trousers', LINE), ('legF', 'trousers', LINE),
                              ('hand', 'skin', LINE * 0.7), ('fingers', 'skin', LINE * 0.6), ('handF', 'skin', LINE * 0.6),
                              ('shoeN', 'shoe', LINE * 0.9), ('soleN', 'sole', LINE * 0.7), ('shoeF', 'shoe', LINE * 0.9), ('soleF', 'sole', LINE * 0.7),
                              ('scarf', 'scarf', LINE), ('scarfTail', 'scarf', LINE * 0.9), ('fringe', 'scarf', LINE * 0.5),
                              ('mug', 'mug', LINE * 0.9), ('handle', 'mug', LINE * 0.8)]:
            ob = mesh_obj(name, [Vector((0, 0, 0))] * 3, [(0, 1, 2)], mats_ink(mat))
            hull(ob, th); self.parts[name] = ob
        self.parts['mug'].data.materials.append(MATS['tea'])
        for mn in ('scarf_stripe', 'scarf_ink'): self.parts['scarfTail'].data.materials.append(MATS[mn])

    # -------------------------------------------------------------- hair
    def build_hair(self):
        import random
        rnd = random.Random(20261219)
        V = []; F = []
        hl = [(-1.2, -0.6), (-0.62, -0.44), (-0.34, -0.1), (-0.08, 0.1), (0.22, 0.36), (0.46, 0.6), (0.62, 0.76), (0.8, 0.95)]
        def hairline(x):
            for (x0, z0), (x1, z1) in zip(hl, hl[1:]):
                if x <= x1: return lerp(z0, z1, clamp((x - x0) / (x1 - x0)))
            return 2.0
        self.hairline = hairline
        # cap: the head surface above the hairline, lifted (no scalp between curls)
        hv, hf, hn = head_geo(0.0)
        keep = [all(hv[i].z / R_HEAD > hairline(hv[i].x / R_HEAD) - 0.04 for i in f) for f in hf]
        used = {}
        for f, k in zip(hf, keep):
            if not k: continue
            for i in f:
                if i not in used:
                    used[i] = len(V); V.append(hv[i] + Vector(hn[i]) * 0.06 * R_HEAD)
            F.append(tuple(used[i] for i in f))
        curls = []
        for i in range(30):
            for j in range(16):
                th = math.radians(i * 12.0 + rnd.uniform(-4, 4))
                b = math.radians(-82 + j * 10.9 + rnd.uniform(-4, 4))
                p = head_surface(th, b)
                zx = p.z / R_HEAD - hairline(p.x / R_HEAD)
                if zx < -0.02: continue
                if rnd.random() < 0.45 and zx > 0.12 and abs(b) > math.radians(30): continue  # thin the dense side rows
                r = R_HEAD * rnd.uniform(0.17, 0.25) * (1.15 if p.x < 0 else 1.0)
                curls.append((th, b, r))
        for th, b, r in curls:
            p = head_surface(th, b, lift=0.0)
            nrm = Vector((math.cos(b) * math.cos(th) / 0.92, math.sin(b) / 0.72, math.cos(b) * math.sin(th))).normalized()
            c = p + nrm * (r * 0.75)
            rot = Matrix.Rotation(rnd.uniform(0, math.pi), 3, nrm) @ Vector((0, 0, 1)).rotation_difference(nrm).to_matrix()
            v, f = ellipsoid_geo(c, r * 1.08, r * 0.95, r * 0.8, 14, 9, rot=rot)
            base = len(V); V += v; F += [tuple(base + k for k in ff) for ff in f]
        self.hair = mesh_obj('hair', V, F, mats_ink('hair'), parent=self.head)
        hull(self.hair, LINE * 0.85)
        self.curls = curls

    # -------------------------------------------------------------- pose
    def pose(self, S, t):
        Pz = S['pose']; br = Pz['breath']
        Hd = S['head']; C = Hd['C']; rot = Hd['rot']
        # ---- head
        self.head.location = P(C[0], C[1], 0.0)
        self.head.rotation_euler = (0.0, rot, 0.0)
        V, F, N = head_geo(Pz['purse'])
        set_mesh(self.head_mesh, V)
        self.decals.bvh = None
        self.face(Pz, t)
        # earring at the lobe, swinging a little in the breeze (on twos with everything else)
        lobe = self.ear_c + Vector((0.01 * R_HEAD, -0.03 * R_HEAD, -0.2 * R_HEAD))
        sw = 0.16 * math.sin(2 * math.pi * t / 0.9) - rot * 0.8
        self.earring.location = lobe + Vector((math.sin(sw), 0, -math.cos(sw))) * 0.024
        self.earring.rotation_euler = (0.0, sw, 0.0)
        # ---- body (ref px -> world). Y: + is away from camera
        b2 = br
        neckB = P(571, 528 - b2, 0.0)
        torso_ctrl = [P(569, 516 - b2, 0.0), P(560, 556 - b2, 0.0), P(546, 618 - b2 * 0.6, 0.0), P(535, 684, 0.0), P(530, 742, 0.02)]
        ra = [m_px(30), m_px(44), m_px(50), m_px(52), m_px(58)]
        rb = [0.11, 0.165, 0.15, 0.14, 0.16]
        self.tube('torso', torso_ctrl, ra, rb, ring=24)
        head_under = self.head.matrix_world @ Vector((-0.08 * R_HEAD, 0.0, -0.55 * R_HEAD)) if False else \
            self.head.location + Matrix.Rotation(rot, 3, 'Y') @ Vector((-0.06 * R_HEAD, 0, -0.5 * R_HEAD))
        self.tube('neck', [neckB, (neckB + head_under) / 2, head_under], [0.036, 0.034, 0.033], [0.036, 0.034, 0.033], ring=16)
        # scarf wrap round the neck base, bunched at the front
        V, F = torus_geo(neckB + Vector((0.004, 0, 0.012)), 0.058, 0.082, 0.03, 40, 14, tilt=0.32,
                         bulge=lambda a: 1.0 + 0.35 * max(0.0, math.cos(a)) + 0.2 * max(0.0, -math.sin(a)))
        set_mesh(self.parts['scarf'], V, F)
        # near arm (in front), cuff and hand
        sh = P(556, 552 - b2, -0.11); el = P(*Pz['elbow'], -0.155); hd = P(*Pz['hand'], -0.14)
        wr = hd + (el - hd).normalized() * 0.026
        self.tube('arm', [sh, (sh + el) / 2 + Vector((0, -0.01, 0)), el, (el + wr) / 2, wr], [0.05, 0.049, 0.045, 0.041, 0.038], [0.05, 0.049, 0.045, 0.041, 0.038], ring=18)
        cuf0 = wr + (el - wr).normalized() * 0.03
        self.tube('cuff', [cuf0, wr + (wr - el).normalized() * 0.004], [0.043, 0.043], [0.043, 0.043], ring=18, caps=(False, False))
        fwd = (hd - el).normalized()
        mug_c = P(*S['mug']['c'], -0.075); tilt = S['mug']['tilt']
        # hand: palm block round the left of the mug, fingers wrapping its front
        rotm = Vector((1, 0, 0)).rotation_difference(fwd).to_matrix()
        V, F = ellipsoid_geo(hd + fwd * 0.004 + Vector((0, -0.004, 0)), 0.034, 0.02, 0.03, 16, 10, rot=rotm)
        set_mesh(self.parts['hand'], V, F)
        fV = []; fF = []
        mr = 0.043
        for k, dz in enumerate((0.022, 0.006, -0.010, -0.025)):
            z = mug_c.z + dz * math.cos(tilt)
            x0 = hd.x + 0.008; x1 = mug_c.x + 0.012 - abs(dz) * 0.2
            yb = mug_c.y - mr - 0.006
            pts = [Vector((x0, yb + 0.012, z + 0.002)), Vector(((x0 + x1) / 2, yb, z)), Vector((x1, yb + 0.006, z - 0.002)), Vector((x1 + 0.008, yb + 0.02, z - 0.003))]
            sp, a1, b1 = resample_spine(pts, [0.0085] * 4, [0.0085] * 4, per=3)
            v, f = tube_geo(sp, a1, b1, ring=10, cap_rings=2)
            base = len(fV); fV += v; fF += [tuple(base + i for i in ff) for ff in f]
        # thumb over the top of the handle side
        th0 = hd + Vector((0.004, -0.006, 0.026)); th1 = th0 + Vector((0.03, 0.0, 0.006))
        v, f = tube_geo(*resample_spine([th0, (th0 + th1) / 2 + Vector((0, 0, 0.004)), th1], [0.01, 0.0095, 0.009], [0.01, 0.0095, 0.009], per=3), ring=10, cap_rings=2)
        base = len(fV); fV += v; fF += [tuple(base + i for i in ff) for ff in f]
        set_mesh(self.parts['fingers'], fV, fF)
        # mug + handle + tea
        up = Matrix.Rotation(tilt * -1.0, 3, 'Y') @ Vector((0, 0, 1))
        bot = mug_c - up * 0.052; topp = mug_c + up * 0.052
        V, F = tube_geo([bot, mug_c, topp], [mr * 0.93, mr * 0.97, mr], [mr * 0.93, mr * 0.97, mr], ring=28, caps=(False, False))
        set_mesh(self.parts['mug'], V, F)
        me = self.parts['mug'].data; mi = [0] * len(me.polygons); mi[-1] = 2
        me.polygons.foreach_set('material_index', mi); me.update()
        hR = Matrix.Rotation(tilt * -1.0, 3, 'Y')
        hp = [mug_c + hR @ Vector((mr * 0.8, 0, 0.03)), mug_c + hR @ Vector((mr + 0.028, 0, 0.026)), mug_c + hR @ Vector((mr + 0.034, 0, -0.004)),
              mug_c + hR @ Vector((mr + 0.022, 0, -0.03)), mug_c + hR @ Vector((mr * 0.8, 0, -0.032))]
        self.tube('handle', hp, [0.008] * 5, [0.009] * 5, ring=10, per=4)
        # far arm (behind), far hand on the handle
        shF = P(578, 548 - b2, 0.11); elF = P(Pz['elbow'][0] + 26, Pz['elbow'][1] - 6, 0.06)
        hF = mug_c + hR @ Vector((mr + 0.03, 0.02, -0.004))
        self.tube('armF', [shF, elF, hF + (elF - hF).normalized() * 0.02], [0.046, 0.042, 0.035], [0.046, 0.042, 0.035], ring=14)
        V, F = ellipsoid_geo(hF + Vector((0, 0.006, 0)), 0.022, 0.018, 0.026, 12, 8)
        set_mesh(self.parts['handF'], V, F)
        # legs
        hipN = P(522, 742, -0.075); knee = P(662, 606, -0.09); ank = P(706, 768, -0.09)
        kd = (knee - hipN).normalized(); sd = (ank - knee).normalized()
        legN = [hipN, hipN + (knee - hipN) * 0.5, knee - kd * 0.035, knee + (kd + sd).normalized() * 0.012, knee + sd * 0.035, knee + (ank - knee) * 0.55, ank]
        self.tube('legN', legN, [0.088, 0.078, 0.062, 0.06, 0.058, 0.048, 0.04], [0.085, 0.075, 0.06, 0.058, 0.056, 0.046, 0.04], ring=22, per=4)
        ankF = Vector((P(918, 760, 0.09).x, 0.09, 0.042))
        hipF = Vector((P(534, 742, 0.09).x, 0.09, 0.09)); kneeF = Vector((P(736, 760, 0.09).x, 0.09, 0.072))
        self.tube('legF', [hipF, (hipF + kneeF) / 2 + Vector((0, 0, -0.008)), kneeF, (kneeF + ankF) / 2 + Vector((0, 0, -0.012)), ankF],
                  [0.085, 0.074, 0.06, 0.05, 0.041], [0.085, 0.074, 0.06, 0.05, 0.041], ring=20)
        # sneakers: near one flat on the ledge, far one upright (toes up)
        sc = Vector((ank.x + 0.045, ank.y, 0.038))
        V, F = ellipsoid_geo(sc, 0.082, 0.044, 0.036, 20, 12); set_mesh(self.parts['shoeN'], V, F)
        V, F = ellipsoid_geo(Vector((sc.x + 0.004, sc.y, 0.011)), 0.088, 0.047, 0.012, 20, 8); set_mesh(self.parts['soleN'], V, F)
        fc = Vector((ankF.x + 0.012, 0.09, 0.075))
        V, F = ellipsoid_geo(fc, 0.036, 0.044, 0.082, 20, 12, rot=Matrix.Rotation(-0.12, 3, 'Y')); set_mesh(self.parts['shoeF'], V, F)
        V, F = ellipsoid_geo(fc + Vector((0.034, 0, 0.004)), 0.012, 0.047, 0.088, 20, 8, rot=Matrix.Rotation(-0.12, 3, 'Y')); set_mesh(self.parts['soleF'], V, F)
        # scarf tail: snappy cloth cycle (8 drawings, on twos), from behind the neck streaming left
        self.scarf_tail(t, neckB)

    def tube(self, name, ctrl, ra, rb, ring=16, per=5, caps=(True, True)):
        sp, a, b = resample_spine(ctrl, ra, rb, per=per)
        V, F = tube_geo(sp, a, b, ring=ring, caps=caps)
        ob = self.parts[name]
        set_mesh(ob, V, F)

    def scarf_tail(self, t, neckB):
        cyc = 2 * math.pi * t / (16 / 24.0)
        gust = 0.8 + 0.2 * math.sin(2 * math.pi * t / 3.0)
        wave = lambda ph: math.sin(ph) + 0.38 * math.sin(2 * ph + 0.7)
        n = 18; seg = 0.31 / n
        # the loose end drapes over the near shoulder (camera side of the coat) and streams back-left
        p = neckB + Vector((-0.04, -0.075, -0.012))
        pts = [p.copy()]; tw = [0.0]
        for i in range(1, n + 1):
            u = i / n
            a = math.radians(-98 - 44 * u ** 1.3 * gust) + 0.30 * u ** 1.2 * gust * wave(cyc - 5.0 * u)
            p = p + Vector((math.cos(a), 0.0, math.sin(a))) * seg
            p.y = lerp(neckB.y - 0.075, neckB.y - 0.205, min(1.0, u / 0.3) ** 0.7) + 0.004 * math.sin(cyc - 3 * u)
            pts.append(p.copy()); tw.append(0.45 * u * wave(cyc - 4.0 * u + 1.1))
        wid = [lerp(0.032, 0.038, (i / n) ** 1.5) for i in range(n + 1)]
        thk = [0.0075] * (n + 1)
        V, F = self._ribbon(pts, wid, thk, tw)
        set_mesh(self.parts['scarfTail'], V, F)
        # two woven stripes near the end: reads as a knitted scarf, not a sleeve
        me = self.parts['scarfTail'].data; ring = 12
        mi = [0] * len(me.polygons)
        for row in (n - 5, n - 3):
            for k in range(ring): mi[row * ring + k] = 2
        me.polygons.foreach_set('material_index', mi); me.update()
        # fringe: five short strands continuing from the end
        end = pts[-1]; d = (pts[-1] - pts[-2]).normalized(); nrm = Vector((-d.z, 0, d.x))
        fV, fF = [], []
        for k in range(-3, 4):
            b0 = end + nrm * (k * 0.0105)
            ln = 0.021 + 0.005 * (k % 2)
            wv = 0.004 * wave(cyc * 1.3 + k)
            sp = [b0 - d * 0.004, b0 + d * ln * 0.5 + nrm * wv * 0.5, b0 + d * ln + nrm * wv]
            v, f = tube_geo(*resample_spine(sp, [0.0026, 0.0022, 0.0015], [0.0026, 0.0022, 0.0015], per=3), ring=8, cap_rings=2)
            base = len(fV); fV += v; fF += [tuple(base + i for i in ff) for ff in f]
        set_mesh(self.parts['fringe'], fV, fF)

    def _ribbon(self, pts, wid, thk, tw):
        ring = 12; V = []; F = []
        for i, c in enumerate(pts):
            d = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
            nv = Vector((-d.z, 0, d.x)).normalized(); bv = Vector((0, 1, 0))
            ca, sa = math.cos(tw[i]), math.sin(tw[i])
            nv2 = nv * ca + bv * sa; bv2 = -nv * sa + bv * ca
            for k in range(ring):
                ph = 2 * math.pi * k / ring
                V.append(c + nv2 * (wid[i] * math.cos(ph)) + bv2 * (thk[i] * math.sin(ph)))
        n = len(pts)
        for i in range(n - 1):
            for k in range(ring):
                k1 = (k + 1) % ring
                F.append((i * ring + k, i * ring + k1, (i + 1) * ring + k1, (i + 1) * ring + k))
        F.append(tuple(range(ring))[::-1]); F.append(tuple((n - 1) * ring + k for k in range(ring)))
        return V, F

    # -------------------------------------------------------------- the drawn face
    def face(self, Pz, t):
        dm = self.DM; d = self.decals
        lid = max(Pz['lid'], Pz['blink'])
        # limited animation: eyes are drawn in three states (open / relaxed / shut)
        lid_q = 0.0 if lid < 0.2 else (0.42 if lid < 0.7 else 1.0)
        look = Pz['wLook']; smile = Pz['smile']
        ecx, ecz = 0.6, 0.06
        for poly, mat, layer in eye_shapes(lid_q, look, smile):
            d.add([(ecx + (x - ecx) * 1.2, ecz + (z - ecz) * 1.24) for x, z in poly], dm[mat], layer)
        bl = 0.07 * look - 0.02 * Pz['wBlow']
        brow = [(0.50, 0.36 + bl), (0.6, 0.405 + bl * 1.2), (0.72, 0.395 + bl), (0.79, 0.36 + bl * 0.6)]
        d.add(stroke2d(catmull(brow, 4), [0.018, 0.034, 0.03, 0.012]), dm['brow'], 1)
        # nose: a tiny nostril hook
        d.add(stroke2d([(0.84, -0.205), (0.875, -0.22), (0.9, -0.205)], [0.008, 0.016, 0.006]), dm['nose'], 1)
        # mouth
        purse = Pz['purse']
        if purse > 0.35:
            d.add(ellipse2d(0.925, -0.4, 0.02, 0.024, 14), dm['mouthline'], 2)
            d.add(stroke2d([(0.86, -0.43), (0.9, -0.44)], [0.008, 0.012]), dm['lips'], 1)
        else:
            sm = smile
            mth = [(0.79, -0.38 + 0.05 * sm), (0.83, -0.395 + 0.015 * sm), (0.865, -0.395)]
            d.add(stroke2d(mth, [0.008, 0.02, 0.012]), dm['mouthline'], 2)
            d.add(stroke2d([(0.835, -0.455), (0.87, -0.462)], [0.006, 0.01]), dm['lips'], 1)
        # cheek: anime blush hatching (three short strokes), a touch stronger while she blows
        pf = Pz['puff']
        for k in range(3):
            x = 0.5 + k * 0.05; z = -0.16 - pf * 0.02
            d.add(stroke2d([(x, z + 0.035), (x - 0.025, z - 0.035)], [0.006, 0.014, 0.006]), dm['blush'], 1)
        if pf > 0.3:   # puffed cheek contour
            d.add(stroke2d(catmull([(0.55, -0.06), (0.68, -0.17), (0.7, -0.3)], 4), [0.004, 0.012, 0.004]), dm['earline'], 1)
        # ear inner line
        ec = self.ear_c / R_HEAD
        d.add(stroke2d(catmull([(ec.x + 0.03, ec.z + 0.1), (ec.x - 0.04, ec.z + 0.04), (ec.x - 0.03, ec.z - 0.07), (ec.x + 0.02, ec.z - 0.1)], 4), [0.006, 0.014, 0.012, 0.005]), dm['earline'], 2)
        d.flush()


# ================================================================== props & effects (on twos)
class World:
    def __init__(self, D_):
        self.D = D_
        L = D_['samples'][0]['laundry']
        self.line_y = 20.5
        # laundry line
        self.wire = mesh_obj('wire', [Vector((0, 0, 0))] * 3, [(0, 1, 2)], M('wire'))
        line = [P(x, y, self.line_y) for x, y in L['line']]
        sp, a, b = resample_spine(line, [0.0085] * len(line), [0.0085] * len(line), per=2)
        V, F = tube_geo(sp, a, b, ring=6, caps=(False, False)); set_mesh(self.wire, V, F)
        self.wire.visible_shadow = False
        self.cloth = {}
        for nm in ('sheet', 'shirt'):
            ob = mesh_obj(nm, [Vector((0, 0, 0))] * 3, [(0, 1, 2)], mats_ink(nm))
            so = ob.modifiers.new('thick', 'SOLIDIFY'); so.thickness = 0.02; so.offset = 0.0
            hull(ob, 0.018); ob.visible_shadow = False
            self.cloth[nm] = ob
        pins = []
        for x, y in L['pins']:
            c = P(x, y, self.line_y - 0.05); v, f = box_geo(c.x - 0.02, c.x + 0.02, c.y - 0.02, c.y + 0.02, c.z - 0.07, c.z + 0.02)
            base = len(pins) and sum(1 for _ in pins)
            pins.append((v, f))
        V = []; F = []
        for v, f in pins:
            base = len(V); V += v; F += [tuple(base + i for i in ff) for ff in f]
        self.pins = mesh_obj('pins', V, F, M('pin'), smooth=False); self.pins.visible_shadow = False
        # plant
        ps = D_['plantStatic']
        px = (ps['pot'][0][0] + ps['pot'][1][0]) / 2
        base = P(px, 778, 0.0); base.z = 0.0
        self.pot_c = base
        potV, potF = tube_geo([base + Vector((0, 0, 0.002)), base + Vector((0, 0, 0.075)), base + Vector((0, 0, 0.142))],
                              [0.074, 0.084, 0.094], [0.074, 0.084, 0.094], ring=28, caps=(False, False))
        self.pot = mesh_obj('pot', potV, potF, mats_ink('pot')); hull(self.pot, LINE)
        rimV, rimF = tube_geo([base + Vector((0, 0, 0.138)), base + Vector((0, 0, 0.172))], [0.108, 0.11], [0.108, 0.11], ring=28, caps=(False, False))
        self.rim = mesh_obj('pot_rim', rimV, rimF, mats_ink('pot')); hull(self.rim, LINE * 0.9)
        sV, sF = ellipsoid_geo(base + Vector((0, 0, 0.164)), 0.1, 0.1, 0.012, 24, 6)
        self.soil = mesh_obj('soil', sV, sF, mats_ink('soil'))
        self.leaves = mesh_obj('leaves', [Vector((0, 0, 0))] * 3, [(0, 1, 2)], mats_ink('leaf') + [MATS['leaf2']])
        so = self.leaves.modifiers.new('thick', 'SOLIDIFY'); so.thickness = 0.004; so.offset = 0.0
        hull(self.leaves, LINE * 0.75)
        self.leaves.modifiers['ink'].material_offset = 1
        # steam & birds
        self.steam = mesh_obj('steam', [Vector((0, 0, 0))] * 3, [(0, 1, 2)], M('steam'), smooth=False)
        self.steam.visible_shadow = False
        self.birds = mesh_obj('birds', [Vector((0, 0, 0))] * 3, [(0, 1, 2)], M('bird'), smooth=False)
        self.birds.visible_shadow = False

    def update(self, S, t, mug_y):
        self.laundry(t)
        self.plant(S)
        self.steam_fx(S, mug_y)
        self.bird_fx(S)

    def laundry(self, t):
        L = self.D['samples'][0]['laundry']['line']
        A = L[0]; B = L[-1]
        lineAt = lambda u: (lerp(A[0], B[0], u), lerp(A[1], B[1], u) + math.sin(math.pi * u) * 46)
        wave = lambda ph: math.sin(ph) + 0.38 * math.sin(2 * ph + 0.7)
        gust = 0.75 + 0.25 * math.sin(2 * math.pi * t / 3.0 + 0.8)
        for nm, u0, u1, ln, period, seed in (('sheet', 0.16, 0.42, 150, 16 / 24.0, 0.0), ('shirt', 0.58, 0.76, 108, 12 / 24.0, 1.7)):
            cols, rows = 12, 10
            ph = 2 * math.pi * t / period + seed
            V = []; F = []
            for j in range(rows + 1):
                v = j / rows
                for i in range(cols + 1):
                    u = lerp(u0, u1, i / cols); x, y = lineAt(u)
                    if nm == 'shirt' and v > 0.62:   # sleeves flare out at the bottom (hung by the hem)
                        x += (i / cols - 0.5) * 2 * 18 * smoothstep(0.62, 0.8, v)
                    fl = wave(ph - 3.3 * v + 1.1 * i / cols)
                    dx = -(0.34 * gust) * v * v * ln * 0.55 + 13 * gust * v ** 1.2 * fl
                    dy = v * ln - abs(fl) * 4 * v - 10 * gust * v * v
                    depth = 0.10 * gust * v * wave(ph - 3.0 * v + 1.6 * i / cols + 0.7)
                    V.append(P(x + dx, y + dy, self.line_y + depth))
            for j in range(rows):
                for i in range(cols):
                    a = j * (cols + 1) + i; c = (j + 1) * (cols + 1) + i
                    F.append((a, a + 1, c + 1, c))
            set_mesh(self.cloth[nm], V, F)

    def plant(self, S):
        V = []; F = []; Mi = []
        for li, lf in enumerate(S['plant']):
            (bx, by), (tx, ty) = lf['vein']
            yd = 0.045 * math.sin(li * 2.4) - 0.01
            b0 = P(bx, by, yd); b0.z = max(b0.z, self.pot_c.z + 0.15)
            tip = P(tx, ty, yd + 0.03 * math.cos(li * 1.7))
            axis = tip - b0; ln = axis.length; d = axis.normalized()
            side = Vector((-d.z, 0, d.x)).normalized()
            twist = 0.5 * math.sin(li * 1.3)
            fold = Vector((0, -1, 0)) * math.cos(twist) + side * math.sin(twist)
            w = m_px(13 + (li % 3) * 3) * 1.0
            n = 9; base = len(V)
            for k in range(n + 1):
                u = k / n
                c = b0 + axis * u + Vector((0, 0, 0.012 * math.sin(math.pi * u)))
                ww = w * math.sin(math.pi * min(1.0, u * 1.05)) ** 0.75
                V += [c - side * ww + fold * ww * 0.25, c + fold * (-ww * 0.15), c + side * ww + fold * ww * 0.25]
            for k in range(n):
                a = base + k * 3; c2 = a + 3
                F += [(a, c2, c2 + 1, a + 1), (a + 1, c2 + 1, c2 + 2, a + 2)]
                Mi += [li % 2, li % 2]
        set_mesh(self.leaves, V, F)
        me = self.leaves.data
        me.polygons.foreach_set('material_index', [0 if m == 0 else 2 for m in Mi]); me.update()

    def steam_fx(self, S, mug_y):
        V = []; F = []; A = []; UV = []
        for wi, w in enumerate(S['steam']):
            pts = [P(x, y, mug_y - 0.01 - 0.01 * wi) for x, y in w['pts']]
            n = len(pts); width = m_px(w['width'] * 2.1)
            base = len(V)
            for i, c in enumerate(pts):
                d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); nrm = Vector((-d.z, 0, d.x))
                u = i / (n - 1)
                ww = width * (0.55 + 0.6 * u) * 0.5
                al = smoothstep(0.0, 0.18, u) * (1 - smoothstep(0.5, 1.0, u)) * w['alpha'] * 1.25
                V += [c - nrm * ww, c + nrm * ww]; A += [al, al]; UV += [(u, 0.0), (u, 1.0)]
            for i in range(n - 1):
                a = base + 2 * i; F.append((a, a + 2, a + 3, a + 1))
        set_mesh(self.steam, V, F, smooth=False)
        me = self.steam.data
        at = me.attributes.get('a') or me.attributes.new('a', 'FLOAT', 'POINT')
        at.data.foreach_set('value', A)
        uvl = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices:
                uvl.data[li].uv = UV[me.loops[li].vertex_index]
        me.update()

    def bird_fx(self, S):
        V = []; F = []
        yb = 30.0
        for b in S['birds']:
            c = P(b['x'], b['y'], yb); sc = m_px(b['s']) * s_at(yb)
            wing = b['wing']
            body = [c + Vector((-0.35 * sc, 0, -0.05 * sc)), c + Vector((0.45 * sc, 0, 0.0)), c + Vector((-0.3 * sc, 0, 0.07 * sc))]
            base = len(V); V += body; F.append((base, base + 1, base + 2))
            for sgn in (-1, 1):
                tip = c + Vector((sgn * 0.0 * sc - 0.15 * sc, sgn * 0.0, wing * 0.55 * sc)) + Vector((0, 0, 0))
                # wings drawn as a bent stroke in screen plane: shoulder -> elbow -> tip
                sh = c + Vector((0.05 * sc * sgn * 0, 0, 0.02 * sc))
                el = c + Vector((sgn * 0.5 * sc, 0, 0.16 * sc - wing * 0.1 * sc))
                tp = c + Vector((sgn * 1.0 * sc, 0, -wing * 0.5 * sc))
                ww = 0.09 * sc
                quad = [sh + Vector((0, 0, ww)), el + Vector((0, 0, ww * 0.8)), tp, el - Vector((0, 0, ww * 0.6)), sh - Vector((0, 0, ww))]
                base = len(V); V += quad; F += [(base, base + 1, base + 3, base + 4), (base + 1, base + 2, base + 3)]
        if not V: V = [Vector((0, 0, -50))] * 3; F = [(0, 1, 2)]
        set_mesh(self.birds, V, F, smooth=False)


# ================================================================== render setup
def setup_render(sc, samples):
    sc.eevee.taa_render_samples = samples
    vl = sc.view_layers[0]
    for nm, typ in (('sil', 'VALUE'), ('glow', 'COLOR'), ('city', 'VALUE'), ('sky', 'VALUE')):
        a = vl.aovs.add(); a.name = nm; a.type = typ
    vl.use_pass_z = False
    ng = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); sc.compositing_node_group = ng
    rl = ng.nodes.new('CompositorNodeRLayers')
    go = ng.nodes.new('NodeGroupOutput'); ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    ng.links.new(rl.outputs['Image'], go.inputs[0])
    fo = ng.nodes.new('CompositorNodeOutputFile')
    fo.format.media_type = 'IMAGE'; fo.format.file_format = 'PNG'; fo.format.color_mode = 'RGB'; fo.format.color_depth = '16'
    for nm in ('img', 'mask', 'glow'):
        fo.file_output_items.new('RGBA', nm)
    cc = ng.nodes.new('CompositorNodeCombineColor')
    ng.links.new(rl.outputs['sil'], cc.inputs[0]); ng.links.new(rl.outputs['city'], cc.inputs[1]); ng.links.new(rl.outputs['sky'], cc.inputs[2])
    ng.links.new(rl.outputs['Image'], fo.inputs['img']); ng.links.new(cc.outputs[0], fo.inputs['mask']); ng.links.new(rl.outputs['glow'], fo.inputs['glow'])
    sc.render.use_compositing = True
    return fo


def setup_lights_cam(sc):
    sun = bpy.data.lights.new('key', 'SUN'); sun.energy = SUN_E; sun.angle = 0.0
    sun.shadow_filter_radius = 0.6; sun.use_shadow_jitter = False; sun.shadow_maximum_resolution = 0.0005
    try: sun.use_shadow = True
    except Exception: pass
    ob = bpy.data.objects.new('key', sun); link(ob)
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = L_KEY.to_track_quat('Z', 'Y')
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36.0; cam.lens = FOCAL
    cam.clip_start = 0.5; cam.clip_end = 1000.0
    co = bpy.data.objects.new('cam', cam); link(co); sc.camera = co
    co.location = (0.0, -D, ZC); co.rotation_euler = (math.pi / 2, 0.0, 0.0)
    return co


def set_shot(sc, cam, mode):
    c = cam.data
    if mode == 'cu':
        CU = {'cx': 640, 'cy': 500, 'zoom': 2.35}
        sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
        wpx = 1920 / CU['zoom']                       # ref px across the close-up frame
        c.lens = 36.0 * D / (wpx / K)
        c.shift_x = (CU['cx'] - 960) / wpx; c.shift_y = (540 - CU['cy']) / wpx
    else:
        sc.render.resolution_x, sc.render.resolution_y = RW, RH
        c.lens = FOCAL; c.shift_x = 0.0; c.shift_y = 0.0


# ================================================================== main
def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--frames', default='wide:2.9')
    ap.add_argument('--samples', type=int, default=8)
    ap.add_argument('--out', default=os.path.join(BUILD, 'raw'))
    ap.add_argument('--blend', action='store_true')
    a = ap.parse_args(argv)
    D_ = json.load(open(os.path.join(BUILD, 'scene.json')))
    cards = json.load(open(os.path.join(TEX, 'cards.json')))
    jobs = []   # (mode, t, sample index, tag)
    times = [s['t'] for s in D_['samples']]
    def idx(t): return min(range(len(times)), key=lambda i: abs(times[i] - t))
    for tok in a.frames.split(','):
        if tok == 'held':
            for f in range(0, D_['frames'], 2): jobs.append(('wide', f / 24.0, idx(f / 24.0), 'f%04d' % f))
        elif tok.startswith('held:'):
            lo, hi = [int(x) for x in tok[5:].split('-')]
            for f in range(lo, hi + 1, 2): jobs.append(('wide', f / 24.0, idx(f / 24.0), 'f%04d' % f))
        elif tok.startswith('cu'):
            t = D_['cams']['cu']['t']; jobs.append(('cu', t, idx(t), 'cu'))
        else:
            mode, t = tok.split(':'); t = float(t); jobs.append((mode, t, idx(t), '%s_%.2f' % (mode, t)))
    sc = new_scene()
    make_materials()
    soft = any(j[0] == 'cu' for j in jobs) and all(j[0] == 'cu' for j in jobs)
    world_set = build_set(D_, cards, soft=soft)
    woman = Woman(); world = World(D_)
    cam = setup_lights_cam(sc)
    fo = setup_render(sc, a.samples)
    if a.blend:
        S = D_['samples'][idx(2.9)]; woman.pose(S, S['t']); world.update(S, S['t'], -0.075)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BUILD, 'toon3d.blend'))
    os.makedirs(a.out, exist_ok=True)
    for mode, t, si, tag in jobs:
        S = D_['samples'][si]
        tt = S['t']
        t0 = time.time()
        woman.pose(S, tt); world.update(S, tt, -0.075)
        t1 = time.time()
        set_shot(sc, cam, mode)
        if mode == 'cu':
            woman_ink_scale(woman, world, 0.62)
        fo.directory = os.path.join(a.out, tag) + os.sep; fo.file_name = ''
        sc.render.filepath = os.path.join(a.out, tag, 'render')
        bpy.context.view_layer.update()
        bpy.ops.render.render(write_still=False)
        print('RENDERED %s t=%.3f in %.2fs (pose %.2fs)' % (tag, tt, time.time() - t0, t1 - t0), flush=True)


def woman_ink_scale(woman, world, f):
    """close-ups keep the screen weight of the line close to the wide's (lines are thinner in world units)"""
    for ob in list(woman.parts.values()) + [woman.head_mesh, woman.ear, woman.hair, world.pot, world.rim, world.leaves]:
        m = ob.modifiers.get('ink')
        if m and not ob.get('ink_scaled'):
            m.thickness *= f; ob['ink_scaled'] = 1


if __name__ == '__main__':
    main()
