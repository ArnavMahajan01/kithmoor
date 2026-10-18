# cottage-cass: Old Cass's house. A retired soldier and the village gossip: a tall, narrow, two-storey house with
# its steep gable to the square. Rubble-stone ground floor, a slightly jettied timber-framed upper floor, a steep
# dark-brown shingle roof. Her old round shield hangs over the door; her dented helmet is a flower pot; a bench with
# a cushion faces the square so she can watch everything, with her stick and a mug.
#
# Modelled with the ridge along X and the front gable at +X, then turned so the front faces south (-Y).
#
#   python build_cottage-cass.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_cottage-cass.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, TIMBER, Wall, barrel, beam, blob, box, box_walls, bonded_extend, chimney,  # noqa: E402
                 course_heights, cylinder, door, flower_pot, frame_wall, gable_slopes, ground_tufts, mix, moss_fn,
                 plaster_gable, plaster_wall, prism, rng, rod, roof_cover, roof_deck, roof_trim, ridge_caps, srgb,
                 steps, stone_wall, transform, tube, vary, window)

A = kit.Asset("cottage-cass", __file__, seed=808)
B = A.B

X0, X1, Y0, Y1 = -2.9, 2.9, -2.0, 2.0  # local: front gable on +X
G1 = 2.7  # top of the stone ground floor
J = 0.3  # the upper floor juts out over the front
U0, U1 = G1 + 0.12, G1 + 0.12 + 2.45
PITCH = math.radians(56)
DEPTH = 0.26
STONES = ["#a8a294", "#b8b2a4", "#8f8a80", "#c2bcae", "#9a9284"]
PLASTER = "#efe2c8"
SHINGLES = ["#6b4a2e", "#7a5236", "#5a3a26", "#8a5a34", "#6f5038"]
SHUTTER = mix(srgb("#ef4a3c"), srgb("#9a8f80"), 0.4)

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]
front = walls["east"]

# --- ground floor: rubble stone ---
box(B["stone"], (X1 - X0 - 0.02, Y1 - Y0 - 0.02, G1 + 0.3), (0, 0, (G1 - 0.3) / 2), colour=srgb("#8a8174"))
door_s = 2.0
g_open = {
    "east": [(door_s, 1.0, 0.15, 2.2), (0.75, 0.7, 1.0, 1.9)],
    "south": [(walls["south"].L / 2, 0.7, 1.0, 1.9)],
    "north": [(walls["north"].L / 2 + 0.8, 0.6, 1.05, 1.85)],
    "west": [],
}
courses = course_heights(-0.25, G1, 0.25, 0.33, seed=4)
ext = bonded_extend(order, DEPTH)
for name in order:
    stone_wall(B["stone"], walls[name], courses, g_open[name], depth=DEPTH, ramp=STONES, moss=0.3, extend=ext[name],
               lengths=(0.36, 0.68), quoin_ramp=["#c8c1b1", "#d2ccbd"], colour_fn=moss_fn(0.9, -0.2, 0.7, seed=3))

# --- upper floor: framed and plastered, jettied over the front ---
up = box_walls(X0, Y0, X1 + J, Y1)
box(B["wood"], (X1 + J - X0 + 0.1, Y1 - Y0 + 0.1, 0.16), ((X0 + X1 + J) / 2, 0, G1 + 0.04), colour=srgb("#3e2a2a"))
y = Y0 + 0.2
while y < Y1 - 0.1:
    beam(B["wood"], (X1 - 0.3, y, G1 - 0.07), (X1 + J + 0.12, y, G1 - 0.07), 0.15, 0.17, vary(TIMBER, 0.08))
    y += 0.5
u_open = {
    "east": [(0.75, 0.75, U0 + 0.75, U0 + 1.8), (3.3, 0.75, U0 + 0.75, U0 + 1.8)],
    "south": [(up["south"].L / 2 - 0.5, 0.75, U0 + 0.75, U0 + 1.8)],
    "north": [(up["north"].L / 2, 0.7, U0 + 0.75, U0 + 1.75)],
    "west": [(up["west"].L / 2, 0.6, U0 + 0.8, U0 + 1.7)],
}
for name in order:
    plaster_wall(B["plaster"], up[name], U0, U1, colour=PLASTER, grime_amt=0.12)
    frame_wall(B, up[name], U0, U1, u_open[name], "man" if name == "east" else "braced", crooked=0.04)
