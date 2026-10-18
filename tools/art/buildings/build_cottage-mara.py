# cottage-mara: Mara the chapel keeper's cottage. Devout, tidy, careful: a small stone cottage (one storey and an
# attic) of neat coursed stone with pale dressed quoins, a blue-grey slate roof in diminishing courses, whitewashed
# window frames, a saint's niche with a candle by the door, a carved sun-cross over it, herb pots in rows, a broom,
# and a tidy white picket fence around a neat front garden.
#
#   python build_cottage-mara.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_cottage-mara.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (STONE_WARM, Wall, box, beam, blob, box_walls, bonded_extend, chimney, course_heights,  # noqa: E402
                 cylinder, door, flower_pot, gable_profile, gable_slopes, ground_tufts, herb, mix, moss_fn,
                 picket_fence, prism, rng, rod, roof_cover, roof_deck, roof_trim, ridge_caps, srgb, star, steps,
                 stone_colour, stone_wall, transform, tuft, vary, window)

A = kit.Asset("cottage-mara", __file__, seed=101)
B = A.B

X0, X1, Y0, Y1 = -3.5, 3.5, -2.4, 2.4
EAVE = 2.7  # top of the side walls
FLOOR = 0.16  # one step up
PITCH = math.radians(47)
DEPTH = 0.26
STONES = ["#b8b2a4", "#c2bcae", "#a8a294", "#cbc3b2", "#b3a994"]
QUOINS = ["#d2ccbd", "#c8c1b1", "#dcd5c6"]
WHITE = "#f4efe4"
DOOR_BLUE = mix(srgb("#4f83f0"), srgb("#7d8a99"), 0.45)

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]
ext = bonded_extend(order, DEPTH)

# --- roof geometry first (the gables follow it) ---
over_eave, over_gable = 0.4, 0.28
slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + over_gable, 0.0, (Y1 - Y0) / 2 + over_eave,
                               EAVE + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.025)
deck_at_wall = ridge_z - (Y1 - Y0) / 2 * math.tan(PITCH)

# --- walls: a mortar core, then coursed stone faces with bonded quoined corners ---
mortar = srgb("#c9bfae")
box(B["stone"], (X1 - X0 - 0.02, Y1 - Y0 - 0.02, EAVE + 0.3), (0, 0, (EAVE - 0.3) / 2), colour=mortar, bevel=0.02)
for x, out in ((X0, -1), (X1, 1)):
    poly = [(Y0 + 0.05, EAVE - 0.05), (Y1 - 0.05, EAVE - 0.05), (0.0, ridge_z - 0.2)]
    R, t = transform((0, 0, math.pi / 2), (x - out * 0.15, 0, 0))
    prism(B["stone"], [(-p[0], p[1]) for p in poly], 0.28, R, t, mortar)

S = walls["south"].L
door_s = S / 2
openings = {
    "south": [(door_s, 1.0, FLOOR, FLOOR + 2.05), (1.45, 0.85, 0.95, 2.0), (S - 1.45, 0.85, 0.95, 2.0),
              (door_s + 1.05, 0.42, 1.25, 1.85)],  # the last is the shrine niche
    "north": [(1.9, 0.75, 1.0, 1.95), (S - 2.3, 0.6, 1.1, 1.8)],
    "east": [(walls["east"].L / 2, 0.75, 1.0, 1.95), (walls["east"].L / 2, 0.6, 3.25, 4.05)],
    "west": [(walls["west"].L / 2 + 0.95, 0.5, 3.0, 3.55)],
}
courses = course_heights(-0.25, ridge_z - 0.15, 0.24, 0.32, seed=5)
base_moss = moss_fn(0.7, -0.2, 0.6, seed=3)
for name in order:
    w = walls[name]
    prof = None
    if name in ("east", "west"):
        prof = gable_profile(w, deck_at_wall - 0.08, ridge_z - 0.08, inset=0.04)
        cs = courses
    else:
        cs = [c for c in courses if c[0] < EAVE - 0.05]
        cs[-1] = (cs[-1][0], EAVE)
    stone_wall(B["stone"], w, cs, openings[name], depth=DEPTH, ramp=STONES, moss=0.1, extend=ext[name],
               lengths=(0.38, 0.72),
               profile=prof, quoin_ramp=QUOINS, colour_fn=base_moss)

# --- the roof: slates in diminishing courses, stone ridge, dark timber verges ---
for sl in slopes:
    roof_deck(B, sl, colour="#3e2a2a")
    roof_cover(B, sl, "slate", moss=0.45, eave_over=0.05)
    roof_trim(B, sl, timber="#4a3226", barge=True, fascia=True, barge_h=0.22)
