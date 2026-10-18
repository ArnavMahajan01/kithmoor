# Rocks: rock-1 (small) to rock-5 (a boulder). Squashed spheres sliced by a few random planes into big flat facets,
# with softly rounded edges between them (smooth normals); mossy on top, darker at the foot; the larger ones sit in
# grass, the boulder has a smaller stone leaning on it.
#
#   python build_rocks.py [-- --only rock-3] [--no-render]          (with the bpy module)
#   blender --background --python build_rocks.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import rock  # noqa: E402

WARM = ["#a8a294", "#8f8a80", "#b8b2a4", "#9a9284"]


def rocks(name, seed, size, moss, sub, grass, extra=None, cols=None, squash=0.7, cuts=9):
    A = kit.Asset(name, __file__, seed=seed)
    B = A.B
    r = random.Random(seed)
    P = rock(B, (0, 0, 0), size, seed, moss=moss, cols=cols or WARM, sub=sub, squash=squash, cuts=cuts)
    if extra:
        for (dx, dy, s) in extra:
            rock(B, (dx * size, dy * size, 0), size * s, seed + 7, moss=moss * 0.8, cols=cols or WARM, sub=sub - 1,
                 squash=0.8)
    if grass:
        rx, ry = np.ptp(P[:, 0]) / 2, np.ptp(P[:, 1]) / 2
        for k in range(grass):
            a = r.uniform(0, 6.28)
            d = r.uniform(0.85, 1.15)
            kit.tuft(B, (rx * d * math.cos(a), ry * d * math.sin(a), 0), r.uniform(0.15, 0.32) * min(1.5, size),
                     blades=5)
    A.preview_scale = 1.0
    A.finish(close_dir=(1.0, -1.2), close_elev=24)


BUILDERS = {
    "rock-1": lambda n: rocks(n, 161, 0.32, 0.25, 3, 0, cuts=10),
    "rock-2": lambda n: rocks(n, 171, 0.6, 0.4, 3, 6, cuts=7),
    "rock-3": lambda n: rocks(n, 181, 1.0, 0.55, 3, 12, cols=["#8f8a80", "#7f7b72", "#5d6f86", "#93a3b5"]),
    "rock-4": lambda n: rocks(n, 191, 1.5, 0.6, 4, 18, squash=0.6, cuts=9),
    "rock-5": lambda n: rocks(n, 201, 2.3, 0.7, 4, 26, extra=[(0.85, -0.55, 0.38)], squash=0.72, cuts=10),
}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
