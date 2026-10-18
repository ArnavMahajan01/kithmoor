# house-farmhouse: Hollis the farmer's long, low farmhouse. Thick whitewashed cob walls on a stone footing, a deep,
# rounded straw thatch laid in courses with fat rolled eaves and verges and a raised block ridge cut in points and
# pinned with hazel liggers and spars; a stone ridge chimney; a stable door; a plank lean-to on the east end full of
# hay, with cart wheels against it; hay bales, a pitchfork, a trough, a milk churn and a few hens.
#
#   python build_house-farmhouse.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_house-farmhouse.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (STRAW, TIMBER, Slope, Wall, beam, blob, board_wall, box, box_walls, bonded_extend, chimney,  # noqa
                 cylinder, door, fbm, gable_profile, ground_tufts, mix, moss_fn, plaster_gable, plaster_wall, prism,
                 rng, rod, roof_cover, roof_deck, roof_trim, smoothstep, srgb, steps, stone_wall, thatch_roof,
                 transform, tube, vary, wheel, window)

A = kit.Asset("house-farmhouse", __file__, seed=404)
B = A.B

X0, X1, Y0, Y1 = -5.8, 5.8, -2.5, 2.5
FOOT = 0.35
EAVE = 2.15
PITCH = math.radians(50)
WASH = "#f3ead6"
GREEN = mix(srgb(kit.TEAL), srgb("#4e9a3c"), 0.35)

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]

# --- footing and cob walls (thick, softly lumpy whitewash, grimy at the foot) ---
ext = bonded_extend(order, 0.26)
for name in order:
    stone_wall(B["stone"], walls[name], [(-0.25, 0.08), (0.08, FOOT)], (), depth=0.26, moss=0.5, extend=ext[name],
               lengths=(0.3, 0.55), colour_fn=moss_fn(1.0, -0.2, 0.5, seed=8))

def cob(world, base):
    x, y, z = world[:, 0], world[:, 1], world[:, 2]
    n = fbm(x * 2.1 + y * 1.7, z * 2.3, 31) / 2.4
    c = base * (0.95 + 0.06 * n[:, None])
    t = smoothstep(FOOT + 0.9, FOOT, z)[:, None]
    c = mix(c, srgb("#9c8a6a"), t * 0.45)
    return c

S = walls["south"].L
door_s = 4.6
openings = {
    "south": [(door_s, 1.05, FOOT, FOOT + 1.95), (1.6, 0.75, 0.95, 1.8), (7.4, 0.75, 0.95, 1.8),
              (9.8, 0.65, 1.0, 1.75)],
    "north": [(3.0, 0.65, 1.0, 1.75), (8.2, 0.65, 1.0, 1.75)],
    "west": [(walls["west"].L / 2, 0.6, 2.9, 3.5)],
    "east": [],
}
COB = 0.42
for name in order:
    w = walls[name]
    plaster_wall(B["plaster"], w.offset(0.12), FOOT - 0.02, EAVE + 0.15, thickness=COB, colour=WASH, colour_fn=cob)
# rounded corners: a soft upright roll at each corner
for (x, y) in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)):
    cylinder(B["plaster"], (x + 0.12 * np.sign(x), y + 0.12 * np.sign(y), FOOT - 0.02), 0.2, 0.18, EAVE - FOOT + 0.1,
             vary(WASH, 0.03), seg=8, colour_fn=cob)

# --- thatch ---
slopes, top_z = thatch_roof(B, X0, X1, 0.0, EAVE + 0.1, (Y1 - Y0) / 2 + 0.12, PITCH, sag=0.12, thick=0.45,
                            overhang=0.5, moss=0.55)
ridge_z = slopes[0].ridge_z
# gables under the thatch
for name in ("east", "west"):
    w = walls[name].offset(0.12)
    plaster_gable(B, w, EAVE + 0.1, ridge_z - 0.2, colour=WASH, thickness=COB, timbers=False)
chimney(B, X0 + 2.6, 0.25, EAVE - 0.4, top_z + 0.95, w=0.8, d=0.8, soot=0.8, lean=0.0)

