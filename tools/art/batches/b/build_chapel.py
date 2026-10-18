# chapel: the stone chapel (where the saint's relic was stolen). Thick walls of shaped stone blocks in regular
# courses, stepped buttresses, tall pointed lancet windows with diamond lead cames (a triple lancet at the altar end),
# a heavy pointed-arched double door of planks with iron bands and studs up a worn stone step, a steep slate roof, a
# stone bellcote with a bronze bell and a cross on the front gable, and a small graveyard corner with four weathered
# headstones and a low dry-stone wall.
#
# Modelled with the ridge along X and the entrance gable at +X, then turned so the door faces south (-Y).
#
#   python build_chapel.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_chapel.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, Wall, beam, blob, box, box_walls, bonded_extend, course_heights, cylinder,  # noqa: E402
                 gable_profile, gable_slopes, ground_tufts, mix, moss_fn, prism, rng, rod, roof_cover, roof_deck,
                 roof_trim, ridge_caps, smoothstep, srgb, stone_colour, stone_wall, transform, vary)

CUT = ["#b8b2a4", "#c2bcae", "#a8a294", "#b3ab9a", "#c8c1b1"]


def headstone(B, p, yaw, w, h, r):
    """A weathered headstone: a slab with a rounded top, leaning a little, mossy, with a shallow carved cross."""
    poly = [(-w / 2, -0.25), (w / 2, -0.25), (w / 2, h - w / 2)]
    for k in range(1, 8):
        a = math.pi * k / 8
        poly.append((w / 2 * math.cos(a), h - w / 2 + w / 2 * math.sin(a)))
    poly.append((-w / 2, h - w / 2))
    R = transform((r.uniform(-0.1, 0.1), r.uniform(-0.08, 0.08), yaw))[0]
    prism(B["stone"], poly, 0.12, R, np.asarray(p, float), stone_colour(["#a8a294", "#8f8a80", "#9da3a8"]),
          colour_fn=moss_fn(1.0, 0.0, h, seed=int(p[0] * 10) % 7, scale=4))
    fwd = R @ np.array([0, -1.0, 0])
    c = np.asarray(p, float) + fwd * 0.065 + R @ np.array([0, 0, h * 0.62])
    box(B["stone"], (0.05, 0.02, 0.26), c, R=R, colour=vary("#7f7b72", 0.04), bevel=0.006)
    box(B["stone"], (0.18, 0.02, 0.05), c + R @ np.array([0, 0, 0.05]), R=R, colour=vary("#7f7b72", 0.04),
        bevel=0.006)