lit = iter([True, False, True, False, False, True, False])
for wd, op in ((walls, g_open), (up, u_open)):
    for name in order:
        for (s, ww, zb, zt) in op[name]:
            if zb < 0.5:
                continue
            w = wd[name].offset(DEPTH) if wd is walls else wd[name]
            window(B, w, s, (zb + zt) / 2, ww, zt - zb, lit=next(lit, False), shutters=SHUTTER, frame="#5a3a26",
                   recess=DEPTH - 0.03 if wd is walls else 0.0, sill="stone" if wd is walls else "wood",
                   flowers=(name == "east"), flower_cols=["#ef4a3c", "#fbf6ea", "#ffd53d"])

# --- steep shingle roof, front gable with a little window ---
over_eave, over_gable = 0.4, 0.45
slopes, ridge_z = gable_slopes(X0 - over_gable * 0.6, X1 + J + over_gable, 0.0, (Y1 - Y0) / 2 + over_eave,
                               U1 + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.05)
for sl in slopes:
    roof_deck(B, sl)
    roof_cover(B, sl, "shingle", moss=0.5, ramp=SHINGLES, lifted=0.01, size=1.15)
    roof_trim(B, sl, timber="#3e2a2a", barge_h=0.3)
ridge_caps(B, slopes, "shingle", colour="#4a3226")
for name in ("east", "west"):
    plaster_gable(B, up[name], U1, ridge_z - 0.05, colour=PLASTER)
gw = up["east"]
window(B, gw, gw.L / 2, U1 + 1.25, 0.55, 0.75, lit=True, shutters=None, flowers=True, flower_cols=["#ef4a3c"],
       panes=(1, 2))
# a carved finial at the front apex
fp = np.array([X1 + J + over_gable + 0.05, 0.0, ridge_z + 0.05])
rod(B["wood"], fp, fp + [0, 0, 0.55], 0.06, 0.03, vary(TIMBER), seg=6)
blob(B["wood"], fp + [0, 0, 0.6], (0.08, 0.08, 0.1), vary(TIMBER), subdiv=1)
chimney(B, -1.2, Y1 - 0.5, G1 - 0.3, ridge_z + 0.5, w=0.65, d=0.6, brick=True, soot=0.7, lean=0.015)

# --- the front door, her shield over it, a lantern, steps ---
fo = front.offset(DEPTH)
door(B, fo, door_s, 0.15, 1.0, 2.05, colour=mix(srgb("#3f7f8a"), srgb("#5a4a3a"), 0.35), mat="paint",
     recess=DEPTH - 0.06, frame=None, n_planks=6)
steps(B, fo, door_s, 0.14, w=1.3, n=1, depth=0.42, rise=0.14)
sc = up["east"].P(door_s, U0 + 1.3, 0.26)  # the shield: quartered poppy and butter, faded, an iron rim and boss
R_sh = np.array(transform((0, math.pi / 2, 0))[0])  # local Z -> +X (out of the front wall)
for q in range(4):
    a0 = q * math.pi / 2 + math.pi / 4
    col = mix(srgb([kit.POPPY, kit.BUTTER][q % 2]), srgb("#9a8f80"), 0.35)
    pts = [[0, 0, 0]] + [[0.42 * math.cos(a0 + t * math.pi / 2 / 4), 0.42 * math.sin(a0 + t * math.pi / 2 / 4), 0]
                         for t in range(5)]
    pts = np.array(pts) + [0, 0, 0.012]
    P = np.array([sc + R_sh @ p for p in pts])
    face = tuple(range(len(P)))
    if np.dot(kit.face_normal(P), [1, 0, 0]) < 0:
        face = face[::-1]
    kit.add_world(B["paint"], P, [face], [vary(col, 0.04)] * len(P))
