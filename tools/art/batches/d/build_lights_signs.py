# Lights and signs: lamp-post (an iron-capped wooden post on a stone base with a scrolled iron arm and a lit
# lantern), lantern-hanging (a wall bracket 2.2 m up with a lantern on a short chain; its origin is on the wall at
# ground level below the bracket, the lantern hangs out toward -Y), signpost (a leaning post with three painted arrow boards and a cap), notice-board (a freestanding
# board with a little roof and pinned papers).
#
#   python build_lights_signs.py [-- --only lamp-post] [--no-render]          (with the bpy module)
#   blender --background --python build_lights_signs.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import IRON, TIMBER, beam, blob, box, lantern, mix, rod, srgb, stone_colour, transform, tube, vary  # noqa


def build_lamp_post(name):
    A = kit.Asset(name, __file__, seed=2401)
    B = A.B
    box(B["stone"], (0.5, 0.5, 0.38), (0, 0, 0.15), colour=stone_colour(), bevel=0.05, jitter=0.012,
        colour_fn=kit.moss_fn(1.0, 0.0, 0.3, seed=1))
    beam(B["wood"], (0, 0, 0.3), (0, 0, 3.1), 0.17, 0.17, vary(TIMBER, 0.05))
    for z in (0.4, 3.0):
        box(B["metal"], (0.21, 0.21, 0.06), (0, 0, z), colour=srgb(IRON[0]), bevel=0.01)
    blob(B["metal"], (0, 0, 3.12), (0.08, 0.08, 0.08), srgb(IRON[0]), subdiv=1)
    beam(B["metal"], (0, 0, 2.9), (0, -0.65, 2.9), 0.04, 0.04, srgb(IRON[0]))
    beam(B["metal"], (0, -0.09, 2.45), (0, -0.45, 2.9), 0.03, 0.03, srgb(IRON[0]))
    scroll = [np.array([0, -0.3 - 0.1 * math.cos(a), 2.72 + 0.1 * math.sin(a)]) for a in np.linspace(0, 5, 9)]
    tube(B["metal"], scroll, 0.012, srgb(IRON[0]), seg=4)
    rod(B["metal"], (0, -0.62, 2.9), (0, -0.62, 2.72), 0.006, 0.006, srgb(IRON[0]), seg=3)
    lantern(B, (0, -0.62, 2.53), lit=True, scale=1.05)
    A.preview_scale = 1.4  # frame tall, thin props looser in the previews
    A.finish(close_dir=(1.0, -1.2), close_elev=20)


def build_lantern_hanging(name):
    A = kit.Asset(name, __file__, seed=2411)
    B = A.B
    box(B["metal"], (0.22, 0.04, 0.32), (0, 0.0, 0.0), colour=srgb(IRON[0]), bevel=0.01)  # wall plate
    for z in (-0.1, 0.1):
        blob(B["metal"], (0, -0.025, z), (0.02, 0.01, 0.02), srgb(IRON[1]), subdiv=1)
    beam(B["metal"], (0, 0, 0.08), (0, -0.55, 0.08), 0.035, 0.035, srgb(IRON[0]))
    beam(B["metal"], (0, 0, -0.14), (0, -0.4, 0.08), 0.025, 0.025, srgb(IRON[0]))
    scroll = [np.array([0, -0.2 - 0.08 * math.cos(a), -0.04 + 0.08 * math.sin(a)]) for a in np.linspace(0, 5, 9)]
    tube(B["metal"], scroll, 0.01, srgb(IRON[0]), seg=4)
    for k in range(4):  # chain links
        z = 0.04 - k * 0.06
        tube(B["metal"], [np.array([0, -0.52 + 0.015 * math.cos(a) * (k % 2), z + 0.025 * math.sin(a)]) +
                          np.array([0.015 * math.cos(a) * ((k + 1) % 2), 0, 0]) for a in np.linspace(0, 6.3, 7)],
             0.006, srgb(IRON[1]), seg=3, caps=False)
    lantern(B, (0, -0.52, -0.38), lit=True, scale=1.0)
    # mounted 2.2 m up: the origin is on the wall at ground level below the plate
    A.deform(lambda P: P + np.array([0, 0, 2.2]))
    A.preview_scale = 1.4  # frame tall, thin props looser in the previews
    A.finish(close_dir=(1.0, -1.2), close_elev=15)


