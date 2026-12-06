"""The same tools from the command line.

    python -m anim.cli list                                   # the tools and what they do
    python -m anim.cli status
    python -m anim.cli synfig_rig '{"spec": {...}, "out_dir": "out/rig/test"}'
    python -m anim.cli blender_stage @plan_args.json          # arguments from a JSON file

Arguments are one JSON object (inline, or @file); the result is printed as JSON.
"""
import inspect
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from anim import tools   # noqa: E402


def main(argv):
    by_name = {f.__name__: f for f in tools.TOOLS}
    if not argv or argv[0] in ('-h', '--help', 'list'):
        for f in tools.TOOLS:
            doc = (f.__doc__ or '').strip().splitlines()[0]
            print(f'{f.__name__}{inspect.signature(f)}\n    {doc}')
        return 0
    name = argv[0]
    if name not in by_name:
        print(f'no tool {name}; try: list', file=sys.stderr)
        return 2
    args = {}
    if len(argv) > 1:
        a = argv[1]
        args = json.load(open(a[1:])) if a.startswith('@') else json.loads(a)
    print(json.dumps(by_name[name](**args), indent=1, default=str))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
