# Rough outdoor furniture: bench (seat 0.45 m), table (top 0.75 m), stool (three-legged). Fronts face -Y.
#
#   python build_furniture.py [-- --only bench] [--no-render]          (with the bpy module)
#   blender --background --python build_furniture.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import beam, blob, box, cylinder, rod, srgb, vary  # noqa: E402


def build_bench(name):
    """A split-plank bench on splayed, pegged legs, with a worn, paler top."""
    A = kit.Asset(name, __file__, seed=2301)
    B = A.B
    r = random.Random(2301)
    L = 1.6
    for k, dy in enumerate((-0.09, 0.09)):
        box(B["wood"], (L + r.uniform(-0.04, 0.04), 0.17, 0.07), (r.uniform(-0.02, 0.02), dy, 0.43),
            (0, 0, r.uniform(-0.015, 0.015)), vary("#a8835a", 0.06), bevel=0.02, jitter=0.006)
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod(B["wood"], (sx * (L / 2 - 0.25), sy * 0.06, 0.4), (sx * (L / 2 - 0.12), sy * 0.2, 0.0), 0.035, 0.04,
                vary("#8a5a34", 0.06), seg=6)
        blob(B["wood"], (sx * (L / 2 - 0.25), 0.0, 0.47), (0.03, 0.03, 0.01), srgb("#5a3a26"), subdiv=1)
    A.finish(close_dir=(1.0, -1.2), close_elev=28)


def build_table(name):
    A = kit.Asset(name, __file__, seed=2311)
    kit.table(A.B, (0, 0, 0), yaw=0.0, L=1.7, W=0.85, mugs=0)
    r = random.Random(2311)
    for k in range(3):  # a knot or two and a forgotten mug and a knife
        box(A.B["wood"], (0.08, 0.05, 0.004), (r.uniform(-0.6, 0.6), r.uniform(-0.3, 0.3), 0.762),
            colour=srgb("#5a3a26"), bevel=0.001)
    cylinder(A.B["metal"], (0.45, 0.15, 0.76), 0.05, 0.045, 0.13, srgb("#9aa3a8"), seg=8)
    box(A.B["metal"], (0.16, 0.025, 0.006), (-0.2, -0.15, 0.765), (0, 0, 0.4), srgb("#b8bec4"), bevel=0.002)
    box(A.B["wood"], (0.1, 0.03, 0.02), (-0.06, -0.09, 0.77), (0, 0, 0.4), srgb("#5a3a26"), bevel=0.004)
    A.finish(close_dir=(1.0, -1.2), close_elev=30)


def build_stool(name):
    A = kit.Asset(name, __file__, seed=2321)
    B = A.B
    cylinder(B["wood"], (0, 0, 0.42), 0.19, 0.19, 0.06, vary("#a8835a", 0.05), seg=12, smooth=False,
             cap_colour=vary("#b98552", 0.05))
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.3
        rod(B["wood"], (0.1 * math.cos(a), 0.1 * math.sin(a), 0.43), (0.22 * math.cos(a), 0.22 * math.sin(a), 0.0),
            0.03, 0.026, vary("#8a5a34", 0.06), seg=6)
    for k in range(3):
        a0, a1 = 2 * math.pi * k / 3 + 0.3, 2 * math.pi * (k + 1) / 3 + 0.3
        rod(B["wood"], (0.17 * math.cos(a0), 0.17 * math.sin(a0), 0.15), (0.17 * math.cos(a1), 0.17 * math.sin(a1),
            0.15), 0.014, 0.014, vary("#8a5a34", 0.06), seg=4)
    A.finish(close_dir=(1.0, -1.2), close_elev=30)


BUILDERS = {"bench": build_bench, "table": build_table, "stool": build_stool}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
