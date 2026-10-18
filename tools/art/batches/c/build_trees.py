# Trees: tree-oak-1, tree-oak-2, tree-birch, tree-pine-1, tree-pine-2, tree-fruit.
#
# Broadleaf trees grow from a flared, slightly twisted trunk that splits into main limbs; each limb branches two or
# three more times, tapering and curving; leaf clumps sit on the branch ends (soft normals pointing away from the
# crown's centre, light on top, dark underneath). Pines are a visible trunk with layered tiers of drooping, toothed
# branch sprays, getting smaller towards a spiky top.
#
#   python build_trees.py [-- --only tree-oak-1,tree-birch] [--no-render]     (with the bpy module)
#   blender --background --python build_trees.py -- [--only ...] [--no-render]

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import FOLIAGE, MOSS, blob, mix, rng, rod, smoothstep, srgb, tube, vary  # noqa: E402

OAK_LEAVES = ["#3f7f3a", "#4e9a3c", "#356b35", "#2e6b3a"]


def ground_skirt(A, radius, n=26, seed=0, leaf_litter=None):
    """A few grass tufts and fallen leaves around the foot, so the tree sits in the ground."""
    r = random.Random(seed)
    for k in range(n):
        a, d = r.uniform(0, 6.28), radius * (0.7 + 0.8 * r.random())
        kit.tuft(A.B, (d * math.cos(a), d * math.sin(a), 0.0), r.uniform(0.15, 0.32), blades=4,
                 colour=mix(srgb("#4e9a3c"), srgb("#2e6b3a"), r.random()))
    if leaf_litter:
        for k in range(18):
            a, d = r.uniform(0, 6.28), radius * 1.6 * math.sqrt(r.random())
            blob(A.B["foliage"], (d * math.cos(a), d * math.sin(a), 0.01), (0.07, 0.05, 0.01),
                 vary(r.choice(leaf_litter), 0.08), subdiv=1, rot=(0, 0, r.uniform(0, 3)))


def oak(name, seed, P, leaf_rad, villager=(3.5, -2.5)):
    A = kit.Asset(name, __file__, seed=seed)
    kit.broadleaf_tree(A.B, P, seed, OAK_LEAVES, leaf_rad, bark="#5a4030", light="#8cc34a", inner=12,
                       clumps_per_tip=1, flat_y=0.8)
    ground_skirt(A, P["trunk_r"] * 3, seed=seed, leaf_litter=["#8a5a34", "#b98552", "#6b7f3a"])
    A.finish(close_dir=(1.0, -1.2), close_elev=12)


def build_oak_1(name):
    # A broad, classic oak: four heavy limbs at about 45 degrees, a wide lumpy dome.
    oak(name, 31, dict(height=8.2, trunk_r=0.36, main=4, main_angle=58, levels=3, kids=[3, 3, 2], spread=(30, 60),
                       up=0.1, gravity=0.05, len_ratio=(0.58, 0.74), trunk_split=0.3, lean=(0.04, 0.02)), 0.8)


def build_oak_2(name):
    # An older, lopsided oak: leaning trunk, three long low limbs reaching out and down, a flatter, wider crown.
    oak(name, 53, dict(height=7.0, trunk_r=0.44, main=5, main_angle=64, levels=3, kids=[3, 2, 2], spread=(28, 55),
                       up=0.06, gravity=0.03, len_ratio=(0.55, 0.7), trunk_split=0.34, lean=(0.18, 0.06), wobble=0.16),
        0.8, villager=(4.0, -3.0))


def birch_bark(world, base):
    """White papery bark with dark horizontal lenticel dashes, rough and black near the foot."""
    x, y, z = world[:, 0], world[:, 1], world[:, 2]
    ang = np.arctan2(y, x)
    dash = np.sin(z * 11.0 + 2.5 * np.sin(ang * 2 + z * 1.3)) * np.cos(ang * 3 + z * 2.1)
    marks = smoothstep(0.55, 0.8, dash)
    foot = smoothstep(1.3, 0.2, z) * smoothstep(-0.2, 0.4, np.sin(ang * 4 + z * 6))
    white = mix(base, srgb("#f4efe4"), 0.3)
    c = mix(white, srgb("#2b2b30"), np.clip(marks * 0.85 + foot * 0.8, 0, 0.9)[:, None])
    return c


def build_birch(name):
    A = kit.Asset(name, __file__, seed=61)
    P = dict(height=9.0, trunk_r=0.17, main=5, main_angle=30, leader=False, levels=3, kids=[3, 2, 2],
             spread=(25, 50), up=0.08, gravity=0.18, len_ratio=(0.5, 0.7), trunk_split=0.42, lean=(0.08, -0.04), wobble=0.12,
             pts=[8, 6, 5, 4])
    kit.broadleaf_tree(A.B, P, 61, ["#7fc24a", "#8cc34a", "#9fcf5a", "#6fae40"], 0.52, bark="#e8e2d6",
                       trunk_fn=birch_bark, light="#c4e36a", inner=6, roots=4, flat_y=0.75, clumps_per_tip=1,
                       trunk_pts=20, twig="#5a3a32")
    ground_skirt(A, 0.5, seed=61, leaf_litter=["#d6c45a", "#c4a84a"])
    A.finish(close_dir=(1.0, -1.2), close_elev=12)


