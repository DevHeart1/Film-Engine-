"""Write Synfig documents (.sif) for cut-out characters on a real Synfig skeleton.

A rig is a tree of bones (Synfig's Skeleton layer). Each picture part is an Import layer inside a Group whose
transformation is a Bone Link to its bone, so turning a bone turns everything below it, exactly as rigging the
character in Synfig Studio would. Angles are keyframed as waypoints; the synfig command line renders the result
to PNG frames with alpha.

Units: Synfig works in units (60 pixels a unit by default) with y up. Parts are given in the pixel coordinates of
their source picture (y down); `Rig` converts.
"""
from __future__ import annotations

import hashlib
import math
import os
import subprocess
from dataclasses import dataclass, field
from xml.sax.saxutils import escape


def _guid(name: str) -> str:
    return hashlib.md5(name.encode()).hexdigest().upper()


def _vec(x, y):
    return f'<vector><x>{x:.6f}</x><y>{y:.6f}</y></vector>'


def _real(v):
    return f'<real value="{v:.6f}"/>'


def _angle_param(keys, fps, interp='clamped'):
    """A constant angle, or an animated one from [(time_s, degrees), ...]. interp 'constant' steps from key to key
    (cut-out animation on twos); 'clamped' eases between them."""
    if isinstance(keys, (int, float)):
        return f'<angle value="{keys:.6f}"/>'
    if len(keys) == 1:
        return f'<angle value="{keys[0][1]:.6f}"/>'
    w = ''.join(f'<waypoint time="{_t(t, fps)}" before="{interp}" after="{interp}"><angle value="{a:.6f}"/></waypoint>'
                for t, a in keys)
    return f'<animated type="angle">{w}</animated>'


def _vector_param(keys, fps, interp='clamped'):
    if isinstance(keys, tuple):
        return _vec(*keys)
    if len(keys) == 1:
        return _vec(*keys[0][1])
    w = ''.join(f'<waypoint time="{_t(t, fps)}" before="{interp}" after="{interp}">{_vec(*v)}</waypoint>'
                for t, v in keys)
    return f'<animated type="vector">{w}</animated>'


def _t(seconds, fps):
    # Synfig accepts frame counts with an 'f' suffix; keyed on exact frames so renders are reproducible
    return f'{int(round(seconds * fps))}f'


@dataclass
class Bone:
    name: str
    parent: str | None
    origin: tuple          # rest position, in the parent's frame (units); the root bone's is in canvas units
    angle: list | float = 0.0   # degrees, or [(t, deg)] keys; the rest pose is 0 for every bone
    length: float = 1.0
    width: float = 0.1


@dataclass
class Part:
    name: str
    bone: str
    file: str              # PNG with alpha, relative to the .sif
    tl: tuple              # canvas units, at rest
    br: tuple
    z: int = 0             # stacking: higher is drawn later (in front)


