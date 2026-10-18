# cottage-elda: Elda the tavern keeper's own small home. Half-timbered, two storeys, the upper storey jettied out
# over two sides (south and east) on a corner dragon beam with a curved bracket; warm plaster between dark timbers;
# a steep clay-tile roof with a little front dormer and a brick chimney; flower boxes on every window; a bench by the
# door with a ginger cat; a plank door with a cat flap; a climbing rose, a hanging basket, ale barrels.
#
#   python build_cottage-elda.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_cottage-elda.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (TIMBER, Wall, barrel, beam, blob, box, box_walls, bonded_extend, chimney, course_heights,  # noqa
                 crate, door, flower_pot, frame_wall, gable_slopes, ground_tufts, lantern, mix, moss_fn,
                 plaster_gable, plaster_wall, rng, roof_cover, roof_deck, roof_trim, ridge_caps, srgb, steps,
                 stone_wall, vary, window)

A = kit.Asset("cottage-elda", __file__, seed=303)
B = A.B

X0, X1, Y0, Y1 = -3.2, 3.2, -2.4, 2.4
J = 0.48  # jetty overhang
G0 = 0.45  # top of the stone plinth = ground floor
G1 = G0 + 2.5
U0, U1 = G1 + 0.14, G1 + 0.14 + 2.35
PITCH = math.radians(52)
PLASTER = "#f6e0c2"
FLOWERS = ["#ef4a3c", "#ffd53d", "#fbf6ea", "#b38cf0", "#ef4a3c", "#4f83f0"]

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]
up = box_walls(X0, Y0 - J, X1 + J, Y1)

# --- stone plinth ---
box(B["stone"], (X1 - X0 - 0.05, Y1 - Y0 - 0.05, G0 + 0.3), (0, 0, (G0 - 0.3) / 2), colour=srgb("#7d7468"))
ext = bonded_extend(order, 0.24)
for name in order:
    stone_wall(B["stone"], walls[name], [(-0.25, 0.1), (0.1, G0)], (), depth=0.24, moss=0.4, extend=ext[name],
               lengths=(0.3, 0.6), colour_fn=moss_fn(1.0, -0.2, 0.55, seed=6))

# --- ground floor: plaster panels in a braced timber frame ---
door_s = 2.3
g_open = {
    "south": [(door_s, 1.05, G0, G0 + 2.1), (0.95, 0.8, G0 + 0.9, G0 + 1.95), (4.75, 1.25, G0 + 0.9, G0 + 1.95)],
    "east": [(walls["east"].L / 2 + 0.4, 0.8, G0 + 0.9, G0 + 1.95)],
    "north": [(2.0, 0.8, G0 + 0.9, G0 + 1.95), (4.6, 0.6, G0 + 1.0, G0 + 1.8)],
    "west": [(walls["west"].L / 2, 0.7, G0 + 0.95, G0 + 1.9)],
}
for name in order:
    plaster_wall(B["plaster"], walls[name], G0, G1, colour=PLASTER, grime_amt=0.3)
    frame_wall(B, walls[name], G0, G1, g_open[name], "braced", crooked=0.03)

# --- the jetty: floor, joist ends on two sides, a diagonal dragon beam and a curved corner bracket ---
box(B["wood"], (X1 + J - X0 + 0.15, Y1 - (Y0 - J) + 0.12, 0.16), ((X0 + X1 + J) / 2, (Y0 - J + Y1) / 2, G1 + 0.05),
    colour=srgb("#3e2a2a"), bevel=0.02)
x = X0 + 0.2
while x < X1 - 0.25:
    beam(B["wood"], (x, Y0 + 0.3, G1 - 0.07), (x, Y0 - J - 0.12, G1 - 0.07), 0.16, 0.18, vary(TIMBER, 0.08))
    x += 0.5
y = Y0 + 0.2
while y < Y1 - 0.1:
    beam(B["wood"], (X1 - 0.3, y, G1 - 0.07), (X1 + J + 0.12, y, G1 - 0.07), 0.16, 0.18, vary(TIMBER, 0.08))
    y += 0.5
beam(B["wood"], (X1 - 0.4, Y0 + 0.4, G1 - 0.07), (X1 + J + 0.18, Y0 - J - 0.18, G1 - 0.07), 0.24, 0.22,
     vary(TIMBER, 0.05))
for k in range(5):  # curved bracket from the corner post up under the dragon beam
    t0, t1 = k / 5, (k + 1) / 5
    p = lambda t: np.array([X1 + 0.05 + J * 0.85 * t ** 1.6, Y0 - 0.05 - J * 0.85 * t ** 1.6,
                            G1 - 1.0 + 0.9 * math.sin(t * math.pi / 2)])
    beam(B["wood"], p(t0), p(t1), 0.17, 0.17, vary(TIMBER, 0.04))