# --- windows: small and deep in the cob, plain timber, teal shutters on the front ---
for name in order:
    w = walls[name].offset(0.12)
    for (s, wd, zb, zt) in openings[name]:
        if name == "south" and zb == FOOT:
            continue
        window(B, w, s, (zb + zt) / 2, wd, zt - zb, lit=(s in (3.0, 9.8)), frame="#6b4a2e",
               shutters=GREEN if name == "south" else None, recess=0.2, sill="wood", panes=(2, 2) if wd > 0.7
               else (1, 2), flowers=(name == "south" and s == 1.6), flower_cols=["#ffd53d", "#ef4a3c"])

# --- a stable door: two halves, the top one standing open ---
south = walls["south"].offset(0.12)
door(B, south, door_s, FOOT, 1.05, 0.98, colour=GREEN, mat="paint", recess=0.18, frame="#5a3a26", n_planks=6,
     lintel=False, ring=False)
dp = south.P(door_s, FOOT + 1.0, 0.0)
hinge = dp - south.ux * 0.52
for k in range(6):  # the open top half, swung out 70 degrees
    a = math.radians(70)
    d = south.ux * math.cos(a) + south.nrm * math.sin(a)
    off = (k + 0.5) * 1.05 / 6
    box(B["paint"], (1.05 / 6 - 0.012, 0.05, 0.92), hinge + d * off + [0, 0, 0.47], (0, 0, south.rz + a),
        vary(GREEN, 0.08), bevel=0.01)
box(B["glow"], (1.0, 0.04, 0.9), south.P(door_s, FOOT + 1.47, -0.3), (0, 0, south.rz), vary("#ffb35c", 0.04),
    bevel=0.005)
beam(B["wood"], south.P(door_s - 0.66, FOOT, 0.04), south.P(door_s - 0.66, FOOT + 2.05, 0.04), 0.16, 0.16,
     vary("#5a3a26"), up=south.nrm)
beam(B["wood"], south.P(door_s + 0.66, FOOT, 0.04), south.P(door_s + 0.66, FOOT + 2.05, 0.04), 0.16, 0.16,
     vary("#5a3a26"), up=south.nrm)
beam(B["wood"], south.P(door_s - 0.8, FOOT + 2.05, 0.05), south.P(door_s + 0.8, FOOT + 2.05, 0.05), 0.2, 0.2,
     vary("#5a3a26"))
steps(B, south, door_s, FOOT - 0.02, w=1.4, n=1, depth=0.45)
A.empty("door", south.P(door_s, 0.0, 0.6 + 0.45))
A.villager = south.P(door_s + 1.6, 0, 1.2)

# --- the lean-to on the east end: board walls, an open front, a mossy shingle roof falling east ---
LX0, LX1, LY0, LY1 = X1 + 0.2, X1 + 3.0, -2.0, 2.3
lt = {"east": Wall((LX1, LY0), (LX1, LY1)), "north": Wall((LX1, LY1), (LX0, LY1))}
HI, LO = 2.75, 2.0
for name, w in lt.items():
    prof = None
    board_wall(B["wood"], w, 0.0, LO if name == "east" else HI, (), board_w=0.24, ramp=["#7d6a52", "#8a7458",
               "#6e5c48"], ragged=0.03,
               profile=(lambda z, w=w: (w.L * min(1, max(0, (z - LO) / (HI - LO))), w.L))
               if name == "north" else None)
for (x, y) in ((LX1 - 0.08, LY0 + 0.08), (LX0 + 0.1, LY0 + 0.08), ((LX0 + LX1) / 2, LY0 + 0.08)):
    zt = HI + (LO - HI) * (x - LX0) / (LX1 - LX0)
    beam(B["wood"], (x, y, -0.05), (x, y, zt), 0.16, 0.16, vary(TIMBER, 0.06))
