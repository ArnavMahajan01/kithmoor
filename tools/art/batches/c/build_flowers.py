# Wildflower patches, one per palette flower colour: flowers-1 poppies, flowers-2 cornflowers, flowers-3 daisies,
# flowers-4 buttercups, flowers-5 lavender. Each is a small patch (about 0.8 m across) of stems, leaves and heads big
# enough (about 1.5 times real) to read from the game camera. Under 600 triangles each.
#
#   python build_flowers.py [-- --only flowers-1] [--no-render]          (with the bpy module)
#   blender --background --python build_flowers.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import FLOWERS, add_world, blob, curved_blade, mix, petal_cup, srgb, star, stem, vary  # noqa: E402

STEM = "#3f7f3a"


def spike(B, base, top, w, colour):
    """A flower spike (lavender) as two crossed diamonds: four triangles."""
    base, top = np.asarray(base, float), np.asarray(top, float)
    up = np.array([0, 0, 1.0])
    for a in (0.0, math.pi / 2):
        side = np.array([math.cos(a), math.sin(a), 0]) * w / 2
        mid = base + (top - base) * 0.45
        P = np.array([base, mid + side, top, mid - side])
        kit.add_two_sided(B["flower"], P, [(0, 1, 2, 3)], [vary(colour, 0.05) * 0.85, vary(colour, 0.05),
                                                   np.clip(srgb(colour) * 1.15, 0, 1), vary(colour, 0.05)],
                  vnors=[up] * 4)


def leaves(B, r, n, spread, h=(0.12, 0.22), cols=("#2e6b3a", "#3f7f3a", "#4e9a3c")):
    for k in range(n):
        a = r.uniform(0, 6.28)
        d = spread * math.sqrt(r.random())
        curved_blade(B, (d * math.cos(a), d * math.sin(a), -0.01), (math.cos(a), math.sin(a)), r.uniform(*h),
                     0.06, r.uniform(0.4, 0.9), vary(r.choice(cols), 0.06), segs=2)


def patch(name, seed, kind):
    A = kit.Asset(name, __file__, seed=seed)
    B = A.B
    r = random.Random(seed)
    R = 0.38
    if kind == "lavender":
        # a grey-green mound with many purple spikes
        blob(B["foliage"], (0, 0, 0.05), (0.3, 0.27, 0.1), vary("#4f6f4a", 0.05), subdiv=1, jitter=0.12)
        blob(B["foliage"], (0.18, -0.12, 0.04), (0.18, 0.16, 0.07), vary("#5f7f4a", 0.05), subdiv=1, jitter=0.12)
        for k in range(26):
            a, d = r.uniform(0, 6.28), 0.26 * math.sqrt(r.random())
            b = np.array([d * math.cos(a), d * math.sin(a), 0.1])
            top = b + np.array([math.cos(a) * 0.12, math.sin(a) * 0.12, r.uniform(0.32, 0.45)])
            stem(B, b, top - (top - b) * 0.3, srgb("#6f8a5a"), w=0.012)
            spike(B, top - (top - b) * 0.32, top, 0.06, FLOWERS["lavender"])
    else:
        leaves(B, r, 9, R * 0.8)
        n = {"poppy": 10, "cornflower": 12, "daisy": 14, "buttercup": 15}[kind]
        for k in range(n):
            a, d = r.uniform(0, 6.28), R * math.sqrt(r.random())
            b = np.array([d * math.cos(a), d * math.sin(a), 0.0])
            h = {"poppy": (0.35, 0.55), "cornflower": (0.3, 0.5), "daisy": (0.18, 0.32),
                 "buttercup": (0.22, 0.4)}[kind]
            top = b + np.array([r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), r.uniform(*h)])
            stem(B, b, top, srgb(STEM))
            if kind == "poppy":
                petal_cup(B, top, 0.075, FLOWERS["poppy"], petals=4, cup=0.35, centre_col="#2b2b30", centre_r=0.3)
            elif kind == "cornflower":
                star(B["flower"], top, 0.055, vary(FLOWERS["cornflower"], 0.06), points=8, centre_col="#2f3f8a")
                star(B["flower"], top + [0, 0, 0.012], 0.03, vary(mix(srgb(FLOWERS["cornflower"]), srgb("#fbf6ea"),
                     0.2), 0.05), points=6, centre_col="#3f4fa0")
            elif kind == "daisy":
                star(B["flower"], top, 0.05, vary(FLOWERS["daisy"], 0.03), points=10, centre_col="#ffd53d")
            else:
                petal_cup(B, top, 0.04, FLOWERS["buttercup"], petals=5, cup=0.55, centre_col="#e0a03a",
                          centre_r=0.35)
    A.finish(close_dir=(1.0, -1.2), close_elev=35)


BUILDERS = {
    "flowers-1": lambda n: patch(n, 251, "poppy"),
    "flowers-2": lambda n: patch(n, 261, "cornflower"),
    "flowers-3": lambda n: patch(n, 271, "daisy"),
    "flowers-4": lambda n: patch(n, 281, "buttercup"),
    "flowers-5": lambda n: patch(n, 291, "lavender"),
}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