def arrow_board(B, base, yaw, L, colour, r):
    R = transform((0, r.uniform(-0.05, 0.05), yaw))[0]
    poly = [(0, -0.09), (L - 0.12, -0.09), (L, 0.0), (L - 0.12, 0.09), (0, 0.09)]
    kit.prism(B["paint"], [(x, z) for x, z in poly], 0.04, R, np.asarray(base, float), vary(colour, 0.05))
    for k in range(3):  # painted lettering as pale strokes on both faces
        for side in (-1, 1):
            q = np.asarray(base, float) + R @ np.array([0.12 + k * (L - 0.35) / 3, side * 0.022, 0.0])
            box(B["paint"], ((L - 0.4) / 3 * 0.75, 0.005, 0.05), q + R @ np.array([(L - 0.4) / 6, 0, 0]), R=R,
                colour=srgb("#f1e4c8"), bevel=0.002)


def build_signpost(name):
    A = kit.Asset(name, __file__, seed=2421)
    B = A.B
    r = random.Random(2421)
    lean = transform((0.04, -0.03, 0))[0]
    top = lean @ np.array([0, 0, 2.5])
    beam(B["wood"], (0, 0, -0.2), top, 0.15, 0.15, vary(TIMBER, 0.05))
    box(B["wood"], (0.24, 0.24, 0.05), top + [0, 0, 0.03], colour=vary("#5a3a26"), bevel=0.01)
    blob(B["wood"], top + [0, 0, 0.1], (0.08, 0.08, 0.07), vary("#5a3a26"), subdiv=1)
    cols = [mix(srgb(c), srgb("#9a8f80"), 0.3) for c in (kit.TEAL, kit.POPPY, "#5a3a26")]
    for k, (z, yaw, L) in enumerate(((2.15, 0.4, 1.0), (1.85, 2.6, 0.9), (1.55, -1.3, 0.85))):
        arrow_board(B, lean @ np.array([0, 0, z]), yaw, L, cols[k], r)
    for k in range(4):  # stones round the foot, grass
        a = 2 * math.pi * k / 4 + 0.4
        blob(B["stone"], (0.25 * math.cos(a), 0.25 * math.sin(a), 0.04), (0.12, 0.1, 0.08), stone_colour(), subdiv=1)
    for k in range(8):
        a = r.uniform(0, 6.28)
        kit.tuft(B, (0.45 * math.cos(a), 0.45 * math.sin(a), 0), r.uniform(0.15, 0.3), blades=4)
    A.preview_scale = 1.4  # frame tall, thin props looser in the previews
    A.finish(close_dir=(1.0, -1.2), close_elev=20)


def build_notice_board(name):
    A = kit.Asset(name, __file__, seed=2431)
    B = A.B
    r = random.Random(2431)
    for sgn in (-1, 1):
        beam(B["wood"], (sgn * 0.8, 0, -0.15), (sgn * 0.8, 0, 2.25), 0.14, 0.14, vary(TIMBER, 0.06))
    box(B["wood"], (1.5, 0.06, 1.05), (0, 0, 1.45), colour=vary("#8a5a34", 0.05), bevel=0.015)
    for (dz, lz) in ((2.0, 0.08), (0.9, 0.08)):
        box(B["wood"], (1.62, 0.1, lz), (0, -0.02, dz), colour=vary(TIMBER, 0.05), bevel=0.015)
    for sgn in (-1, 1):
        box(B["roof"], (2.0, 0.5, 0.05), (0, sgn * 0.2, 2.36), (sgn * math.radians(-30), 0, 0),
            vary("#6e655c", 0.05), bevel=0.012)
    cols = ["#f4efe4", "#efe3cc", "#e8dcc4", "#f1e4c8", "#e0d4b8"]
    for k in range(10):
        w, h = r.uniform(0.2, 0.34), r.uniform(0.24, 0.38)
        p = np.array([r.uniform(-0.55, 0.55), -0.045 - 0.004 * k, r.uniform(1.12, 1.8)])
        box(B["plaster"], (w, 0.008, h), p, (0, r.uniform(-0.12, 0.12), 0), vary(r.choice(cols), 0.03), bevel=0.003)
        for q in range(3):
            box(B["metal"], (w * 0.7, 0.004, 0.012), p + [0, -0.006, h * (0.25 - q * 0.15)], colour=srgb("#3e3a40"),
                bevel=0.002)
        blob(B["metal"], p + [0, -0.01, h / 2 - 0.03], (0.015, 0.012, 0.015), srgb("#a24a33"), subdiv=1)
    A.preview_scale = 1.4  # frame tall, thin props looser in the previews
    A.finish(close_dir=(1.0, -1.2), close_elev=18)


BUILDERS = {"lamp-post": build_lamp_post, "lantern-hanging": build_lantern_hanging, "signpost": build_signpost,
            "notice-board": build_notice_board}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
