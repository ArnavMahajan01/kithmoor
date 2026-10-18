# square-pieces: the village square as a set of separate pieces (each an empty named after the piece, holding its
# own meshes, laid out here as a little square for the previews):
#   cobble-tile    a 4 x 4 m tile of irregular round cobbles on packed earth that repeats edge to edge
#   market-cross   a stepped octagonal base, a socket stone, a tapering octagonal shaft and a cross head
#   notice-board   two posts, a little roof, a framed board with pinned papers
#   lamp-post      a wooden post on a stone base with an iron arm and a lit lantern (the square has two)
#   stone-bench    a thick stone slab on two blocks, mossy
#
#   python build_square.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_square.py -- [<out dir>] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, TIMBER, beam, blob, box, cylinder, lantern, mix, moss_fn, octagon_step, rod, srgb,  # noqa
                 stone_colour, transform, vary)

STONES = ["#a8a294", "#b8b2a4", "#8f8a80", "#c2bcae", "#9a9284", "#93a3b5", "#7f7b72"]


def cobble_tile(B, r):
    S = 4.0
    box(B["ground"], (S, S, 0.06), (0, 0, -0.022), colour=srgb("#7a6650"), bevel=0.01)
    step = 0.22
    rows = int(S / (step * 0.87))
    for j in range(rows):
        y = -S / 2 + (j + 0.5) * S / rows
        off = (step / 2) * (j % 2)
        x = -S / 2 + step / 2 + off
        while x < S / 2 - step / 2 + 1e-6:
            cx = x + r.uniform(-0.025, 0.025)
            cy = y + r.uniform(-0.025, 0.025)
            sz = r.uniform(0.1, 0.12)
            col = stone_colour(STONES) * r.uniform(0.92, 1.08)
            blob(B["stone"], (cx, cy, 0.015), (sz, sz * r.uniform(0.85, 1.0), 0.06), col, subdiv=1, jitter=0.12,
                 rot=(0, 0, r.uniform(0, 3)))
            x += step


def market_cross(B, r):
    moss = moss_fn(1.0, 0.0, 0.7, seed=4, scale=3)
    for k, (rad, h) in enumerate(((1.25, 0.25), (0.95, 0.25), (0.65, 0.25))):
        octagon_step(B, (0, 0, k * 0.25), rad, h, stone_colour(STONES[:5]), colour_fn=moss)
        # worn, paler top edge
        octagon_step(B, (0, 0, k * 0.25 + h - 0.02), rad - 0.02, 0.03, vary("#c8c1b1", 0.03))
    box(B["stone"], (0.62, 0.62, 0.45), (0, 0, 0.98), colour=stone_colour(STONES[:5]), bevel=0.06, colour_fn=moss)
    cylinder(B["stone"], (0, 0, 1.2), 0.17, 0.12, 2.3, vary("#b8b2a4", 0.03), seg=8, smooth=False,
             rot=(0, 0, math.pi / 8))
    box(B["stone"], (0.16, 0.16, 0.75), (0, 0, 3.65), colour=vary("#c2bcae", 0.03), bevel=0.03)
    box(B["stone"], (0.16, 0.62, 0.16), (0, 0, 3.75), colour=vary("#c2bcae", 0.03), bevel=0.03)
    for sgn in (-1, 1):
        blob(B["stone"], (0, sgn * 0.32, 3.75), (0.08, 0.05, 0.08), vary("#c2bcae", 0.03), subdiv=1)
    blob(B["stone"], (0, 0, 4.03), (0.08, 0.08, 0.06), vary("#c2bcae", 0.03), subdiv=1)
    for k in range(5):  # flowers and a few candles left on the steps
        a = r.uniform(0, 6.28)
        kit.star(B["flower"], (0.8 * math.cos(a), 0.8 * math.sin(a), 0.53), 0.06, vary(r.choice(["#fbf6ea", "#ffd53d",
                 "#ef4a3c"]), 0.05))