def build(name):
    A = kit.Asset(name, __file__, seed=1101)
    B = A.B
    X0, X1, Y0, Y1 = -5.2, 5.2, -3.2, 3.2
    EAVE = 4.4
    DEPTH = 0.36
    PITCH = math.radians(52)
    walls = box_walls(X0, Y0, X1, Y1)
    order = ["south", "east", "north", "west"]
    over_eave, over_gable = 0.35, 0.2
    slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + over_gable, 0.0, (Y1 - Y0) / 2 + over_eave,
                                   EAVE + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.02)
    deck_at_wall = ridge_z - (Y1 - Y0) / 2 * math.tan(PITCH)
    box(B["stone"], (X1 - X0 - 0.02, Y1 - Y0 - 0.02, EAVE + 0.3), (0, 0, (EAVE - 0.3) / 2), colour=srgb("#9a9284"))
    for x, out in ((X0, -1), (X1, 1)):
        poly = [(Y0 + 0.05, EAVE - 0.05), (Y1 - 0.05, EAVE - 0.05), (0.0, ridge_z - 0.2)]
        prism(B["stone"], poly, 0.3, transform((0, 0, math.pi / 2))[0], (x - out * 0.16, 0, 0), srgb("#9a9284"))

    L_side = walls["south"].L
    L_end = walls["east"].L
    lancet = dict(w=0.78, zb=1.5, spring=3.25, apex=3.95)
    door = dict(s=L_end / 2, w=1.75, zb=0.2, spring=2.3, apex=3.1)
    side_s = (2.2, 5.2, 8.2)
    openings = {
        "south": [(s, lancet["w"], lancet["zb"], lancet["apex"]) for s in side_s],
        "north": [(s, lancet["w"], lancet["zb"], lancet["apex"]) for s in side_s],
        "east": [(door["s"], door["w"], door["zb"], door["apex"]), (L_end / 2, 0.6, 5.0, 6.1)],
        "west": [(L_end / 2 - 1.0, 0.62, 1.8, 4.0), (L_end / 2, 0.7, 1.8, 4.6), (L_end / 2 + 1.0, 0.62, 1.8, 4.0)],
    }
    courses = course_heights(-0.27, ridge_z - 0.1, 0.3, 0.36, seed=21)
    ext = bonded_extend(order, DEPTH)
    for nm in order:
        w = walls[nm]
        prof = gable_profile(w, deck_at_wall - 0.08, ridge_z - 0.08, inset=0.04) if nm in ("east", "west") else None
        cs = courses if prof else [c for c in courses if c[0] < EAVE - 0.05]
        if not prof:
            cs[-1] = (cs[-1][0], EAVE)
        stone_wall(B["stone"], w, cs, openings[nm], depth=DEPTH, ramp=CUT, moss=0.35, extend=ext[nm],
                   lengths=(0.5, 0.85), quoin_ramp=["#d2ccbd", "#c8c1b1"], lintel=None, lintel_h=0.0, gap=0.016,
                   profile=prof, colour_fn=moss_fn(1.0, -0.3, 0.9, seed=5))
    # dress every opening as a pointed arch with leaded glass (the door gets its planks below)
    lit = iter([False, True, False, False, True, False, True, True, True, False])
    for nm in order:
        w = walls[nm]
        for (s, ww, zb, apex) in openings[nm]:
            spring = apex - ww * 0.85
            is_door = nm == "east" and zb < 0.5
            kit.arch_opening(B, w, s, zb, ww, spring, apex, depth=DEPTH, ramp=CUT,
                             glass=None if is_door else kit.GLASS, lit=next(lit, False), surround="#d2ccbd")
            if not is_door:
                box(B["stone"], (ww + 0.3, DEPTH + 0.1, 0.12), w.P(s, zb - 0.06, DEPTH / 2 + 0.04), (0, 0, w.rz),
                    vary("#d2ccbd", 0.04), bevel=0.03)
    # --- buttresses: along the sides between the windows, and paired at the corners ---
    for nm in ("south", "north"):
        for s in (0.45, 3.7, 6.7, L_side - 0.45):
            kit.buttress(B, walls[nm].offset(DEPTH - 0.02), s, EAVE - 0.6, depth=0.7, width=0.55, steps=2, ramp=CUT)
    for nm in ("east", "west"):
        for s in (0.4, L_end - 0.4):
            kit.buttress(B, walls[nm].offset(DEPTH - 0.02), s, EAVE - 0.9, depth=0.6, width=0.5, steps=2, ramp=CUT)
    # --- slate roof, stone coping on the gables ---
    for sl in slopes:
        roof_deck(B, sl)
        roof_cover(B, sl, "slate", moss=0.55, size=1.15)
        roof_trim(B, sl, timber="#3e2a2a", barge=False, fascia=True)
        for x in (X0 - DEPTH * 0.55, X1 + DEPTH * 0.55):  # stone coping along the gable edges
            k = 0
            n = 9
            for j in range(n):
                a = sl.P(x, sl.slope_len * j / n - 0.05, 0.12)
                b = sl.P(x, sl.slope_len * (j + 1) / n, 0.12)
                beam(B["stone"], a, b, 0.56, 0.24, stone_colour(CUT), up=sl.normal, bevel=0.03)
    ridge_caps(B, slopes, "slate", colour="#8f8a80")

    # --- the bellcote on the entrance gable: two piers, an arch stone, a little roof, the bell, a cross ---
    bx = X1 + 0.05
    bz = ridge_z - 0.25
    box(B["stone"], (0.6, 1.5, 0.5), (bx, 0, bz + 0.1), colour=stone_colour(CUT), bevel=0.04)
    for sgn in (-1, 1):
        box(B["stone"], (0.5, 0.3, 1.2), (bx, sgn * 0.5, bz + 0.95), colour=stone_colour(CUT), bevel=0.04, jitter=0.01)
    box(B["stone"], (0.56, 1.4, 0.28), (bx, 0, bz + 1.68), colour=stone_colour(CUT), bevel=0.04)
    for sgn in (-1, 1):
        box(B["roof"], (0.75, 0.58, 0.06), (bx, sgn * 0.27, bz + 2.0), (sgn * math.radians(-38), 0, 0),
            vary("#4b5a72", 0.05), bevel=0.012)
    kit.bell(B, (bx, 0, bz + 1.5), h=0.42)
    beam(B["wood"], (bx, -0.38, bz + 1.5), (bx, 0.38, bz + 1.5), 0.08, 0.08, vary("#5a3a26"))
    box(B["stone"], (0.1, 0.1, 0.6), (bx, 0, bz + 2.45), colour=vary("#d2ccbd", 0.03), bevel=0.02)
    box(B["stone"], (0.1, 0.38, 0.1), (bx, 0, bz + 2.55), colour=vary("#d2ccbd", 0.03), bevel=0.02)
    rx = X0 - 0.05  # a plain stone cross on the altar gable
    box(B["stone"], (0.12, 0.12, 0.7), (rx, 0, ridge_z + 0.3), colour=vary("#d2ccbd", 0.03), bevel=0.02)
    box(B["stone"], (0.12, 0.45, 0.12), (rx, 0, ridge_z + 0.45), colour=vary("#d2ccbd", 0.03), bevel=0.02)

    # --- the door: two leaves of planks under the pointed arch, iron bands and studs, ring handles ---
    front = walls["east"]
    ds, dw, dzb, dsp, dap = door["s"], door["w"], door["zb"], door["apex"] - door["w"] * 0.85, door["apex"]
    arc = kit.pointed_arch(dw, dsp, dap, 12)

    def top_at(x):
        if abs(x) >= dw / 2:
            return dsp
        xs = [p[0] for p in arc]
        zs = [p[1] for p in arc]
        return float(np.interp(x, xs[: len(xs) // 2 + 1], zs[: len(zs) // 2 + 1])) if x <= 0 else \
            float(np.interp(-x, xs[: len(xs) // 2 + 1], zs[: len(zs) // 2 + 1]))

    n = 10
    for k in range(n):
        x = -dw / 2 + (k + 0.5) * dw / n
        top = top_at(abs(x) + dw / n * 0.3) - 0.03
        h = top - dzb
        box(B["wood"], (dw / n - 0.015, 0.08, h), front.P(ds + x, dzb + h / 2, 0.06), (0, 0, front.rz),
            vary("#5a3a26", 0.08, 0.015), bevel=0.012)
    for z in (0.65, 1.5, 2.25):
        for sgn in (-1, 1):
            a = front.P(ds + sgn * 0.04, dzb + z, 0.12)
            b = front.P(ds + sgn * (dw / 2 - 0.05), dzb + z, 0.12)
            beam(B["metal"], a, b, 0.09, 0.025, srgb(IRON[0]), bevel=0.006, up=front.nrm, cheap=True)
            for t in np.linspace(0.15, 0.9, 4):
                blob(B["metal"], a + (b - a) * t + front.nrm * 0.02, (0.025, 0.025, 0.025), srgb(IRON[1]), subdiv=1)
    for sgn in (-1, 1):
        cylinder(B["metal"], front.P(ds + sgn * 0.2, dzb + 1.15, 0.15), 0.08, 0.08, 0.02, srgb(IRON[0]), seg=10,
                 rot=(math.pi / 2, 0, front.yaw + math.pi / 2), caps=False)
    beam(B["wood"], front.P(ds, dzb, 0.12), front.P(ds, top_at(0.0) - 0.05, 0.12), 0.06, 0.04, vary("#3e2a2a"),
         up=front.nrm, cheap=True)
    # worn stone steps, paler where feet go
    for k, (dy, top, w) in enumerate(((0.45, dzb - 0.02, 2.4), (0.9, dzb - 0.2, 2.9))):
        hgt = top + 0.3
        box(B["stone"], (w, 0.48, hgt), front.P(ds, top - hgt / 2, DEPTH + dy - 0.2), (0, 0, front.rz),
            stone_colour(CUT), bevel=0.06, jitter=0.012,
            colour_fn=lambda wp, c, top=top: mix(c, np.clip(c * 1.2, 0, 1), (smoothstep(top - 0.06, top, wp[:, 2]) *
                                                                            smoothstep(0.9, 0.0, np.abs(wp[:, 1])))
                                                 [:, None]))
    A.empty("door", front.P(ds, 0.0, DEPTH + 1.5))
    for k, dy in enumerate((-1.5, 0.0, 1.5)):
        A.empty(f"stand-{k + 1}", (X1 + DEPTH + 2.6, dy, 0.0))

    # --- the graveyard corner (to the east once turned): a low dry-stone wall, headstones, a cross ---
    r = kit.random.Random(9)
    gy0, gy1, gx0, gx1 = Y1 + 1.0, Y1 + 5.6, -2.5, X1 + 0.6
    corners = [(gx0, gy0), (gx0, gy1), (gx1, gy1), (gx1, gy0 + 1.6)]
    for (a, b) in zip(corners, corners[1:]):
        a, b = np.array(a, float), np.array(b, float)
        L = np.linalg.norm(b - a)
        d = (b - a) / L
        for course in range(3):
            s = -r.uniform(0, 0.2) if course % 2 else 0.0
            while s < L:
                ln = r.uniform(0.3, 0.5)
                e = min(s + ln, L)
                if e - max(s, 0) > 0.1:
                    m = a + d * (max(s, 0) + e) / 2
                    box(B["stone"], (e - max(s, 0) - 0.02, 0.42 - course * 0.06, 0.2), (m[0], m[1], 0.08 + course * 0.19),
                        (r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), math.atan2(d[1], d[0]) + r.uniform(-0.06, 0.06)),
                        stone_colour(["#a8a294", "#8f8a80", "#b8b2a4"], 0.5), bevel=0.05, jitter=0.02)
                s += ln
    for k, (gx, gy, h) in enumerate(((0.3, Y1 + 2.4, 0.95), (1.6, Y1 + 2.6, 0.8), (2.9, Y1 + 2.3, 1.0),
                                     (1.0, Y1 + 4.3, 0.85))):
        headstone(B, (gx, gy, 0.0), math.pi / 2 + r.uniform(-0.12, 0.12), r.uniform(0.5, 0.62), h, r)
        blob(B["ground"], (gx + 0.9, gy, 0.0), (0.75, 0.32, 0.12), vary("#4e9a3c", 0.05), subdiv=2, jitter=0.05)
    cx_, cy_ = 4.3, Y1 + 4.2  # a stone cross on a stepped base
    box(B["stone"], (0.7, 0.7, 0.25), (cx_, cy_, 0.1), colour=stone_colour(CUT), bevel=0.04)
    box(B["stone"], (0.18, 0.18, 1.5), (cx_, cy_, 0.95), colour=stone_colour(CUT), bevel=0.03,
        colour_fn=moss_fn(1.0, 0.0, 1.0, seed=3))
    box(B["stone"], (0.18, 0.62, 0.18), (cx_, cy_, 1.4), colour=stone_colour(CUT), bevel=0.03)

    A.rotate_z(-math.pi / 2)
    A.villager = np.array([-2.4, -(X1 + DEPTH + 2.2), 0.0])

    def blocked(x, y):
        # world coordinates after the turn: the chapel spans x in [-3.6, 3.6], y in [-6.2, 5.5]
        if -4.4 < x < 4.4 and -6.3 < y < 5.8:
            return True
        if Y1 + 0.8 < x < Y1 + 5.8 and -(X1 + 0.8) < y < -gx0 + 0.2:
            return False
        if abs(x) < 1.6 and y < -6.0:
            return True
        return False

    ground_tufts(B, (0, -1), 9.0, 220, exclude=blocked, height=(0.12, 0.32))
    A.finish(close_dir=(1.0, -1.1), close_elev=20)


if __name__ == "__main__":
    build("chapel")