ridge_caps(B, slopes, "slate", colour="#8f8a80")

# --- chimney on the west gable, outside, rising from the ground ---
chimney(B, X0 - 0.38, 0.0, -0.2, ridge_z + 0.75, w=0.75, d=1.15, ramp=STONES, soot=0.75, lean=0.012)

# --- windows: whitewashed frames, stone sills, set deep in the thick wall ---
for name in order:
    w = walls[name].offset(DEPTH)
    for (s, wd, zb, zt) in openings[name]:
        if name == "south" and (zb == FLOOR or wd < 0.5):
            continue
        attic = zb > 3
        window(B, w, s, (zb + zt) / 2, wd, zt - zb, lit=(name == "east" and attic) or (name == "north" and s < 2),
               frame=WHITE, frame_mat="paint", shutters=None, recess=DEPTH - 0.03, sill="stone",
               panes=(2, 2) if wd > 0.7 else (1, 2), frame_t=0.09)

core = walls["south"]
south = core.offset(DEPTH)  # the outer stone face
nrm, side = south.nrm, south.ux
# --- the door: muted cornflower blue, whitewashed frame, two stone steps worn pale at the edges ---
door(B, south, door_s, FLOOR, 1.0, 2.05, colour=DOOR_BLUE, mat="paint", recess=DEPTH - 0.06, frame=WHITE, frame_mat="paint",
     frame_w=0.12, lintel=False)
steps(B, south, door_s, FLOOR - 0.01, w=1.35, n=1, depth=0.42, rise=0.16)
A.empty("door", south.P(door_s, 0.0, 0.6 + 0.42))
A.villager = south.P(door_s + 1.9, 0, 1.3)

# --- the saint's niche: an arched recess with a small figure, a candle and a few flowers ---
ns = door_s + 1.05
niche_c = core.P(ns, 1.25, 0.1)
box(B["stone"], (0.5, 0.3, 0.06), south.P(ns, 1.25, -0.1), (0, 0, south.rz), vary("#d2ccbd", 0.03), bevel=0.02)
# figure: robe, head, halo
cylinder(B["plaster"], niche_c + [0, 0, 0.03], 0.075, 0.045, 0.32, vary("#e8dcc4", 0.03), seg=8)
blob(B["plaster"], niche_c + [0, 0, 0.4], (0.05, 0.05, 0.055), vary("#efe3cc", 0.02), subdiv=1, jitter=0.02)
cylinder(B["metal"], niche_c + [0, 0, 0.42] - nrm * 0.04, 0.075, 0.075, 0.012, srgb("#c9a24a"), seg=12,
         rot=(math.pi / 2, 0, south.yaw + math.pi / 2), caps=True)
# candle and flowers on the ledge
cylinder(B["plaster"], core.P(ns + 0.13, 1.28, 0.12), 0.02, 0.02, 0.1, srgb("#f4efe4"), seg=6)
blob(B["lamp"], core.P(ns + 0.13, 1.41, 0.12), (0.018, 0.018, 0.035), srgb("#ffd27a"), subdiv=1)
for k in range(3):
    star(B["flower"], core.P(ns - 0.15 + k * 0.03, 1.33 + 0.02 * k, 0.16), 0.035, vary("#fbf6ea", 0.03))
# carved sun-cross over the door: a round plaque, a ring and a cross in relief
pc = south.P(door_s - 1.05, 1.55, -0.02)
cylinder(B["stone"], pc, 0.24, 0.24, 0.06, vary("#d8d1c2", 0.02), seg=16, rot=(math.pi / 2, 0, south.yaw +
         math.pi / 2), caps=True)
for k in range(12):
    a = 2 * math.pi * k / 12
    box(B["stone"], (0.07, 0.04, 0.035), pc + nrm * 0.05 + side * 0.17 * math.cos(a) + [0, 0, 0.17 * math.sin(a)],
        (0, -a, south.rz), vary("#c2bcae", 0.02), bevel=0.01)
box(B["stone"], (0.05, 0.05, 0.3), pc + nrm * 0.06, (0, 0, south.rz), vary("#c2bcae", 0.02), bevel=0.012)
box(B["stone"], (0.3, 0.05, 0.05), pc + nrm * 0.06, (0, 0, south.rz), vary("#c2bcae", 0.02), bevel=0.012)

# --- herb pots: a neat row along the front wall, and two on each front sill ---
herbs = ["sage", "rosemary", "thyme", "parsley", "lavender", "mint", "chamomile"]
for k, s in enumerate(np.linspace(0.45, door_s - 0.85, 4)):
    flower_pot(B, south.P(s, 0, 0.2), r=0.15, h=0.24, plant=herbs[k % len(herbs)])
