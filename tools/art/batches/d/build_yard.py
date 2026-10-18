# Yard things: woodpile (split logs stacked between stakes with pale cut ends, a chopping block and an axe),
# hay-bale (pieces: square bale tied with twine, round rolled bale), washing-line (two T-posts, a sagging line of
# adult washing with pegs, a basket), ladder (3 m, leaning at about 75 degrees; feet at the origin, top toward +Y
# where a wall would be), flower-pots (a group of terracotta pots with flowers and herbs, and a watering can).
#
#   python build_yard.py [-- --only woodpile] [--no-render]          (with the bpy module)
#   blender --background --python build_yard.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, STRAW, TIMBER, beam, blob, box, cloth_sheet, cylinder, flower_pot, mix, rod, srgb,  # noqa
                 transform, tube, vary)


def build_woodpile(name):
    A = kit.Asset(name, __file__, seed=2501)
    B = A.B
    r = random.Random(2501)
    L, rows = 1.9, 5
    for sx in (-L / 2 - 0.1, L / 2 + 0.1):
        for sy in (-0.25, 0.25):
            beam(B["wood"], (sx, sy, -0.1), (sx, sy, 1.3), 0.08, 0.08, vary(TIMBER, 0.06))
    for row in range(rows):
        n = 8
        for k in range(n):
            x = -L / 2 + (k + 0.5) * L / n + r.uniform(-0.03, 0.03)
            z = 0.13 + row * 0.22
            rr = r.uniform(0.1, 0.13)
            ln = r.uniform(0.5, 0.6)
            # split logs: half the time a half-round (shown as a squashed cylinder) for variety
            cylinder(B["bark"], (x, -ln / 2, z), rr, rr, ln, vary("#5a3a26", 0.1), seg=7 if k % 2 else 6,
                     rot=(-math.pi / 2, 0, 0), cap_colour=vary(r.choice(["#d39a62", "#ecc489", "#c99a62"]), 0.06))
    c = np.array([1.6, -0.4, 0.0])  # chopping block with an axe in it
    cylinder(B["bark"], c, 0.3, 0.28, 0.5, vary("#5a3a26", 0.06), seg=10, cap_colour=vary("#c99a62", 0.05))
    rod(B["wood"], c + [0.0, 0.0, 0.52], c + [0.45, -0.35, 0.95], 0.022, 0.022, vary("#b98552"), seg=5)
    box(B["metal"], (0.16, 0.03, 0.12), c + [0.0, 0.02, 0.52], (0, 0, -0.65), srgb("#6a6a72"), bevel=0.01)
    for k in range(10):  # chips
        blob(B["wood"], c + [r.uniform(-0.6, 0.6), r.uniform(-0.6, 0.6), 0.01], (0.05, 0.03, 0.01),
             vary("#ecc489", 0.08), subdiv=1, rot=(0, 0, r.uniform(0, 3)))
    A.finish(close_dir=(1.0, -1.2), close_elev=24)


def square_bale(B, r):
    c = vary(STRAW[2], 0.05)
    box(B["thatch"], (1.0, 0.5, 0.42), (0, 0, 0.21), colour=c, bevel=0.07, jitter=0.02)
    for dx in (-0.25, 0.25):
        box(B["cloth"], (0.03, 0.52, 0.44), (dx, 0, 0.21), colour=srgb("#8a6a3a"), bevel=0.01)
    for k in range(10):
        blob(B["thatch"], (r.uniform(-0.5, 0.5), r.uniform(-0.25, 0.25), 0.43), (0.12, 0.05, 0.02),
             vary(STRAW[1], 0.05), subdiv=1, rot=(0, 0, r.uniform(0, 3)))


def round_bale(B, r):
    R0, W = 0.7, 1.1
    cylinder(B["thatch"], (-W / 2, 0, R0), R0, R0, W, vary(STRAW[2], 0.05), seg=18, rot=(0, math.pi / 2, 0),
             cap_colour=vary(STRAW[1], 0.05))
    for side in (-1, 1):  # the rolled spiral on each face
        pts = []
        for k in range(60):
            t = k / 59
            a = t * 2 * math.pi * 4
            rr = 0.05 + (R0 - 0.08) * t
            pts.append(np.array([side * (W / 2 + 0.005), rr * math.cos(a), R0 + rr * math.sin(a)]))
        tube(B["thatch"], pts, 0.018, vary("#b8904a", 0.05), seg=3, caps=False)


def build_hay_bale(name):
    A = kit.Asset(name, __file__, seed=2511)
    r = random.Random(2511)
    square_bale(A.piece("square", (-1.0, 0, 0)), r)
    round_bale(A.piece("round", (1.0, 0, 0)), r)
    A.finish(close_dir=(1.0, -1.2), close_elev=24)


