# Dead wood: tree-stump and log-fallen. Mossy bark, growth rings on the cut faces, a splintered broken end, bracket
# fungi on the log, small mushrooms and grass at the foot.
#
#   python build_wood.py [-- --only tree-stump] [--no-render]          (with the bpy module)
#   blender --background --python build_wood.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import MOSS, blob, cylinder, mix, prism, ring_disc, rod, smoothstep, srgb, transform, tube, vary  # noqa

RINGS = ("#d39a62", "#b98552")


def moss_on_top(cz, r_, amount=0.8, seed=3):
    """Moss on the upper side of something lying down (above its centre line), in soft patches."""
    def fn(world, base):
        x, y, z = world[:, 0], world[:, 1], world[:, 2]
        up = smoothstep(cz + 0.1 * r_, cz + 0.8 * r_, z)
        n = kit.fbm(x * 3.3, y * 3.1 + z, seed) / 2.4 + 0.5
        m = up * smoothstep(0.35, 0.7, n) * amount
        return mix(base * (0.92 + 0.12 * n[:, None]), srgb(MOSS), np.clip(m, 0, 0.85)[:, None])
    return fn


def small_mushroom(B, p, h, cap, col="#b5803a", r=None):
    r = r or random.Random(1)
    cylinder(B["plaster"], p, 0.018, 0.014, h, vary("#efe3cc", 0.04), seg=6)
    blob(B["flower"], np.asarray(p) + [0, 0, h], (cap, cap, cap * 0.55), vary(col, 0.06), subdiv=1, jitter=0.05)


def build_stump(name):
    A = kit.Asset(name, __file__, seed=111)
    B = A.B
    r = random.Random(111)
    H, R0 = 0.55, 0.38
    bark = kit.chain(kit.bark_fn("#5a4030", 0.6, 4), moss_on_top(0.2, 0.3, 0.5, 7))
    cylinder(B["bark"], (0, 0, -0.1), R0 * 1.08, R0, H + 0.1, vary("#5a4030", 0.05), seg=14, rings=3, caps=False,
             colour_fn=bark, bulge=0.02)
    for k in range(6):  # root flare
        a = 2 * math.pi * k / 6 + r.uniform(-0.25, 0.25)
        d = np.array([math.cos(a), math.sin(a), 0])
        L = r.uniform(0.75, 1.05)
        tube(B["bark"], [d * R0 * 0.6 + [0, 0, 0.35], d * L * 0.55 + [0, 0, 0.12], d * L - [0, 0, 0.08]],
             [0.17, 0.11, 0.04], vary("#5a4030", 0.05), seg=6, colour_fn=bark)
    # the cut top, slightly tilted, with growth rings, a dark heart and a bark lip
    tilt = transform((0.08, -0.05, 0))[0]
    top_c = np.array([0, 0, H])
    ring_disc(B, top_c, R0 - 0.02, RINGS, rings=7, seg=14, R=tilt)
    ring = [top_c + tilt @ np.array([R0 * math.cos(a), R0 * math.sin(a), 0.0]) for a in np.linspace(0, 6.283, 15)]
    tube(B["bark"], ring, 0.035, vary("#4a3226", 0.05), seg=4, caps=False)
    # a few splinters left standing where it broke before it was sawn through
    for k in range(4):
        a = r.uniform(2.2, 3.4)
        base = top_c + np.array([R0 * 0.8 * math.cos(a), R0 * 0.8 * math.sin(a), 0])
        poly = [(-0.04, 0), (0.04, 0), (0.005, r.uniform(0.12, 0.25))]
        prism(B["wood"], poly, 0.03, transform((0, 0, a + math.pi / 2))[0], base, vary("#c99a62", 0.06))
    # moss cushions on the rim, mushrooms and grass at the foot
    for k in range(5):
        a = r.uniform(0, 6.28)
        blob(B["foliage"], (R0 * 0.95 * math.cos(a), R0 * 0.95 * math.sin(a), H - 0.04 - r.uniform(0, 0.25)),
             (0.12, 0.1, 0.05), vary(MOSS, 0.08), subdiv=1, jitter=0.2)
    for k in range(4):
        a = r.uniform(0, 6.28)
        small_mushroom(B, (0.5 * math.cos(a), 0.5 * math.sin(a), 0.0), r.uniform(0.06, 0.12), r.uniform(0.04, 0.07),
                       r.choice(["#b5803a", "#c9853a", "#9c6a45"]))
    for k in range(10):
        a = r.uniform(0, 6.28)
        kit.tuft(B, (0.65 * math.cos(a), 0.65 * math.sin(a), 0), r.uniform(0.15, 0.3), blades=4)
    A.finish(close_dir=(1.0, -1.2), close_elev=28)


