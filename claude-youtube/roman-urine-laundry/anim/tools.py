"""The animation tools, as plain functions: the MCP server (anim/server.py) and the command line (anim/cli.py) both
call these. Each takes and returns JSON-able values, so a model, a script or a person can drive them the same way.

  Synfig     synfig_rig, synfig_render, image_list       skeleton rigs of cut-out characters, rendered to frames
  OpenToonz  toonz_xsheet, toonz_render                  xsheets (the timing of drawings), vectorizing, rendering
  Blender    theatre_cut, blender_stage, job_status      toy-theatre flats from a painting; 2.5D stages with
                                                         Grease Pencil ink, rendered in Cycles
  this film  fuller_action                               the fuller's walk and sniff on his Synfig skeleton
  checking   status, contact_sheet
"""
from __future__ import annotations

import glob
import json
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from anim import sif, toonz  # noqa: E402

PY = os.environ.get('ANIM_PYTHON', '/opt/anim/venv/bin/python')     # Python with the bpy module
STAGE = os.path.join(HERE, 'blender_stage.py')
JOBS: dict = {}


def _abs(p):
    return os.path.abspath(os.path.join(ROOT, p)) if p and not os.path.isabs(p) else p


# ---------------------------------------------------------------- checking
def status() -> dict:
    """Which engines are installed and where: Synfig, OpenToonz (with xvfb-run), Blender's bpy module."""
    out = {'root': ROOT}
    s = shutil.which('synfig')
    if s:
        r = subprocess.run([s, '--version'], capture_output=True, text=True)
        out['synfig'] = next((l for l in (r.stdout + r.stderr).splitlines() if l.startswith('synfig')), s)
    else:
        out['synfig'] = None
    out['opentoonz'] = toonz.BIN if toonz.available() else None
    r = subprocess.run([PY, '-c', 'import bpy; print(bpy.app.version_string)'], capture_output=True, text=True)
    out['blender_bpy'] = r.stdout.strip().splitlines()[-1] if r.returncode == 0 and r.stdout.strip() else None
    out['ffmpeg'] = shutil.which('ffmpeg')
    return out


