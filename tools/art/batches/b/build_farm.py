# farm-pieces: the farm as a set of separate pieces (each an empty named after the piece, holding its own meshes;
# laid out here as a little farmyard for the previews):
#   barn           a big timber barn on a stone footing, weathered vertical boards, huge double doors (one leaf
#                  open onto hay), a loft door with a hoist beam, a mossy shingle roof, a rooster weathervane
#   hay-stack      a round, beehive haystack of straw rolls with a pole through the top and loose hay round it
#   field-wheat    a 6 x 4 m tile of ridged soil with rows of ripe wheat
#   field-cabbage  a 6 x 4 m tile of ridged soil with rows of cabbages
#   scarecrow      a post and crossbar, a sack head under a straw hat, a patched shirt, straw hands, a crow
#   chicken-coop   a little hen house on legs with a ramp, a fenced run and two hens
#
#   python build_farm.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_farm.py -- [<out dir>] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, STRAW, TIMBER, Wall, beam, blob, board_wall, box, box_walls, bonded_extend, curved_blade,  # noqa
                 cylinder, gable_profile, gable_slopes, mix, moss_fn, prism, rod, roof_cover, roof_deck, roof_trim,
                 ridge_caps, srgb, stone_colour, stone_wall, transform, tube, vary)

BOARDS = ["#5a4a3e", "#4a3e34", "#6e5c48", "#5f5040", "#655242"]


