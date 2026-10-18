# hut-herbalist: Wren the herbalist's hut at the forest edge. A small, crooked, leaning hut of grey-brown vertical
# boards on a log sill, under a lumpy turf roof with grass, moss and flowers; a round window; an arched door; bunches
# of herbs drying under the eaves; a shelf of jars; a stovepipe; a cauldron on a tripod; a little herb garden in a
# woven wattle bed; mushrooms at the foot of the walls.
#
#   python build_hut-herbalist.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_hut-herbalist.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (FLOWERS, IRON, TIMBER, Wall, beam, blob, board_wall, box, box_walls, cylinder, door,  # noqa
                 gable_profile, gable_slopes, ground_tufts, herb, mix, moss_fn, prism, rng, rod, roof_deck, srgb,
                 stone_colour, transform, tube, turf_roof, vary, window)

A = kit.Asset("hut-herbalist", __file__, seed=606)
B = A.B

X0, X1, Y0, Y1 = -1.8, 1.8, -1.5, 1.5
SILL = 0.3
EAVE = 2.15
PITCH = math.radians(30)
BOARDS = ["#7d6a52", "#6e5c48", "#8a7458", "#5f5040", "#857a6c"]

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]
over = 0.45
slopes, ridge_z = gable_slopes(X0 - over, X1 + over, 0.0, (Y1 - Y0) / 2 + over, EAVE + 0.08 - over * math.tan(PITCH),
                               PITCH, sag=0.1)
deck_at_wall = ridge_z - (Y1 - Y0) / 2 * math.tan(PITCH)

# --- stone pads and a log sill, a dark core ---
for (x, y) in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1), (0, Y0), (0, Y1)):
    blob(B["stone"], (x, y, 0.02), (0.28, 0.28, 0.18), stone_colour(), subdiv=1, jitter=0.15,
         colour_fn=moss_fn(1.0, 0.0, 0.2, seed=2))
for name in order:
    w = walls[name]
    a, b = w.P(-0.25, SILL / 2 + 0.05, 0.05), w.P(w.L + 0.25, SILL / 2 + 0.05, 0.05)
    rod(B["bark"], a, b, 0.15, 0.14, vary("#5a3a26", 0.06), seg=8, cap_colour=vary("#c99a62", 0.06))
box(B["wood"], (X1 - X0 - 0.1, Y1 - Y0 - 0.1, EAVE - SILL), (0, 0, (EAVE + SILL) / 2), colour=srgb("#3e2a2a"))
for x, out in ((X0, -1), (X1, 1)):
    poly = [(Y0 + 0.05, EAVE - 0.1), (Y1 - 0.05, EAVE - 0.1), (0.0, ridge_z - 0.25)]
    R, t = transform((0, 0, math.pi / 2), (x - out * 0.1, 0, 0))
    prism(B["wood"], poly, 0.18, R, t, srgb("#3e2a2a"))

# --- boards, greening at the foot ---
door_s = 1.25
openings = {
    "south": [(door_s, 0.85, SILL + 0.05, SILL + 1.8), (2.65, 0.66, 1.0, 1.66)],
    "east": [(walls["east"].L / 2, 0.5, 1.15, 1.75)],
    "west": [(walls["west"].L / 2, 0.45, 2.3, 2.75)],
    "north": [],
}
greening = moss_fn(1.0, SILL, SILL + 0.9, seed=9, scale=3.0)
for name in order:
    w = walls[name]
    prof = gable_profile(w, deck_at_wall - 0.05, ridge_z - 0.08) if name in ("east", "west") else None
    board_wall(B["wood"], w, SILL + 0.05, ridge_z if prof else EAVE + 0.05, openings[name], board_w=0.21, ramp=BOARDS,
               ragged=0.06, profile=prof, colour_fn=greening)
    # battens across the boards
    for z in (SILL + 0.45, EAVE - 0.3):
        segs = [(0.0, w.L)]
        for s, ww, zb, zt in openings[name]:
            if zb < z < zt + 0.1:
                segs = kit.subtract(segs, s - ww / 2 - 0.1, s + ww / 2 + 0.1)
        for s0, s1 in segs:
            if s1 - s0 > 0.2:
                beam(B["wood"], w.P(s0 + 0.05, z, 0.09), w.P(s1 - 0.05, z, 0.09), 0.1, 0.05, vary("#5a4a3a", 0.06),
                     up=w.nrm, cheap=True)
south = walls["south"].offset(0.07)

# --- the turf roof ---
for sl in slopes:
    roof_deck(B, sl, colour="#4a3a2e", thick=0.06)
