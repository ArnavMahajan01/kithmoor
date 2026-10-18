# Bushes: bush-1 (round), bush-2 (flowering, pink and white), bush-3 (low spreading shrub).
# Built from overlapping leaf clumps whose normals point away from the bush's centre so each bush lights as one
# soft mass, darker underneath; a few woody stems show at the foot.
#
#   python build_bushes.py [-- --only bush-1] [--no-render]          (with the bpy module)
#   blender --background --python build_bushes.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import FLOWERS, blob, leaf_clump, mix, rod, srgb, vary  # noqa: E402


def bush(name, seed, size, clumps, rad, cols, light, flowers=None, n_flowers=0, inner=4, stems=5):
    A = kit.Asset(name, __file__, seed=seed)
    B = A.B
    r = random.Random(seed)
    sx, sy, sz = size
    centre = np.array([0, 0, sz * 0.45])
    lo, hi = 0.0, sz
    for k in range(stems):
        a = r.uniform(0, 6.28)
        rod(B["bark"], (0.05 * math.cos(a), 0.05 * math.sin(a), -0.05),
            (sx * 0.3 * math.cos(a), sy * 0.3 * math.sin(a), sz * 0.45), 0.035, 0.015, vary("#5a3a26", 0.06), seg=5)
    golden = math.pi * (3 - math.sqrt(5))
    surf = []
    for k in range(clumps):
        zf = 1 - 1.5 * (k + 0.5) / clumps
        rr = math.sqrt(max(0.0, 1 - zf * zf))
        a = golden * k + r.uniform(-0.25, 0.25)
        d = np.array([rr * math.cos(a) * sx / 2, rr * math.sin(a) * sy / 2, zf * sz / 2 * 0.9])
        p = centre + d * r.uniform(0.75, 0.92)
        p[2] = max(p[2], rad * 0.55)
        surf.append(p)
        leaf_clump(B, p, rad * r.uniform(0.85, 1.15), vary(r.choice(cols), 0.05), centre, lo, hi, r, light=light,
                   flat_y=0.85)
    for k in range(inner):
        p = centre + np.array([r.uniform(-0.2, 0.2) * sx, r.uniform(-0.2, 0.2) * sy, r.uniform(-0.1, 0.1) * sz])
        leaf_clump(B, p, rad * 1.6, vary(cols[0], 0.04), centre, lo, hi, r, light=light)
    for k in range(n_flowers):
        p = surf[r.randrange(len(surf))]
        d = p - centre
        d = d / np.linalg.norm(d)
        q = p + d * rad * r.uniform(0.75, 0.95) + np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.3, 1)]) \
            * rad * 0.3
        if q[2] < sz * 0.25:
            continue
        blob(B["flower"], q, (0.075, 0.075, 0.05), vary(r.choice(flowers), 0.06), subdiv=1, jitter=0.1)
    for k in range(10):
        a = r.uniform(0, 6.28)
        kit.tuft(B, (sx * 0.55 * math.cos(a), sy * 0.55 * math.sin(a), 0), r.uniform(0.12, 0.28), blades=4)
    A.finish(close_dir=(1.0, -1.2), close_elev=25)


def build_bush_1(name):
    bush(name, 131, (1.4, 1.3, 1.15), 18, 0.33, ["#2e6b3a", "#3f7f3a", "#356b35"], "#7fc24a")


def build_bush_2(name):
    pink = mix(srgb(FLOWERS["poppy"]), srgb(FLOWERS["daisy"]), 0.62)
    bush(name, 141, (1.6, 1.4, 1.4), 18, 0.36, ["#2a5a3a", "#3f7f3a", "#2e6b3a"], "#8cc34a",
         flowers=[pink, pink * 1.05, srgb(FLOWERS["daisy"]), mix(pink, srgb("#fbf6ea"), 0.4)], n_flowers=48)


def build_bush_3(name):
    bush(name, 151, (2.4, 1.7, 0.6), 16, 0.32, ["#24503a", "#2e6b3a", "#3f7f3a"], "#6fae40", inner=3, stems=6)


BUILDERS = {"bush-1": build_bush_1, "bush-2": build_bush_2, "bush-3": build_bush_3}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