beam(B["wood"], (LX0, LY0 + 0.08, HI - 0.05), (LX1, LY0 + 0.08, LO - 0.05), 0.16, 0.2, vary(TIMBER, 0.06))
box(B["ground"], (LX1 - LX0, LY1 - LY0, 0.08), ((LX0 + LX1) / 2, (LY0 + LY1) / 2, 0.0), colour=srgb("#9c6a45"),
    bevel=0.02)
L = A.sub()
pitch = math.atan2(HI - LO, LX1 - LX0)
sl = Slope(LY0 - 0.35, LY1 + 0.25, 0.0, HI + 0.15, -1, (LX1 - LX0 + 0.45) / math.cos(pitch), pitch, sag=0.06)
roof_deck(L, sl, pieces=4)
roof_cover(L, sl, "shingle", moss=0.9, missing=0.01, lifted=0.03,
           ramp=["#6e655c", "#7d7268", "#857a6c", "#5f574f"])
roof_trim(L, sl, timber="#5a4a3a", barge_h=0.22)
A.merge(L, rot_z=math.pi / 2, loc=(LX0 - 0.15, 0.0, 0.0))
# loose hay heaped inside and spilling out, and two bales
for k in range(22):
    p = (rng.uniform(LX0 + 0.3, LX1 - 0.3), rng.uniform(LY0 + 0.4, LY1 - 0.4), rng.uniform(0.1, 0.5))
    blob(B["thatch"], p, (rng.uniform(0.35, 0.6), rng.uniform(0.35, 0.6), rng.uniform(0.25, 0.4)),
         vary(rng.choice(STRAW), 0.06), subdiv=2, jitter=0.18)
for k in range(10):
    p = (rng.uniform(LX0, LX1), LY0 - rng.uniform(0.1, 0.8), 0.0)
    blob(B["thatch"], p, (rng.uniform(0.15, 0.3), rng.uniform(0.15, 0.3), 0.06), vary(rng.choice(STRAW), 0.06),
         subdiv=1, jitter=0.2)

def bale(p, yaw):
    c = vary(rng.choice(STRAW[1:]), 0.05)
    box(B["thatch"], (1.0, 0.5, 0.42), (p[0], p[1], p[2] + 0.21), (0, 0, yaw), c, bevel=0.07, jitter=0.02)
    R, _ = transform((0, 0, yaw))
    for dx in (-0.25, 0.25):
        q = np.array(p) + R @ np.array([dx, 0, 0])
        box(B["cloth"], (0.03, 0.52, 0.44), (q[0], q[1], p[2] + 0.21), (0, 0, yaw), srgb("#8a6a3a"), bevel=0.01)

bale((LX0 + 0.9, LY0 - 0.6, 0.0), 0.15)
bale((LX0 + 2.0, LY0 - 0.5, 0.0), -0.1)
bale((LX0 + 1.45, LY0 - 0.55, 0.42), 0.05)
# cart wheels leaning on the lean-to's east wall, and a pitchfork
for k, y in enumerate((-0.9, 0.3)):
    c = np.array([LX1 + 0.18 + 0.06 * k, y, 0.52])
    wheel(B, c, (1.0, 0.15 * (k - 0.5), -0.22), r=0.55, spokes=10)
pf0, pf1 = np.array([LX0 + 0.2, LY0 - 0.25, 0.0]), np.array([LX0 - 0.05, LY0 - 0.05, 1.7])
rod(B["wood"], pf0 + (pf1 - pf0) * 0.18, pf1, 0.025, 0.025, vary("#b98552", 0.05), seg=5)
for dx in (-0.08, 0.0, 0.08):
    rod(B["metal"], pf0 + [dx, 0, 0.02], pf0 + (pf1 - pf0) * 0.18 + [dx * 0.3, 0, 0], 0.008, 0.008, srgb(kit.IRON[1]),
        seg=4)

# --- yard life: a stone trough, a milk churn, hens ---
tp = south.P(1.6, 0, 1.4)
box(B["stone"], (1.4, 0.55, 0.5), tp + [0, 0, 0.25], (0, 0, 0.05), kit.stone_colour(), bevel=0.06, jitter=0.02,
    colour_fn=moss_fn(1.0, 0.0, 0.4, seed=2))
