#!/bin/sh
# Start the animation MCP server (stdio) with a Python that has the mcp package (and bpy, for Blender).
# ANIM_PYTHON overrides; the default is the venv the README's install steps make.
HERE=$(cd "$(dirname "$0")" && pwd)
PY=${ANIM_PYTHON:-/opt/anim/venv/bin/python}
[ -x "$PY" ] || PY=python3
cd "$HERE/.." && exec "$PY" -m anim.server
