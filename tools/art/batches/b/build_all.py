# Rebuilds every asset in batch B. Each family script runs in its own fresh Blender session and builds its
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
    "build_tavern.py": ['tavern'],
    "build_chapel.py": ['chapel'],
    "build_well.py": ['well'],
    "build_square.py": ['square-pieces'],
    "build_farm.py": ['farm-pieces'],
    "build_river.py": ['river-pieces'],
}
ASSETS = [a for assets in FAMILIES.values() for a in assets]
# triangle budgets from STYLE.md
BUDGET = {
    "tavern": 120000,
    "chapel": 120000,
    "well": 20000,
    "square-pieces": 20000,
    "farm-pieces": 90000,
    "river-pieces": 20000,
}
# lowest point allowed below the ground (STYLE.md: -0.3), with exceptions explained in REPORT.md
ZMIN = {'river-pieces': -1.7}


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
