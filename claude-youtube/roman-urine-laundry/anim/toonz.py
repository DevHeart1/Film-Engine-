"""Drive OpenToonz headless: an xsheet built by its own JavaScript, rendered by tcomposer.

OpenToonz is built from source (github.com/opentoonz/opentoonz; see anim/README.md) and needs a display, which
xvfb-run provides. Its script engine runs `OpenToonz file.toonzscript`; scripts build levels and xsheets, and can
vectorize raster drawings into Toonz vector strokes (CenterlineVectorizer). Rendering a scene from a script hangs
headless, so scenes are saved and rendered with tcomposer, OpenToonz's command-line renderer.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
BIN = os.environ.get('OPENTOONZ_BIN', '/opt/anim/src-opentoonz/toonz/build/bin')
STUFF = os.environ.get('TOONZROOT', os.path.expanduser('~/.config/OpenToonz/stuff'))
TEMPLATE = os.path.join(HERE, 'toonz', 'xsheet.js')
CAMERA_DPI = 120.0          # OpenToonz's default camera: 1920 x 1080 px on 16 x 9 inches


def available():
    return os.path.exists(f'{BIN}/OpenToonz') and os.path.exists(f'{BIN}/tcomposer') and shutil.which('xvfb-run')


def _quiet(text):
    noise = ('TOONZROOT not set', 'plugin', 'Plugin', 'walkDirectory', 'PulseAudio', 'Could not parse size',
             'create context', 'XDG_RUNTIME')
    return '\n'.join(l for l in text.splitlines() if l.strip() and not any(n in l for n in noise))


def run_script(js: str, path: str, timeout=600):
    """Run a toonzscript (JavaScript) headless; returns what it printed."""
    with open(path, 'w') as f:
        f.write(js)
    r = subprocess.run(['xvfb-run', '-a', f'{BIN}/OpenToonz', os.path.abspath(path)], capture_output=True,
                       text=True, timeout=timeout)
    return _quiet(r.stdout + r.stderr)


def set_camera(tnz: str, width: int, height: int):
    """Make the scene's camera exactly width x height pixels, so a drawing at the camera's DPI renders 1:1."""
    s = open(tnz).read()
    s = re.sub(r'<cameraSize>\s*[\d.]+ [\d.]+\s*</cameraSize>',
               f'<cameraSize>\n          {width / CAMERA_DPI:.6f} {height / CAMERA_DPI:.6f} \n        </cameraSize>', s, count=1)
    s = re.sub(r'<cameraRes>\s*\d+ \d+\s*</cameraRes>',
               f'<cameraRes>\n          {width} {height} \n        </cameraRes>', s, count=1)
    open(tnz, 'w').write(s)


def xsheet(spec: dict, camera=None, timeout=600):
    """Build and save a scene from spec (see toonz/xsheet.js). camera=(w, h) sets the camera in pixels."""
    work = os.path.dirname(os.path.abspath(spec['scene']))
    os.makedirs(work, exist_ok=True)
    js = 'var SPEC = ' + json.dumps(spec) + ';\n' + open(TEMPLATE).read()
    name = os.path.splitext(os.path.basename(spec['scene']))[0]
    log = run_script(js, os.path.join(work, f'{name}.toonzscript'), timeout)
    if 'XSHEET_OK' not in log or not os.path.exists(spec['scene']):
        raise RuntimeError(f'OpenToonz script failed:\n{log[-3000:]}')
    if camera:
        set_camera(spec['scene'], *camera)
    return log


def render(tnz: str, out_pattern: str, frames=None, threads=2, timeout=1800):
    """Render a scene with tcomposer: out_pattern 'dir/name.png' gives name.0001.png, ... (RGBA)."""
    os.makedirs(os.path.dirname(os.path.abspath(out_pattern)), exist_ok=True)
    cmd = ['xvfb-run', '-a', f'{BIN}/tcomposer', os.path.abspath(tnz), '-o', os.path.abspath(out_pattern),
           '-nthreads', str(threads), '-TOONZROOT', STUFF]
    if frames:
        cmd += ['-range', str(frames[0]), str(frames[1])]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    log = _quiet(r.stdout + r.stderr)
    if 'completed' not in log:
        raise RuntimeError(f'tcomposer failed:\n{log[-3000:]}')
    return log


def exposure(timeline, fps=24, seconds=None):
    """An xsheet column from [(start_s, drawing), ...]: each drawing held until the next starts."""
    n = int(round((seconds if seconds is not None else timeline[-1][0] + 1) * fps))
    cells = [0] * n
    for i, (t, d) in enumerate(timeline):
        a = int(round(t * fps))
        b = int(round(timeline[i + 1][0] * fps)) if i + 1 < len(timeline) else n
        for r in range(max(a, 0), min(b, n)):
            cells[r] = d
    return cells