# bressummers: the beams the upper walls stand on, carved with a simple notch row
for a, b in (((X0 - 0.1, Y0 - J - 0.05), (X1 + J + 0.1, Y0 - J - 0.05)), ((X1 + J + 0.05, Y0 - J - 0.1),
                                                                          (X1 + J + 0.05, Y1 + 0.1))):
    beam(B["wood"], (*a, G1 + 0.08), (*b, G1 + 0.08), 0.24, 0.24, vary(TIMBER, 0.04))

# --- upper floor: plaster with St Andrew's crosses and a 'man' figure frame on the front ---
up_open = {
    "south": [(1.3, 0.85, U0 + 0.75, U0 + 1.8), (3.6, 0.9, U0 + 0.75, U0 + 1.8), (5.75, 0.85, U0 + 0.75, U0 + 1.8)],
    "east": [(up["east"].L / 2 - 0.4, 0.85, U0 + 0.75, U0 + 1.8)],
    "north": [(1.8, 0.8, U0 + 0.75, U0 + 1.8), (4.8, 0.8, U0 + 0.75, U0 + 1.8)],
    "west": [(up["west"].L / 2 + 0.6, 0.75, U0 + 0.8, U0 + 1.8)],
}
for name in order:
    plaster_wall(B["plaster"], up[name], U0, U1, colour=PLASTER, grime_amt=0.12)
    frame_wall(B, up[name], U0, U1, up_open[name], "man" if name == "south" else "cross", crooked=0.04)

# --- windows: flower boxes on every one ---
lit = iter([True, False, False, True, False, True, False, False, True, False, False, True])
for wd, op in ((walls, g_open), (up, up_open)):
    for name in order:
        w = wd[name]
        for (s, ww, zb, zt) in op[name]:
            if zb == G0:
                continue
            window(B, w, s, (zb + zt) / 2, ww, zt - zb, lit=next(lit, False), shutters=kit.TEAL, flowers=True,
                   flower_cols=[rng.choice(FLOWERS), rng.choice(FLOWERS), "#fbf6ea"], panes=(3, 2) if ww > 1 else
                   (2, 2))

# --- the roof: steep clay tiles, a little sag, moss on the north ---
over_eave, over_gable = 0.45, 0.4
ry = (Y0 - J + Y1) / 2
half = (Y1 - (Y0 - J)) / 2
slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + J + over_gable, ry, half + over_eave,
                               U1 + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.07)
for sl in slopes:
    roof_deck(B, sl)
    roof_cover(B, sl, "clay", moss=0.5)
    roof_trim(B, sl, barge_h=0.3)
ridge_caps(B, slopes, "clay")
for name in ("east", "west"):
    plaster_gable(B, up[name], U1, ridge_z - 0.05, colour=PLASTER)
    # attic window in each gable
    w = up[name]
    window(B, w, w.L / 2, U1 + 1.05, 0.55, 0.7, lit=name == "east", shutters=None, flowers=name == "east",
           flower_cols=["#ef4a3c", "#fbf6ea"], panes=(1, 2))
chimney(B, X0 + 1.4, ry + 1.3, U1 - 0.6, ridge_z + 0.85, w=0.8, d=0.65, brick=True, soot=0.75, lean=-0.015)

# --- the dormer (built facing -X in its own frame, then turned to face south) ---
D = A.sub()
dw, dh, dd = 1.5, 1.2, 2.2
front = Wall((0, dw / 2), (0, -dw / 2))
plaster_wall(D["plaster"], front, -0.3, dh, colour=PLASTER, thickness=0.2, grime_amt=0.0)
for y in (-dw / 2, dw / 2):
    box(D["plaster"], (dd, 0.2, dh + 1.2), (dd / 2, y - 0.1 * np.sign(y) * -1, (dh - 1.2) / 2), colour=vary(PLASTER, 0.03),
        bevel=0.02)
for sgn in (-1, 1):
    beam(D["wood"], (-0.05, sgn * (dw / 2 - 0.08), -0.2), (-0.05, sgn * (dw / 2 - 0.08), dh), 0.18, 0.18,
         vary(TIMBER, 0.05), up=(-1, 0, 0))
beam(D["wood"], (-0.05, -dw / 2, dh - 0.08), (-0.05, dw / 2, dh - 0.08), 0.18, 0.2, vary(TIMBER, 0.05))
window(D, front, dw / 2, 0.55, 0.75, 0.8, lit=True, shutters=None, flowers=True, flower_cols=["#ef4a3c", "#ffd53d"],
       panes=(2, 2))
