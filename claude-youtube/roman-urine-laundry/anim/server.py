"""The animation MCP server: Synfig, OpenToonz and Blender as tools a model can call.

    /opt/anim/venv/bin/python -m anim.server          (stdio; run from the production folder)

Registered in the repository's .mcp.json as "anim-studio". The tools are the functions in anim/tools.py; their
docstrings are what the model reads.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from mcp.server.mcpserver import MCPServer   # noqa: E402  (mcp 2.x; FastMCP in 1.x)

from anim import tools                      # noqa: E402

server = MCPServer(
    name='anim-studio',
    instructions=('Cut-out and 2.5D animation. Synfig rigs characters on skeletons (synfig_rig, fuller_action); '
                  'OpenToonz times drawings on an xsheet and vectorizes them (toonz_xsheet, toonz_render; '
                  'image_list hands a rendered sequence to a Synfig part); Blender builds toy-theatre stages from '
                  'paintings with Grease Pencil ink and renders them in Cycles (theatre_cut, blender_stage, '
                  'job_status). Look at the results with contact_sheet. Paths are relative to the production '
                  'folder unless absolute.'))
for fn in tools.TOOLS:
    server.add_tool(fn)


def main():
    server.run('stdio')


if __name__ == '__main__':
    main()
