# Rebuilds every asset in batch C. Each family script runs in its own fresh Blender session and builds its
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
    "build_trees.py": ['tree-oak-1', 'tree-oak-2', 'tree-birch', 'tree-pine-1', 'tree-pine-2', 'tree-fruit'],
    "build_wood.py": ['tree-stump', 'log-fallen'],
    "build_bushes.py": ['bush-1', 'bush-2', 'bush-3'],
    "build_rocks.py": ['rock-1', 'rock-2', 'rock-3', 'rock-4', 'rock-5'],
    "build_grass.py": ['grass-clump-1', 'grass-clump-2', 'grass-clump-3', 'grass-clump-4'],
    "build_flowers.py": ['flowers-1', 'flowers-2', 'flowers-3', 'flowers-4', 'flowers-5'],
    "build_plants.py": ['reeds', 'cattails', 'lily-pads', 'ferns', 'mushrooms'],
}
ASSETS = [a for assets in FAMILIES.values() for a in assets]
# triangle budgets from STYLE.md
BUDGET = {
    "tree-oak-1": 15000,
    "tree-oak-2": 15000,
    "tree-birch": 15000,
    "tree-pine-1": 15000,
    "tree-pine-2": 15000,
    "tree-fruit": 15000,
    "tree-stump": 4000,
    "log-fallen": 4000,
    "reeds": 4000,
    "cattails": 4000,
    "lily-pads": 4000,
    "ferns": 4000,
    "mushrooms": 4000,
    "bush-1": 3000,
    "bush-2": 3000,
    "bush-3": 3000,
    "rock-1": 3000,
    "rock-2": 3000,
    "rock-3": 3000,
    "rock-4": 3000,
    "rock-5": 3000,
    "grass-clump-1": 250,
    "grass-clump-2": 250,
    "grass-clump-3": 250,
    "grass-clump-4": 250,
    "flowers-1": 600,
    "flowers-2": 600,
    "flowers-3": 600,
    "flowers-4": 600,
    "flowers-5": 600,
}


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
