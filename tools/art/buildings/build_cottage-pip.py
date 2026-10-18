# cottage-pip: the home of Pip's family (Pip is a child). A small, cheerful cottage washed butter-yellow, with a
# brown clay-tile roof, cornflower shutters, a little tiled hood over the door and a round attic window. Outside: an
# old tree with a rope swing, a red toy cart with wooden blocks, a ball, a rag doll on the step, and a washing line
# of small clothes.
#
#   python build_cottage-pip.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_cottage-pip.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (TIMBER, Slope, Wall, beam, blob, box, box_walls, bonded_extend, chimney, cloth_sheet,  # noqa
                 cylinder, door, flower_pot, gable_slopes, ground_tufts, mix, moss_fn, plaster_gable, plaster_wall,
                 rng, rod, roof_cover, roof_deck, roof_trim, ridge_caps, srgb, steps, stone_wall, transform, tree,
                 tube, vary, window)

A = kit.Asset("cottage-pip", __file__, seed=707)
B = A.B

X0, X1, Y0, Y1 = -2.8, 2.8, -2.2, 2.2
FOOT = 0.4
EAVE = 3.1  # one and a half storeys
PITCH = math.radians(45)
WASH = mix(srgb("#ffd53d"), srgb("#f1e4c8"), 0.55)
SHUTTER = mix(srgb("#4f83f0"), srgb("#9a8f80"), 0.3)
TILES = ["#8a4630", "#7f4a3a", "#9a4630", "#8f5240", "#a05a3e"]

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]

# --- footing, washed walls with corner posts ---
ext = bonded_extend(order, 0.24)
for name in order:
    stone_wall(B["stone"], walls[name], [(-0.25, 0.1), (0.1, FOOT)], (), depth=0.24, moss=0.35, extend=ext[name],
               lengths=(0.3, 0.55), colour_fn=moss_fn(1.0, -0.2, 0.5, seed=12))
for name in order:
    plaster_wall(B["plaster"], walls[name], FOOT - 0.02, EAVE, colour=WASH, grime_amt=0.3)
for (x, y) in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)):
    beam(B["wood"], (x + 0.02 * np.sign(x), y + 0.02 * np.sign(y), FOOT), (x + 0.02 * np.sign(x),
         y + 0.02 * np.sign(y), EAVE), 0.2, 0.2, vary(TIMBER, 0.05))
for name in order:
    w = walls[name]
    beam(B["wood"], w.P(-0.12, EAVE - 0.1, 0.06), w.P(w.L + 0.12, EAVE - 0.1, 0.06), 0.2, 0.22, vary(TIMBER, 0.05),
         up=w.nrm, cheap=True)

door_s = 2.0
openings = {
    "south": [(door_s, 1.0, FOOT, FOOT + 2.05), (4.1, 0.85, 1.35, 2.35)],
    "east": [(walls["east"].L / 2, 0.8, 1.35, 2.35)],
    "north": [(1.6, 0.8, 1.35, 2.35), (4.2, 0.6, 1.5, 2.2)],
    "west": [(walls["west"].L / 2 - 0.6, 0.7, 1.4, 2.3)],
}
lit = iter([False, True, False, True, False, False, True])
for name in order:
    w = walls[name]
    for (s, wd, zb, zt) in openings[name]:
        if zb == FOOT:
            continue
        window(B, w, s, (zb + zt) / 2, wd, zt - zb, lit=next(lit, False), shutters=SHUTTER, frame="#6b4a2e",
               flowers=name in ("south", "east"), flower_cols=["#ef4a3c", "#fbf6ea", "#b38cf0", "#ffd53d"])

# --- roof ---
over_eave, over_gable = 0.4, 0.35
slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + over_gable, 0.0, (Y1 - Y0) / 2 + over_eave,
                               EAVE + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.06)
for sl in slopes:
    roof_deck(B, sl)
    roof_cover(B, sl, "clay", moss=0.55, ramp=TILES)
    roof_trim(B, sl, barge_h=0.28)
