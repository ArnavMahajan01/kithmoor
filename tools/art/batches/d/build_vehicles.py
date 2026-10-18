# Vehicles: cart (a two-wheeled hay cart with ladder sides, shafts and some hay) and wheelbarrow (a wooden barrow
# with one spoked wheel at the front, two handles and legs). Both face -Y (shafts / handles point north, the way you
# would pull or push them is toward -Y for the cart, +Y for the barrow's handles).
#
#   python build_vehicles.py [-- --only cart] [--no-render]          (with the bpy module)
#   blender --background --python build_vehicles.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import IRON, STRAW, TIMBER, beam, blob, box, rod, srgb, vary, wheel  # noqa: E402


def light_wheel(B, centre, axis, r=0.6, spokes=8):
    """A spoked wheel kept cheap for props: felloes, spokes, hub and an iron tyre (cheap beams)."""
    centre = np.asarray(centre, float)
    ax = np.asarray(axis, float) / np.linalg.norm(axis)
    u = np.cross(ax, [0, 0, 1.0])
    u /= np.linalg.norm(u)
    v = np.cross(ax, u)
    n = 10
    pts = [centre + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r for k in range(n + 1)]
    for a, b in zip(pts, pts[1:]):
        beam(B["wood"], a - (a - centre) * 0.06, b - (b - centre) * 0.06, 0.08, 0.1, vary("#8a5a34", 0.06), up=ax,
             bevel=0.015)
        beam(B["metal"], a, b, 0.09, 0.02, srgb(IRON[1]), up=ax, bevel=0.004, cheap=True)
    for k in range(spokes):
        a = 2 * math.pi * (k + 0.5) / spokes
        d = u * math.cos(a) + v * math.sin(a)
        rod(B["wood"], centre + d * 0.08, centre + d * (r - 0.08), 0.022, 0.018, vary("#8a5a34", 0.05), seg=4,
            caps=False)
    rod(B["wood"], centre - ax * 0.12, centre + ax * 0.12, 0.09, 0.08, vary("#5a3a26", 0.05), seg=8)


def build_cart(name):
    A = kit.Asset(name, __file__, seed=2201)
    B = A.B
    r = random.Random(2201)
    L, W, Z = 2.4, 1.3, 0.75
    for k in range(7):  # bed planks along the cart
        x = -W / 2 + (k + 0.5) * W / 7
        box(B["wood"], (W / 7 - 0.012, L, 0.05), (x, 0, Z), (0, 0, r.uniform(-0.01, 0.01)), vary("#9c6a45", 0.08),
            bevel=0.01)
    for sx in (-W / 2, W / 2):
        beam(B["wood"], (sx, -L / 2, Z - 0.08), (sx, L / 2 + 1.9, Z - 0.25), 0.1, 0.12, vary(TIMBER, 0.05))
        # ladder side: two rails and staves, flared out a little
        for z in (Z + 0.45, Z + 0.85):
            beam(B["wood"], (sx * 1.1, -L / 2 - 0.1, z), (sx * 1.1, L / 2 + 0.1, z), 0.06, 0.07, vary("#8a5a34", 0.06))
        for y in np.linspace(-L / 2 + 0.1, L / 2 - 0.1, 7):
            beam(B["wood"], (sx, y, Z), (sx * 1.12, y, Z + 0.9), 0.045, 0.045, vary("#8a5a34", 0.06))
    for y in (-L / 2 + 0.05, L / 2 - 0.05):
        box(B["wood"], (W, 0.05, 0.3), (0, y, Z + 0.15), colour=vary("#8a5a34", 0.06), bevel=0.01)
    beam(B["wood"], (-W / 2 - 0.05, L / 2 + 1.85, Z - 0.25), (W / 2 + 0.05, L / 2 + 1.85, Z - 0.25), 0.08, 0.08,
         vary(TIMBER, 0.05))
    rod(B["metal"], (-W / 2 - 0.25, 0, 0.62), (W / 2 + 0.25, 0, 0.62), 0.035, 0.035, srgb(IRON[0]), seg=6)
    for sx in (-1, 1):
        light_wheel(B, (sx * (W / 2 + 0.2), 0, 0.62), (1, 0, 0), r=0.62, spokes=10)
    beam(B["wood"], (0, L / 2 + 1.85, Z - 0.25), (0, L / 2 + 1.9, 0.0), 0.08, 0.08, vary(TIMBER, 0.05))  # prop stick
    for k in range(8):  # a load of hay
        blob(B["thatch"], (r.uniform(-0.4, 0.4), r.uniform(-0.8, 0.8), Z + 0.35 + r.uniform(0, 0.4)),
             (0.42, 0.5, 0.32), vary(r.choice(STRAW), 0.06), subdiv=1, jitter=0.18)
    A.finish(close_dir=(1.0, -1.2), close_elev=24)


