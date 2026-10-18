# tavern: the village's social hub and its biggest building. A coursed-stone ground floor with big lit windows;
# a jettied, half-timbered upper floor with flower boxes; a big steep clay-tile roof with three dormers (a third
# storey in the roof) and two brick chimneys with smoke-blackened tops; a tiled porch on oak posts over the door with
# benches and barrels; a painted sign (a foaming mug) hanging from a wrought-iron bracket; lanterns; two outdoor
# tables with benches and mugs.
#
#   python build_tavern.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_tavern.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, TIMBER, Slope, Wall, barrel, beam, blob, box, box_walls, bonded_extend, chimney,  # noqa
                 course_heights, cylinder, door, frame_wall, gable_profile, gable_slopes, ground_tufts, lantern, mix,
                 moss_fn, plaster_gable, plaster_wall, prism, rng, rod, roof_cover, roof_deck, roof_trim, ridge_caps,
                 srgb, steps, stone_wall, transform, tube, vary, window)


def build(name):
    A = kit.Asset(name, __file__, seed=1001)
    B = A.B
    X0, X1, Y0, Y1 = -5.5, 5.5, -3.5, 3.5
    G1 = 3.0
    J = 0.5
    U0, U1 = G1 + 0.15, G1 + 0.15 + 2.5
    DEPTH = 0.28
    PITCH = math.radians(52)
    PL = "#f3e2c4"
    STONES = ["#a8a294", "#b8b2a4", "#8f8a80", "#c2bcae", "#9a9284", "#93a3b5"]
    walls = box_walls(X0, Y0, X1, Y1)
    order = ["south", "east", "north", "west"]

    # --- ground floor: coursed stone with pale quoins, big windows ---
    box(B["stone"], (X1 - X0 - 0.02, Y1 - Y0 - 0.02, G1 + 0.3), (0, 0, (G1 - 0.3) / 2), colour=srgb("#8a8174"))
    door_s = 6.5
    g_open = {
        "south": [(door_s, 1.35, 0.15, 2.45), (1.7, 1.4, 0.9, 2.2), (3.95, 1.0, 1.0, 2.2), (9.1, 1.4, 0.9, 2.2)],
        "east": [(2.0, 1.1, 0.95, 2.2), (5.0, 1.1, 0.95, 2.2)],
        "north": [(3.0, 1.0, 1.0, 2.2), (8.0, 1.0, 0.15, 2.3)],
        "west": [(3.5, 1.2, 0.95, 2.2)],
    }
    courses = course_heights(-0.25, G1, 0.26, 0.34, seed=12)
    ext = bonded_extend(order, DEPTH)
    for nm in order:
        stone_wall(B["stone"], walls[nm], courses, g_open[nm], depth=DEPTH, ramp=STONES, moss=0.3, extend=ext[nm],
                   lengths=(0.4, 0.75), quoin_ramp=["#c8c1b1", "#d2ccbd"], lintel="wood", lintel_b=B["wood"],
                   colour_fn=moss_fn(0.9, -0.2, 0.7, seed=3))
    lit = iter([True, True, False, True, True, False, True, False, True, True, False, True, False, True])
    for nm in order:
        w = walls[nm].offset(DEPTH)
        for (s, ww, zb, zt) in g_open[nm]:
            if zb < 0.5:
                continue
            window(B, w, s, (zb + zt) / 2, ww, zt - zb, lit=next(lit, False), shutters=kit.TEAL if ww < 1.2 else None,
                   recess=DEPTH - 0.03, sill="stone", panes=(3, 3) if ww > 1.2 else (2, 2),
                   flowers=nm == "south", flower_cols=["#ef4a3c", "#ffd53d", "#fbf6ea"])
    south = walls["south"].offset(DEPTH)
    door(B, south, door_s, 0.15, 1.35, 2.3, colour="#6b4a2e", mat="wood", recess=DEPTH - 0.06, frame=None, n_planks=8)
    steps(B, south, door_s, 0.14, w=1.8, n=1, depth=0.45, rise=0.14)
    back = walls["north"].offset(DEPTH)
    door(B, back, 8.0, 0.15, 1.0, 2.15, colour="#5a3a26", mat="wood", recess=DEPTH - 0.06, frame=None)
    A.empty("door", south.P(door_s, 0.0, 0.6 + 0.45))

    # --- the jetty and the timber-framed upper floor ---
    up = box_walls(X0, Y0 - J, X1, Y1)
    box(B["wood"], (X1 - X0 + 0.15, Y1 - (Y0 - J) + 0.12, 0.18), (0, (Y0 - J + Y1) / 2, G1 + 0.05),
        colour=srgb("#3e2a2a"), bevel=0.02)
    x = X0 + 0.2
    while x < X1 - 0.1:
        beam(B["wood"], (x, Y0 + 0.3, G1 - 0.08), (x, Y0 - J - 0.14, G1 - 0.08), 0.17, 0.2, vary(TIMBER, 0.08))
        x += 0.5
    beam(B["wood"], (X0 - 0.1, Y0 - J - 0.05, G1 + 0.08), (X1 + 0.1, Y0 - J - 0.05, G1 + 0.08), 0.26, 0.26,
         vary(TIMBER, 0.04))
    u_open = {
        "south": [(1.5, 0.95, U0 + 0.75, U0 + 1.9), (3.9, 0.95, U0 + 0.75, U0 + 1.9), (6.5, 0.95, U0 + 0.75, U0 + 1.9),
                  (9.3, 0.95, U0 + 0.75, U0 + 1.9)],
        "east": [(walls["east"].L / 2 + 0.25, 0.9, U0 + 0.75, U0 + 1.9)],
        "north": [(2.0, 0.9, U0 + 0.75, U0 + 1.9), (5.5, 0.9, U0 + 0.75, U0 + 1.9), (9.0, 0.9, U0 + 0.75, U0 + 1.9)],
        "west": [(up["west"].L / 2, 0.9, U0 + 0.75, U0 + 1.9)],
    }
    for nm in order:
        plaster_wall(B["plaster"], up[nm], U0, U1, colour=PL, grime_amt=0.1)
        frame_wall(B, up[nm], U0, U1, u_open[nm], "man" if nm == "south" else "cross", crooked=0.04)
        for (s, ww, zb, zt) in u_open[nm]:
            window(B, up[nm], s, (zb + zt) / 2, ww, zt - zb, lit=next(lit, False), shutters=kit.TEAL,
                   flowers=nm in ("south", "east", "west"), flower_cols=["#ef4a3c", "#fbf6ea", "#b38cf0", "#ffd53d"])

    # --- the big roof with three dormers ---
    over_eave, over_gable = 0.5, 0.45
    ry = (Y0 - J + Y1) / 2
    half = (Y1 - (Y0 - J)) / 2
    slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + over_gable, ry, half + over_eave,
                                   U1 + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.09)
    for sl in slopes:
        roof_deck(B, sl)
        roof_cover(B, sl, "clay", moss=0.5, size=1.2)
        roof_trim(B, sl, barge_h=0.32)
    ridge_caps(B, slopes, "clay")
    for nm in ("east", "west"):
        plaster_gable(B, up[nm], U1, ridge_z - 0.05, colour=PL)
        w = up[nm]
        window(B, w, w.L / 2, U1 + 1.4, 0.7, 0.85, lit=True, shutters=None, flowers=True, panes=(2, 2))
    front_y = Y0 - J + 1.0
    front_z = U1 + 0.12 + 1.0 * math.tan(PITCH) - 0.05
    for dx in (-3.4, 0.2, 3.6):
        kit.dormer(A, dx, front_y, front_z, w=1.6, h=1.25, depth=2.3, wall_col=PL)
    chimney(B, X0 + 1.2, ry + 1.4, U1 - 0.5, ridge_z + 1.0, w=0.9, d=0.75, brick=True, soot=0.9, lean=0.012)
    chimney(B, X1 - 1.6, ry + 1.6, U1 - 0.5, ridge_z + 0.8, w=0.8, d=0.7, ramp=STONES, soot=0.9, lean=-0.02)

    # --- the porch: a tiled lean-to on oak posts over the door, benches and barrels under it ---
    px0, px1 = X0 + 4.6, X0 + 9.0
    pf = Y0 - J - 2.0
    pz_hi, pz_lo = G1 - 0.1, 2.45
    ppitch = math.atan2(pz_hi - pz_lo, (Y0 - J) - pf)
    porch = Slope(px0 - 0.25, px1 + 0.25, Y0 - J, pz_hi + 0.12, -1, ((Y0 - J) - pf + 0.4) / math.cos(ppitch), ppitch,
                  sag=0.04)
    roof_deck(B, porch, pieces=4)
    roof_cover(B, porch, "clay", moss=0.3)
    roof_trim(B, porch, barge_h=0.22)
    for x in (px0, (px0 + px1) / 2, px1):
        beam(B["wood"], (x, pf + 0.1, 0.0), (x, pf + 0.1, pz_lo + 0.02), 0.2, 0.2, vary(TIMBER, 0.05))
        box(B["stone"], (0.34, 0.34, 0.14), (x, pf + 0.1, 0.03), colour=kit.stone_colour(), bevel=0.03)
        for sgn in (-1, 1):
            if (x == px0 and sgn < 0) or (x == px1 and sgn > 0):
                continue
            beam(B["wood"], (x, pf + 0.1, pz_lo - 0.55), (x + sgn * 0.5, pf + 0.1, pz_lo + 0.05), 0.12, 0.12,
                 vary(TIMBER, 0.05))
        lantern(B, (x, pf - 0.12, pz_lo - 0.45), lit=True, scale=0.85)
    beam(B["wood"], (px0 - 0.2, pf + 0.1, pz_lo + 0.1), (px1 + 0.2, pf + 0.1, pz_lo + 0.1), 0.22, 0.24,
         vary(TIMBER, 0.04))
    for k in range(9):  # flagstones under the porch
        for j in range(3):
            x = px0 + 0.3 + k * (px1 - px0 - 0.4) / 8
            y = pf + 0.4 + j * 0.62
            box(B["stone"], (0.5, 0.56, 0.08), (x + rng.uniform(-0.04, 0.04), y, 0.0), (0, 0, rng.uniform(-0.06, 0.06)),
                kit.stone_colour(STONES) * 1.03, bevel=0.03, jitter=0.01)
    kit.bench(B, south.P(door_s - 1.8, 0, 0.42), yaw=0.0, L=1.6, back=False)
    kit.bench(B, south.P(door_s + 1.85, 0, 0.42), yaw=0.0, L=1.4, back=False)
    for k, (x, y, s) in enumerate(((px1 - 0.35, pf + 0.6, 0.9), (px1 - 0.4, pf + 1.3, 0.9))):
        barrel(B, (x, y, 0.0), s)
    barrel(B, (px1 - 0.38, pf + 0.95, 0.86), 0.8)

    # --- the sign: a wrought-iron bracket from the jetty, a painted board with a foaming mug ---
    sx = X0 + 2.9
    sb = np.array([sx, Y0 - J, U0 + 0.6])
    out = np.array([0, -1.0, 0])
    beam(B["metal"], sb, sb + out * 1.35, 0.05, 0.05, srgb(IRON[0]), bevel=0.01)
    beam(B["metal"], sb - [0, 0, 0.6], sb + out * 0.9, 0.035, 0.035, srgb(IRON[0]), bevel=0.008)
    scroll = [sb + out * (0.95 + 0.12 * math.cos(a)) + np.array([0, 0, 0.12 + 0.12 * math.sin(a)])
              for a in np.linspace(-math.pi, math.pi * 0.8, 9)]
    tube(B["metal"], scroll, 0.015, srgb(IRON[0]), seg=4)
    bc = sb + out * 0.72 - np.array([0, 0, 0.62])
    S = 1.3  # exaggerated so it reads from the game camera
    bc = bc - np.array([0, 0, 0.12])
    for dx in (-0.36, 0.36):
        rod(B["metal"], sb + out * 0.72 + [dx * S, 0, 0], bc + [dx * S, 0, 0.36 * S], 0.008, 0.008, srgb(IRON[0]),
            seg=3)
    box(B["paint"], (0.92 * S, 0.07, 0.72 * S), bc, colour=mix(srgb("#3f7f8a"), srgb("#2a5a3a"), 0.4), bevel=0.02)
    for sgn in (-1, 1):  # a butter-yellow frame and the mug on both faces
        face = bc + np.array([0, sgn * 0.04, 0])
        for (dx, dz, lx, lz) in ((0, 0.33, 0.9, 0.05), (0, -0.33, 0.9, 0.05), (0.43, 0, 0.05, 0.7), (-0.43, 0, 0.05, 0.7)):
            box(B["paint"], (lx * S, 0.02, lz * S), face + [dx * S, 0, dz * S], colour=kit.muted(kit.BUTTER, 0.2),
                bevel=0.006)
        box(B["paint"], (0.26 * S, 0.02, 0.32 * S), face + [-0.04 * S, 0, -0.06 * S], colour=srgb("#e8dcc4"),
            bevel=0.01)
        ring = [face + np.array([(0.09 + 0.1 * math.cos(a)) * S, sgn * 0.005, (-0.06 + 0.1 * math.sin(a)) * S])
                for a in np.linspace(-math.pi / 2, math.pi / 2, 7)]
        tube(B["paint"], ring, 0.028, srgb("#e8dcc4"), seg=4)
        for dx in (-0.12, -0.04, 0.04):
            blob(B["paint"], face + [dx * S, 0, 0.13 * S], (0.08, 0.02, 0.06), srgb("#fbf6ea"), subdiv=1)

    # --- outdoor tables with benches and mugs, west of the porch ---
    for (tx, ty, yaw) in ((X0 + 1.4, Y0 - 2.8, 0.05), (X0 + 3.3, Y0 - 4.0, -0.08)):
        kit.table(B, (tx, ty, 0.0), yaw=yaw, L=1.7, W=0.8, mugs=3)
        for sgn in (-1, 1):
            kit.bench(B, (tx + sgn * 0.02, ty + sgn * 0.75, 0.0), yaw=yaw, L=1.6)
    for k in range(4):
        A.empty(f"stand-{k + 1}", (px0 + 0.4 + k * 1.4, pf - 1.0, 0.0))
    A.villager = np.array([px0 - 0.4, pf - 1.0, 0.0])

    def blocked(x, y):
        if X0 - 0.4 < x < X1 + 0.4 and Y0 - J - 0.4 < y < Y1 + 0.4:
            return True
        if px0 - 0.5 < x < px1 + 0.5 and pf - 1.6 < y < Y0:
            return True
        if X0 + 0.2 < x < X0 + 4.6 and Y0 - 5.0 < y < Y0 - 1.8:
            return True
        return False

    ground_tufts(B, (0, -1), 10.0, 150, exclude=blocked, height=(0.12, 0.32))
    A.finish(close_dir=(1.0, -1.15), close_elev=20)


if __name__ == "__main__":
    build("tavern")