ridge_caps(B, slopes, "clay", colour="#7a3a2a")
for name in ("east", "west"):
    plaster_gable(B, walls[name], EAVE, ridge_z - 0.05, colour=WASH, timbers=False)
chimney(B, X1 - 1.1, 0.9, EAVE - 0.5, ridge_z + 0.6, w=0.7, d=0.6, brick=True, soot=0.7, lean=0.02)
# round attic window in the east gable
ew = walls["east"]
wc = ew.P(ew.L / 2, EAVE + 1.0, 0.0)
cylinder(B["glow"], wc - ew.nrm * 0.02, 0.28, 0.28, 0.03, srgb("#ffb35c"), seg=14,
         rot=(math.pi / 2, 0, ew.yaw + math.pi / 2))
for k in range(12):
    a0, a1 = 2 * math.pi * k / 12, 2 * math.pi * (k + 1) / 12
    beam(B["wood"], wc + ew.ux * 0.33 * math.cos(a0) + [0, 0, 0.33 * math.sin(a0)] + ew.nrm * 0.04,
         wc + ew.ux * 0.33 * math.cos(a1) + [0, 0, 0.33 * math.sin(a1)] + ew.nrm * 0.04, 0.09, 0.09,
         vary("#6b4a2e", 0.05), up=ew.nrm, bevel=0.02)
beam(B["wood"], wc - ew.ux * 0.3 + ew.nrm * 0.05, wc + ew.ux * 0.3 + ew.nrm * 0.05, 0.05, 0.05, vary("#6b4a2e"))
beam(B["wood"], wc - [0, 0, 0.3] + ew.nrm * 0.05, wc + [0, 0, 0.3] + ew.nrm * 0.05, 0.05, 0.05, vary("#6b4a2e"),
     up=ew.nrm)

# --- the door, a tiled hood on brackets, a rag doll on the step ---
south = walls["south"]
door(B, south, door_s, FOOT, 1.0, 2.05, colour=mix(srgb("#ef4a3c"), srgb("#9a8f80"), 0.35), mat="paint",
     frame=TIMBER)
steps(B, south, door_s, FOOT - 0.01, w=1.3, n=2, depth=0.34, rise=0.2)
A.empty("door", south.P(door_s, 0.0, 0.6 + 0.7))
A.villager = south.P(door_s + 1.4, 0, 1.6)
hx = X0 + door_s
hood = Slope(hx - 0.8, hx + 0.8, Y0 - 0.02, FOOT + 2.75, -1, 0.85, math.radians(30), sag=0.02)
roof_deck(B, hood, pieces=2, thick=0.05)
roof_cover(B, hood, "clay", moss=0.2, ramp=TILES, eave_over=0.04)
roof_trim(B, hood, barge_h=0.18)
for sgn in (-1, 1):
    x = hx + sgn * 0.68
    beam(B["wood"], (x, Y0, FOOT + 2.05), (x, Y0 - 0.65, FOOT + 2.4), 0.1, 0.1, vary(TIMBER))
dp = south.P(door_s - 0.4, FOOT - 0.01, 0.2)
blob(B["cloth"], dp + [0, 0, 0.08], (0.07, 0.05, 0.09), vary("#4f83f0", 0.05), subdiv=1)
blob(B["cloth"], dp + [0, 0, 0.2], (0.05, 0.05, 0.05), vary("#f1d7b8", 0.03), subdiv=1)
blob(B["cloth"], dp + [0, 0, 0.24], (0.055, 0.05, 0.03), vary("#c9853a", 0.05), subdiv=1)
for sgn in (-1, 1):
    rod(B["cloth"], dp + [sgn * 0.06, 0, 0.12], dp + [sgn * 0.12, -0.05, 0.02], 0.015, 0.015, vary("#f1d7b8"),
        seg=4)

# --- the old tree with a rope swing, west of the front door ---
tp = np.array([-6.2, -2.6, 0.0])
tree(B, tp, height=5.6, seed=11, crown=1.05, lean=(-0.05, 0.03))
b0 = tp + [0.0, 0.0, 2.55]
b1 = tp + [2.0, 0.25, 2.95]
tube(B["bark"], [b0 - [0.1, 0, 0.1], (b0 + b1) / 2 + [0, 0, 0.12], b1], [0.16, 0.12, 0.07], vary("#5a3a26", 0.05),
     seg=7)