for sl in slopes:
    for x in (sl.x0 - 0.04, sl.x1 + 0.04):  # bargeboards with a little carved upturn at the eave
        beam(B["wood"], sl.P(x, -0.05, 0.12), sl.P(x, sl.slope_len + 0.05, 0.12), 0.06, 0.24, vary("#5a4a3a", 0.05),
             up=sl.normal)
turf_roof(B, slopes, thick=0.24, moss=0.7, grass_n=170)
# crossed barge ends at the ridge, like little horns
for x in (slopes[0].x0 - 0.04, slopes[0].x1 + 0.04):
    for sgn in (-1, 1):
        beam(B["wood"], (x, -sgn * 0.25, ridge_z + 0.05), (x, sgn * 0.35, ridge_z + 0.55), 0.07, 0.14,
             vary("#5a4a3a", 0.05), up=(1, 0, 0))

# --- round window on the front, small square ones elsewhere ---
wc = south.P(2.65, 1.33, 0.0)
cylinder(B["glow"], wc - south.nrm * 0.03, 0.31, 0.31, 0.03, srgb("#ffb35c"), seg=16,
         rot=(math.pi / 2, 0, south.yaw + math.pi / 2))
n = 14
for k in range(n):
    a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
    p0 = wc + south.ux * 0.36 * math.cos(a0) + np.array([0, 0, 0.36 * math.sin(a0)]) + south.nrm * 0.04
    p1 = wc + south.ux * 0.36 * math.cos(a1) + np.array([0, 0, 0.36 * math.sin(a1)]) + south.nrm * 0.04
    beam(B["wood"], p0, p1, 0.1, 0.1, vary("#4a3226", 0.05), up=south.nrm, bevel=0.02)
beam(B["wood"], wc - south.ux * 0.32 + south.nrm * 0.05, wc + south.ux * 0.32 + south.nrm * 0.05, 0.05, 0.05,
     vary("#4a3226"), bevel=0.012)
beam(B["wood"], wc - [0, 0, 0.32] + south.nrm * 0.05, wc + [0, 0, 0.32] + south.nrm * 0.05, 0.05, 0.05,
     vary("#4a3226"), up=south.nrm, bevel=0.012)
box(B["wood"], (0.7, 0.2, 0.06), wc - [0, 0, 0.42] + south.nrm * 0.08, (0, 0, south.rz), vary("#6b4a2e"))
for d in (-0.2, 0.0, 0.2):  # pots on the round window's sill
    kit.flower_pot(B, wc - [0, 0, 0.39] + south.nrm * 0.1 + south.ux * d, r=0.06, h=0.1,
                   plant=rng.choice(["thyme", "sage", "parsley"]))
for name in ("east", "west"):
    w = walls[name].offset(0.07)
    for (s, ww, zb, zt) in openings[name]:
        window(B, w, s, (zb + zt) / 2, ww, zt - zb, lit=name == "west", frame="#4a3226", shutters=None, recess=0.03,
               panes=(1, 1), frame_t=0.09)

# --- an arched door, a step, a lantern ---
door(B, south, door_s, SILL + 0.05, 0.85, 1.75, colour=mix(srgb("#4e9a3c"), srgb("#5a4a3a"), 0.6), mat="paint",
     arch=0.22, recess=0.0, frame="#4a3226", frame_w=0.12)
box(B["stone"], (1.0, 0.5, 0.3), south.P(door_s, 0.12, 0.3), (0, 0, south.rz + 0.06), stone_colour(), bevel=0.06,
    jitter=0.02)
A.empty("door", south.P(door_s, 0.0, 0.6 + 0.3))
A.villager = south.P(door_s - 1.7, 0, 1.2)
kit.lantern(B, south.P(door_s - 0.65, 2.0, 0.28), lit=True, bracket_dir=south.nrm, scale=0.85)