box(B["water"], (1.2, 0.38, 0.03), tp + [0, 0, 0.45], (0, 0, 0.05), srgb(kit.WATER[0]), bevel=0.005)
churn = south.P(door_s - 1.0, 0, 0.45)
cylinder(B["metal"], churn, 0.17, 0.17, 0.45, srgb("#9aa3a8"), seg=12)
cylinder(B["metal"], churn + [0, 0, 0.45], 0.17, 0.08, 0.15, srgb("#9aa3a8"), seg=12)
cylinder(B["metal"], churn + [0, 0, 0.6], 0.1, 0.1, 0.06, srgb("#7a8288"), seg=12)

def hen(p, yaw, col):
    R, _ = transform((0, 0, yaw))
    p = np.asarray(p, float)
    blob(B["cloth"], p + [0, 0, 0.17], (0.15, 0.1, 0.11), vary(col, 0.05), subdiv=2, jitter=0.03, rot=(0, 0.25, yaw))
    blob(B["cloth"], p + R @ np.array([0.13, 0, 0.0]) + [0, 0, 0.29], (0.055, 0.05, 0.065), vary(col, 0.05), subdiv=1)
    blob(B["flower"], p + R @ np.array([0.14, 0, 0.0]) + [0, 0, 0.35], (0.03, 0.012, 0.025), srgb("#ef4a3c"), subdiv=1)
    blob(B["flower"], p + R @ np.array([0.19, 0, 0.0]) + [0, 0, 0.28], (0.025, 0.012, 0.012), srgb("#ffd53d"),
         subdiv=1)
    blob(B["cloth"], p + R @ np.array([-0.14, 0, 0.0]) + [0, 0, 0.26], (0.05, 0.03, 0.08), vary(col, 0.05) * 0.85,
         subdiv=1)
    for dy in (-0.04, 0.04):
        rod(B["flower"], p + R @ np.array([0, dy, 0.0]) + [0, 0, 0.1], p + R @ np.array([0.01, dy, 0]), 0.01, 0.01,
            srgb("#e0a03a"), seg=3, caps=False)

for (s, off, yaw, col) in ((3.2, 1.5, 0.4, "#fbf6ea"), (2.7, 2.1, 2.2, "#b5683a"), (6.3, 1.8, -1.0, "#8a5a34"),
                           (5.9, 2.6, 1.0, "#fbf6ea")):
    hen(south.P(s, 0, off), yaw, col)
for k in range(30):  # scattered grain and straw on the yard
    p = south.P(rng.uniform(2.0, 7.0), 0, rng.uniform(0.9, 2.8))
    blob(B["thatch"], p, (0.08, 0.03, 0.01), vary(rng.choice(STRAW), 0.05), subdiv=1, rot=(0, 0, rng.uniform(0, 3)))

# a worn dirt yard in front of the door
box(B["ground"], (5.0, 2.6, 0.04), (X0 + door_s - 0.2, Y0 - 1.9, -0.01), (0, 0, 0.0), srgb("#9c6a45"), bevel=0.02)

def blocked(x, y):
    if X0 - 0.5 < x < LX1 + 0.6 and Y0 - 0.5 < y < Y1 + 0.5:
        return True
    if X0 + door_s - 2.8 < x < X0 + door_s + 2.4 and Y0 - 3.3 < y < Y0:
        return True
    return False

ground_tufts(B, (1.0, 0.0), 9.0, 260, exclude=blocked, height=(0.15, 0.4))

# a gentle sway: nothing on an old cob farmhouse is straight
A.deform(lambda P: P + np.stack([0.03 * np.sin(P[:, 1] * 0.7) * np.clip(P[:, 2], 0, None) / 4,
                                  0.025 * np.sin(P[:, 0] * 0.45 + 1) * np.clip(P[:, 2], 0, None) / 4,
                                  0.04 * np.sin(P[:, 0] * 0.6) * np.clip(P[:, 2] - 2, 0, None) / 3], 1))

A.finish(close_dir=(1.0, -1.0), close_elev=20)