for k in range(3):
    blob(B["leaf"], b1 + [0.1 * k, rng.uniform(-0.2, 0.2), 0.25], (0.5, 0.5, 0.4), vary("#3f7f3a", 0.06),
         subdiv=2, jitter=0.12, flat=False, centre=b1, normal_soft=0.4)
sw = tp + [1.35, 0.17, 0.0]
for dy in (-0.25, 0.25):
    top = sw + [0, dy, 2.83]
    rod(B["cloth"], top, sw + [0.05, dy, 0.5], 0.012, 0.012, srgb("#c9a774"), seg=4)
    tube(B["cloth"], [top + [-0.06, 0, 0.0], top + [0, 0, 0.07], top + [0.06, 0, 0.0]], 0.016, srgb("#c9a774"),
         seg=4)
box(B["wood"], (0.3, 0.62, 0.05), sw + [0.05, 0, 0.5], (0, 0.05, 0), vary("#b98552", 0.05), bevel=0.012)
# worn patch under the swing
blob(B["ground"], sw + [0.05, 0, -0.02], (0.6, 0.45, 0.03), vary("#9c6a45", 0.05), subdiv=2, jitter=0.1)

# --- toy cart with wooden blocks, a ball ---
cp = np.array([-1.1, Y0 - 1.7, 0.0])
yaw = 0.5
R, _ = transform((0, 0, yaw))
red = mix(srgb("#ef4a3c"), srgb("#9a8f80"), 0.2)
box(B["paint"], (0.62, 0.36, 0.06), cp + [0, 0, 0.16], (0, 0, yaw), vary(red, 0.04), bevel=0.01)
for sx, sy, lx, ly in ((0, 0.18, 0.62, 0.03), (0, -0.18, 0.62, 0.03), (0.31, 0, 0.03, 0.36), (-0.31, 0, 0.03, 0.36)):
    box(B["paint"], (lx, ly, 0.14), cp + R @ np.array([sx, sy, 0]) + [0, 0, 0.25], (0, 0, yaw), vary(red, 0.05),
        bevel=0.008)
for sx in (-0.2, 0.2):
    for sy in (-0.21, 0.21):
        c = cp + R @ np.array([sx, sy, 0]) + [0, 0, 0.09]
        cylinder(B["wood"], c - R @ np.array([0, 0.02, 0]), 0.09, 0.09, 0.04, vary("#b98552", 0.05), seg=10,
                 R=np.array(transform((math.pi / 2, 0, yaw))[0]))
h0 = cp + R @ np.array([0.31, 0, 0.18])
rod(B["wood"], h0, h0 + R @ np.array([0.5, 0, -0.12]), 0.015, 0.015, vary("#b98552"), seg=4)
for k in range(4):
    col = [kit.POPPY, kit.BUTTER, kit.CORNFLOWER, "#4e9a3c"][k]
    box(B["paint"], (0.1, 0.1, 0.1), cp + R @ np.array([rng.uniform(-0.2, 0.2), rng.uniform(-0.1, 0.1), 0]) +
        [0, 0, 0.24 + 0.05 * (k == 3)], (0, 0, rng.uniform(0, 1)), vary(col, 0.05), bevel=0.015)
blob(B["cloth"], (-0.2, Y0 - 2.4, 0.11), (0.11, 0.11, 0.11), srgb("#ef4a3c"), subdiv=2, jitter=0.0)

# --- washing line of small clothes, east side ---
lp0, lp1 = np.array([X1 + 0.6, -0.4, 0.0]), np.array([X1 + 3.6, -1.3, 0.0])
for p, lean in ((lp0, 0.03), (lp1, -0.04)):
    rod(B["wood"], p - [0, 0, 0.2], p + [lean, 0, 2.0], 0.05, 0.045, vary("#8a5a34"), seg=6)
    beam(B["wood"], p + [lean, -0.25, 1.9], p + [lean, 0.25, 1.9], 0.06, 0.06, vary("#8a5a34"))