def build_washing_line(name):
    A = kit.Asset(name, __file__, seed=2521)
    B = A.B
    r = random.Random(2521)
    p0, p1 = np.array([-2.0, 0, 0.0]), np.array([2.0, 0, 0.0])
    for p, lean in ((p0, 0.03), (p1, -0.04)):
        rod(B["wood"], p - [0, 0, 0.2], p + [lean, 0, 2.0], 0.05, 0.045, vary("#8a5a34"), seg=6)
        beam(B["wood"], p + [lean, -0.3, 1.92], p + [lean, 0.3, 1.92], 0.06, 0.06, vary("#8a5a34"))
    line = kit.hang_line(p0 + [0.03, 0, 1.92], p1 + [-0.04, 0, 1.92], 0.22, 14)
    tube(B["cloth"], line, 0.008, srgb("#e8e0cc"), seg=3)
    items = [(0.08, 0.55, 0.7, "#fbf6ea"), (0.27, 0.62, 0.95, kit.CORNFLOWER), (0.47, 0.5, 0.55, "#b5603e"),
             (0.62, 0.7, 0.85, "#f1e4c8"), (0.82, 0.4, 0.5, kit.TEAL)]
    for (t, w, h, col) in items:
        a = p0 + [0.03, 0, 1.92] + (p1 - p0) * t - np.array([0, 0, 0.22 * 4 * t * (1 - t) + 0.01])
        b = a + np.array([w, 0, 0])
        cloth_sheet(B, a, b, h, vary(mix(srgb(col), srgb("#9a8f80"), 0.15), 0.04), n=(3, 3), sag=0.02, wave=0.04)
        for p in (a, b):
            box(B["wood"], (0.02, 0.025, 0.08), p + [0, 0, 0.02], colour=vary("#b98552"), bevel=0.005)
    bk = np.array([0.9, -0.8, 0.0])
    cylinder(B["thatch"], bk, 0.3, 0.34, 0.3, vary("#b98552", 0.05), seg=12, cap_colour=vary("#8a5a34"))
    blob(B["cloth"], bk + [0, 0, 0.31], (0.28, 0.28, 0.08), srgb("#fbf6ea"), subdiv=2)
    A.finish(close_dir=(1.0, -1.2), close_elev=20)


def build_ladder(name):
    A = kit.Asset(name, __file__, seed=2531)
    B = A.B
    r = random.Random(2531)
    Lg = 3.0
    ang = math.radians(75)
    top_y, top_z = Lg * math.cos(ang), Lg * math.sin(ang)
    for sx in (-0.22, 0.22):
        beam(B["wood"], (sx, 0, 0), (sx * 0.9, top_y, top_z), 0.07, 0.05, vary("#9c6a45", 0.06), up=(0, -1, 0.3))
    for k in range(10):
        t = (k + 0.6) / 10.5
        y, z = top_y * t, top_z * t
        rod(B["wood"], (-0.24 + 0.02 * t, y, z), (0.24 - 0.02 * t, y, z), 0.022, 0.022,
            vary("#b98552", 0.06) * (0.85 if k == 3 else 1.0), seg=5)
    A.preview_scale = 1.4  # frame tall, thin props looser in the previews
    A.finish(close_dir=(1.0, -1.2), close_elev=15)


def build_flower_pots(name):
    A = kit.Asset(name, __file__, seed=2541)
    B = A.B
    r = random.Random(2541)
    pots = [((0, 0), 0.22, 0.32, None, "#ef4a3c"), ((0.45, 0.1), 0.15, 0.22, "lavender", None),
            ((-0.4, 0.12), 0.17, 0.24, None, "#ffd53d"), ((0.2, -0.38), 0.12, 0.17, "sage", None),
            ((-0.15, -0.4), 0.1, 0.14, "chamomile", None)]
    for (x, y), rad, h, herb, flower in pots:
        flower_pot(B, (x, y, 0), r=rad, h=h, plant=herb, colour=r.choice(["#b5603e", "#a85a3a", "#c4703e"]))
        if flower:
            for k in range(int(rad * 40)):
                a, d = r.uniform(0, 6.28), rad * 0.8 * math.sqrt(r.random())
                q = (x + d * math.cos(a), y + d * math.sin(a), h + 0.06)
                blob(B["foliage"], q, (0.06, 0.06, 0.05), vary("#3f7f3a", 0.06), subdiv=1)
                blob(B["flower"], (q[0], q[1], q[2] + 0.06), (0.04, 0.04, 0.03), vary(flower, 0.06), subdiv=1)
    # a watering can
    c = np.array([0.75, -0.3, 0.0])
    cylinder(B["metal"], c, 0.13, 0.12, 0.26, srgb("#7a8288"), seg=12, cap_colour=srgb("#5a6268"))
    rod(B["metal"], c + [0.1, 0, 0.08], c + [0.36, 0, 0.3], 0.025, 0.015, srgb("#7a8288"), seg=6)
    cylinder(B["metal"], c + [0.35, 0, 0.29], 0.03, 0.045, 0.04, srgb("#6a7278"), seg=8)
    tube(B["metal"], [c + [-0.1, 0, 0.22], c + [-0.05, 0, 0.36], c + [0.06, 0, 0.36], c + [0.1, 0, 0.26]], 0.012,
         srgb("#6a7278"), seg=4)
    A.finish(close_dir=(1.0, -1.2), close_elev=30)


BUILDERS = {"woodpile": build_woodpile, "hay-bale": build_hay_bale, "washing-line": build_washing_line,
            "ladder": build_ladder, "flower-pots": build_flower_pots}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