def build_wheelbarrow(name):
    A = kit.Asset(name, __file__, seed=2211)
    B = A.B
    r = random.Random(2211)
    # tray: a flared box of planks, front toward -Y over the wheel
    z0 = 0.42
    floor = (0.62, 0.8)
    box(B["wood"], (floor[0], floor[1], 0.04), (0, 0.05, z0), colour=vary("#9c6a45", 0.06), bevel=0.01)
    for sgn in (-1, 1):
        for k in range(2):
            box(B["wood"], (0.035, floor[1] + 0.1, 0.14), (sgn * (floor[0] / 2 + 0.04 + 0.04 * k), 0.05,
                z0 + 0.1 + k * 0.14), (0, sgn * -0.3, 0), vary("#8a5a34", 0.07), bevel=0.008)
    for k in range(2):
        box(B["wood"], (floor[0] + 0.12, 0.035, 0.14), (0, 0.48 + 0.03 * k, z0 + 0.1 + k * 0.14), (0.3, 0, 0),
            vary("#8a5a34", 0.07), bevel=0.008)
        box(B["wood"], (floor[0] + 0.16, 0.035, 0.14), (0, -0.4 - 0.05 * k, z0 + 0.1 + k * 0.14), (-0.5, 0, 0),
            vary("#8a5a34", 0.07), bevel=0.008)
    for sgn in (-1, 1):  # the two long handles, running from the wheel axle to the grips
        beam(B["wood"], (sgn * 0.22, -0.72, 0.24), (sgn * 0.3, 1.1, 0.62), 0.06, 0.07, vary(TIMBER, 0.05))
        beam(B["wood"], (sgn * 0.27, 0.6, z0 - 0.02), (sgn * 0.27, 0.62, 0.0), 0.06, 0.06, vary(TIMBER, 0.05))
        rod(B["wood"], (sgn * 0.3, 1.0, 0.6), (sgn * 0.3, 1.22, 0.65), 0.03, 0.03, vary("#b98552"), seg=6)
    light_wheel(B, (0, -0.72, 0.24), (1, 0, 0), r=0.24, spokes=6)
    rod(B["metal"], (-0.25, -0.72, 0.24), (0.25, -0.72, 0.24), 0.02, 0.02, srgb(IRON[0]), seg=5)
    for k in range(5):  # a few turnips in it
        blob(B["flower"], (r.uniform(-0.2, 0.2), r.uniform(-0.2, 0.3), z0 + 0.1), (0.07, 0.07, 0.07),
             vary("#e8dcc4", 0.05), subdiv=1)
        blob(B["foliage"], (r.uniform(-0.2, 0.2), r.uniform(-0.2, 0.3), z0 + 0.18), (0.05, 0.05, 0.06),
             vary("#4e9a3c", 0.05), subdiv=1)
    A.finish(close_dir=(1.0, -1.2), close_elev=26)


BUILDERS = {"cart": build_cart, "wheelbarrow": build_wheelbarrow}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