line = kit.hang_line(lp0 + [0.03, 0, 1.9], lp1 + [-0.04, 0, 1.9], 0.18, 12)
tube(B["cloth"], line, 0.007, srgb("#e8e0cc"), seg=3)
# (position along the line, width, height, colour): a shirt, a smock, socks, a little dress, socks, a cap...
# made about 1.4 times real size so they read from the game camera
clothes = [(0.1, 0.46, 0.42, "#fbf6ea"), (0.28, 0.42, 0.52, kit.CORNFLOWER), (0.46, 0.2, 0.26, "#ef4a3c"),
           (0.56, 0.4, 0.58, "#ffd53d"), (0.74, 0.2, 0.26, "#ef4a3c"), (0.82, 0.4, 0.36, "#b38cf0")]
for (t, wdt, hgt, col) in clothes:
    d = lp1 - lp0
    L = np.linalg.norm(d[:2])
    a = lp0 + [0.03, 0, 1.9] + d * t - np.array([0, 0, 0.18 * 4 * t * (1 - t) + 0.01])
    b = a + d / L * wdt
    cloth_sheet(B, a, b, hgt, vary(mix(srgb(col), srgb("#9a8f80"), 0.15), 0.04), n=(3, 3), sag=0.01, wave=0.03)
    for p in (a, b):
        box(B["wood"], (0.02, 0.02, 0.07), p + [0, 0, 0.02], colour=vary("#b98552"), bevel=0.005)
bk = lp0 + [0.7, -0.6, 0.0]  # a washing basket
cylinder(B["thatch"], bk, 0.26, 0.3, 0.26, vary("#b98552", 0.05), seg=12, cap_colour=vary("#8a5a34"))
blob(B["cloth"], bk + [0, 0, 0.27], (0.24, 0.24, 0.07), srgb("#fbf6ea"), subdiv=2)

# --- flowers by the walls, a path ---
for s in (0.6, 3.3, 5.0):
    flower_pot(B, south.P(s, 0, 0.45), r=0.15, h=0.22, plant=None)
    for k in range(4):
        blob(B["foliage"], south.P(s, 0.26, 0.45) + [rng.uniform(-0.08, 0.08), rng.uniform(-0.08, 0.08), 0],
             (0.1, 0.1, 0.09), vary("#3f7f3a", 0.06))
        blob(B["flower"], south.P(s, 0.33, 0.45) + [rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 0],
             (0.05, 0.05, 0.04), vary(rng.choice(["#ef4a3c", "#ffd53d", "#fbf6ea"]), 0.05))
for k in range(5):
    q = south.P(door_s + rng.uniform(-0.08, 0.08), 0.0, 1.25 + k * 0.55)
    box(B["stone"], (rng.uniform(0.5, 0.62), rng.uniform(0.4, 0.5), 0.1), q, (0, 0, rng.uniform(0, 3)),
        kit.stone_colour(), bevel=0.04, jitter=0.012)

def blocked(x, y):
    if X0 - 0.4 < x < X1 + 0.4 and Y0 - 0.5 < y < Y1 + 0.4:
        return True
    if abs(x - (X0 + door_s)) < 0.5 and y < Y0:
        return True
    if np.hypot(x - tp[0], y - tp[1]) < 0.8 or np.hypot(x - sw[0], y - sw[1]) < 0.6:
        return True
    if np.hypot(x - cp[0], y - cp[1]) < 0.5:
        return True
    return False

ground_tufts(B, (0, -1.0), 7.0, 200, exclude=blocked, height=(0.12, 0.32))
for k in range(30):  # daisies in the grass
    x, y = rng.uniform(-6, 6), rng.uniform(-6, 4)
    if not blocked(x, y):
        kit.star(B["flower"], (x, y, 0.12), 0.05, vary("#fbf6ea", 0.03))

A.finish(close_dir=(0.6, -1.2), close_elev=20)