dpitch = math.radians(55)
dslopes, dridge = gable_slopes(-0.32, dd + 0.4, 0.0, dw / 2 + 0.3, dh + 0.1 - 0.3 * math.tan(dpitch), dpitch, 0.0)
for sl in dslopes:
    roof_deck(D, sl, pieces=2)
    roof_cover(D, sl, "clay", moss=0.3)
    roof_trim(D, sl, barge_h=0.24)
ridge_caps(D, dslopes, "clay")
gable = Wall((0, dw / 2 + 0.1), (0, -dw / 2 - 0.1))
plaster_gable(D, gable, dh, dridge - 0.05, colour=PLASTER, thickness=0.2, timbers=False)
beam(D["wood"], (0.03, 0.0, dh + 0.05), (0.03, 0.0, dridge - 0.2), 0.14, 0.14, vary(TIMBER, 0.05), up=(-1, 0, 0))
dx = X0 + 3.6  # over the middle upper window... set back up the slope
front_y = Y0 - J + 0.85
front_z = U1 + 0.12 + 0.85 * math.tan(PITCH) - 0.05
A.merge(D, rot_z=math.pi / 2, loc=(dx, front_y, front_z))

# --- the door: oak planks with a cat flap, a step, a lantern, a hanging basket, a climbing rose ---
south = walls["south"]
door(B, south, door_s, G0, 1.05, 2.1, colour="#7a4e30", mat="wood", cat_flap=True, recess=0.0, frame=TIMBER)
steps(B, south, door_s, G0 - 0.01, w=1.5, n=2, depth=0.36, rise=0.22)
A.empty("door", south.P(door_s, 0.0, 0.6 + 0.72))
A.villager = south.P(door_s + 2.0, 0, 1.5)
lantern(B, south.P(door_s + 0.9, G0 + 1.9, 0.32), lit=True, bracket_dir=south.nrm)
kit.hanging_basket(B, south.P(door_s - 0.95, G1 - 0.15, 0.4))
kit.climbing_rose(B, south.P(door_s + 1.0, 0.0, 0.05), south, height=2.3, spread=0.5, flower="#ef4a3c", seed=4)
# bench under the left window, a cushion and a ginger cat
bp = south.P(0.95, 0.0, 0.55)
kit.bench(B, bp, yaw=0.0, L=1.5, back=True, cushion=kit.TEAL)
kit.cat(B, bp + [0.35, -0.02, 0.48], yaw=0.3)
for s in (door_s - 0.85, door_s + 0.75):
    flower_pot(B, south.P(s + 0.0, 0, 0.45), r=0.17, h=0.26, plant=None, colour="#b5603e")
    for k in range(6):
        blob(B["foliage"], south.P(s, 0.28 + rng.uniform(0, 0.08), 0.45) + [rng.uniform(-0.1, 0.1),
             rng.uniform(-0.1, 0.1), 0], (0.1, 0.1, 0.09), vary("#3f7f3a", 0.08))
        blob(B["flower"], south.P(s, 0.36 + rng.uniform(0, 0.06), 0.45) + [rng.uniform(-0.12, 0.12),
             rng.uniform(-0.12, 0.12), 0], (0.05, 0.05, 0.04), vary("#ef4a3c", 0.06))

# --- ale barrels and a crate along the east side ---
for k, (x, y, s) in enumerate(((X1 + 0.75, -0.6, 0.95), (X1 + 0.8, 0.15, 0.95), (X1 + 0.78, -0.22, 0.8))):
    if k == 2:
        barrel(B, (x, y, 0.9), s * 0.85)
    else:
        barrel(B, (x, y, 0.0), s)
crate(B, np.array([X1 + 0.8, 1.2, 0.0]), 0.6, 0.2)

# --- a path of stepping stones and grass round about ---
for k in range(5):
    q = south.P(door_s + rng.uniform(-0.1, 0.1), 0.0, 1.35 + k * 0.6)
    box(B["stone"], (rng.uniform(0.5, 0.65), rng.uniform(0.42, 0.52), 0.1), q, (0, 0, rng.uniform(0, 3)),
        kit.stone_colour(), bevel=0.04, jitter=0.012)

def blocked(x, y):
    if X0 - 0.4 < x < X1 + J + 0.5 and Y0 - J - 0.4 < y < Y1 + 0.35:
        return True
    if X1 < x < X1 + 1.3 and -1.2 < y < 1.6:
        return True
    if abs(x - (X0 + door_s)) < 0.55 and y < Y0:
        return True
    return False

ground_tufts(B, (0.2, -0.5), 6.5, 100, exclude=blocked, height=(0.12, 0.32))

A.finish(close_dir=(1.0, -1.15), close_elev=20)
