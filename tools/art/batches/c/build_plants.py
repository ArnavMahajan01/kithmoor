# Riverbank and forest-floor plants: reeds, cattails, lily-pads, ferns, mushrooms.
#
#   python build_plants.py [-- --only ferns] [--no-render]          (with the bpy module)
#   blender --background --python build_plants.py -- [--only ...] [--no-render]
#
# lily-pads stand on the water: their origin is at the water surface.

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (MOSS, add_world, blob, curved_blade, cylinder, face_normal, mix, rod, srgb, star, tube,  # noqa
                 vary)


def build_reeds(name):
    """Common reed: a dense clump of tall, narrow leaves with a few feathery purple-brown plumes."""
    A = kit.Asset(name, __file__, seed=301)
    B = A.B
    r = random.Random(301)
    for k in range(30):
        a, d = r.uniform(0, 6.28), 0.3 * math.sqrt(r.random())
        col = vary(r.choice(["#3f7f3a", "#4e9a3c", "#5f8a3a", "#7a8f3a"]), 0.06)
        curved_blade(B, (d * math.cos(a), d * math.sin(a), -0.05), (math.cos(a), math.sin(a)), r.uniform(1.1, 1.8),
                     0.06, r.uniform(0.1, 0.45), col, segs=4, tip_col="#c9c06a")
    for k in range(7):
        a, d = r.uniform(0, 6.28), 0.2 * math.sqrt(r.random())
        b = np.array([d * math.cos(a), d * math.sin(a), -0.05])
        top = b + np.array([math.cos(a) * 0.15, math.sin(a) * 0.15, r.uniform(1.7, 2.1)])
        rod(B["grass"], b, top, 0.012, 0.008, vary("#7a8f3a", 0.05), seg=4, caps=False)
        tip = top + np.array([math.cos(a) * 0.12, math.sin(a) * 0.12, -0.08])
        tube(B["thatch"], [top - [0, 0, 0.02], (top + tip) / 2 + [0, 0, 0.04], tip], [0.035, 0.05, 0.015],
             vary("#8a6a5a", 0.06), seg=5)
    A.finish(close_dir=(1.0, -1.2), close_elev=15)


def build_cattails(name):
    """Bulrush (cattail): broad flat leaves, some arching over, and stiff stalks with brown velvety heads."""
    A = kit.Asset(name, __file__, seed=311)
    B = A.B
    r = random.Random(311)
    for k in range(16):
        a, d = r.uniform(0, 6.28), 0.28 * math.sqrt(r.random())
        col = vary(r.choice(["#3f7f3a", "#4e9a3c", "#2e6b3a"]), 0.06)
        curved_blade(B, (d * math.cos(a), d * math.sin(a), -0.05), (math.cos(a), math.sin(a)), r.uniform(1.2, 1.7),
                     0.09, r.uniform(0.1, 0.7), col, segs=4, tip_col="#9fbf5a")
    for k in range(5):
        a, d = r.uniform(0, 6.28), 0.18 * math.sqrt(r.random())
        b = np.array([d * math.cos(a), d * math.sin(a), -0.05])
        top = b + np.array([r.uniform(-0.08, 0.08), r.uniform(-0.08, 0.08), r.uniform(1.5, 1.85)])
        rod(B["grass"], b, top, 0.016, 0.012, vary("#5f8a3a", 0.05), seg=5, caps=False)
        hb = top - (top - b) * 0.16
        rod(B["wood"], hb, top - (top - b) * 0.02, 0.045, 0.045, vary("#5a3a26", 0.06), seg=8,
            cap_colour=vary("#4a3226", 0.05))
        rod(B["grass"], top, top + (top - b) / np.linalg.norm(top - b) * 0.16, 0.008, 0.003, vary("#8a7a4a"), seg=3)
    A.finish(close_dir=(1.0, -1.2), close_elev=15)


