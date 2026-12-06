# anim: a custom animation MCP server (Synfig, OpenToonz, Blender)

A small studio of open-source animation programs that a model, a script or a person can drive, built for
*Why Ancient Romans Washed Their Clothes in Human Urine* by Obasi Peace.

| Program | What it does here | Driven through |
| --- | --- | --- |
| **Synfig** 1.5 | Rigs cut-out characters on a real skeleton (bones, bone-linked picture parts) and renders their actions to PNG frames with alpha | `sif.py` writes the `.sif`; the `synfig` command line renders it |
| **OpenToonz** (built from source) | Times drawings on an xsheet (which drawing on which frame: expressions, stink lines), vectorizes raster drawings into Toonz vector strokes, renders | its own JavaScript (`toonz/xsheet.js`, run headless by `toonz.py`); `tcomposer` renders |
| **Blender** 5.3 (the `bpy` module) | The 2.5D stage: paintings cut into toy-theatre flats at depth, pop-up cards, image sequences from Synfig and OpenToonz, Grease Pencil ink that draws itself on, cameras, lights; Cycles renders | `blender_stage.py` from a JSON plan; `theatre.py` cuts the flats |

The programs hand work to each other by files: OpenToonz renders the timed face drawings, an image list (`.lst`)
puts that sequence on the Synfig rig's head bone, and the Synfig frames stand on Blender's stage as a card.

## The three ways in

- **MCP server**: `anim/serve.sh` (stdio). The repository's `.mcp.json` registers it as `anim-studio`, so a
  Claude Code session opened at the repository root offers its tools after you approve the server.
- **Command line**: `python -m anim.cli list`, then `python -m anim.cli <tool> '<json args>'` (or `@args.json`),
  run from this production folder with the venv's Python.
- **JavaScript**: `node anim/client.mjs` is a dependency-free MCP client (handshake, tool list, any call):
  `node anim/client.mjs call fuller_action '{"action": "walk", "seconds": 0.5, "out_dir": "out/mcp_test/walk"}'`.
  OpenToonz's own scripting is JavaScript too (`toonz/xsheet.js`).

| Tool | Does |
| --- | --- |
| `status` | which engines are installed |
| `synfig_rig`, `synfig_render` | a skeleton rig from JSON (bones with angle keys, parts on bones) → `.sif` → frames |
| `image_list` | a Synfig `.lst` from an image sequence, so a part can play timed drawings |
| `toonz_xsheet`, `toonz_render` | an OpenToonz scene from columns (cells, or a timeline of `[seconds, drawing]`), optional vectorizing; tcomposer render |
| `theatre_cut` | a painting cut into flats along hand-drawn polygons, the backdrop painted in behind them |
| `blender_stage`, `job_status` | a stage plan rendered (stills, frames, or in the background) |
| `fuller_action` | this film's fuller: `walk` or `sniff` on his Synfig skeleton |
| `contact_sheet` | a grid of frames to look at |

## Files

| File | |
| --- | --- |
| `tools.py` | the tools, plain functions (the server and the CLI both call these) |
| `server.py`, `serve.sh`, `cli.py`, `client.mjs` | MCP server (mcp 2.x `MCPServer`), its launcher, the command line, the Node client |
| `sif.py` | Synfig documents: `Rig`, `Bone`, `Part`, `render()` |
| `toonz.py`, `toonz/xsheet.js` | OpenToonz: run a toonzscript headless, set the camera, render with tcomposer, exposure from a timeline |
| `blender_stage.py` | the Blender stage from a JSON plan (the plan's format is in its docstring) |
| `theatre.py` | a painting into toy-theatre flats |

The production's own uses are in `../film/`: `rig_fuller.py` (the fuller cut into paper parts on his skeleton,
his walk and sniff), `faces_fuller.py` (his five expressions, drawn by hand-made means: warps, lids, creases), and
`pipeline_scene5.py` (the first ten seconds of Scene 5 made with all of it).