# --- herb bunches drying under the south eave ---
eave_line = [south.P(s, EAVE - 0.08, 0.32) for s in np.linspace(-0.2, 3.8, 2)]
tube(B["cloth"], kit.hang_line(eave_line[0], eave_line[1], 0.08, 10), 0.008, srgb("#c9a774"), seg=3)
for k, s in enumerate(np.linspace(0.05, 3.55, 9)):
    if abs(s - door_s) < 0.35:
        continue
    t = (s + 0.2) / 4.0
    top = eave_line[0] + (eave_line[1] - eave_line[0]) * t - np.array([0, 0, 0.08 * 4 * t * (1 - t)])
    kind = k % 4
    col = ["#6f8a52", "#8aa080", "#b38cf0", "#ffd53d"][kind]
    stem = ["#4f6f4a", "#6f7f5a", "#5f7f5a", "#6f8a52"][kind]
    rod(B["cloth"], top, top - [0, 0, 0.12], 0.006, 0.006, srgb("#c9a774"), seg=3, caps=False)
    for q in range(7):  # stalks fanning down from the tie
        a = rng.uniform(0, 6.28)
        tip = top - [0, 0, 0.12] + [0.07 * math.cos(a), 0.07 * math.sin(a), -rng.uniform(0.25, 0.38)]
        rod(B["foliage"], top - [0, 0, 0.1], tip, 0.012, 0.01, vary(stem, 0.08), seg=3, caps=False)
        blob(B["flower" if kind >= 2 else "foliage"], tip, (0.04, 0.04, 0.06), vary(col, 0.08), subdiv=1)

# --- a shelf of jars beside the door ---
sh = south.P(0.35, 1.05, 0.14)
box(B["wood"], (0.62, 0.22, 0.04), sh, (0, 0, south.rz), vary("#6b4a2e"))
for sgn in (-1, 1):
    beam(B["wood"], sh + south.ux * sgn * 0.24 - [0, 0, 0.02], sh + south.ux * sgn * 0.24 - [0, 0, 0.22] -
         south.nrm * 0.08, 0.04, 0.04, vary("#5a3a26"))
for k, d in enumerate((-0.2, -0.06, 0.08, 0.21)):
    h = rng.uniform(0.14, 0.22)
    col = ["#7a9a6a", "#b5803a", "#5d6f86", "#a24a33"][k]
    p = sh + south.ux * d + [0, 0, 0.02]
    cylinder(B["glass"], p, 0.05, 0.05, h, vary(col, 0.06), seg=8)
    cylinder(B["cloth"], p + [0, 0, h], 0.058, 0.04, 0.035, vary("#e8dcc4", 0.05), seg=8)

# --- a stovepipe through the turf, leaning ---
sp0 = np.array([-0.9, 0.6, 1.8])
sp1 = sp0 + [0.08, 0.05, ridge_z + 0.9 - 1.8]
rod(B["metal"], sp0, sp1, 0.09, 0.09, srgb(IRON[1]), seg=8)
cylinder(B["metal"], sp1, 0.16, 0.05, 0.14, srgb(IRON[0]), seg=8)
rod(B["metal"], sp1 - [0, 0, 0.05], sp1 + [0, 0, 0.0], 0.11, 0.11, srgb(IRON[0]), seg=8)

# --- cauldron on a tripod, with a ring of stones ---
cx, cy = -1.0, Y0 - 1.6
for k in range(3):
    a = 2 * math.pi * k / 3 + 0.4
    rod(B["wood"], (cx + 0.7 * math.cos(a), cy + 0.7 * math.sin(a), 0.0), (cx, cy, 1.35), 0.035, 0.03,
        vary("#6b4a2e"), seg=5)
tube(B["metal"], [(cx, cy, 1.33), (cx, cy, 0.85)], 0.008, srgb(IRON[0]), seg=3)
cyl_c = np.array([cx, cy, 0.42])
blob(B["metal"], cyl_c, (0.3, 0.3, 0.26), srgb(IRON[0]), subdiv=2, jitter=0.02)
cylinder(B["water"], cyl_c + [0, 0, 0.17], 0.24, 0.24, 0.02, srgb("#6f8a52"), seg=12)
cylinder(B["metal"], cyl_c + [0, 0, 0.16], 0.26, 0.26, 0.05, srgb(IRON[1]), seg=12, caps=False)
for k in range(8):
    a = 2 * math.pi * k / 8
    blob(B["stone"], (cx + 0.45 * math.cos(a), cy + 0.45 * math.sin(a), 0.03), (0.12, 0.1, 0.08), stone_colour(),
         subdiv=1)
for k in range(5):
    blob(B["stone"], (cx + rng.uniform(-0.2, 0.2), cy + rng.uniform(-0.2, 0.2), 0.02), (0.08, 0.04, 0.03),
         vary("#2e2622", 0.1), subdiv=1)

# --- the herb garden in a woven wattle bed ---
gx0, gx1, gy0, gy1 = 0.2, 3.0, Y0 - 3.0, Y0 - 1.0
box(B["ground"], (gx1 - gx0 - 0.1, gy1 - gy0 - 0.1, 0.2), ((gx0 + gx1) / 2, (gy0 + gy1) / 2, 0.02),
    colour=srgb("#5a3a26"), bevel=0.05, jitter=0.02)
