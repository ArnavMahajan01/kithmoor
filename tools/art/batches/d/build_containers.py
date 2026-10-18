# Containers: barrel, barrel-open (one with water, one heaped with apples), crate, crate-stack, sack, sack-pile.
#
#   python build_containers.py [-- --only barrel] [--no-render]          (with the bpy module)
#   blender --background --python build_containers.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, beam, blob, box, cylinder, moss_fn, rod, srgb, stave_barrel, stone_colour, tube,  # noqa
                 vary)


def asset(name, seed, fn, elev=28):
    A = kit.Asset(name, __file__, seed=seed)
    A.preview_scale = 1.3  # small props: frame a little looser in the previews
    fn(A.B, random.Random(seed), A)
    A.finish(close_dir=(1.0, -1.2), close_elev=elev)


def barrel(B, r, A):
    stave_barrel(B, (0, 0, 0), yaw=0.3)


def barrel_open(B, r, A):
    """Two open barrels as pieces: one full of rain water, one heaped with apples."""
    stave_barrel(A.piece("water", (-0.4, 0, 0)), (0, 0, 0), open_top="water", yaw=0.2)
    stave_barrel(A.piece("apples", (0.4, 0, 0)), (0, 0, 0), open_top="apples", yaw=1.1, colour="#9c6a45")


def planked_crate(B, r, p, s=0.7, yaw=0.0, colour="#b98552"):
    """A crate of horizontal planks with corner battens and a lid of boards."""
    p = np.asarray(p, float)
    R = kit.transform((0, 0, yaw))[0]
    box(B["wood"], (s - 0.06, s - 0.06, s - 0.06), p + [0, 0, s / 2], (0, 0, yaw), srgb("#5a3a26"), bevel=0.01)
    for face in range(4):
        ang = yaw + face * math.pi / 2
        nrm = np.array([math.cos(ang), math.sin(ang), 0])
        for k in range(3):
            z = 0.02 + (k + 0.5) * (s - 0.04) / 3
            box(B["wood"], (s - 0.02, 0.03, (s - 0.04) / 3 - 0.015), p + nrm * (s / 2 - 0.02) + [0, 0, z],
                (0, 0, ang + math.pi / 2), vary(colour, 0.08), bevel=0.008)
        for sgn in (-1, 1):  # corner battens
            side = np.array([-nrm[1], nrm[0], 0])
            box(B["wood"], (0.08, 0.035, s), p + nrm * (s / 2 + 0.0) + side * sgn * (s / 2 - 0.05) + [0, 0, s / 2],
                (0, 0, ang + math.pi / 2), vary("#8a5a34", 0.06), bevel=0.01)
    for k in range(4):
        x = -s / 2 + (k + 0.5) * s / 4
        box(B["wood"], (s / 4 - 0.012, s, 0.03), p + R @ np.array([x, 0, 0]) + [0, 0, s + 0.005], (0, 0, yaw),
            vary(colour, 0.08), bevel=0.008)
    for sgn in (-1, 1):
        box(B["wood"], (s - 0.05, 0.07, 0.03), p + R @ np.array([0, sgn * (s / 2 - 0.08), 0]) + [0, 0, s + 0.03],
            (0, 0, yaw), vary("#8a5a34", 0.06), bevel=0.008)
    for a in range(4):  # nail heads
        q = p + R @ np.array([(-1) ** a * (s / 2 - 0.05), (-1) ** (a // 2) * (s / 2 - 0.08), 0]) + [0, 0, s + 0.05]
        blob(B["metal"], q, (0.012, 0.012, 0.006), srgb(IRON[0]), subdiv=1)


def crate(B, r, A):
    planked_crate(B, r, (0, 0, 0), 0.7, 0.2)


def crate_stack(B, r, A):
    planked_crate(B, r, (-0.2, 0, 0), 0.72, 0.1)
    planked_crate(B, r, (0.55, -0.1, 0), 0.62, -0.25, colour="#a8835a")
    planked_crate(B, r, (-0.12, 0.05, 0.75), 0.6, 0.45, colour="#c99a62")


def grain_sack(B, r, p, s=1.0, yaw=0.0, colour="#c9b48a", lying=False):
    """A soft, lumpy grain sack: a slumped body, a tied neck with a gathered top, a seam."""
    p = np.asarray(p, float)
    col = vary(colour, 0.06)
    if lying:
        blob(B["cloth"], p + [0, 0, 0.17 * s], (0.38 * s, 0.24 * s, 0.17 * s), col, subdiv=2, jitter=0.07,
             rot=(0, 0, yaw), flat=False, centre=p + [0, 0, 0.17 * s], normal_soft=0.6)
        R = kit.transform((0, 0, yaw))[0]
        blob(B["cloth"], p + R @ np.array([0.4 * s, 0, 0.13 * s]), (0.09 * s, 0.08 * s, 0.07 * s), col * 0.92, subdiv=1)
        return
    blob(B["cloth"], p + [0, 0, 0.2 * s], (0.25 * s, 0.21 * s, 0.22 * s), col, subdiv=2, jitter=0.07, rot=(0, 0, yaw),
         flat=False, centre=p + [0, 0, 0.25 * s], normal_soft=0.6)
    blob(B["cloth"], p + [0, 0, 0.4 * s], (0.2 * s, 0.17 * s, 0.13 * s), col * 1.02, subdiv=2, jitter=0.07,
         rot=(0, 0, yaw), flat=False, centre=p + [0, 0, 0.3 * s], normal_soft=0.6)
    cylinder(B["cloth"], p + [0, 0, 0.5 * s], 0.06 * s, 0.07 * s, 0.05 * s, srgb("#8a6a3a"), seg=8)
    blob(B["cloth"], p + [0, 0, 0.58 * s], (0.1 * s, 0.09 * s, 0.06 * s), col * 0.95, subdiv=1, jitter=0.15)


def sack(B, r, A):
    grain_sack(B, r, (0, 0, 0))


def sack_pile(B, r, A):
    for (x, y, yaw, lying, c) in ((-0.3, 0, 0.3, True, "#c9b48a"), (0.35, 0.05, -0.4, True, "#b8a27a"),
                                  (0.0, 0.4, 1.4, True, "#d6c49a"), (0.05, 0.05, 0.9, True, "#c9b48a")):
        grain_sack(B, r, (x, y, 0.3 if (x, y) == (0.05, 0.05) else 0), 1.0, yaw, c, lying)
    grain_sack(B, r, (0.6, -0.35, 0), 0.9, 0.2, "#b8a27a")
    for k in range(12):  # spilled grain
        blob(B["thatch"], (r.uniform(0.6, 0.9), r.uniform(-0.6, -0.4), 0.0), (0.03, 0.02, 0.01), srgb("#d3ad62"),
             subdiv=1)


BUILDERS = {
    "barrel": lambda n: asset(n, 2101, barrel),
    "barrel-open": lambda n: asset(n, 2111, barrel_open),
    "crate": lambda n: asset(n, 2121, crate),
    "crate-stack": lambda n: asset(n, 2131, crate_stack),
    "sack": lambda n: asset(n, 2141, sack),
    "sack-pile": lambda n: asset(n, 2151, sack_pile),
}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
