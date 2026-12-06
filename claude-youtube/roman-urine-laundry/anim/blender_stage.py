"""A 2.5D stage in Blender, built from a JSON plan and rendered headless.

Run with Blender's Python module (pip package `bpy`):
    /opt/anim/venv/bin/python anim/blender_stage.py plan.json out_dir [--frames A B] [--still T ...] [--blend f]

The plan (all times in seconds, lengths in metres, y is depth: the camera looks along +y):
  { "fps": 24, "seconds": 4.9, "res": [1920, 1080], "engine": "CYCLES", "samples": 24,
    "world": [r, g, b, strength],
    "lights": [ {"type": "AREA", "loc": [x, y, z], "rot": [deg, deg, deg], "energy": W, "size": m, "color": [r,g,b]} ],
    "camera": { "lens": 35, "keys": [ {"t": 0, "loc": [..], "look": [..], "lens": 35, "focus": 6.0} ],
                "fstop": 2.8, "interp": "BEZIER" },
    "planes": [ { "name": "backdrop", "image": "/abs/a.png" | "/abs/seq/walk.0000.png", "sequence": n_frames,
                  "seq_start": t, "seq_cycle": false, "loc": [x, y, z], "size": [w, h],
                  "anchor": "bottom"|"center", "rot": [deg x, deg y, deg z], "emit": 0.0..1.0, "shadow": true,
                  "keys": [ {"t": 0, "loc": [..], "rot": [..], "scale": s} ], "interp": "BEZIER"|"CONSTANT",
                  "pop": {"t": 1.2, "dur": 0.35, "from": -88}, "hide_before": t, "hide_after": t } ],
    "ink": [ { "name": "route", "color": [r, g, b] (sRGB), "radius": 0.01, "jitter": 0.004, "on": 2,
               "strokes": [ {"points": [[x, y, z], ...], "t0": 7.2, "t1": 8.4, "radius": 0.012} ] } ] }

Planes stand upright facing the camera (in the x-z plane), their pivot at the bottom centre (anchor "bottom") so a
"pop" hinges a paper card up from the floor like a pop-up book, or lie flat with rot [-90, 0, 0]. An image sequence
(Synfig or OpenToonz frames) plays from seq_start. Ink is Grease Pencil: each stroke draws itself on between t0 and
t1, a new drawing every `on` frames with a slight tremor, as ink drawn by hand would boil.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector


def ease_back(x, s=1.7):
    x = min(max(x, 0.0), 1.0) - 1
    return 1 + x * x * ((s + 1) * x + s)


def fr(spec, t):
    return int(round(t * spec['fps'])) + 1


# ---------------------------------------------------------------- scene
def reset(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = spec['fps']
    sc.frame_start = 1
    sc.frame_end = fr(spec, spec['seconds']) - 1
    sc.render.resolution_x, sc.render.resolution_y = spec.get('res', [1920, 1080])
    sc.render.resolution_percentage = spec.get('percent', 100)
    sc.render.engine = {'EEVEE': 'BLENDER_EEVEE', 'WORKBENCH': 'BLENDER_WORKBENCH'}.get(spec.get('engine'),
                                                                                       spec.get('engine', 'CYCLES'))
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    if sc.render.engine == 'CYCLES':
        c = sc.cycles
        c.device = 'CPU'
        c.samples = spec.get('samples', 24)
        c.use_denoising = True
        c.use_adaptive_sampling = True
        c.max_bounces = 4
        c.transparent_max_bounces = 16
        c.diffuse_bounces = 1
        c.glossy_bounces = 0
        c.transmission_bounces = 0
        c.caustics_reflective = c.caustics_refractive = False
        sc.render.threads_mode = 'FIXED'
        sc.render.threads = spec.get('threads', 4)
    world = bpy.data.worlds.new('world')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    r, g, b, s = spec.get('world', [1, 1, 1, 0.6])
    bg.inputs['Color'].default_value = (r, g, b, 1)
    bg.inputs['Strength'].default_value = s
    return sc


def key_object(spec, ob, keys, interp='BEZIER'):
    for k in keys:
        f = fr(spec, k['t'])
        if 'loc' in k:
            ob.location = k['loc']
            ob.keyframe_insert('location', frame=f)
        if 'rot' in k:
            ob.rotation_euler = [math.radians(a) for a in k['rot']]
            ob.keyframe_insert('rotation_euler', frame=f)
        if 'scale' in k:
            s = k['scale']
            ob.scale = (s, s, s) if isinstance(s, (int, float)) else s
            ob.keyframe_insert('scale', frame=f)
    set_interp(ob, interp)


def set_interp(ob, interp):
    ad = ob.animation_data
    if not ad or not ad.action:
        return
    for fc in fcurves(ad.action, ob):
        for kp in fc.keyframe_points:
            kp.interpolation = interp


def fcurves(action, owner):
    """F-curves of an action, for Blender 4.4+ layered actions and older flat ones."""
    if hasattr(action, 'fcurves') and len(getattr(action, 'fcurves', [])):
        return list(action.fcurves)
    out = []
    for layer in getattr(action, 'layers', []):
        for strip in layer.strips:
            for bag in strip.channelbags:
                out += list(bag.fcurves)
    return out


# ---------------------------------------------------------------- planes (paper flats, cards, frame sequences)
def image_for(p):
    path = p['image']
    img = bpy.data.images.load(path, check_existing=False)
    if p.get('sequence'):
        img.source = 'SEQUENCE'
    img.alpha_mode = 'STRAIGHT'
    img.colorspace_settings.name = 'sRGB'
    return img


def plane_material(spec, p, img):
    m = bpy.data.materials.new(p['name'])
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Linear'
    tex.extension = 'CLIP'
    if p.get('sequence'):
        iu = tex.image_user
        iu.frame_duration = p['sequence']
        iu.frame_start = fr(spec, p.get('seq_start', 0.0))
        iu.frame_offset = -1 + p.get('seq_first', 0)
        iu.use_cyclic = p.get('seq_cycle', False)
        iu.use_auto_refresh = True
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.9
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.1
    emit = nt.nodes.new('ShaderNodeEmission')
    mix = nt.nodes.new('ShaderNodeMixShader')
    mix.inputs['Fac'].default_value = p.get('emit', 0.0)
    tint = p.get('tint')
    col = tex.outputs['Color']
    if tint:
        mul = nt.nodes.new('ShaderNodeMix')
        mul.data_type = 'RGBA'
        mul.blend_type = 'MULTIPLY'
        mul.inputs['Factor'].default_value = 1.0
        nt.links.new(col, mul.inputs['A'])
        mul.inputs['B'].default_value = (*tint, 1)
        col = mul.outputs['Result']
    nt.links.new(col, bsdf.inputs['Base Color'])
    nt.links.new(col, emit.inputs['Color'])
    nt.links.new(bsdf.outputs['BSDF'], mix.inputs[1])
    nt.links.new(emit.outputs['Emission'], mix.inputs[2])
    # alpha: the picture's, times an animatable opacity
    transp = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix2 = nt.nodes.new('ShaderNodeMixShader')
    alpha = tex.outputs['Alpha']
    op = nt.nodes.new('ShaderNodeMath')
    op.operation = 'MULTIPLY'
    op.name = 'opacity'
    op.inputs[1].default_value = 1.0
    nt.links.new(alpha, op.inputs[0])
    nt.links.new(op.outputs['Value'], mix2.inputs['Fac'])
    nt.links.new(transp.outputs['BSDF'], mix2.inputs[1])
    nt.links.new(mix.outputs['Shader'], mix2.inputs[2])
    nt.links.new(mix2.outputs['Shader'], out.inputs['Surface'])
    if hasattr(m, 'surface_render_method'):
        m.surface_render_method = 'DITHERED'
    return m


def plane_mesh(name, w, h, anchor):
    z0 = 0.0 if anchor == 'bottom' else -h / 2
    me = bpy.data.meshes.new(name)
    verts = [(-w / 2, 0, z0), (w / 2, 0, z0), (w / 2, 0, z0 + h), (-w / 2, 0, z0 + h)]
    me.from_pydata(verts, [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, (u, v) in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = (u, v)
    return me


def add_plane(spec, p):
    img = image_for(p)
    w, h = p['size']
    if h is None:                                  # keep the picture's aspect
        h = w * img.size[1] / max(img.size[0], 1)
    me = plane_mesh(p['name'], w, h, p.get('anchor', 'bottom'))
    ob = bpy.data.objects.new(p['name'], me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(plane_material(spec, p, img))
    ob.location = p.get('loc', [0, 0, 0])
    ob.rotation_euler = [math.radians(a) for a in p.get('rot', [0, 0, 0])]
    if not p.get('shadow', True):
        ob.visible_shadow = False
    if p.get('keys'):
        key_object(spec, ob, p['keys'], p.get('interp', 'BEZIER'))
    if p.get('pop'):
        pop(spec, ob, p['pop'], p.get('rot', [0, 0, 0]))
    vis = []
    if 'hide_before' in p:
        vis += [(fr(spec, p['hide_before']) - 1, True), (fr(spec, p['hide_before']), False)]
    if 'hide_after' in p:
        vis += [(fr(spec, p['hide_after']) - 1, False), (fr(spec, p['hide_after']), True)]
    if 'hide_before' in p and fr(spec, p['hide_before']) > 1:
        vis = [(1, True)] + vis
    for f, hidden in vis:
        ob.hide_render = hidden
        ob.keyframe_insert('hide_render', frame=max(f, 1))
    if p.get('fade'):
        nt = me.materials[0].node_tree
        op = nt.nodes['opacity']
        for t, a in p['fade']:
            op.inputs[1].default_value = a
            op.inputs[1].keyframe_insert('default_value', frame=fr(spec, t))
    return ob


def pop(spec, ob, pp, rest_rot):
    """A pop-up card: lying back on the floor, hinged up about its bottom edge, overshooting a little, on twos."""
    f0, n = fr(spec, pp['t']), max(2, int(round(pp.get('dur', 0.35) * spec['fps'])))
    start = pp.get('from', -88.0)
    on = pp.get('on', 2)
    for i in range(0, n + on, on):
        k = ease_back(i / n, pp.get('overshoot', 1.9))
        ob.rotation_euler = [math.radians(rest_rot[0] + start * (1 - k)), math.radians(rest_rot[1]),
                             math.radians(rest_rot[2])]
        ob.keyframe_insert('rotation_euler', frame=f0 + i)
    ob.rotation_euler = [math.radians(rest_rot[0] + start), math.radians(rest_rot[1]), math.radians(rest_rot[2])]
    ob.keyframe_insert('rotation_euler', frame=max(f0 - 1, 1))
    set_interp(ob, 'CONSTANT')


# ---------------------------------------------------------------- ink (Grease Pencil)
def srgb_to_linear(c):
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def ink_material(name, color):
    """Ink colours are given as they should look (sRGB); Grease Pencil materials store linear colour."""
    m = bpy.data.materials.new(name)
    bpy.data.materials.create_gpencil_data(m)
    m.grease_pencil.color = (*srgb_to_linear(color), 1.0)
    m.grease_pencil.show_fill = False
    return m


def add_ink(spec, ink):
    import random
    rnd = random.Random(ink.get('seed', 7))
    gp = bpy.data.grease_pencils.new(ink['name'])
    ob = bpy.data.objects.new(ink['name'], gp)
    bpy.context.scene.collection.objects.link(ob)
    gp.materials.append(ink_material(ink['name'], ink.get('color', [0.12, 0.07, 0.04])))
    layer = gp.layers.new('ink')
    on = ink.get('on', 2)
    jit = ink.get('jitter', 0.0)
    strokes = ink['strokes']
    t_end = spec['seconds']
    f_first = min(fr(spec, s['t0']) for s in strokes)
    f_last = fr(spec, t_end)
    for f in range(f_first, f_last + 1, on):
        t = (f - 1) / spec['fps']
        frame = layer.frames.new(f)
        d = frame.drawing
        live = []
        for s in strokes:
            k = (t - s['t0']) / max(s['t1'] - s['t0'], 1e-6)
            if k <= 0:
                continue
            pts = s['points']
            n = max(2, int(round(min(k, 1.0) * (len(pts) - 1))) + 1)
            live.append((s, pts[:n]))
        if not live:
            continue
        d.add_strokes([len(p) for _, p in live])
        for (s, pts), st in zip(live, d.strokes):
            r = s.get('radius', ink.get('radius', 0.01))
            n = len(pts)
            for i, (pt, gpt) in enumerate(zip(pts, st.points)):
                taper = 0.45 + 0.55 * math.sin(math.pi * (i + 0.5) / max(n, 2)) if s.get('taper', True) else 1.0
                gpt.position = (pt[0] + rnd.uniform(-jit, jit), pt[1], pt[2] + rnd.uniform(-jit, jit))
                gpt.radius = r * taper
                gpt.opacity = 1.0
            st.material_index = 0
            st.cyclic = s.get('cyclic', False)
    return ob


# ---------------------------------------------------------------- camera
def add_camera(spec):
    c = spec['camera']
    cam = bpy.data.cameras.new('cam')
    ob = bpy.data.objects.new('cam', cam)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    cam.sensor_width = 36
    cam.lens = c.get('lens', 35)
    cam.clip_start, cam.clip_end = 0.05, 200
    if c.get('fstop'):
        cam.dof.use_dof = True
        cam.dof.aperture_fstop = c['fstop']
    for k in c['keys']:
        f = fr(spec, k['t'])
        ob.location = k['loc']
        look = Vector(k['look']) - Vector(k['loc'])
        ob.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()
        if 'roll' in k:
            ob.rotation_euler.rotate_axis('Z', math.radians(k['roll']))
        ob.keyframe_insert('location', frame=f)
        ob.keyframe_insert('rotation_euler', frame=f)
        if 'lens' in k:
            cam.lens = k['lens']
            cam.keyframe_insert('lens', frame=f)
        if 'focus' in k and c.get('fstop'):
            cam.dof.focus_distance = k['focus']
            cam.dof.keyframe_insert('focus_distance', frame=f)
    set_interp(ob, c.get('interp', 'BEZIER'))
    return ob


def add_light(l):
    ld = bpy.data.lights.new(l.get('name', 'light'), l.get('type', 'AREA'))
    ld.energy = l.get('energy', 500)
    ld.color = l.get('color', [1, 1, 1])
    if ld.type == 'AREA':
        ld.size = l.get('size', 4)
    if ld.type == 'SUN':
        ld.angle = math.radians(l.get('angle', 8))
    ob = bpy.data.objects.new(ld.name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = l.get('loc', [0, -5, 5])
    if 'look' in l:
        ob.rotation_euler = (Vector(l['look']) - Vector(ob.location)).to_track_quat('-Z', 'Y').to_euler()
    else:
        ob.rotation_euler = [math.radians(a) for a in l.get('rot', [0, 0, 0])]
    return ob


def build(spec):
    sc = reset(spec)
    for l in spec.get('lights', []):
        add_light(l)
    for p in spec.get('planes', []):
        add_plane(spec, p)
    for ink in spec.get('ink', []):
        add_ink(spec, ink)
    add_camera(spec)
    return sc


def render(sc, out_dir, frames=None, stills=None, spec=None):
    os.makedirs(out_dir, exist_ok=True)
    if stills:
        for t in stills:
            f = fr(spec, t)
            sc.frame_set(f)
            sc.render.filepath = os.path.join(out_dir, f'still_{t:05.2f}s.png')
            bpy.ops.render.render(write_still=True)
        return
    a, b = frames or (sc.frame_start, sc.frame_end)
    sc.render.use_overwrite = False          # a killed render resumes
    sc.render.filepath = os.path.join(out_dir, 'f_')
    sc.frame_start, sc.frame_end = a, b
    bpy.ops.render.render(animation=True)


def main(argv):
    plan, out = argv[0], argv[1]
    spec = json.load(open(plan))
    frames = stills = blend = None
    if '--frames' in argv:
        i = argv.index('--frames')
        frames = (int(argv[i + 1]), int(argv[i + 2]))
    if '--still' in argv:
        i = argv.index('--still')
        stills = [float(x) for x in argv[i + 1:] if not x.startswith('--')]
    if '--blend' in argv:
        blend = argv[argv.index('--blend') + 1]
    sc = build(spec)
    if blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend))
    render(sc, out, frames, stills, spec)


if __name__ == '__main__':
    main(sys.argv[1:])