for k, s in enumerate(np.linspace(door_s + 1.6, S - 0.4, 3)):
    if abs(s - (S - 1.45)) < 0.6:
        continue
    flower_pot(B, south.P(s, 0, 0.2), r=0.14, h=0.22, plant=herbs[(k + 3) % len(herbs)])
for s in (1.45, S - 1.45):
    for d in (-0.22, 0.22):
        flower_pot(B, south.P(s + d, 0.95 - 0.02, 0.0), r=0.085, h=0.13, plant=rng.choice(herbs))
# a broom by the door
bp = south.P(door_s - 0.8, 0, 0.12)
rod(B["wood"], bp + [0, 0, 0.25], bp + [0.05, 0, 1.45] + nrm * -0.08, 0.02, 0.02, vary("#b98552", 0.05), seg=5)
blob(B["thatch"], bp + [0, 0, 0.16], (0.12, 0.06, 0.2), vary("#c29a55", 0.05), subdiv=1, jitter=0.1)

# --- front garden: flagstone path, a gate, neat beds of lavender, cornflowers and daisies ---
FY = -5.4
gate_w = 1.0
picket_fence(B, [(X0 - 1.0, Y0 + 0.2), (X0 - 1.0, FY), (X1 + 0.9, FY), (X1 + 0.9, Y0 + 0.2)],
             gates=[(1, 0.0 - (X0 - 1.0), gate_w)], colour="#f1ece0")
# path flagstones from the gate to the step
z = 0.02
y = FY + 0.2
while y < Y0 - 0.55:
    for x in (-0.28, 0.28):
        sz = (rng.uniform(0.46, 0.56), rng.uniform(0.4, 0.5))
        box(B["stone"], (sz[0], sz[1], 0.08), (x + rng.uniform(-0.03, 0.03), y + sz[1] / 2, 0.0),
            (0, 0, rng.uniform(-0.06, 0.06)), stone_colour(STONES) * 1.04, bevel=0.03, jitter=0.01)
    y += 0.5
# beds either side of the path, edged with small stones
for sgn in (-1, 1):
    bx0, bx1 = (0.75, X1 + 0.6) if sgn > 0 else (X0 - 0.7, -0.75)
    by0, by1 = FY + 0.35, FY + 1.45
    box(B["ground"], (bx1 - bx0, by1 - by0, 0.12), ((bx0 + bx1) / 2, (by0 + by1) / 2, 0.0), colour=srgb("#5a3a26"),
        bevel=0.04, jitter=0.01)
    x = bx0
    while x < bx1:
        box(B["stone"], (0.18, 0.12, 0.1), (x + 0.09, by1 + 0.05, 0.03), (0, 0, rng.uniform(-0.1, 0.1)),
            stone_colour(STONES), bevel=0.03)
        x += 0.2
    k = 0
    for x in np.arange(bx0 + 0.3, bx1 - 0.2, 0.45):
        for yy, kind in ((by0 + 0.3, "lavender"), (by1 - 0.35, None)):
            if kind:
                herb(B, (x, yy, 0.06), "lavender", s=1.25)
            else:
                col = [kit.FLOWERS["cornflower"], kit.FLOWERS["daisy"]][k % 2]
                blob(B["foliage"], (x, yy, 0.14), (0.13, 0.13, 0.1), vary("#3f7f3a", 0.08))
                for q in range(5):
                    star(B["flower"], (x + rng.uniform(-0.1, 0.1), yy + rng.uniform(-0.1, 0.1),
                                       0.24 + rng.uniform(0, 0.05)), 0.05, vary(col, 0.05))
                k += 1
# a low clipped hedge-ball each side of the door
for sgn in (-1, 1):
    blob(B["leaf"], south.P(door_s + sgn * 0.9, 0.3, 0.38), (0.3, 0.28, 0.3), vary("#2a5a3a", 0.05),
         subdiv=2, jitter=0.05, flat=False, centre=south.P(door_s + sgn * 0.9, 0.2, 0.38), normal_soft=0.4)

# grass tufts outside the walls and the fence line, kept off the path and beds
def blocked(x, y):
    if X0 - 0.35 < x < X1 + 0.35 and Y0 - 0.45 < y < Y1 + 0.35:
        return True
    if abs(x) < 0.7 and FY < y < Y0:
        return True
    if FY + 0.3 < y < FY + 1.55 and X0 - 0.8 < x < X1 + 0.7:
        return True
    if X0 - 1.3 < x < X0 + 0.1 and -0.8 < y < 0.8:
        return True
    return False

ground_tufts(B, (0, -1.0), 7.5, 220, exclude=blocked, height=(0.12, 0.3))

A.finish(close_dir=(0.9, -1.25), close_elev=18)