@dataclass
class Rig:
    """A character: bones and the picture parts linked to them."""
    width: int = 1920
    height: int = 1080
    fps: int = 24
    seconds: float = 2.0
    px_per_unit: float = 60.0
    bones: list = field(default_factory=list)
    parts: list = field(default_factory=list)
    root_offset: list | tuple = (0.0, 0.0)   # canvas units, or [(t, (x, y))] keys: moves the whole character
    interp: str = 'clamped'                  # 'constant' for stepped (on twos) cut-out motion

    # --- building -------------------------------------------------------------------------------------------
    def bone(self, name, parent, origin, angle=0.0, length=1.0, width=0.1):
        self.bones.append(Bone(name, parent, origin, angle, length, width))
        return self

    def part(self, name, bone, file, tl, br, z=0):
        self.parts.append(Part(name, bone, file, tl, br, z))
        return self

    def world_rest(self, name):
        """A bone's rest position in canvas units (every rest angle is 0, so origins simply add up)."""
        b = {x.name: x for x in self.bones}[name]
        x, y = b.origin
        while b.parent:
            b = {x.name: x for x in self.bones}[b.parent]
            x, y = x + b.origin[0], y + b.origin[1]
        return x, y

    # --- writing --------------------------------------------------------------------------------------------
    def _bone_xml(self, b: Bone):
        # a top bone leaves its parent out: Synfig then hangs it from its root bone
        pg = _guid('bone:' + b.parent) if b.parent else _guid('synfig-root-bone')
        parent = f'<parent><bone_valuenode type="bone_object" guid="{pg}"/></parent>'
        return (f'<bone type="bone_object" guid="{_guid("bone:" + b.name)}">'
                f'<name><string>{escape(b.name)}</string></name>'
                f'{parent}'
                f'<origin>{_vec(*b.origin)}</origin>'
                f'<angle>{_angle_param(b.angle, self.fps, self.interp)}</angle>'
                f'<scalelx>{_real(1.0)}</scalelx>'
                f'<width>{_real(b.width)}</width>'
                f'<scalex>{_real(1.0)}</scalex>'
                f'<tipwidth>{_real(b.width)}</tipwidth>'
                f'<bone_depth>{_real(0.0)}</bone_depth>'
                f'<length>{_real(b.length)}</length>'
                f'</bone>')

    def _skeleton_layer(self):
        # parents must be defined before their children
        done, order = set(), []
        while len(order) < len(self.bones):
            for b in self.bones:
                if b.name not in done and (b.parent is None or b.parent in done):
                    order.append(b)
                    done.add(b.name)
        entries = ''.join(f'<entry>{self._bone_xml(b)}</entry>' for b in order)
        return ('<layer type="skeleton" active="true" exclude_from_rendering="true" version="0.1" desc="skeleton">'
                f'<param name="z_depth">{_real(0)}</param><param name="amount">{_real(1)}</param>'
                '<param name="name"><string>skeleton</string></param>'
                f'<param name="bones"><static_list type="bone_object">{entries}</static_list></param></layer>')

    def _part_layer(self, p: Part):
        ox, oy = self.world_rest(p.bone)
        imp = ('<layer type="import" active="true" exclude_from_rendering="false" version="0.1" '
               f'desc="{escape(p.name)}">'
               f'<param name="z_depth">{_real(0)}</param><param name="amount">{_real(1)}</param>'
               '<param name="blend_method"><integer value="0"/></param>'
               f'<param name="tl">{_vec(*p.tl)}</param><param name="br">{_vec(*p.br)}</param>'
               '<param name="c"><integer value="3"/></param>'
               f'<param name="gamma_adjust">{_real(1)}</param>'
               f'<param name="filename"><string>{escape(p.file)}</string></param>'
               '<param name="time_offset"><time value="0s"/></param></layer>')
        # the part is drawn at rest in canvas coordinates; the base value takes it into its bone's frame,
        # so at rest the bone's matrix brings it back exactly where it was drawn
        link = ('<bone_link type="transformation">'
                f'<bone><bone_valuenode type="bone_object" guid="{_guid("bone:" + p.bone)}"/></bone>'
                '<base_value><composite type="transformation">'
                f'<offset>{_vec(-ox, -oy)}</offset><angle><angle value="0"/></angle>'
                f'<skew_angle><angle value="0"/></skew_angle><scale>{_vec(1, 1)}</scale>'
                '</composite></base_value>'
                '<translate><bool value="true"/></translate><rotate><bool value="true"/></rotate>'
                '<skew><bool value="true"/></skew><scale_x><bool value="true"/></scale_x>'
                '<scale_y><bool value="true"/></scale_y></bone_link>')
        return self._group(p.name, imp, link)

    @staticmethod
    def _group(desc, inner, transformation, origin=(0.0, 0.0)):
        return ('<layer type="group" active="true" exclude_from_rendering="false" version="0.3" '
                f'desc="{escape(desc)}">'
                f'<param name="z_depth">{_real(0)}</param><param name="amount">{_real(1)}</param>'
                '<param name="blend_method"><integer value="0"/></param>'
                f'<param name="origin">{_vec(*origin)}</param>'
                f'<param name="transformation">{transformation}</param>'
                f'<param name="canvas"><canvas>{inner}</canvas></param>'
                f'<param name="time_dilation">{_real(1)}</param>'
                '<param name="time_offset"><time value="0s"/></param>'
                '<param name="children_lock"><bool value="false"/></param>'
                f'<param name="outline_grow">{_real(0)}</param>'
                '<param name="z_range"><bool value="false"/></param>'
                '<param name="z_range_position"><real value="0"/></param>'
                '<param name="z_range_depth"><real value="0"/></param>'
                '<param name="z_range_blur"><real value="0"/></param></layer>')

    def to_xml(self, name='rig'):
        hw, hh = self.width / self.px_per_unit / 2, self.height / self.px_per_unit / 2
        parts = ''.join(self._part_layer(p) for p in sorted(self.parts, key=lambda p: p.z))
        body = self._skeleton_layer() + parts
        move = ('<composite type="transformation">'
                f'<offset>{_vector_param(self.root_offset, self.fps, self.interp)}</offset><angle><angle value="0"/></angle>'
                f'<skew_angle><angle value="0"/></skew_angle><scale>{_vec(1, 1)}</scale></composite>')
        whole = self._group(name, body, move)
        return ('<?xml version="1.0" encoding="UTF-8"?>\n'
                f'<canvas version="1.2" width="{self.width}" height="{self.height}" xres="2834.645669" '
                f'yres="2834.645669" gamma-r="1" gamma-g="1" gamma-b="1" view-box="{-hw:.6f} {hh:.6f} {hw:.6f} {-hh:.6f}" '
                f'antialias="1" fps="{self.fps}" begin-time="0f" end-time="{_t(self.seconds, self.fps)}" '
                f'bgcolor="0 0 0 0"><name>{escape(name)}</name>'
                # Synfig's root bone, declared once so that top bones can name it as their parent
                f'<bones><bone_root type="bone_object" guid="{_guid("synfig-root-bone")}"/></bones>'
                f'{whole}</canvas>\n')

    def save(self, path, name='rig'):
        with open(path, 'w') as f:
            f.write(self.to_xml(name))
        return path


def render(sif_path, out_pattern, start=None, end=None, threads=4, timeout=3600):
    """Render with the synfig command line to PNG frames (alpha kept). out_pattern like 'frames/walk.png'
    gives walk.0000.png, walk.0001.png, ..."""
    os.makedirs(os.path.dirname(os.path.abspath(out_pattern)), exist_ok=True)
    cmd = ['synfig', '-i', sif_path, '-t', 'png', '-o', out_pattern, '-T', str(threads), '-q',
           '--sequence-separator', '.']
    if start is not None:
        cmd += ['--start-time', str(start)]
    if end is not None:
        cmd += ['--end-time', str(end)]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0:
        raise RuntimeError(f'synfig failed ({r.returncode}): {r.stderr[-2000:]}')
    return r


def px_to_units(x, y, src_w, src_h, scale, anchor_px, anchor_units, ppu=60.0):
    """Map a pixel of a source picture (y down) to canvas units, the picture drawn at `scale` with the source
    pixel `anchor_px` placed at `anchor_units`."""
    ax, ay = anchor_px
    ux, uy = anchor_units
    return ux + (x - ax) * scale / ppu, uy - (y - ay) * scale / ppu


def deg_wave(times, amp, phase=0.0, period=1.0, offset=0.0):
    return [(t, offset + amp * math.sin(2 * math.pi * (t / period + phase))) for t in times]