def barn(B, r):
    X0, X1, Y0, Y1 = -6.0, 6.0, -3.5, 3.5
    FOOT, EAVE = 0.5, 4.0
    PITCH = math.radians(47)
    walls = box_walls(X0, Y0, X1, Y1)
    order = ["south", "east", "north", "west"]
    over = 0.45
    slopes, ridge_z = gable_slopes(X0 - over, X1 + over, 0.0, (Y1 - Y0) / 2 + over, EAVE + 0.1 - over * math.tan(PITCH),
                                   PITCH, sag=0.14)
    deck_at_wall = ridge_z - (Y1 - Y0) / 2 * math.tan(PITCH)
    box(B["wood"], (X1 - X0 - 0.12, Y1 - Y0 - 0.12, EAVE), (0, 0, EAVE / 2), colour=srgb("#2e2622"))
    for x, out in ((X0, -1), (X1, 1)):
        poly = [(Y0 + 0.05, EAVE - 0.1), (Y1 - 0.05, EAVE - 0.1), (0.0, ridge_z - 0.25)]
        prism(B["wood"], poly, 0.18, transform((0, 0, math.pi / 2))[0], (x - out * 0.12, 0, 0), srgb("#2e2622"))
    door_s, dw, dh = walls["south"].L / 2, 3.6, 3.5
    ext = bonded_extend(order, 0.26)
    for nm in order:
        ops = [(door_s, dw, -0.3, dh)] if nm == "south" else ([(walls["north"].L / 2, 2.6, -0.3, 3.0)]
                                                              if nm == "north" else [])
        stone_wall(B["stone"], walls[nm], [(-0.25, 0.15), (0.15, FOOT)], ops, depth=0.26, moss=0.5, extend=ext[nm],
                   lengths=(0.35, 0.6), lintel=None, lintel_h=0.0, colour_fn=moss_fn(1.0, -0.2, 0.5, seed=8))
    loft = (walls["east"].L / 2, 1.3, EAVE + 0.3, EAVE + 1.6)
    for nm in order:
        w = walls[nm]
        prof = gable_profile(w, deck_at_wall - 0.05, ridge_z - 0.08) if nm in ("east", "west") else None
        ops = []
        if nm == "south":
            ops = [(door_s, dw, 0.0, dh)]
        elif nm == "north":
            ops = [(walls["north"].L / 2, 2.6, 0.0, 3.0)]
        elif nm == "east":
            ops = [loft]
        board_wall(B["wood"], w, FOOT, ridge_z if prof else EAVE + 0.05, ops, board_w=0.28, ramp=BOARDS, ragged=0.04,
                   profile=prof, colour_fn=moss_fn(0.8, FOOT, FOOT + 0.8, seed=9, scale=3))
        for s in (0.0, w.L):  # corner posts
            beam(B["wood"], w.P(s, FOOT, 0.1), w.P(s, EAVE, 0.1), 0.24, 0.24, vary(TIMBER, 0.05), up=w.nrm)
        beam(B["wood"], w.P(-0.1, EAVE - 0.1, 0.12), w.P(w.L + 0.1, EAVE - 0.1, 0.12), 0.22, 0.22, vary(TIMBER, 0.05),
             up=w.nrm, cheap=True)
    south = walls["south"]
    # the big doors: framed planks with braces; the west leaf swung open onto a heap of hay inside
    beam(B["wood"], south.P(door_s - dw / 2 - 0.3, dh + 0.12, 0.1), south.P(door_s + dw / 2 + 0.3, dh + 0.12, 0.1),
         0.26, 0.26, vary(TIMBER, 0.05))
    for leaf, sgn in ((0, -1), (1, 1)):
        hinge = south.P(door_s + sgn * dw / 2, 0.0, 0.08)
        ang = math.radians(105) if leaf == 0 else 0.0
        d = south.ux * (-sgn) * math.cos(ang) + south.nrm * math.sin(ang)
        rz = math.atan2(d[1], d[0])
        n = 6
        for k in range(n):
            off = (k + 0.5) * (dw / 2) / n
            box(B["wood"], (dw / 2 / n - 0.012, 0.06, dh - 0.05), hinge + d * off + [0, 0, dh / 2], (0, 0, rz),
                vary(r.choice(BOARDS), 0.08), bevel=0.012)
        nrm_leaf = np.array([-d[1], d[0], 0]) * (-sgn)
        for z in (0.4, dh - 0.4):
            box(B["wood"], (dw / 2 - 0.1, 0.06, 0.18), hinge + d * (dw / 4) + nrm_leaf * 0.06 + [0, 0, z], (0, 0, rz),
                vary(TIMBER, 0.05), bevel=0.015)
        a = hinge + d * 0.15 + nrm_leaf * 0.06 + [0, 0, 0.5]
        b = hinge + d * (dw / 2 - 0.15) + nrm_leaf * 0.06 + [0, 0, dh - 0.5]
        beam(B["wood"], a, b, 0.16, 0.06, vary(TIMBER, 0.05), up=nrm_leaf, cheap=True)
        for z in (0.4, dh - 0.4):
            box(B["metal"], (0.5, 0.02, 0.06), hinge + d * 0.3 + nrm_leaf * 0.1 + [0, 0, z], (0, 0, rz), srgb(IRON[0]),
                bevel=0.004)
    for k in range(10):  # hay in the doorway
        p = south.P(door_s - 1.0 + r.uniform(-0.6, 0.8), r.uniform(0.0, 0.5), r.uniform(-1.4, 0.2))
        blob(B["thatch"], p, (r.uniform(0.3, 0.6), r.uniform(0.3, 0.5), r.uniform(0.2, 0.45)),
             vary(r.choice(STRAW), 0.06), subdiv=2, jitter=0.18)
    # the loft door on the east gable, a hoist beam with a rope and hay spilling
    east = walls["east"]
    ls, lw, lz0, lz1 = loft
    box(B["glass"], (lw - 0.1, 0.04, lz1 - lz0 - 0.1), east.P(ls, (lz0 + lz1) / 2, 0.02), (0, 0, east.rz),
        srgb("#2e2622"), bevel=0.005)
    hinge = east.P(ls - lw / 2, lz0, 0.08)
    d = -east.ux * math.cos(math.radians(80)) + east.nrm * math.sin(math.radians(80))
    for k in range(4):
        box(B["wood"], (lw / 4 - 0.01, 0.05, lz1 - lz0), hinge + d * (k + 0.5) * lw / 4 + [0, 0, (lz1 - lz0) / 2],
            (0, 0, math.atan2(d[1], d[0])), vary(r.choice(BOARDS), 0.08), bevel=0.01)
    beam(B["wood"], east.P(ls, lz1 + 0.35, -0.6), east.P(ls, lz1 + 0.35, 1.2), 0.2, 0.2, vary(TIMBER, 0.05))
    tube(B["cloth"], [east.P(ls, lz1 + 0.25, 1.05), east.P(ls, lz1 - 1.0, 1.05), east.P(ls + 0.1, lz1 - 1.6, 1.1)],
         0.018, srgb("#c9a774"), seg=4)
    for k in range(6):
        blob(B["thatch"], east.P(ls + r.uniform(-0.5, 0.5), lz0 + r.uniform(0.0, 0.3), r.uniform(0.0, 0.3)),
             (0.35, 0.25, 0.2), vary(r.choice(STRAW), 0.06), subdiv=1, jitter=0.2)
    # roof
    for sl in slopes:
        roof_deck(B, sl)
        roof_cover(B, sl, "shingle", moss=0.8, lifted=0.03, missing=0.008, size=1.3,
                   ramp=["#6e655c", "#7d7268", "#857a6c", "#5f574f", "#8f8273"])
        roof_trim(B, sl, timber="#3e2a2a", barge_h=0.3)
    ridge_caps(B, slopes, "shingle")
    # rooster weathervane on the ridge
    vx = 2.0
    vz = slopes[0].P(vx, 0, 0)[2] + 0.1
    rod(B["metal"], (vx, 0, vz), (vx, 0, vz + 1.1), 0.025, 0.02, srgb(IRON[0]), seg=5)
    for (dx, dy) in ((0.3, 0), (0, 0.3)):
        rod(B["metal"], (vx - dx, -dy, vz + 0.55), (vx + dx, dy, vz + 0.55), 0.012, 0.012, srgb(IRON[0]), seg=3)
    poly = [(-0.3, 0.0), (0.12, 0.0), (0.22, 0.16), (0.3, 0.2), (0.24, 0.3), (0.16, 0.24), (0.05, 0.12),
            (-0.15, 0.2), (-0.32, 0.38), (-0.3, 0.12)]
    prism(B["metal"], poly, 0.025, transform((0, 0, math.pi / 2))[0], (vx, 0, vz + 0.92), srgb(IRON[0]))


