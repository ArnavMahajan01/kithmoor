# river-pieces: river crossings and edges as a set of separate pieces (each an empty named after the piece, holding
# its own meshes; laid out here along a strip of water for the previews only, the water is not part of any piece):
#   footbridge      an arched wooden footbridge (7 m span): curved stringers, plank deck, posts and rails with a
#                   curved top rail, on coursed stone abutments with wing walls
#   jetty           a small fishing jetty on posts with cross bracing, a mooring post with rope, a ladder, a lantern
#   stepping-stones a line of six flat-topped, mossy stones across shallow water
#   bank-edge       a 2 m piece of stone bank revetment, battered back into the bank, grass on top
#
# Heights: ground (bank top) at z = 0; the water surface these were made for is at z = -0.5.
#
#   python build_river.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_river.py -- [<out dir>] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, TIMBER, beam, blob, box, cylinder, lantern, moss_fn, rock, rod, srgb, stone_colour,  # noqa
                 transform, tube, vary)

STONES = ["#a8a294", "#b8b2a4", "#8f8a80", "#9a9284", "#93a3b5"]
WATER_Z = -0.5


def abutment(B, x, sgn, r, width=2.4):
    """Coursed stone abutment at x (the bridge end), facing the river on the side of sgn, with wing walls."""
    moss = moss_fn(1.0, -1.3, -0.3, seed=int(abs(x) * 10), scale=3)
    for c in range(6):
        z = -1.3 + c * 0.24
        for side in (-1, 1):  # wing walls running back into the bank
            for k in range(3):
                box(B["stone"], (0.55, 0.4, 0.22), (x - sgn * (0.2 + k * 0.55 + 0.1 * (c % 2)), side * width / 2,
                    z + 0.11), (0, 0, r.uniform(-0.04, 0.04)), stone_colour(STONES, 0.3), bevel=0.04, jitter=0.015,
                    colour_fn=moss)
        y = -width / 2 + (0.25 if c % 2 else 0.0)
        while y < width / 2 - 0.1:
            ln = r.uniform(0.4, 0.62)
            e = min(y + ln, width / 2)
            box(B["stone"], (0.45, e - y - 0.02, 0.22), (x + sgn * 0.05, (y + e) / 2, z + 0.11),
                (0, 0, r.uniform(-0.03, 0.03)), stone_colour(STONES, 0.3), bevel=0.04, jitter=0.015, colour_fn=moss)
            y = e
    box(B["stone"], (0.6, width + 0.1, 0.16), (x, 0, 0.05), colour=vary("#b8b2a4", 0.04), bevel=0.04)