## Install (Ubuntu 24.04, no GPU)

```sh
# Synfig, a virtual display for OpenToonz, ffmpeg
sudo apt-get install -y synfig xvfb ffmpeg
# Blender as a Python module, and the MCP SDK (bpy 5.3 needs Python 3.13)
python3.13 -m venv /opt/anim/venv
/opt/anim/venv/bin/pip install bpy mcp numpy pillow opencv-python-headless
# OpenToonz from source (doc/how_to_build_linux.md in its repository), about 40 minutes on 4 cores
sudo apt-get install -y build-essential git cmake pkg-config libboost-all-dev qtbase5-dev libqt5svg5-dev \
  qtscript5-dev qttools5-dev qttools5-dev-tools libqt5opengl5-dev qtmultimedia5-dev libqt5multimedia5-plugins \
  libqt5serialport5-dev libsuperlu-dev liblz4-dev libusb-1.0-0-dev liblzo2-dev libpng-dev libjpeg-dev \
  libglew-dev freeglut3-dev libfreetype6-dev libjson-c-dev libmypaint-dev libopencv-dev libturbojpeg-dev
git clone https://github.com/opentoonz/opentoonz /opt/anim/src-opentoonz
mkdir -p ~/.config/OpenToonz && cp -r /opt/anim/src-opentoonz/stuff ~/.config/OpenToonz/
cd /opt/anim/src-opentoonz/thirdparty/tiff-4.0.3 && ./configure --with-pic --disable-jbig && make -j"$(nproc)"
cd /opt/anim/src-opentoonz/toonz && mkdir build && cd build
cmake ../sources -DWITH_TRANSLATION=OFF -DSUPERLU_INCLUDE_DIR=/usr/include/superlu   # translations break the build here
make -j"$(nproc)"
```

`OPENTOONZ_BIN` (default `/opt/anim/src-opentoonz/toonz/build/bin`), `TOONZROOT` (default
`~/.config/OpenToonz/stuff`) and `ANIM_PYTHON` (default `/opt/anim/venv/bin/python`) point elsewhere if needed.

## What the work taught (numbers from a 4-core CPU container)

- **Synfig**: a top bone must name the canvas's declared root bone (`<bones><bone_root …/></bones>`) as its
  parent, or the file will not load. Parts are Import layers inside Groups whose transformation is a Bone Link
  with base value `-(the bone's rest origin)`. `interp: constant` keys give cut-out animation on twos. An Import
  layer reads a `.lst` image list (`FPS 24` then one file per frame). A 49-frame 1000×1300 walk renders in about 8 s.
- **OpenToonz** needs a display (`xvfb-run -a`; the offscreen Qt platform fails on freeglut). Scripts run with
  `OpenToonz file.toonzscript`. `scene.loadLevel` names the level after its file, so `setCell` must be given
  the returned Level. Rendering from a script hangs headless: save the scene and render with `tcomposer`. Its
  default camera is 1920×1080 on 16×9 in (120 dpi); a drawing renders 1:1 when the camera is set to its size
  and, for vectorized levels, when the raster drawings are saved at 120 dpi (at 72 they come out 1.67× bigger).
  tcomposer's PNGs are straight alpha and match the drawings exactly.
- **Blender**: Cycles on the CPU, not Eevee (software GL makes Eevee about 6× slower here): 1080p at 12
  samples with denoising runs about 10–25 s a frame depending on the stage. Coplanar cut-outs hide each other in
  Cycles, so flats at one depth are set a hair apart. Grease Pencil material colours are linear: the plan's ink
  colours are sRGB and converted.
- **Toy theatre**: with the flats scaled to line up from the reference camera, pans and tilts from there keep
  the picture whole; moving the camera shows the parallax. What the movement uncovers behind a flat is filled
  by mirroring that flat's own picture across its edge (inpainting smeared it into a misty band).