def hay_stack(B, r):
    """Round rolls of straw stacked smaller and smaller into a beehive, with a pole through the top."""
    n = 9
    for k in range(n):
        t = k / (n - 1)
        rad = 1.6 * (1 - 0.88 * t ** 1.6) + 0.1
        z = 0.25 + k * 0.38
        m = max(10, int(rad * 10))
        pts = [np.array([rad * math.cos(a), rad * math.sin(a), z + 0.04 * math.sin(a * 3 + k)])
               for a in np.linspace(0, 2 * math.pi, m + 1)]
        tube(B["thatch"], pts, (min(0.34, rad * 0.6), min(0.26, rad * 0.6)), mix(vary(r.choice(STRAW), 0.06), srgb("#8a7d62"), 0.3 * (1 - t)), seg=7,
             up=(0, 0, 1), caps=False, uv_scale=0.9)
    cylinder(B["thatch"], (0, 0, 0.1), 1.65, 0.2, 3.4, vary(STRAW[1], 0.05), seg=12, caps=False)
    rod(B["wood"], (0.05, 0, 2.8), (0.12, 0.05, 4.4), 0.06, 0.05, vary("#6b4a2e"), seg=6)
    for k in range(20):
        a, d = r.uniform(0, 6.28), r.uniform(1.6, 2.4)
        blob(B["thatch"], (d * math.cos(a), d * math.sin(a), 0.02), (0.3, 0.15, 0.05), vary(r.choice(STRAW), 0.06),
             subdiv=1, rot=(0, 0, r.uniform(0, 3)), jitter=0.2)


def soil_rows(B, W, D, rows, r):
    box(B["ground"], (W, D, 0.08), (0, 0, -0.02), colour=srgb("#6a4a36"), bevel=0.02)
    for j in range(rows):
        y = -D / 2 + (j + 0.5) * D / rows
        box(B["ground"], (W - 0.2, D / rows * 0.62, 0.16), (0, y, 0.03), (0, 0, r.uniform(-0.005, 0.005)),
            vary("#7a5238", 0.05), bevel=0.07, jitter=0.01)
    return [(-D / 2 + (j + 0.5) * D / rows) for j in range(rows)]