def contact_sheet(images: list[str] | str, out: str, cols: int = 4, width: int = 480, labels: bool = True) -> str:
    """A grid of pictures to look at: a list of paths or a glob (e.g. 'out/frames/street/f_*.png'), every
    picture scaled to `width` px, in `cols` columns."""
    import cv2
    import numpy as np
    files = sorted(glob.glob(_abs(images))) if isinstance(images, str) else [_abs(p) for p in images]
    if not files:
        raise ValueError('no pictures')
    if len(files) > 48:
        files = [files[i] for i in np.linspace(0, len(files) - 1, 48).round().astype(int)]
    tiles = []
    for f in files:
        im = cv2.imread(f, cv2.IMREAD_UNCHANGED)
        if im.ndim == 2:
            im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
        if im.shape[2] == 4:            # alpha over grey, so cut-outs show their edges
            a = im[..., 3:] / 255.0
            im = (im[..., :3] * a + 128 * (1 - a)).astype(np.uint8)
        im = cv2.resize(im, (width, int(im.shape[0] * width / im.shape[1])), interpolation=cv2.INTER_AREA)
        if labels:
            cv2.putText(im, os.path.basename(f), (6, 20), 0, 0.5, (0, 255, 255), 1, cv2.LINE_AA)
        tiles.append(im)
    h = max(t.shape[0] for t in tiles)
    tiles = [cv2.copyMakeBorder(t, 0, h - t.shape[0], 0, 0, cv2.BORDER_CONSTANT) for t in tiles]
    while len(tiles) % cols:
        tiles.append(np.zeros_like(tiles[0]))
    rows = [np.hstack(tiles[i:i + cols]) for i in range(0, len(tiles), cols)]
    out = _abs(out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    cv2.imwrite(out, np.vstack(rows))
    return out


# ---------------------------------------------------------------- Synfig
def synfig_rig(spec: dict, out_dir: str, name: str = 'rig', render: bool = True) -> dict:
    """Build a Synfig document with a real skeleton and (optionally) render it to PNG frames.

    spec: {"width": 1000, "height": 1300, "fps": 24, "seconds": 2, "px_per_unit": 60, "interp": "constant",
           "root_offset": [x, y] or [[t, [x, y]], ...],
           "bones": [{"name": "hips", "parent": null, "origin": [x, y], "angle": 0 or [[t, deg], ...],
                      "length": 1, "width": 0.1}, ...],                   (origins in units, in the parent's frame)
           "parts": [{"name": "torso", "bone": "torso", "file": "torso.png", "tl": [x, y], "br": [x, y], "z": 0}]}
    Part files are relative to out_dir (or absolute); a part's file may be an image list (.lst, see image_list),
    so a drawing timed elsewhere plays on a bone. Returns the .sif path and the frames."""
    out_dir = _abs(out_dir)
    os.makedirs(out_dir, exist_ok=True)
    r = sif.Rig(width=spec.get('width', 1920), height=spec.get('height', 1080), fps=spec.get('fps', 24),
                seconds=spec.get('seconds', 2.0), px_per_unit=spec.get('px_per_unit', 60.0),
                interp=spec.get('interp', 'clamped'))
    ro = spec.get('root_offset', (0.0, 0.0))
    r.root_offset = tuple(ro) if isinstance(ro[0], (int, float)) else [(t, tuple(v)) for t, v in ro]
    for b in spec['bones']:
        a = b.get('angle', 0.0)
        r.bone(b['name'], b.get('parent'), tuple(b['origin']),
               a if isinstance(a, (int, float)) else [tuple(k) for k in a], b.get('length', 1.0), b.get('width', 0.1))
    for p in spec.get('parts', []):
        f = p['file'] if not os.path.isabs(p['file']) else os.path.relpath(p['file'], out_dir)
        r.part(p['name'], p['bone'], f, tuple(p['tl']), tuple(p['br']), p.get('z', 0))
    path = r.save(os.path.join(out_dir, f'{name}.sif'), name=name)
    res = {'sif': path}
    if render:
        res.update(synfig_render(path, os.path.join(out_dir, 'frames', f'{name}.png')))
    return res


def synfig_render(sif_path: str, out_pattern: str, start: str | None = None, end: str | None = None) -> dict:
    """Render a .sif with the synfig command line: out_pattern 'dir/name.png' gives name.0000.png, ...
    start/end are Synfig times ('0', '24f', '1.5s')."""
    sif.render(_abs(sif_path), _abs(out_pattern), start, end)
    stem = os.path.splitext(_abs(out_pattern))[0]
    frames = sorted(glob.glob(stem + '.[0-9][0-9][0-9][0-9].png')) or sorted(glob.glob(stem + '*.png'))
    return {'frames': len(frames), 'first': frames[0] if frames else None, 'last': frames[-1] if frames else None}


def image_list(files: list[str] | str, out: str, fps: int = 24) -> str:
    """Write a Synfig image list (.lst): one picture per frame, so an image sequence (an OpenToonz render, say)
    can be a part of a Synfig rig. files: paths in frame order, or a glob."""
    out = _abs(out)
    files = sorted(glob.glob(_abs(files))) if isinstance(files, str) else [_abs(f) for f in files]
    d = os.path.dirname(out)
    os.makedirs(d, exist_ok=True)
    with open(out, 'w') as fh:
        fh.write(f'FPS {fps}\n' + ''.join(os.path.relpath(f, d) + '\n' for f in files))
    return out


# ---------------------------------------------------------------- OpenToonz
def toonz_xsheet(scene: str, columns: list[dict], camera: list[int] | None = None, fps: int = 24) -> dict:
    """Build an OpenToonz scene: one column per level, each with its exposure (which drawing on which frame).

    columns: [{"name": "face", "path": "/abs/face..png" (an image sequence, '..' before the extension) or a .pli,
               "cells": [1, 1, 2, 2, 0, ...]  or  "timeline": [[0.0, 1], [0.33, 3], ...] with "seconds": 2.1,
               "vectorize": {"threshold": 8, "accuracy": 9, "despeckling": 2, "maxThickness": 40},  (optional:
                             raster drawings into Toonz vector strokes, saved to "pli")
               "pli": "/abs/face.pli"}]
    camera: [w, h] in pixels; a drawing saved at 120 dpi (or with no dpi) then renders 1:1."""
    cols = []
    for c in columns:
        c = dict(c)
        c['path'] = _abs(c['path'])
        if 'pli' in c:
            c['pli'] = _abs(c['pli'])
        if 'timeline' in c:
            c['cells'] = toonz.exposure([tuple(k) for k in c.pop('timeline')], fps, c.pop('seconds', None))
        cols.append(c)
    log = toonz.xsheet({'scene': _abs(scene), 'columns': cols}, camera=tuple(camera) if camera else None)
    return {'scene': _abs(scene), 'log': [l for l in log.splitlines() if l.startswith(('column', 'XSHEET'))]}


def toonz_render(scene: str, out_pattern: str, first: int | None = None, last: int | None = None) -> dict:
    """Render an OpenToonz scene with tcomposer: out_pattern 'dir/name.png' gives name.0001.png, ... (RGBA)."""
    toonz.render(_abs(scene), _abs(out_pattern), (first, last) if first and last else None)
    stem = os.path.splitext(_abs(out_pattern))[0]
    frames = sorted(glob.glob(stem + '.[0-9][0-9][0-9][0-9].png'))
    return {'frames': len(frames), 'first': frames[0] if frames else None, 'last': frames[-1] if frames else None}


# ---------------------------------------------------------------- Blender
def theatre_cut(painting: str, layers: list[dict], out_dir: str, backdrop_dist: float = 10.0,
                frame_frac: float = 0.82, cam: list[float] | None = None, seed: int = 300) -> dict:
    """Cut a painting into toy-theatre flats for blender_stage: layers [{"name", "dist" (m from the camera),
    "poly": [[u, v], ...] painting pixels}]; the backdrop is made from what is left, painted in behind.
    Returns the plane specs, the reference camera and the focal length in painting pixels (so a figure can be
    stood on painting pixel (u, v) at distance d: x = cam_x + (u - cx) d / f, z = cam_z - (v - cy) d / f)."""
    from anim import theatre
    st = theatre.cut(_abs(painting), layers, _abs(out_dir), backdrop_dist=backdrop_dist, frame_frac=frame_frac,
                     cam=tuple(cam or (0.0, -6.0, 1.5)), seed=seed)
    st.pop('at')
    return st


def blender_stage(plan: dict | str, out_dir: str, stills: list[float] | None = None,
                  first: int | None = None, last: int | None = None, background: bool = False,
                  blend: str | None = None) -> dict:
    """Build a 2.5D stage in Blender from a plan (dict, or a path to its JSON; see anim/blender_stage.py: planes,
    pop-ups, image sequences, Grease Pencil ink, camera keys, lights) and render it with Cycles: stills at the
    given seconds, or frames first..last (all if not given). background=True starts the render and returns a job
    id to follow with job_status (a 1080p frame takes about 10 s on 4 CPU cores)."""
    out_dir = _abs(out_dir)
    os.makedirs(out_dir, exist_ok=True)
    if isinstance(plan, dict):
        path = os.path.join(out_dir, 'plan.json')
        with open(path, 'w') as fh:
            json.dump(plan, fh, indent=1)
    else:
        path = _abs(plan)
    cmd = [PY, STAGE, path, out_dir]
    if first and last:
        cmd += ['--frames', str(first), str(last)]
    if stills:
        cmd += ['--still'] + [str(s) for s in stills]
    if blend:
        cmd += ['--blend', _abs(blend)]
    log = os.path.join(out_dir, 'render.log')
    if background:
        fh = open(log, 'w')
        p = subprocess.Popen(cmd, stdout=fh, stderr=subprocess.STDOUT)
        jid = f'job{len(JOBS) + 1}'
        JOBS[jid] = {'proc': p, 'log': log, 'out_dir': out_dir, 'started': time.time()}
        return {'job': jid, 'log': log}
    with open(log, 'w') as fh:
        r = subprocess.run(cmd, stdout=fh, stderr=subprocess.STDOUT)
    if r.returncode != 0:
        raise RuntimeError('blender failed:\n' + open(log).read()[-2000:])
    return {'out_dir': out_dir, 'pictures': sorted(glob.glob(os.path.join(out_dir, '*.png')))[-8:],
            'count': len(glob.glob(os.path.join(out_dir, '*.png')))}


def job_status(job: str) -> dict:
    """How a background render is going: running or done, frames written so far, the end of its log."""
    j = JOBS.get(job)
    if not j:
        raise ValueError(f'no job {job} in this server (jobs: {list(JOBS)})')
    code = j['proc'].poll()
    tail = open(j['log']).read().splitlines()[-4:] if os.path.exists(j['log']) else []
    return {'job': job, 'running': code is None, 'exit_code': code,
            'frames': len(glob.glob(os.path.join(j['out_dir'], 'f_*.png'))),
            'seconds': round(time.time() - j['started']), 'log_tail': tail}


# ---------------------------------------------------------------- this film's puppet
def fuller_action(action: str, seconds: float, out_dir: str, period: float = 1.0, beats: list[float] | None = None,
                  head: str | None = None, scale: float = 0.5, size: list[int] | None = None,
                  feet_at: list[float] | None = None) -> dict:
    """The fuller (Scene 5's laundryman) on his Synfig skeleton: action 'walk' (a cut-out walk cycle, `period`
    seconds for two steps) or 'sniff' (lean in to a smell, recoil, shrug: `beats` = their times). `head` may be an
    image list (.lst) of timed face drawings from OpenToonz. Renders to out_dir/frames."""
    sys.path.insert(0, os.path.join(ROOT, 'film'))
    import rig_fuller as RF
    out_dir = _abs(out_dir)
    os.makedirs(out_dir, exist_ok=True)
    kw = dict(scale=scale, rel=out_dir)
    if size:
        kw['size'] = tuple(size)
    if feet_at:
        kw['feet_at'] = tuple(feet_at)
    if head:
        kw['head_file'] = _abs(head)
    r = RF.rig(seconds, **kw)
    if action == 'walk':
        RF.act_walk(r, seconds, period=period)
    elif action == 'sniff':
        RF.act_sniff(r, seconds, beats=tuple(beats or (0.3, 0.9, 1.5)))
    else:
        raise ValueError("action is 'walk' or 'sniff'")
    path = r.save(os.path.join(out_dir, f'{action}.sif'), name=f'fuller_{action}')
    res = {'sif': path}
    res.update(synfig_render(path, os.path.join(out_dir, 'frames', f'{action}.png')))
    return res


TOOLS = [status, contact_sheet, synfig_rig, synfig_render, image_list, toonz_xsheet, toonz_render, theatre_cut,
         blender_stage, job_status, fuller_action]
