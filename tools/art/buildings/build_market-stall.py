# market-stall: Lune the travelling peddler's stall. A wooden counter stall on four posts under a sloping striped
# cloth awning with a scalloped valance; crates of apples, cabbages and bread, rolls of cloth, jars; copper pots and
# two lanterns hanging from the front beam; sacks and a barrel; and the little two-wheeled hand cart Lune pulls
# from village to village.
#
#   python build_market-stall.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_market-stall.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, TIMBER, add_world, barrel, beam, blob, box, cylinder, ground_tufts, lantern, mix,  # noqa
                 open_crate, rng, rod, sack, srgb, transform, tube, vary, wheel)

A = kit.Asset("market-stall", __file__, seed=909)
B = A.B

W, D = 3.0, 1.3  # counter
FRONT_H, BACK_H = 2.35, 2.75
CREAM = srgb("#f1e4c8")
STRIPE = mix(srgb("#ef4a3c"), srgb("#9a8f80"), 0.25)
x0, x1 = -W / 2, W / 2
yf, yb = -D / 2, D / 2

# --- posts, beams, the counter and a lower shelf ---
for x in (x0, x1):
    for y, h in ((yf - 0.15, FRONT_H), (yb + 0.1, BACK_H)):
        beam(B["wood"], (x, y, 0.0), (x + rng.uniform(-0.02, 0.02), y, h), 0.13, 0.13, vary(TIMBER, 0.06))
        box(B["stone"], (0.24, 0.24, 0.08), (x, y, 0.03), colour=kit.stone_colour(), bevel=0.02)
beam(B["wood"], (x0 - 0.15, yf - 0.15, FRONT_H - 0.05), (x1 + 0.15, yf - 0.15, FRONT_H - 0.05), 0.12, 0.14,
     vary(TIMBER, 0.05))
beam(B["wood"], (x0 - 0.15, yb + 0.1, BACK_H - 0.05), (x1 + 0.15, yb + 0.1, BACK_H - 0.05), 0.12, 0.14,
     vary(TIMBER, 0.05))
for x in (x0, x1):
    beam(B["wood"], (x, yf - 0.2, FRONT_H - 0.05), (x, yb + 0.15, BACK_H - 0.05), 0.1, 0.1, vary(TIMBER, 0.05))
for k in range(6):  # counter top planks
    y = yf + (k + 0.5) * D / 6
    box(B["wood"], (W + 0.2, D / 6 - 0.012, 0.05), (0, y, 0.92), (0, 0, rng.uniform(-0.01, 0.01)),
        vary("#b98552", 0.07), bevel=0.01)
for k in range(5):  # front boards of the counter
    z = 0.12 + k * 0.16
    box(B["wood"], (W + 0.1, 0.04, 0.15), (0, yf - 0.02, z), (0, 0, 0), vary("#8a5a34", 0.08), bevel=0.01)
box(B["wood"], (W - 0.1, D - 0.1, 0.04), (0, 0, 0.3), colour=vary("#6b4a2e", 0.05), bevel=0.01)

# --- the striped awning: a sagging cloth from the back beam to past the front, with a scalloped valance ---
nx, ny = 16, 6
ay0, ay1 = yb + 0.15, yf - 0.55
az0, az1 = BACK_H + 0.05, FRONT_H + 0.02
stripes = 8


def awning_point(u, v):
    x = x0 - 0.25 + (W + 0.5) * u
    y = ay0 + (ay1 - ay0) * v
    z = az0 + (az1 - az0) * v - 0.12 * math.sin(math.pi * u) * math.sin(math.pi * min(v * 1.2, 1)) \
        - 0.04 * math.sin(math.pi * u * 4) * v
    return np.array([x, y, z])


per = nx // stripes
for k in range(stripes):  # each stripe has its own vertices, so the colour edges stay crisp
    col = CREAM if k % 2 == 0 else STRIPE
    P, C, UV = [], [], []
    for j in range(ny + 1):
        for i in range(per + 1):
            u, v = (k * per + i) / nx, j / ny
            q = awning_point(u, v)
            P.append(q)
            C.append(col * (0.94 + 0.06 * math.sin(v * 3)))
            UV.append((q[0] * 0.8, q[1] * 0.8))
    faces = []
    for j in range(ny):
        for i in range(per):
            a = j * (per + 1) + i
            faces.append((a, a + 1, a + per + 2, a + per + 1))
    P = np.array(P)
    if np.dot(kit.face_normal(P[list(faces[0])]), [0, 0, 1]) < 0:
        faces = [f[::-1] for f in faces]
    add_world(B["cloth"], P, faces, C, vuvs=UV)