def field_wheat(B, r):
    ys = soil_rows(B, 6.0, 4.0, 8, r)
    up = np.array([0, 0, 1.0])
    for y in ys:
        # the row's ripe canopy as one soft golden band (reads as a field from above), ears and stalks poking out
        n = 16
        pts = [np.array([-2.85 + 5.7 * k / (n - 1), y + 0.03 * math.sin(k * 1.7), 0.72 + 0.05 * math.sin(k * 2.3)])
               for k in range(n)]
        tube(B["thatch"], pts, [(0.2, 0.16 + 0.03 * math.sin(k)) for k in range(n)], vary("#d3ad62", 0.04), seg=7,
             caps=True, uv_scale=1.2)
        x = -2.85
        while x < 2.85:
            base = np.array([x + r.uniform(-0.05, 0.05), y + r.uniform(-0.08, 0.08), 0.08])
            for k in range(3):
                a = r.uniform(-0.6, 0.6) - math.pi / 2  # leaning with the wind, toward the south
                d = (math.cos(a), math.sin(a))
                h = r.uniform(0.85, 1.05)
                col = vary(r.choice(["#c29a55", "#d3ad62", "#b8904a"]), 0.05)
                curved_blade(B, base + [0.04 * d[0], 0.04 * d[1], 0], d, h, 0.035, r.uniform(0.1, 0.3), col, segs=2,
                             tip_col="#e2c27a")
                top = base + np.array([d[0] * h * 0.15, d[1] * h * 0.15, h * 0.95])
                ear = top + np.array([d[0] * 0.08, d[1] * 0.08, 0.17])
                side = np.array([-d[1], d[0], 0]) * 0.045
                P = np.array([top, top + (ear - top) * 0.5 + side, ear, top + (ear - top) * 0.5 - side])
                kit.add_two_sided(B["grass"], P, [(0, 1, 2, 3)], [vary("#e2c27a", 0.05)] * 4, vnors=[up] * 4)
            x += 0.3


def field_cabbage(B, r):
    ys = soil_rows(B, 6.0, 4.0, 7, r)
    for y in ys:
        x = -2.7
        while x < 2.8:
            c = np.array([x + r.uniform(-0.04, 0.04), y + r.uniform(-0.04, 0.04), 0.12])
            blob(B["foliage"], c + [0, 0, 0.1], (0.15, 0.15, 0.13), vary(r.choice(["#9fcf6a", "#8cc34a"]), 0.05),
                 subdiv=1, jitter=0.06)
            for k in range(5):
                a = 2 * math.pi * k / 5 + r.uniform(-0.3, 0.3)
                blob(B["foliage"], c + [0.17 * math.cos(a), 0.17 * math.sin(a), 0.06], (0.17, 0.1, 0.04),
                     vary(r.choice(["#4e9a3c", "#5fae3c", "#3f7f3a"]), 0.05), subdiv=1,
                     rot=(0, -0.45, a))
            x += 0.5


def scarecrow(B, r):
    beam(B["wood"], (0, 0, -0.2), (0, 0, 2.0), 0.1, 0.1, vary("#8a5a34"))
    beam(B["wood"], (-0.85, 0, 1.55), (0.85, 0, 1.55), 0.08, 0.08, vary("#8a5a34"))
    shirt = mix(srgb("#4f83f0"), srgb("#9a8f80"), 0.4)
    box(B["cloth"], (0.55, 0.26, 0.7), (0, 0, 1.3), (0, 0, 0.05), vary(shirt, 0.05), bevel=0.08)
    for sgn in (-1, 1):
        box(B["cloth"], (0.62, 0.2, 0.2), (sgn * 0.48, 0, 1.53), (0, sgn * 0.08, 0), vary(shirt, 0.05), bevel=0.06)
        for k in range(5):  # straw hands
            rod(B["thatch"], (sgn * 0.78, 0, 1.53), (sgn * 0.95, r.uniform(-0.08, 0.08), 1.45 + r.uniform(-0.1, 0.1)),
                0.018, 0.008, vary(STRAW[2], 0.05), seg=3)
    box(B["cloth"], (0.16, 0.02, 0.16), (0.12, -0.14, 1.2), (0, 0.3, 0), vary("#ef4a3c", 0.05) * 0.8, bevel=0.01)
    box(B["cloth"], (0.5, 0.24, 0.5), (0, 0, 0.75), (0, 0, -0.03), vary("#7a6650", 0.05), bevel=0.06)
    blob(B["cloth"], (0, 0, 1.85), (0.17, 0.15, 0.19), vary("#c9b48a", 0.04), subdiv=2, jitter=0.06)
    for sgn in (-1, 1):
        blob(B["metal"], (sgn * 0.06, -0.15, 1.89), (0.025, 0.012, 0.025), srgb("#2b2b30"), subdiv=1)
    cylinder(B["thatch"], (0, 0, 1.96), 0.36, 0.36, 0.03, vary(STRAW[1], 0.05), seg=14)
    cylinder(B["thatch"], (0, 0, 1.98), 0.17, 0.05, 0.3, vary(STRAW[2], 0.05), seg=10)
    # a crow on the arm
    c = np.array([0.6, 0.0, 1.63])
    blob(B["cloth"], c + [0, 0, 0.06], (0.11, 0.06, 0.07), srgb("#2b2b30"), subdiv=1, rot=(0, -0.3, 0))
    blob(B["cloth"], c + [0.09, 0, 0.13], (0.045, 0.04, 0.045), srgb("#2b2b30"), subdiv=1)
    blob(B["flower"], c + [0.14, 0, 0.13], (0.03, 0.012, 0.012), srgb("#3a3a40"), subdiv=1)


