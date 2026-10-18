# Fences and walls, each a set of separate pieces (an empty per piece; laid out side by side for the previews):
#   fence-wood      straight (2 m), corner, gate posts + gate-leaf (its origin on the hinge, so it can swing open),
#                   broken (a dropped rail and a leaning post). Split rails on crooked posts.
#   fence-picket    straight (2 m), gate posts + gate-leaf. White-washed pickets with pointed tops.
#   wall-stone-low  straight (2 m) and corner: a dry-stone wall battered in at both faces, through-stones, a row of
#                   upright cope stones, moss and grass at the foot.
# Straight pieces run along X from -1 to +1 and include a post (or end stones) at each end.
#
#   python build_fences.py [-- --only fence-wood] [--no-render]          (with the bpy module)
#   blender --background --python build_fences.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, Wall, beam, blob, box, moss_fn, prism, srgb, stone_colour, transform, vary)  # noqa: E402

POST = "#6b4a2e"
RAIL = "#8a5a34"


def post(B, r, x, y, h=1.2, lean=0.05):
    box(B["wood"], (0.13, 0.13, h + 0.25), (x, y, h / 2 - 0.12), (r.uniform(-lean, lean), r.uniform(-lean, lean),
        r.uniform(0, 3)), vary(POST, 0.12), bevel=0.025, jitter=0.012)
    blob(B["wood"], (x, y, h + 0.01), (0.08, 0.08, 0.04), vary(POST, 0.1), subdiv=1)


def rail(B, r, a, b, z, drop=None):
    za, zb = z + r.uniform(-0.04, 0.04), z + r.uniform(-0.04, 0.04)
    if drop is not None:
        zb = drop
    beam(B["wood"], (a[0], a[1], za), (b[0], b[1], zb), 0.07, 0.11, vary(RAIL, 0.1), bevel=0.025)


def wood_straight(B, r):
    post(B, r, -1, 0)
    post(B, r, 1, 0)
    for z in (0.9, 0.45):
        rail(B, r, (-1.05, 0), (1.05, 0), z)


def wood_corner(B, r):
    post(B, r, 0, 0)
    post(B, r, 1, 0)
    post(B, r, 0, 1)
    for z in (0.9, 0.45):
        rail(B, r, (-0.05, 0), (1.05, 0), z)
        rail(B, r, (0, -0.05), (0, 1.05), z)


def wood_gate(B, r):
    post(B, r, -0.85, 0, h=1.35, lean=0.02)
    post(B, r, 0.85, 0, h=1.35, lean=0.02)
    for z in (0.35, 1.0):
        box(B["metal"], (0.12, 0.03, 0.05), (-0.75, -0.08, z), colour=srgb(IRON[0]), bevel=0.006)


def wood_gate_leaf(B, r):
    """The swinging leaf, built from its hinge at the origin out along +X."""
    W = 1.55
    for z in (0.3, 0.65, 1.0):
        beam(B["wood"], (0.02, 0, z), (W, 0, z), 0.06, 0.1, vary(RAIL, 0.08), bevel=0.02)
    for x in (0.06, W - 0.04):
        beam(B["wood"], (x, 0, 0.15), (x, 0, 1.12), 0.09, 0.08, vary(RAIL, 0.08), bevel=0.02)
    beam(B["wood"], (0.12, 0, 0.32), (W - 0.1, 0, 0.98), 0.06, 0.08, vary(RAIL, 0.08), bevel=0.02)
    box(B["metal"], (0.08, 0.04, 0.12), (W - 0.03, 0.04, 0.8), colour=srgb(IRON[0]), bevel=0.008)


def wood_broken(B, r):
    post(B, r, -1, 0)
    box(B["wood"], (0.13, 0.13, 1.4), (1.0, 0, 0.5), (0.0, 0.28, 0.3), vary(POST, 0.1), bevel=0.025, jitter=0.012)
    rail(B, r, (-1.05, 0), (1.05, 0), 0.9, drop=0.12)  # top rail fallen at one end
    rail(B, r, (-1.05, 0), (0.1, 0), 0.45)  # bottom rail snapped
    beam(B["wood"], (0.15, 0.1, 0.05), (0.95, 0.25, 0.05), 0.07, 0.1, vary(RAIL, 0.1))
    for k in range(5):  # splinters at the break
        beam(B["wood"], (0.08, 0, 0.45), (0.2 + r.uniform(0, 0.1), r.uniform(-0.03, 0.03), 0.45 + r.uniform(-0.04, 0.04)),
             0.015, 0.02, vary("#b98552", 0.08), bevel=0.004)
    for k in range(6):
        kit.tuft(B, (r.uniform(-0.8, 0.9), r.uniform(-0.2, 0.2), 0), r.uniform(0.2, 0.4), blades=4)


def picket_straight(B, r):
    kit.picket_fence(B, [(-1.0, 0), (1.0, 0)], colour="#f1ece0", post_every=2.0)


def picket_gate(B, r):
    for x in (-0.6, 0.6):
        box(B["paint"], (0.12, 0.12, 1.15), (x, 0.06, 0.5), colour=vary("#f1ece0", 0.03), bevel=0.015)
        box(B["paint"], (0.16, 0.16, 0.05), (x, 0.06, 1.1), colour=vary("#f1ece0", 0.03), bevel=0.015)