edge = [awning_point(i / nx, 1.0) for i in range(nx + 1)]
for k in range(stripes):  # valance: one scallop per stripe
    a = edge[k * 2]
    b = edge[k * 2 + 2]
    m = (a + b) / 2
    col = CREAM if k % 2 == 0 else STRIPE
    pts = [a, b]
    for t in np.linspace(1, 0, 7):
        q = a + (b - a) * t
        drop = 0.18 + 0.12 * math.sin(math.pi * t)
        pts.append(q - np.array([0, 0.02, drop]))
    pts = np.array(pts)
    face = list(range(len(pts)))
    if np.dot(kit.face_normal(pts), [0, -1, 0]) < 0:
        face = face[::-1]
    add_world(B["cloth"], pts, [tuple(face)], [col] * len(pts), vuvs=[(p[0], p[2]) for p in pts])
# ties at the awning corners
for x in (x0 - 0.2, x1 + 0.2):
    rod(B["cloth"], (x, ay1 + 0.05, az1 - 0.05), (x * 1.0, yf - 0.15, FRONT_H - 0.3), 0.01, 0.01,
        srgb("#c9a774"), seg=3)

# --- goods on the counter ---
open_crate(B, (-1.0, -0.15, 0.95), 0.6, 0.45, 0.25, 0.08, fill="apples")
open_crate(B, (-0.25, 0.25, 0.95), 0.55, 0.45, 0.25, -0.1, fill="cabbage")
open_crate(B, (1.05, 0.2, 0.95), 0.55, 0.42, 0.22, 0.05, fill="bread")
for k, col in enumerate(["#4f83f0", "#b38cf0", "#ffd53d", "#3f7f8a"]):  # rolls of cloth
    c = mix(srgb(col), srgb("#9a8f80"), 0.2)
    cylinder(B["cloth"], (0.25 + 0.0 * k, -0.35 + k * 0.13, 1.02 + (0.12 if k == 3 else 0)), 0.065, 0.065, 0.62,
             vary(c, 0.04), seg=10, rot=(0, math.pi / 2, 0.15), cap_colour=c * 0.8)
for k in range(4):  # jars of honey and pickles at the front edge
    p = (0.85 + k * 0.16, -0.45, 0.945)
    col = ["#d39a3a", "#7a9a6a", "#d39a3a", "#b5603e"][k]
    cylinder(B["glass"], p, 0.055, 0.055, 0.15, vary(col, 0.05), seg=8)
    cylinder(B["cloth"], (p[0], p[1], p[2] + 0.15), 0.065, 0.05, 0.03, vary("#f1e4c8", 0.04), seg=8)
# a little price board
box(B["wood"], (0.34, 0.03, 0.22), (-0.45, yf + 0.02, 1.08), (0.25, 0, 0), vary("#3e2a2a", 0.05), bevel=0.01)
box(B["plaster"], (0.26, 0.02, 0.14), (-0.45, yf + 0.0, 1.085), (0.25, 0, 0), srgb("#e8e0cc"), bevel=0.005)

# --- hanging from the front beam: copper pots, a bundle of herbs, two lanterns ---
hb = lambda x: np.array([x, yf - 0.15, FRONT_H - 0.12])
for k, x in enumerate((-1.1, -0.55, 0.4, 0.9)):
    top = hb(x)
    L = 0.3 + 0.1 * (k % 2)
    rod(B["metal"], top, top - [0, 0, L], 0.006, 0.006, srgb(IRON[0]), seg=3, caps=False)
    c = top - [0, 0, L + 0.12]
    copper = vary("#b5603e", 0.06)
    cylinder(B["metal"], c - [0, 0, 0.08], 0.11 - 0.02 * (k % 2), 0.13 - 0.02 * (k % 2), 0.16, copper, seg=10)
    rod(B["metal"], c + [0.1, 0, 0.0], c + [0.32, 0, 0.0], 0.012, 0.012, copper * 0.9, seg=4)
lantern(B, hb(-1.55) - [0, 0, 0.35], lit=True, scale=0.85)
lantern(B, hb(1.55) - [0, 0, 0.35], lit=True, scale=0.85)
for x in (-1.55, 1.55):
    rod(B["metal"], hb(x), hb(x) - [0, 0, 0.18], 0.006, 0.006, srgb(IRON[0]), seg=3, caps=False)