def chicken_coop(B, r):
    W, D, LEG = 1.5, 1.1, 0.5
    for x in (-W / 2 + 0.08, W / 2 - 0.08):
        for y in (-D / 2 + 0.08, D / 2 - 0.08):
            beam(B["wood"], (x, y, 0.0), (x, y, LEG + 1.0), 0.09, 0.09, vary(TIMBER, 0.06))
    box(B["wood"], (W, D, 0.06), (0, 0, LEG), colour=vary("#6b4a2e"), bevel=0.01)
    walls = box_walls(-W / 2, -D / 2, W / 2, D / 2)
    for nm, w in walls.items():
        ops = [(w.L / 2 - 0.25, 0.3, LEG, LEG + 0.4)] if nm == "south" else []
        board_wall(B["wood"], w, LEG, LEG + 0.95, ops, board_w=0.16, ramp=["#8a5a34", "#7a5236", "#6e5c48"], ragged=0.02)
    from kit import Slope
    sl = Slope(-W / 2 - 0.2, W / 2 + 0.2, D / 2 + 0.15, LEG + 1.25, -1, D + 0.45, math.radians(18))
    roof_deck(B, sl, pieces=2, thick=0.05)
    roof_cover(B, sl, "shingle", moss=0.6, ramp=["#6e655c", "#7d7268", "#857a6c"], eave_over=0.04)
    box(B["glass"], (0.28, 0.03, 0.38), walls["south"].P(walls["south"].L / 2 - 0.25, LEG + 0.2, 0.02),
        (0, 0, walls["south"].rz), srgb("#2e2622"), bevel=0.004)
    a = np.array([-0.25, -D / 2 - 0.02, LEG + 0.02])
    b = np.array([-0.25, -D / 2 - 1.0, 0.0])
    beam(B["wood"], a, b, 0.3, 0.04, vary("#8a5a34"), bevel=0.01)
    for t in np.linspace(0.15, 0.85, 5):
        q = a + (b - a) * t + [0, 0, 0.03]
        beam(B["wood"], q - [0.14, 0, 0], q + [0.14, 0, 0], 0.03, 0.03, vary(TIMBER), bevel=0.006)
    # a small run fenced with stakes and rails
    pts = [(-W / 2 - 0.1, -D / 2 - 0.2), (-W / 2 - 1.2, -D / 2 - 0.2), (-W / 2 - 1.2, -D / 2 - 2.0),
           (W / 2 + 0.6, -D / 2 - 2.0), (W / 2 + 0.6, -D / 2 - 0.2)]
    kit.rail_fence(B, pts, height=0.75, post_every=0.9, colour="#6b4a2e", rails=3, crooked=0.05)
    kit.hen(B, (-0.9, -D / 2 - 1.2, 0), 0.5, "#fbf6ea")
    kit.hen(B, (0.2, -D / 2 - 1.5, 0), 2.4, "#b5683a")
    box(B["ground"], (2.6, 1.9, 0.03), (-0.3, -D / 2 - 1.1, -0.005), colour=srgb("#9c6a45"), bevel=0.01)


def build(name):
    A = kit.Asset(name, __file__, seed=1401)
    r = random.Random(1401)
    layout = {"barn": ((0, 3.0, 0), barn), "hay-stack": ((9.5, 4.0, 0), hay_stack),
              "field-wheat": ((-4.0, -6.5, 0), field_wheat), "field-cabbage": ((3.0, -6.5, 0), field_cabbage),
              "scarecrow": ((-4.0, -9.4, 0), scarecrow), "chicken-coop": ((9.2, -1.8, 0), chicken_coop)}
    for piece, (loc, fn) in layout.items():
        fn(A.piece(piece, loc), r)
    A.villager = np.array([7.0, -5.0, 0.0])
    A.finish(close_dir=(1.0, -1.2), close_elev=24)


if __name__ == "__main__":
    build("farm-pieces")