def picket_gate_leaf(B, r):
    W = 1.08
    wall = Wall((W, 0), (0, 0))  # facing -Y, s from the latch end
    R = wall.R()
    col = lambda: np.clip(vary("#f1ece0", 0.04, 0.008), 0, 1)
    for z in (0.25, 0.73):
        beam(B["paint"], (0.02, 0.045, z), (W - 0.02, 0.045, z), 0.04, 0.09, col(), bevel=0.01)
    beam(B["paint"], (0.06, 0.05, 0.27), (W - 0.06, 0.05, 0.71), 0.035, 0.08, col(), bevel=0.01)
    n = 7
    for k in range(n):
        x = 0.06 + (W - 0.12) * k / (n - 1)
        h = 0.92 + 0.12 * math.sin(math.pi * x / W)
        poly = [(-0.045, 0.05), (0.045, 0.05), (0.045, h - 0.07), (0.0, h), (-0.045, h - 0.07)]
        prism(B["paint"], poly, 0.025, R, np.array([x, 0, 0]), col())
    for z in (0.25, 0.73):
        box(B["metal"], (0.2, 0.02, 0.035), (0.1, -0.02, z), colour=srgb(IRON[0]), bevel=0.004)


def wall_run(B, r, a, b, H=0.9, base_w=0.62, top_w=0.42):
    """A dry-stone run from a to b: two battered faces of stones, through-stones, upright cope stones on top."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    L = np.linalg.norm(b - a)
    d = (b - a) / L
    n = np.array([-d[1], d[0]])
    yaw = math.atan2(d[1], d[0])
    moss = moss_fn(1.0, 0.0, 0.5, seed=int(L * 7), scale=3)
    box(B["stone"], (L, (base_w + top_w) / 2 - 0.12, H - 0.15), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (H - 0.15) / 2),
        (0, 0, yaw), srgb("#6e675e"), bevel=0.03)
    courses = 4
    for c in range(courses):
        z = c * (H - 0.15) / courses
        hh = (H - 0.15) / courses
        w = base_w - (base_w - top_w) * (c + 0.5) / courses
        for side in (-1, 1):
            s = -r.uniform(0, 0.15) if c % 2 else 0.0
            while s < L:
                ln = r.uniform(0.22, 0.4)
                e = min(s + ln, L)
                s0 = max(s, 0)
                if e - s0 > 0.06:
                    m = a + d * (s0 + e) / 2 + n * side * (w / 2 - 0.08)
                    box(B["stone"], (e - s0 - 0.015, 0.18, hh - 0.012), (m[0], m[1], z + hh / 2),
                        (side * 0.12 + r.uniform(-0.06, 0.06), r.uniform(-0.05, 0.05), yaw + r.uniform(-0.08, 0.08)),
                        stone_colour(["#a8a294", "#8f8a80", "#b8b2a4", "#9a9284", "#7f7b72"], 0.3), bevel=0.045,
                        jitter=0.02, colour_fn=moss)
                s += ln
        if c == 2:  # through-stones poking out of both faces
            for t in np.arange(0.5, L, 1.0):
                m = a + d * t
                box(B["stone"], (0.22, w + 0.16, 0.12), (m[0], m[1], z + hh), (0, 0, yaw + math.pi / 2 * 0 + 0.0),
                    stone_colour(["#8f8a80", "#9a9284"]), bevel=0.04, jitter=0.01)
    s = 0.05
    while s < L - 0.05:  # cope stones set on edge
        w = r.uniform(0.09, 0.15)
        m = a + d * (s + w / 2)
        box(B["stone"], (w, top_w - 0.02, r.uniform(0.2, 0.28)), (m[0], m[1], H - 0.04),
            (r.uniform(-0.15, 0.15), 0, yaw), stone_colour(["#a8a294", "#8f8a80", "#9a9284"], 0.6), bevel=0.035,
            jitter=0.012, colour_fn=moss)
        s += w + 0.01
    for k in range(int(L * 6)):
        t = r.uniform(0, L)
        side = r.choice((-1, 1))
        q = a + d * t + n * side * (base_w / 2 + 0.08)
        kit.tuft(B, (q[0], q[1], 0), r.uniform(0.15, 0.32), blades=4)


def wall_straight(B, r):
    wall_run(B, r, (-1, 0), (1, 0))


def wall_corner(B, r):
    wall_run(B, r, (-0.31, 0), (1, 0))
    wall_run(B, r, (0, 0.31), (0, 1))


def build_set(name, seed, pieces):
    A = kit.Asset(name, __file__, seed=seed)
    r = random.Random(seed)
    for piece, loc, fn in pieces:
        fn(A.piece(piece, loc), r)
    A.finish(close_dir=(1.0, -1.2), close_elev=25)


BUILDERS = {
    "fence-wood": lambda n: build_set(n, 2001, [("straight", (-3.3, 0, 0), wood_straight),
                                               ("corner", (-1.0, 0, 0), wood_corner),
                                               ("gate", (1.6, 0, 0), wood_gate),
                                               ("gate-leaf", (0.83, -0.08, 0), wood_gate_leaf),
                                               ("broken", (4.0, 0, 0), wood_broken)]),
    "fence-picket": lambda n: build_set(n, 2011, [("straight", (-1.3, 0, 0), picket_straight),
                                                 ("gate", (1.2, 0, 0), picket_gate),
                                                 ("gate-leaf", (0.66, -0.02, 0), picket_gate_leaf)]),
    "wall-stone-low": lambda n: build_set(n, 2021, [("straight", (-1.4, 0, 0), wall_straight),
                                                   ("corner", (1.0, 0, 0), wall_corner)]),
}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