def build_log(name):
    A = kit.Asset(name, __file__, seed=121)
    B = A.B
    r = random.Random(121)
    L = 3.6
    n = 9
    pts = [np.array([-L / 2 + L * k / (n - 1), 0.08 * math.sin(k * 0.9), 0.0]) for k in range(n)]
    rads = [0.33 - 0.07 * k / (n - 1) for k in range(n)]
    for p, rr in zip(pts, rads):
        p[2] = rr - 0.06  # sunk a little into the ground
    bark = kit.chain(kit.bark_fn("#5a4030", 0.2, 6), moss_on_top(0.25, 0.3, 0.9, 5))
    tube(B["bark"], pts, rads, vary("#5a4030", 0.05), seg=12, caps=False, colour_fn=bark, uv_scale=0.8)
    # sawn end (west): rings
    ring_disc(B, pts[0], rads[0] - 0.015, RINGS, rings=7, seg=12, normal=(-1, 0, 0))
    ring = [pts[0] + np.array([0, rads[0] * math.cos(a), rads[0] * math.sin(a)]) for a in np.linspace(0, 6.283, 13)]
    tube(B["bark"], ring, 0.025, vary("#4a3226", 0.05), seg=4, caps=False)
    # broken end (east): a dark, rotten core and jagged splinters
    ring_disc(B, pts[-1] - [0.04, 0, 0], rads[-1] - 0.02, ("#5a3a26", "#4a3226"), rings=3, seg=12, normal=(1, 0, 0))
    for k in range(9):
        a = 2 * math.pi * k / 9 + r.uniform(-0.2, 0.2)
        rr = rads[-1] * r.uniform(0.55, 0.95)
        base = pts[-1] + np.array([-0.05, rr * math.cos(a), rr * math.sin(a)])
        rod(B["wood"], base, base + np.array([r.uniform(0.15, 0.4), r.uniform(-0.05, 0.05), r.uniform(-0.04, 0.04)]),
            0.05, 0.006, vary("#a8835a", 0.08), seg=4)
    # two broken-off branch stubs
    for t, a in ((0.35, 1.2), (0.62, -0.9)):
        i = int(t * (n - 1))
        c = pts[i]
        d = np.array([0.3, math.cos(a), math.sin(a) + 0.6])
        d /= np.linalg.norm(d)
        rod(B["bark"], c + d * rads[i] * 0.7, c + d * (rads[i] + 0.35), 0.07, 0.05, vary("#5a4030", 0.05), seg=6,
            colour_fn=bark, cap_colour=vary("#b98552", 0.05))
    # bracket fungi in tiers on the north side, and a cluster of small mushrooms
    for k in range(7):
        x = r.uniform(-1.2, 1.0)
        i = int((x + L / 2) / L * (n - 1))
        c = pts[i]
        z = c[2] + r.uniform(-0.12, 0.1)
        y = c[1] + rads[i] * 0.95
        R_ = transform((0, 0, 0))[0]
        fr = r.uniform(0.07, 0.13)
        blob(B["flower"], (x, y + fr * 0.4, z), (fr, fr * 0.8, fr * 0.28), vary(r.choice(["#e8dcc4", "#c9853a",
             "#d39a62"]), 0.06), subdiv=1, jitter=0.08)
    for k in range(5):
        small_mushroom(B, (r.uniform(-0.6, 0.4), -0.42 + r.uniform(-0.05, 0.05), 0.0), r.uniform(0.05, 0.1),
                       r.uniform(0.03, 0.05), r=r)
    for k in range(16):
        x = r.uniform(-L / 2, L / 2)
        y = r.choice([-1, 1]) * r.uniform(0.35, 0.7)
        kit.tuft(B, (x, y, 0), r.uniform(0.15, 0.35), blades=4)
    A.finish(close_dir=(0.8, -1.2), close_elev=24)


BUILDERS = {"tree-stump": build_stump, "log-fallen": build_log}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