top = hb(-0.05)
for q in range(7):
    a = rng.uniform(0, 6.28)
    tip = top - [0, 0, 0.1] + [0.06 * math.cos(a), 0.06 * math.sin(a), -0.3]
    rod(B["foliage"], top - [0, 0, 0.08], tip, 0.01, 0.01, vary("#6f8a52", 0.08), seg=3, caps=False)
    blob(B["foliage"], tip, (0.035, 0.035, 0.05), vary("#8aa080", 0.08), subdiv=1)

# --- under and around: sacks, a crate, a barrel ---
for k, (x, y) in enumerate(((-1.0, 0.05), (-0.5, 0.15), (0.6, 0.0))):
    sack(B, (x, y, 0.32), 0.8, colour=rng.choice(["#c9b48a", "#b8a27a", "#d6c49a"]))
kit.crate(B, np.array([x1 + 0.55, yb - 0.1, 0.0]), 0.55, 0.3)
barrel(B, (x0 - 0.5, 0.25, 0.0), 0.85)

# --- the hand cart: two spoked wheels, a plank bed, shafts, a chest and a bundle ---
cx, cy = x1 + 1.45, -0.6
yaw = math.radians(-70)
R, _ = transform((0, 0, yaw))
bed_c = np.array([cx, cy, 0.62])
for k in range(5):
    box(B["wood"], (1.3, 0.16, 0.05), bed_c + R @ np.array([0, -0.36 + k * 0.18, 0]), (0, 0, yaw),
        vary("#8a5a34", 0.08), bevel=0.01)
for sgn in (-1, 1):
    box(B["wood"], (1.3, 0.04, 0.2), bed_c + R @ np.array([0, sgn * 0.46, 0.12]), (0, 0, yaw), vary("#6b4a2e", 0.06),
        bevel=0.01)
    wheel(B, bed_c + R @ np.array([-0.1, sgn * 0.62, -0.17]), R @ np.array([0, 1.0, 0]), r=0.45, spokes=8)
    a = bed_c + R @ np.array([0.6, sgn * 0.38, 0.0])
    b = bed_c + R @ np.array([1.6, sgn * 0.3, -0.5])
    beam(B["wood"], a, b, 0.07, 0.07, vary("#8a5a34", 0.06))
rod(B["metal"], bed_c + R @ np.array([-0.1, -0.7, -0.17]), bed_c + R @ np.array([-0.1, 0.7, -0.17]), 0.025, 0.025,
    srgb(IRON[1]), seg=5)
box(B["wood"], (0.55, 0.4, 0.32), bed_c + R @ np.array([-0.25, 0.0, 0.2]), (0, 0, yaw), vary("#5a3a26", 0.05),
    bevel=0.03)
for dx in (-0.18, 0.18):
    box(B["metal"], (0.04, 0.42, 0.34), bed_c + R @ np.array([-0.25 + dx, 0.0, 0.2]), (0, 0, yaw), srgb(IRON[1]),
        bevel=0.008)
blob(B["cloth"], bed_c + R @ np.array([0.35, 0.05, 0.18]), (0.3, 0.25, 0.18), vary("#4f83f0", 0.05) * 0.85,
     subdiv=2, jitter=0.1)
box(B["wood"], (0.1, 0.1, 0.56), bed_c + R @ np.array([1.45, 0.0, -0.33]), (0, 0, yaw), vary("#6b4a2e"))

# --- places for customers to stand ---
for k, x in enumerate((-1.2, 0.0, 1.2)):
    A.empty(f"stand-{k + 1}", (x, yf - 1.3, 0.0))
A.villager = np.array([-2.4, -1.6, 0.0])

def blocked(x, y):
    if x0 - 1.0 < x < x1 + 0.9 and yf - 0.7 < y < yb + 0.6:
        return True
    if np.hypot(x - cx, y - cy) < 1.2:
        return True
    if abs(x) < 2.0 and yf - 2.0 < y < yf:
        return True
    return False

ground_tufts(B, (0.5, 0.0), 4.5, 110, exclude=blocked, height=(0.12, 0.3))
box(B["ground"], (4.2, 2.0, 0.03), (0, yf - 1.0, -0.01), colour=srgb("#9c6a45"), bevel=0.01)

A.finish(close_dir=(0.9, -1.2), close_elev=20)