def footbridge(B, r):
    half, rise, W = 3.5, 0.75, 1.5
    deck = lambda x: 0.12 + rise * (1 - (x / half) ** 2)
    abutment(B, -half - 0.1, 1, r)
    abutment(B, half + 0.1, -1, r)
    n = 10
    for sy in (-0.55, 0.55):  # curved stringers in short pieces
        for k in range(n):
            x0, x1 = -half + 2 * half * k / n, -half + 2 * half * (k + 1) / n
            beam(B["wood"], (x0, sy, deck(x0) - 0.15), (x1, sy, deck(x1) - 0.15), 0.18, 0.24, vary(TIMBER, 0.06))
    x = -half - 0.2
    while x < half + 0.2:  # planks across
        w = 0.2
        zc = deck(np.clip(x + w / 2, -half, half))
        slope = math.atan2(deck(np.clip(x + w, -half, half)) - deck(np.clip(x, -half, half)), w)
        box(B["wood"], (w - 0.02, W + r.uniform(-0.05, 0.05), 0.06), (x + w / 2, r.uniform(-0.03, 0.03), zc),
            (0, -slope, r.uniform(-0.03, 0.03)), vary(r.choice(["#9c6a45", "#8a5a34", "#a8835a"]), 0.08), bevel=0.012)
        x += w + 0.012
    for sy in (-0.72, 0.72):  # posts, a curved top rail, a mid rail
        tops = []
        for k in range(7):
            xx = -half + 0.15 + (2 * half - 0.3) * k / 6
            zz = deck(xx)
            beam(B["wood"], (xx, sy, zz - 0.3), (xx, sy, zz + 1.0), 0.12, 0.12, vary(TIMBER, 0.06))
            blob(B["wood"], (xx, sy, zz + 1.02), (0.07, 0.07, 0.04), vary(TIMBER, 0.06), subdiv=1)
            tops.append(np.array([xx, sy, zz + 0.95]))
        for a, b in zip(tops, tops[1:]):
            beam(B["wood"], a, b, 0.1, 0.1, vary("#6b4a2e", 0.06))
            beam(B["wood"], a - [0, 0, 0.45], b - [0, 0, 0.45], 0.06, 0.08, vary("#6b4a2e", 0.06))
            m = (a + b) / 2 - [0, 0, 0.45]
            beam(B["wood"], a - [0, 0, 0.45], m + [0, 0, 0.4], 0.05, 0.05, vary("#6b4a2e", 0.06))
    for sgn in (-1, 1):  # trestle braces under the arch
        beam(B["wood"], (sgn * half, -0.55, -0.9), (sgn * half * 0.5, -0.55, deck(half * 0.5) - 0.2), 0.14, 0.14,
             vary(TIMBER, 0.06))
        beam(B["wood"], (sgn * half, 0.55, -0.9), (sgn * half * 0.5, 0.55, deck(half * 0.5) - 0.2), 0.14, 0.14,
             vary(TIMBER, 0.06))


def jetty(B, r):
    L, W, Z = 5.0, 1.8, 0.1
    for k in range(4):
        y = 0.3 + k * (L - 0.5) / 3
        for sx in (-W / 2 + 0.1, W / 2 - 0.1):
            rod(B["bark"], (sx, y, -1.6), (sx + r.uniform(-0.03, 0.03), y, Z + 0.25), 0.11, 0.1, vary("#5a4030", 0.06),
                seg=8, cap_colour=vary("#b98552", 0.05), colour_fn=moss_fn(1.0, -1.2, WATER_Z + 0.1, seed=k))
        beam(B["wood"], (-W / 2, y, Z - 0.15), (W / 2, y, Z - 0.15), 0.14, 0.18, vary(TIMBER, 0.06))
        if k < 3:
            y2 = 0.3 + (k + 1) * (L - 0.5) / 3
            beam(B["wood"], (-W / 2 + 0.1, y, -1.2), (-W / 2 + 0.1, y2, Z - 0.3), 0.08, 0.1, vary(TIMBER, 0.06))
            beam(B["wood"], (W / 2 - 0.1, y2, -1.2), (W / 2 - 0.1, y, Z - 0.3), 0.08, 0.1, vary(TIMBER, 0.06))
    for sx in (-W / 2 + 0.1, W / 2 - 0.1):
        beam(B["wood"], (sx, 0.0, Z - 0.08), (sx, L, Z - 0.08), 0.14, 0.14, vary(TIMBER, 0.06))
    y = 0.0
    while y < L:
        w = r.uniform(0.18, 0.24)
        box(B["wood"], (W + r.uniform(-0.08, 0.08), w - 0.02, 0.06), (r.uniform(-0.04, 0.04), y + w / 2, Z),
            (r.uniform(-0.02, 0.02), 0, r.uniform(-0.03, 0.03)), vary(r.choice(["#8f8273", "#9c6a45", "#7d7268"]),
                                                                       0.08), bevel=0.012)
        y += w
    # a mooring post with a rope coil, a ladder down to the water, a lantern post at the end
    mp = np.array([W / 2 - 0.15, L - 0.25, Z])
    rod(B["bark"], mp, mp + [0, 0, 0.6], 0.09, 0.08, vary("#5a4030"), seg=8, cap_colour=vary("#b98552"))
    kit.rope_coil(B, mp + [-0.5, -0.4, 0.03], r=0.18, turns=3)
    tube(B["cloth"], [mp + [0.09, 0, 0.45], mp + [0.3, 0.2, 0.0], mp + [0.4, 0.4, WATER_Z - Z + 0.02]], 0.018,
         srgb("#c9a774"), seg=4)
    for sx in (-0.2, 0.2):
        beam(B["wood"], (sx, L + 0.05, Z + 0.4), (sx, L + 0.2, -1.0), 0.06, 0.06, vary(TIMBER, 0.06))
    for k in range(5):
        zz = Z - 0.1 - k * 0.25
        yy = L + 0.05 + 0.15 * (Z + 0.4 - zz) / 1.4
        beam(B["wood"], (-0.2, yy, zz), (0.2, yy, zz), 0.04, 0.04, vary(TIMBER, 0.06))
    lp = np.array([-W / 2 + 0.15, L - 0.2, Z])
    beam(B["wood"], lp, lp + [0, 0, 1.8], 0.1, 0.1, vary(TIMBER, 0.05))
    beam(B["metal"], lp + [0, 0, 1.75], lp + [0.4, 0, 1.75], 0.03, 0.03, srgb(IRON[0]))
    lantern(B, lp + [0.4, 0, 1.45], lit=True, scale=0.85)


