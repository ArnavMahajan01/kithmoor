# well: the village well. A round well-head of shaped stones in courses with a coping ring, moss at the foot; two
# oak posts with braces carrying a small clay-tiled gable roof; a winch drum wound with rope, an iron crank, a
# wooden bucket hanging over the dark water; a stone trough beside it; a ring of worn cobbles.
#
#   python build_well.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_well.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, TIMBER, beam, blob, box, bucket, cylinder, gable_slopes, ground_tufts, moss_fn, rng, rod,  # noqa
                 roof_cover, roof_deck, roof_trim, ridge_caps, srgb, stone_colour, tube, vary)

STONES = ["#a8a294", "#b8b2a4", "#8f8a80", "#c2bcae", "#9a9284"]


def build(name):
    A = kit.Asset(name, __file__, seed=1201)
    B = A.B
    R_OUT, R_IN, H = 0.95, 0.68, 0.9
    moss = moss_fn(1.0, 0.0, 0.5, seed=4, scale=3)
    # the shaft: dark inside, water down in it
    cylinder(B["stone"], (0, 0, -0.25), R_IN, R_IN, H + 0.2, srgb("#3a3430"), seg=16, caps=False)
    cylinder(B["water"], (0, 0, 0.32), R_IN - 0.01, R_IN - 0.01, 0.02, srgb(kit.WATER[0]), seg=16)
    # courses of shaped stones, each a curved block made of two halves so the ring stays round
    courses = 4
    for c in range(courses):
        n = 12
        z = c * H / courses
        for k in range(n):
            a = 2 * math.pi * (k + 0.5 * (c % 2)) / n
            rm = (R_OUT + R_IN) / 2
            box(B["stone"], (2 * math.pi * rm / n - 0.03, R_OUT - R_IN, H / courses - 0.02),
                (rm * math.cos(a), rm * math.sin(a), z + H / courses / 2), (0, 0, a + math.pi / 2),
                stone_colour(STONES, 0.2 if c == 0 else 0.05), bevel=0.04, jitter=0.012, colour_fn=moss)
    for k in range(10):  # the coping: wide flat slabs with a lip
        a = 2 * math.pi * k / 10
        rm = (R_OUT + R_IN) / 2
        box(B["stone"], (2 * math.pi * rm / 10 - 0.02, R_OUT - R_IN + 0.12, 0.1),
            (rm * math.cos(a), rm * math.sin(a), H + 0.05), (0, 0, a + math.pi / 2), vary("#c2bcae", 0.04),
            bevel=0.03)
    # posts with braces, a cross beam
    for sgn in (-1, 1):
        x = sgn * 1.12
        beam(B["wood"], (x, 0, -0.1), (x, 0, 2.45), 0.16, 0.16, vary(TIMBER, 0.06))
        box(B["stone"], (0.34, 0.34, 0.2), (x, 0, 0.05), colour=stone_colour(STONES), bevel=0.04)
        for d in (-1, 1):
            beam(B["wood"], (x, d * 0.55, 0.0), (x, d * 0.05, 0.9), 0.1, 0.1, vary(TIMBER, 0.06))
        beam(B["wood"], (x, 0, 1.95), (x - sgn * 0.4, 0, 2.35), 0.1, 0.1, vary(TIMBER, 0.06))
    beam(B["wood"], (-1.35, 0, 2.4), (1.35, 0, 2.4), 0.16, 0.18, vary(TIMBER, 0.05))
    # winch drum with rope wound on it, the crank on the east post
    cylinder(B["wood"], (-1.04, 0, 1.55), 0.13, 0.13, 2.08, vary("#8a5a34", 0.06), seg=10, rot=(0, math.pi / 2, 0),
             cap_colour=vary("#b98552", 0.05))
    helix = [np.array([-0.45 + 0.9 * t, 0.14 * math.cos(t * 2 * math.pi * 9), 1.55 + 0.14 * math.sin(t * 2 * math.pi * 9)])
             for t in np.linspace(0, 1, 120)]
    tube(B["cloth"], helix, 0.016, srgb("#c9a774"), seg=4)
    rod(B["metal"], (1.04, 0, 1.55), (1.32, 0, 1.55), 0.03, 0.03, srgb(IRON[0]), seg=6)
    rod(B["metal"], (1.3, 0, 1.55), (1.3, 0.0, 1.15), 0.025, 0.025, srgb(IRON[0]), seg=5)
    rod(B["wood"], (1.3, 0, 1.15), (1.5, 0, 1.15), 0.035, 0.035, vary("#8a5a34"), seg=6)
    # the rope down to the bucket
    rope_x = 0.1
    tube(B["cloth"], [(rope_x, 0.0, 1.41), (rope_x, 0.0, 1.0)], 0.016, srgb("#c9a774"), seg=4)
    bucket(B, (rope_x, 0.0, 0.62), r=0.17, h=0.32)
    arc = [np.array([rope_x + 0.17 * math.cos(a), 0, 0.94 + 0.08 * math.sin(a)]) for a in np.linspace(0, math.pi, 7)]
    tube(B["metal"], arc, 0.01, srgb(IRON[0]), seg=3)
    # the little tiled roof
    slopes, rz = gable_slopes(-1.45, 1.45, 0.0, 0.95, 2.45, math.radians(38), 0.02)
    for sl in slopes:
        roof_deck(B, sl, pieces=3, thick=0.05)
        roof_cover(B, sl, "clay", moss=0.5, eave_over=0.04)
        roof_trim(B, sl, barge_h=0.2)
    ridge_caps(B, slopes, "clay")
    # a stone trough beside it, a second bucket, a ring of worn cobbles
    tp = np.array([1.9, -0.9, 0.0])
    box(B["stone"], (1.3, 0.55, 0.5), tp + [0, 0, 0.25], (0, 0, 0.35), stone_colour(STONES), bevel=0.06, jitter=0.02,
        colour_fn=moss_fn(1.0, 0.0, 0.4, seed=2))
    box(B["water"], (1.1, 0.38, 0.03), tp + [0, 0, 0.45], (0, 0, 0.35), srgb(kit.WATER[1]), bevel=0.005)
    bucket(B, (-1.6, -0.9, 0.0), r=0.16, h=0.3)
    for ring, (r0, n) in enumerate(((1.2, 20), (1.55, 26))):
        for k in range(n):
            a = 2 * math.pi * (k + 0.5 * ring) / n
            rr = r0 + rng.uniform(-0.05, 0.05)
            box(B["stone"], (0.3, 0.26, 0.1), (rr * math.cos(a), rr * math.sin(a), 0.0),
                (rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), a + rng.uniform(-0.2, 0.2)),
                stone_colour(STONES) * 1.03, bevel=0.04, jitter=0.012)
    for k in range(8):
        a = rng.uniform(0, 6.28)
        blob(B["foliage"], (R_OUT * math.cos(a), R_OUT * math.sin(a), 0.05), (0.14, 0.1, 0.07), vary(kit.MOSS, 0.06),
             subdiv=1)
    A.empty("stand-1", (-0.8, -2.2, 0.0))
    A.empty("stand-2", (0.8, -2.2, 0.0))
    ground_tufts(B, (0, 0), 3.4, 70, ring=(1.85, 3.4), height=(0.12, 0.3),
                 exclude=lambda x, y: abs(x - tp[0]) < 0.9 and abs(y - tp[1]) < 0.6)
    A.finish(close_dir=(1.0, -1.2), close_elev=25)


if __name__ == "__main__":
    build("well")