def pad(B, c, radius, r, colour):
    """A floating lily pad: a disc with a V-notch to the stem point, its edge curled up slightly."""
    c = np.asarray(c, float)
    notch = r.uniform(0, 6.28)
    n = 18
    P = [c + [0, 0, 0.012]]
    C = [mix(colour, srgb("#8cc34a"), 0.25)]
    angs = [notch + 0.22 + (2 * math.pi - 0.44) * i / n for i in range(n + 1)]
    for a in angs:
        P.append(c + np.array([radius * math.cos(a), radius * math.sin(a), 0.022]))
        C.append(colour * r.uniform(0.92, 1.05))
    faces = [(0, i, i + 1) for i in range(1, n + 1)]
    m = len(P)
    for a in angs:  # curled-up lip
        P.append(c + np.array([radius * 1.04 * math.cos(a), radius * 1.04 * math.sin(a), 0.045]))
        C.append(colour * 0.8)
    for i in range(1, n + 1):
        faces.append((i, m + i - 1, m + i, i + 1))
    P = np.array(P)
    up = np.array([0, 0, 1.0])
    faces = [f if np.dot(face_normal(P[list(f)]), up) > 0 else f[::-1] for f in faces]
    add_world(B["foliage"], P, faces, C, vnors=[up] * len(P))


def water_lily(B, c, r, colour):
    c = np.asarray(c, float)
    pad(B, c, 0.2, r, vary("#3f7f3a", 0.05))
    for layer, (rad, z, pts) in enumerate(((0.1, 0.05, 8), (0.075, 0.08, 7), (0.045, 0.1, 6))):
        col = mix(srgb(colour), srgb("#fbf6ea"), 0.25 * layer)
        star(B["flower"], c + [0, 0, z], rad, vary(col, 0.04), points=pts, centre_col=colour, tilt=0.1)
    blob(B["flower"], c + [0, 0, 0.11], (0.025, 0.025, 0.02), srgb("#ffd53d"), subdiv=1)


def build_lily_pads(name):
    A = kit.Asset(name, __file__, seed=321)
    B = A.B
    r = random.Random(321)
    spots = [(0, 0, 0.3), (0.55, 0.2, 0.22), (-0.4, 0.35, 0.25), (0.2, -0.5, 0.2), (-0.6, -0.3, 0.17),
             (0.75, -0.35, 0.14), (-0.15, 0.75, 0.16), (0.35, 0.6, 0.12)]
    for (x, y, rad) in spots:
        pad(B, (x, y, 0), rad, r, vary(r.choice(["#3f7f3a", "#4e9a3c", "#2e6b3a"]), 0.05))
    water_lily(B, (0.15, 0.15, 0.0), r, "#fbf6ea")
    water_lily(B, (-0.45, -0.05, 0.0), r, mix(srgb("#ef4a3c"), srgb("#fbf6ea"), 0.6))
    blob(B["flower"], (0.5, -0.05, 0.08), (0.03, 0.03, 0.06), mix(srgb("#ef4a3c"), srgb("#fbf6ea"), 0.5), subdiv=1)
    A.finish(close_dir=(1.0, -1.2), close_elev=35)


def frond(B, r, base, az, length, colour):
    """A fern frond: an arching rachis with pairs of narrow pinnae, longest in the middle, shrinking to the tip."""
    base = np.asarray(base, float)
    d = np.array([math.cos(az), math.sin(az), 0])
    side = np.array([-d[1], d[0], 0])
    n = 13
    spine = []
    for k in range(n + 1):
        t = k / n
        spine.append(base + d * length * 0.85 * t + np.array([0, 0, length * (0.75 * math.sin(t * 2.4)) * 0.75]))
    up = np.array([0, 0, 1.0])
    P, C, F = [], [], []
    for k in range(1, n):
        t = k / n
        L = length * 0.32 * math.sin(math.pi * (0.15 + 0.85 * t)) * (1 - 0.3 * t)
        tan = spine[k + 1] - spine[k - 1]
        tan /= np.linalg.norm(tan)
        for sgn in (-1, 1):
            q0 = spine[k]
            tipp = q0 + side * sgn * L + tan * L * 0.35 - np.array([0, 0, L * 0.25])
            w = tan * 0.022 * (1 - 0.5 * t)
            i = len(P)
            P += [q0 - w, q0 + w, tipp]
            c = mix(srgb(colour), srgb("#8cc34a"), 0.35 * t)
            C += [c * 0.8, c * 0.8, c * 1.05]
            F.append((i, i + 1, i + 2))
    if P:
        kit.add_two_sided(B["grass"], np.array(P), F, C, vnors=[up] * len(P))
    tube(B["grass"], spine, [0.01] * len(spine), vary("#4f6f3a", 0.05), seg=3, caps=False)