def notice_board(B, r):
    for sgn in (-1, 1):
        beam(B["wood"], (sgn * 0.75, 0, -0.1), (sgn * 0.75, 0, 2.2), 0.13, 0.13, vary(TIMBER, 0.06))
    box(B["wood"], (1.42, 0.06, 1.0), (0, 0, 1.45), colour=vary("#8a5a34", 0.05), bevel=0.015)
    for (dx, dz, lx, lz) in ((0, 1.97, 1.5, 0.08), (0, 0.93, 1.5, 0.08)):
        box(B["wood"], (lx, 0.1, lz), (dx, -0.02, dz), colour=vary(TIMBER, 0.05), bevel=0.015)
    for sgn in (-1, 1):
        box(B["wood"], (1.9, 0.5, 0.05), (0, sgn * 0.2, 2.32), (sgn * math.radians(-30), 0, 0), vary("#6e5c48", 0.05),
            bevel=0.012)
    cols = ["#f4efe4", "#efe3cc", "#e8dcc4", "#f1e4c8", "#e0d4b8", "#f4efe4"]
    for k in range(9):
        w, h = r.uniform(0.2, 0.32), r.uniform(0.24, 0.36)
        x, z = r.uniform(-0.5, 0.5), r.uniform(1.12, 1.78)
        p = np.array([x, -0.045 - 0.004 * k, z])
        box(B["plaster"], (w, 0.008, h), p, (0, r.uniform(-0.12, 0.12), 0), vary(r.choice(cols), 0.03), bevel=0.003)
        for q in range(3):  # lines of writing
            box(B["metal"], (w * 0.7, 0.004, 0.012), p + [0, -0.006, h * (0.25 - q * 0.15)], (0, 0, 0),
                srgb("#3e3a40"), bevel=0.002)
        blob(B["metal"], p + [0, -0.01, h / 2 - 0.03], (0.015, 0.012, 0.015), srgb("#a24a33"), subdiv=1)


def lamp_post(B, r):
    box(B["stone"], (0.45, 0.45, 0.35), (0, 0, 0.15), colour=stone_colour(STONES[:5]), bevel=0.05)
    beam(B["wood"], (0, 0, 0.3), (0, 0, 3.0), 0.16, 0.16, vary(TIMBER, 0.05))
    box(B["metal"], (0.22, 0.22, 0.06), (0, 0, 3.02), colour=srgb(IRON[0]), bevel=0.01)
    beam(B["metal"], (0, 0, 2.85), (0, -0.6, 2.85), 0.04, 0.04, srgb(IRON[0]))
    beam(B["metal"], (0, 0, 2.45), (0, -0.4, 2.85), 0.03, 0.03, srgb(IRON[0]))
    scroll = [np.array([0, -0.3 - 0.1 * math.cos(a), 2.7 + 0.1 * math.sin(a)]) for a in np.linspace(0, 5, 9)]
    kit.tube(B["metal"], scroll, 0.012, srgb(IRON[0]), seg=4)
    rod(B["metal"], (0, -0.58, 2.85), (0, -0.58, 2.66), 0.006, 0.006, srgb(IRON[0]), seg=3)
    lantern(B, (0, -0.58, 2.48), lit=True, scale=1.0)


def stone_bench(B, r):
    moss = moss_fn(1.0, 0.0, 0.5, seed=8, scale=4)
    for sgn in (-1, 1):
        box(B["stone"], (0.32, 0.45, 0.4), (sgn * 0.6, 0, 0.2), colour=stone_colour(STONES[:5]), bevel=0.05,
            jitter=0.015, colour_fn=moss)
    box(B["stone"], (1.7, 0.52, 0.14), (0, 0, 0.46), (0, 0, 0.02), stone_colour(STONES[:5]), bevel=0.05,
        jitter=0.012, colour_fn=moss)


def build(name):
    A = kit.Asset(name, __file__, seed=1301)
    r = random.Random(1301)
    layout = {"cobble-tile": ((0, 0, 0), cobble_tile), "market-cross": ((0, 0, 0.02), market_cross),
              "notice-board": ((-1.0, 1.55, 0), notice_board), "lamp-post": ((1.6, -1.6, 0.0), lamp_post),
              "stone-bench": ((-1.2, -1.45, 0.0), stone_bench)}
    for piece, (loc, fn) in layout.items():
        fn(A.piece(piece, loc), r)
    A.finish(close_dir=(1.0, -1.2), close_elev=24)


if __name__ == "__main__":
    build("square-pieces")