def stepping_stones(B, r):
    for k in range(6):
        x = -2.0 + k * 0.8 + r.uniform(-0.1, 0.1)
        y = 0.25 * math.sin(k * 1.3)
        size = r.uniform(0.32, 0.4)
        P = rock(B, (x, y, WATER_Z - 0.35), size, 600 + k, moss=0.25, cols=STONES, cuts=8, squash=0.55, sink=0.0)
        top = P[:, 2].max()
        box(B["stone"], (size * 1.4, size * 1.2, 0.08), (x, y, top - 0.02), (0, 0, r.uniform(0, 3)),
            vary("#b8b2a4", 0.04), bevel=0.04, jitter=0.015)


def bank_edge(B, r):
    moss = moss_fn(1.0, -0.9, -0.2, seed=5, scale=3)
    for c in range(4):
        z = -0.9 + c * 0.24
        back = c * 0.12  # battered back into the bank
        x = -1.0 + (0.2 if c % 2 else 0.0) - 0.2
        while x < 1.0:
            ln = r.uniform(0.35, 0.55)
            a, e = max(x, -1.0), min(x + ln, 1.0)
            if e - a > 0.1:
                box(B["stone"], (e - a - 0.02, 0.4, 0.22), ((a + e) / 2, back, z + 0.11),
                    (r.uniform(-0.04, 0.04), r.uniform(-0.04, 0.04), r.uniform(-0.04, 0.04)), stone_colour(STONES, 0.4),
                    bevel=0.05, jitter=0.02, colour_fn=moss)
            x += ln
    box(B["ground"], (2.0, 0.9, 0.12), (0, 0.85, -0.05), colour=srgb("#6a5236"), bevel=0.03)
    for k in range(14):
        kit.tuft(B, (r.uniform(-0.95, 0.95), r.uniform(0.45, 1.15), 0.0), r.uniform(0.15, 0.35), blades=5)
    for k in range(4):
        kit.blade(B, (r.uniform(-0.9, 0.9), 0.4, 0.0), (r.uniform(-0.9, 0.9), 0.15, -0.35), 0.05, srgb("#4e9a3c"))


def build(name):
    A = kit.Asset(name, __file__, seed=1501)
    r = random.Random(1501)
    layout = {"footbridge": ((0, 0, 0), footbridge), "jetty": ((7.0, -2.5, 0), jetty),
              "stepping-stones": ((-7.0, 1.0, 0), stepping_stones), "bank-edge": ((-7.0, -2.2, 0), bank_edge)}
    for piece, (loc, fn) in layout.items():
        fn(A.piece(piece, loc), r)
    A.villager = np.array([0.4, 0.0, 0.9])  # standing on the bridge
    A.preview_water = (WATER_Z, -1.6)  # preview only: the pieces shown standing in water
    A.finish(close_dir=(1.0, -1.2), close_elev=26)


if __name__ == "__main__":
    build("river-pieces")
