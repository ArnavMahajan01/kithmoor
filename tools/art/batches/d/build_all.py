# Rebuilds every asset in batch D. Each family script runs in its own fresh Blender session and builds its
# assets one by one, each alone in an empty scene, writing <asset>/<asset>.blend, .glb, preview-game.png,
# preview-close.png and stats.json.
#
#   python build_all.py [--blender /path/to/blender] [--no-render] [--samples N] [asset-name ...]
#
# With no --blender, it uses this Python if it has the bpy module (pip install bpy), else `blender` on the PATH.

import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
# family script -> the assets it builds, in the order of ASSET-LIST.md
FAMILIES = {
    "build_fences.py": ['fence-wood', 'fence-picket', 'wall-stone-low'],
    "build_containers.py": ['barrel', 'barrel-open', 'crate', 'crate-stack', 'sack', 'sack-pile'],
    "build_vehicles.py": ['cart', 'wheelbarrow'],
    "build_furniture.py": ['bench', 'table', 'stool'],
    "build_lights_signs.py": ['lamp-post', 'lantern-hanging', 'signpost', 'notice-board'],
    "build_yard.py": ['woodpile', 'hay-bale', 'washing-line', 'ladder', 'flower-pots'],
    "build_wells.py": ['bucket-well', 'trough'],
}
ASSETS = [a for assets in FAMILIES.values() for a in assets]
# triangle budgets from STYLE.md
BUDGET = {
    "fence-wood": 4000,
    "fence-picket": 4000,
    "wall-stone-low": 8000,
    "barrel": 4000,
    "barrel-open": 4000,
    "crate": 4000,
    "crate-stack": 4000,
    "sack": 4000,
    "sack-pile": 4000,
    "cart": 4000,
    "wheelbarrow": 4000,
    "bench": 4000,
    "table": 4000,
    "stool": 4000,
    "lamp-post": 4000,
    "lantern-hanging": 4000,
    "signpost": 4000,
    "notice-board": 4000,
    "woodpile": 4000,
    "hay-bale": 4000,
    "washing-line": 4000,
    "ladder": 4000,
    "flower-pots": 4000,
    "bucket-well": 4000,
    "trough": 4000,
}
# lowest point allowed below the ground (STYLE.md: -0.3), with exceptions explained in REPORT.md
ZMIN = {}


def main():
    args = sys.argv[1:]
    blender = None
    passthrough = []
    names = []
    i = 0
    while i < len(args):
        a = args[i]
        if a == "--blender":
            blender = args[i + 1]
            i += 1
        elif a == "--samples":
            passthrough += [a, args[i + 1]]
            i += 1
        elif a.startswith("--"):
            passthrough.append(a)
        else:
            names.append(a)
        i += 1
    if blender is None:
        try:
            import bpy  # noqa: F401
            runner = lambda script, extra: [sys.executable, script, "--"] + extra
        except ImportError:
            blender = shutil.which("blender")
            if not blender:
                sys.exit("No bpy module and no `blender` on the PATH: pass --blender /path/to/blender")
    if blender:
        runner = lambda script, extra: [blender, "--background", "--factory-startup", "--python", script, "--"] + extra
    failed = []
    for script, assets in FAMILIES.items():
        todo = [a for a in assets if not names or a in names]
        if not todo:
            continue
        t = time.time()
        print(f"== {script}: {', '.join(todo)}", flush=True)
        r = subprocess.run(runner(os.path.join(HERE, script), passthrough + ["--only", ",".join(todo)]), cwd=HERE,
                           capture_output=True, text=True)
        for line in r.stdout.splitlines():
            if any(line.startswith(a + ":") for a in todo):
                print("   " + line, flush=True)
        print(f"   [{time.time() - t:.0f} s]", flush=True)
        if r.returncode != 0:
            failed.append(script)
            print(r.stdout[-3000:], r.stderr[-3000:], sep="\n")
    if failed:
        sys.exit(f"failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