def pine(name, seed, height, base_r, tiers, trunk_r, bare, lean=(0.0, 0.0), stubs=4, cols=None):
    A = kit.Asset(name, __file__, seed=seed)
    r = random.Random(seed)
    cols = cols or ["#1c3a35", "#2a5a3a", "#24503a", "#2e6b3a"]
    # trunk: a tapering, slightly kinked tube to near the top
    n = 9
    tp = [np.array([lean[0] * (k / n) ** 2 * height + 0.05 * math.sin(k + seed), lean[1] * (k / n) ** 2 * height,
                    -0.15 + (height * 0.92) * k / n]) for k in range(n + 1)]
    tr = [trunk_r * (1.2 + 0.4 * smoothstep(0.2, 0.0, k / n)) * (1 - 0.85 * k / n) + 0.02 for k in range(n + 1)]
    tube(A.B["bark"], tp, tr, vary("#5a3a26", 0.05), seg=8, colour_fn=kit.bark_fn("#5a3a26", 0.3, seed),
         uv_scale=0.8)
    for k in range(4):  # root flare
        a = 2 * math.pi * k / 4 + r.uniform(-0.3, 0.3)
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(A.B["bark"], [np.array([0, 0, trunk_r * 1.6]), d * trunk_r * 1.6 + [0, 0, trunk_r * 0.4],
                           d * trunk_r * 3.0 - [0, 0, 0.06]], [trunk_r * 0.6, trunk_r * 0.4, trunk_r * 0.12],
             vary("#5a3a26", 0.05), seg=5)
    for k in range(stubs):  # dead stub branches on the bare lower trunk
        z = r.uniform(0.8, bare - 0.2)
        a = r.uniform(0, 6.28)
        s = np.array([0, 0, z])
        rod(A.B["bark"], s, s + np.array([math.cos(a) * 0.5, math.sin(a) * 0.5, -0.1]), 0.045, 0.012,
            vary("#6e5c48", 0.06), seg=4)

    def axis(z):
        t = np.clip((z + 0.15) / (height * 0.92), 0, 1) * n
        i = min(int(t), n - 1)
        return tp[i] + (tp[i + 1] - tp[i]) * (t - i)

    top = height * 0.97
    for k in range(tiers):
        f = k / max(tiers - 1, 1)
        z = bare + (top - bare - 0.7) * f ** 0.85
        rad = base_r * (1 - 0.86 * f ** 0.95) * r.uniform(0.92, 1.06)
        droop = rad * r.uniform(0.38, 0.48)
        kit.conifer_tier(A.B, axis(z), rad, droop, r, cols, sectors=7 if f < 0.5 else 5,
                         thick=0.22 + 0.25 * rad / base_r, rim_pts=3 if f < 0.6 else 2)
        if f < 0.8:  # an inner, darker layer just above fills the gap to the next tier
            kit.conifer_tier(A.B, axis(z + 0.3), rad * 0.62, droop * 0.7, r, ["#1c3a35", "#24503a"], sectors=4,
                             thick=0.2, rim_pts=2)
    # the leader: a small spiky top
    kit.conifer_tier(A.B, axis(top - 0.6), base_r * 0.16, 0.2, r, cols[2:], sectors=4, thick=0.15, rim_pts=1)
    tip = tp[-1]
    tube(A.B["leaf"], [tip - [0, 0, 0.5], tip, tip + [0.02, 0, 0.6]], [0.1, 0.07, 0.01],
         vary("#3f7f3a", 0.05), seg=5)
    ground_skirt(A, trunk_r * 4, n=16, seed=seed, leaf_litter=["#8a5a34", "#7a4e3a", "#9c6a45"])
    A.finish(close_dir=(1.0, -1.2), close_elev=10)


def build_pine_1(name):
    # A full, classic pine: wide lower tiers, a short bare trunk.
    pine(name, 71, 10.0, 2.9, 13, 0.26, 1.2, lean=(0.02, 0.0))


def build_pine_2(name):
    # Taller and slimmer, older: a longer bare trunk with dead stubs, fewer, more drooping tiers, a slight lean.
    pine(name, 83, 12.5, 2.4, 13, 0.28, 2.4, lean=(0.06, 0.03), stubs=6,
         cols=["#1c3a35", "#24503a", "#2a5a3a", "#1f4538"])


def build_fruit(name):
    A = kit.Asset(name, __file__, seed=91)
    P = dict(height=3.6, trunk_r=0.15, main=4, main_angle=55, levels=3, kids=[3, 2, 2], spread=(30, 55), up=0.15,
             gravity=0.1, len_ratio=(0.6, 0.78), trunk_split=0.32, lean=(0.1, 0.05), wobble=0.22,
             pts=[6, 5, 4, 3])
    kit.broadleaf_tree(A.B, P, 91, ["#3f7f3a", "#4e9a3c", "#356b35"], 0.42, fruit="#d63a2a", bark="#6b4a35",
                       light="#9fcf5a", inner=4, roots=4)
    r = random.Random(91)
    for k in range(7):  # windfalls on the grass
        a, d = r.uniform(0, 6.28), r.uniform(0.4, 1.6)
        blob(A.B["flower"], (d * math.cos(a), d * math.sin(a), 0.05), (0.06, 0.06, 0.055),
             vary(r.choice(["#d63a2a", "#b5303a", "#9fbf3a"]), 0.06), subdiv=1)
    ground_skirt(A, 0.6, n=22, seed=91)
    A.finish(close_dir=(1.0, -1.2), close_elev=14)


BUILDERS = {"tree-oak-1": build_oak_1, "tree-oak-2": build_oak_2, "tree-birch": build_birch,
            "tree-pine-1": build_pine_1, "tree-pine-2": build_pine_2, "tree-fruit": build_fruit}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