def build_ferns(name):
    A = kit.Asset(name, __file__, seed=331)
    B = A.B
    r = random.Random(331)
    for k in range(9):
        az = 2 * math.pi * k / 9 + r.uniform(-0.2, 0.2)
        frond(B, r, (0.04 * math.cos(az), 0.04 * math.sin(az), 0.0), az, r.uniform(0.75, 1.05),
              r.choice(["#3f7f3a", "#2e6b3a", "#4e9a3c"]))
    for k in range(2):  # fiddleheads: young fronds still coiled
        az = r.uniform(0, 6.28)
        c = np.array([0.05 * math.cos(az), 0.05 * math.sin(az), 0.0])
        pts = [c + [0, 0, 0.05 * j] for j in range(5)]
        top = pts[-1]
        for j in range(8):
            a = j / 8 * 1.7 * math.pi
            pts.append(top + np.array([0.04 * (1 - math.cos(a)) * math.cos(az), 0.04 * (1 - math.cos(a)) *
                                       math.sin(az), 0.04 * math.sin(a)]) * (1 - j / 12))
        tube(B["foliage"], pts, 0.012, vary("#6fae40", 0.05), seg=4)
    blob(B["ground"], (0, 0, 0.0), (0.18, 0.18, 0.04), vary("#5a3a26", 0.05), subdiv=1)
    A.finish(close_dir=(1.0, -1.2), close_elev=30)


def mushroom(B, p, h, cap_r, cap_col, spots=False, ring=False, r=None):
    p = np.asarray(p, float)
    lean = np.array([r.uniform(-0.03, 0.03), r.uniform(-0.03, 0.03), 0]) * h * 4
    top = p + np.array([0, 0, h]) + lean
    rod(B["plaster"], p, top, cap_r * 0.28, cap_r * 0.2, vary("#efe6d2", 0.03), seg=7)
    if ring:
        cylinder(B["plaster"], p + (top - p) * 0.72, cap_r * 0.24, cap_r * 0.36, cap_r * 0.12, vary("#efe6d2", 0.03),
                 seg=8, caps=False)
    blob(B["flower"], top + [0, 0, cap_r * 0.15], (cap_r, cap_r, cap_r * 0.62), vary(cap_col, 0.05), subdiv=2,
         jitter=0.03)
    if spots:
        for k in range(7):
            a = r.uniform(0, 6.28)
            el = r.uniform(0.3, 1.2)
            d = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el) * 0.62])
            blob(B["plaster"], top + [0, 0, cap_r * 0.15] + d * cap_r * 0.98, (cap_r * 0.13, cap_r * 0.13,
                 cap_r * 0.06), srgb("#fbf6ea"), subdiv=1, jitter=0.1)


def build_mushrooms(name):
    """A cluster of red, white-spotted fly agarics and small brown mushrooms on a cushion of moss and leaves."""
    A = kit.Asset(name, __file__, seed=341)
    B = A.B
    r = random.Random(341)
    blob(B["foliage"], (0, 0, -0.02), (0.38, 0.3, 0.06), vary(MOSS, 0.05), subdiv=2, jitter=0.15)
    for (x, y, h, cr) in ((0.0, 0.0, 0.26, 0.12), (0.16, 0.08, 0.18, 0.09), (-0.12, 0.12, 0.13, 0.07)):
        mushroom(B, (x, y, 0.0), h, cr, "#d63a2a", spots=True, ring=True, r=r)
    for k in range(6):
        a, d = r.uniform(0, 6.28), r.uniform(0.15, 0.32)
        mushroom(B, (d * math.cos(a), d * math.sin(a), 0.0), r.uniform(0.05, 0.11), r.uniform(0.03, 0.05),
                 r.choice(["#b5803a", "#9c6a45", "#c9853a"]), r=r)
    for k in range(10):
        a, d = r.uniform(0, 6.28), r.uniform(0.2, 0.45)
        blob(B["foliage"], (d * math.cos(a), d * math.sin(a), 0.01), (0.05, 0.035, 0.008),
             vary(r.choice(["#8a5a34", "#b98552", "#9c6a45"]), 0.08), subdiv=1, rot=(0, 0, r.uniform(0, 3)))
    A.finish(close_dir=(1.0, -1.2), close_elev=30)


BUILDERS = {"reeds": build_reeds, "cattails": build_cattails, "lily-pads": build_lily_pads, "ferns": build_ferns,
            "mushrooms": build_mushrooms}

if __name__ == "__main__":
    kit.run_family(BUILDERS, __file__)
