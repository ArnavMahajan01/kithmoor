# Grass clumps for instancing (thousands are placed in the game): grass-clump-1 (short), grass-clump-2 (tall),
# grass-clump-3 (dry, yellow), grass-clump-4 (with seed heads). 20-24 curved, tapering blades of 3 segments each
# (front and back faces, so a renderer that flips back-face normals does not turn them black),
# bending outward from the clump's middle; dark at the root, light at the tip; every normal points straight up so
# the whole clump lights like the ground it stands on. Each is under 250 triangles.
#
#   python build_grass.py [-- --only grass-clump-1] [--no-render]          (with the bpy module)
#   blender --background --python build_grass.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import add_world, curved_blade, mix, srgb, vary  # noqa: E402


def clump(B, r, n, h, cols, tip, bend, width, spread=0.08, segs=3):
    for k in range(n):
        a = 2 * math.pi * (k + r.uniform(-0.4, 0.4)) / n
        off = spread * math.sqrt(r.random())
        base = np.array([off * math.cos(a), off * math.sin(a), -0.01])
        out = np.array([math.cos(a + r.uniform(-0.6, 0.6)), math.sin(a + r.uniform(-0.6, 0.6))])
        hh = r.uniform(*h) * (1 - 0.35 * off / spread)
        col = vary(r.choice(cols), 0.06, 0.01)
        curved_blade(B, base, out, hh, width * r.uniform(0.8, 1.2), r.uniform(*bend), col, segs=segs,
                     tip_col=np.clip(mix(col, srgb(tip), 0.55) * 1.04, 0, 1))


def seed_head(B, r, base, out, height, colour):
    """A grass stem with a nodding head of spikelets (each a small diamond, two triangles)."""
    curved_blade(B, base, out, height, 0.012, 0.25, vary("#7fa04a", 0.05), segs=2, tip_col="#b8b070", two_sided=False)
    top = np.asarray(base) + np.array([out[0] * height * 0.12, out[1] * height * 0.12, height * 0.97])
    up = np.array([0, 0, 1.0])
    for k in range(5):
        c = top - np.array([0, 0, 0.03 * k]) + np.array([out[0], out[1], 0]) * 0.015 * k
        a = r.uniform(0, 6.28)
        d = np.array([math.cos(a), math.sin(a), -0.6])
        d /= np.linalg.norm(d)
        side = np.cross(d, up)
        side /= np.linalg.norm(side)
        tip = c + d * 0.07
        P = np.array([c, c + d * 0.035 + side * 0.012, tip, c + d * 0.035 - side * 0.012])
        add_world(B["grass"], P, [(0, 1, 2, 3)], [vary(colour, 0.05)] * 4, vnors=[up] * 4)


def build(name, seed, kind):
    A = kit.Asset(name, __file__, seed=seed)
    B = A.B
    r = random.Random(seed)
    if kind == "short":
        clump(B, r, 24, (0.16, 0.28), ["#2e6b3a", "#4e9a3c", "#3f7f3a"], "#c4e36a", (0.15, 0.5), 0.045)
    elif kind == "tall":
        clump(B, r, 24, (0.45, 0.7), ["#2e6b3a", "#4e9a3c", "#3f7f3a", "#356b35"], "#c4e36a", (0.25, 0.8), 0.05,
              spread=0.1)
    elif kind == "dry":
        clump(B, r, 24, (0.25, 0.48), ["#a8834a", "#c29a55", "#8a7a4a", "#b8a05a"], "#ecd99a", (0.3, 1.0), 0.045)
    else:  # seed heads
        clump(B, r, 20, (0.25, 0.42), ["#2e6b3a", "#4e9a3c", "#3f7f3a"], "#c4e36a", (0.2, 0.6), 0.045)
        for k in range(3):
            a = 2 * math.pi * k / 3 + r.uniform(-0.3, 0.3)
            seed_head(B, r, (0.03 * math.cos(a), 0.03 * math.sin(a), 0), (math.cos(a), math.sin(a)),
                      r.uniform(0.55, 0.75), "#c9b06a")
    A.finish(close_dir=(1.0, -1.2), close_elev=30)


BUILDERS = {
    "grass-clump-1": lambda n: build(n, 211, "short"),
    "grass-clump-2": lambda n: build(n, 221, "tall"),
    "grass-clump-3": lambda n: build(n, 231, "dry"),
    "grass-clump-4": lambda n: build(n, 241, "seed"),
}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
