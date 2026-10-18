# Water things: bucket-well (the well's bucket with its rope) and trough (a hewn stone water trough).
#
#   python build_wells.py [-- --only trough] [--no-render]          (with the bpy module)
#   blender --background --python build_wells.py -- [--only ...] [--no-render]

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
    fn(A.B, random.Random(seed), A)
    A.finish(close_dir=(1.0, -1.2), close_elev=elev)


def bucket_well(B, r, A):
    """The well bucket: coopered, two iron bands, an iron bail handle and a length of rope tied on and coiled."""
    h, rad = 0.36, 0.19
    stave_barrel(B, (0, 0, 0), h=h, r=rad * 0.88, bulge=0.0, staves=12, hoops=(0.18, 0.82), open_top="water",
                 colour="#9c6a45")
    arc = [np.array([rad * 0.92 * math.cos(a), 0, h + 0.03 + 0.14 * math.sin(a)]) for a in np.linspace(0, math.pi, 9)]
    tube(B["metal"], arc, 0.012, srgb(IRON[0]), seg=4)
    for sgn in (-1, 1):
        blob(B["metal"], (sgn * rad * 0.92, 0, h + 0.02), (0.02, 0.02, 0.02), srgb(IRON[0]), subdiv=1)
    top = np.array([0, 0, h + 0.17])
    tube(B["cloth"], [top, top + [0.05, 0.05, 0.08], top + [0.25, 0.15, 0.0], (0.45, 0.2, 0.03)], 0.016,
         srgb("#c9a774"), seg=4)
    kit.rope_coil(B, (0.55, 0.1, 0.0), r=0.16, turns=3, thick=0.018)


def trough(B, r, A):
    """A hewn stone water trough: thick walls, water inside, moss creeping up from the ground, a dipper."""
    L, W, H = 1.6, 0.65, 0.55
    moss = moss_fn(1.0, 0.0, 0.35, seed=4, scale=4)
    box(B["stone"], (L, W, 0.14), (0, 0, 0.07), colour=stone_colour(), bevel=0.04, colour_fn=moss)
    for sgn in (-1, 1):
        box(B["stone"], (L, 0.13, H), (0, sgn * (W / 2 - 0.065), H / 2), (0, 0, 0), stone_colour(), bevel=0.05,
            jitter=0.012, colour_fn=moss)
        box(B["stone"], (0.13, W - 0.2, H), (sgn * (L / 2 - 0.065), 0, H / 2), (0, 0, 0), stone_colour(), bevel=0.05,
            jitter=0.012, colour_fn=moss)
    box(B["water"], (L - 0.24, W - 0.24, 0.02), (0, 0, H - 0.1), colour=srgb(kit.WATER[1]), bevel=0.005)
    box(B["stone"], (L - 0.24, W - 0.24, 0.02), (0, 0, 0.15), colour=srgb("#4a4440"), bevel=0.005)
    cylinder(B["wood"], (0.5, 0.35, H), 0.07, 0.07, 0.08, vary("#8a5a34"), seg=8)
    rod(B["wood"], (0.5, 0.35, H + 0.05), (0.75, 0.55, H + 0.08), 0.015, 0.015, vary("#8a5a34"), seg=4)
    for k in range(8):
        a = r.uniform(0, 6.28)
        kit.tuft(B, (L / 2 * 1.15 * math.cos(a), W / 2 * 1.4 * math.sin(a), 0), r.uniform(0.15, 0.3), blades=4)


BUILDERS = {
    "bucket-well": lambda n: asset(n, 2161, bucket_well),
    "trough": lambda n: asset(n, 2171, trough),
}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