cylinder(B["wood"], sc - [0.04, 0, 0], 0.43, 0.43, 0.04, vary("#6b4a2e"), seg=16, R=R_sh)
ring = [sc + R_sh @ np.array([0.43 * math.cos(a), 0.43 * math.sin(a), 0.01]) for a in np.linspace(0, 2 * math.pi, 17)]
tube(B["metal"], ring, 0.025, srgb(IRON[1]), seg=4, caps=False)
blob(B["metal"], sc + [0.03, 0, 0], (0.06, 0.1, 0.1), srgb(IRON[0]), subdiv=1)
for a in (0.6, 2.4, 3.9, 5.5):  # a couple of dents and old nail heads
    blob(B["metal"], sc + R_sh @ np.array([0.3 * math.cos(a), 0.3 * math.sin(a), 0.02]), (0.015, 0.02, 0.02),
         srgb(IRON[0]), subdiv=1)
for sgn in (-1, 1):  # crossed old spears behind it
    a = up["east"].P(door_s - sgn * 0.75, U0 + 0.7, 0.2)
    b = up["east"].P(door_s + sgn * 0.75, U0 + 1.95, 0.2)
    rod(B["wood"], a, b, 0.022, 0.022, vary("#8a5a34"), seg=5)
    d = (b - a) / np.linalg.norm(b - a)
    rod(B["metal"], b, b + d * 0.22, 0.04, 0.005, srgb("#6a6a72"), seg=4)
kit.lantern(B, fo.P(door_s - 0.8, 2.1, 0.3), lit=True, bracket_dir=fo.nrm)
A.empty("door", fo.P(door_s, 0.0, 0.6 + 0.42))

# --- the bench facing the square, her cushion, stick and mug; the helmet planter ---
bp = fo.P(0.75, 0.0, 0.45)
kit.bench(B, bp, yaw=math.pi / 2, L=1.6, back=True, cushion=mix(srgb("#b38cf0"), srgb("#9a8f80"), 0.3))
rod(B["wood"], bp + [0.15, -0.9, 0.0], bp + [0.05, -0.85, 0.95], 0.02, 0.02, vary("#5a3a26"), seg=5)
cylinder(B["metal"], bp + [0.0, 0.5, 0.47], 0.045, 0.045, 0.1, srgb("#9aa3a8"), seg=8)
hp = fo.P(door_s + 0.85, 0.0, 0.42)
blob(B["metal"], hp + [0, 0, 0.12], (0.19, 0.19, 0.17), srgb("#6a6a72"), subdiv=2, jitter=0.03)
cylinder(B["metal"], hp + [0, 0, 0.02], 0.2, 0.2, 0.04, srgb("#5a5a62"), seg=12, caps=False)
for k in range(6):
    blob(B["foliage"], hp + [rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 0.3], (0.1, 0.1, 0.08),
         vary("#3f7f3a", 0.06))
    blob(B["flower"], hp + [rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), 0.36], (0.05, 0.05, 0.04),
         vary("#ffd53d", 0.06))

# --- by the side wall: a rain barrel under the eave, a small woodpile ---
barrel(B, walls["south"].P(4.6, 0, 0.6) - [0, 0, 0.0], 0.9, open_top="water")
kit.woodpile(B, walls["south"].P(2.2, 0, 0.55), n_rows=3, length=0.8, axis_yaw=math.pi / 2, count0=5)

# --- turn it so the front faces south ---
A.rotate_z(-math.pi / 2)
A.villager = np.array([-1.6, -(X1 + 1.6), 0.0])

def blocked(x, y):
    # (world coordinates, after the turn: the house spans x in [-2, 2], y in [-3.2, 2.9])
    if -2.9 < x < 2.9 and -3.7 < y < 3.3:
        return True
    if abs(x - (Y0 + door_s)) < 0.7 and y < -3.0:
        return True
    return False

ground_tufts(B, (0, -0.5), 6.5, 150, exclude=blocked, height=(0.12, 0.32))
for k in range(4):  # a few stepping stones toward the square
    box(B["stone"], (rng.uniform(0.5, 0.62), rng.uniform(0.42, 0.5), 0.1),
        (Y0 + door_s + rng.uniform(-0.06, 0.06), -(X1 + 0.95) - k * 0.58, 0.0),
        (0, 0, rng.uniform(0, 3)), kit.stone_colour(), bevel=0.04, jitter=0.012)

A.finish(close_dir=(1.0, -1.0), close_elev=18)