corners = [(gx0, gy0), (gx1, gy0), (gx1, gy1), (gx0, gy1), (gx0, gy0)]
for (a, b) in zip(corners, corners[1:]):
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a)
    n_st = max(2, int(L / 0.35))
    for k in range(n_st + 1):
        q = a + (b - a) * k / n_st
        rod(B["wood"], (q[0], q[1], -0.05), (q[0], q[1], 0.38), 0.022, 0.018, vary("#6b4a2e"), seg=4)
    for z in (0.08, 0.17, 0.26):
        pts = []
        for k in range(n_st * 2 + 1):
            q = a + (b - a) * k / (n_st * 2)
            side = np.array([-(b - a)[1], (b - a)[0]]) / L
            w = 0.025 * (1 if (k + int(z * 10)) % 2 else -1)
            pts.append((q[0] + side[0] * w, q[1] + side[1] * w, z))
        tube(B["wood"], pts, 0.022, vary("#8a6a3a", 0.08), seg=4, caps=False)
rows = ["lavender", "sage", "chamomile", "mint", "rosemary"]
for j, kind in enumerate(rows):
    y = gy0 + 0.3 + j * (gy1 - gy0 - 0.6) / (len(rows) - 1)
    for x in np.arange(gx0 + 0.35, gx1 - 0.25, 0.45):
        herb(B, (x + rng.uniform(-0.05, 0.05), y, 0.11), kind, s=1.3)
# foxgloves and tall yarrow by the hut wall
for k, s in enumerate((0.15, 0.55, 3.35)):
    p = south.P(s, 0, 0.35)
    rod(B["foliage"], p, p + [0, 0, 1.0], 0.02, 0.012, vary("#4f6f4a"), seg=4)
    for j in range(7):
        blob(B["flower"], p + [0, 0, 0.5 + j * 0.07] + south.nrm * 0.03, (0.04, 0.04, 0.045),
             vary(["#b38cf0", "#ef4a3c", "#fbf6ea"][k % 3], 0.08), subdiv=1)
    blob(B["foliage"], p + [0, 0, 0.12], (0.2, 0.2, 0.12), vary("#3f7f3a", 0.06), subdiv=1)

# --- mushrooms at the foot of the walls, moss, ferns ---
for k in range(14):
    w = walls[rng.choice(order)]
    p = w.P(rng.uniform(0.1, w.L - 0.1), 0.0, rng.uniform(0.15, 0.35))
    h = rng.uniform(0.06, 0.14)
    cylinder(B["plaster"], p, 0.02, 0.016, h, vary("#efe3cc", 0.04), seg=6)
    blob(B["flower"], p + [0, 0, h], (0.06, 0.06, 0.035), vary(rng.choice(["#ef4a3c", "#c9853a", "#d39a62"]), 0.06),
         subdiv=1)
for k in range(5):
    p = np.array([rng.uniform(X0 - 1.5, X1 + 1.5), Y1 + rng.uniform(0.4, 1.6), 0.0])
    for q in range(8):
        a = 2 * math.pi * q / 8 + rng.uniform(-0.2, 0.2)
        tip = p + [0.55 * math.cos(a), 0.55 * math.sin(a), 0.35]
        kit.blade(B, p, tip, 0.14, vary("#3f7f3a", 0.08))

def blocked(x, y):
    if X0 - 0.5 < x < X1 + 0.5 and Y0 - 0.5 < y < Y1 + 0.5:
        return True
    if gx0 - 0.2 < x < gx1 + 0.2 and gy0 - 0.2 < y < gy1 + 0.2:
        return True
    if abs(x - cx) < 0.8 and abs(y - cy) < 0.8:
        return True
    return False

ground_tufts(B, (0, -1.0), 5.5, 200, exclude=blocked, height=(0.2, 0.45))

# crooked: the whole hut leans a little east and twists, the ridge sags
A.deform(lambda P: P + np.stack([0.07 * np.clip(P[:, 2], 0, None) / 3 * (1 + 0.3 * np.sin(P[:, 1])),
                                  -0.04 * np.clip(P[:, 2], 0, None) / 3 * np.sin(P[:, 0] * 0.8),
                                  -0.05 * np.clip(P[:, 2] - 1.5, 0, None) * np.cos(P[:, 0] * 0.9) * 0.3], 1))

A.finish(close_dir=(0.9, -1.2), close_elev=20)
