# cottage-tom: Tom the fisherman's timber cottage by the river. Blue-painted weatherboards, faded and peeling to
# grey wood, on a low stone footing; a weathered, sagging wooden shingle roof with moss and a few lifted shingles;
# a little shingled porch hood over a red door; nets hanging to dry on poles; a fish-drying rack with fish; oars and
# a rod against the wall; a clinker rowing boat upside down on two logs; creels, a rope coil and a barrel.
#
#   python build_cottage-tom.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_cottage-tom.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (STONE_WARM, Slope, Wall, barrel, beam, blob, box, box_walls, bonded_extend, bucket, chimney,  # noqa
                 course_heights, cylinder, door, fish, gable_profile, gable_slopes, ground_tufts, lantern, mix,
                 moss_fn, net, oar, plank_wall, prism, rng, rod, roof_cover, roof_deck, roof_trim, ridge_caps,
                 rope_coil, rowing_boat, smoothstep, srgb, steps, stone_colour, stone_wall, transform, tube, vary,
                 window, fbm, chain, grime)

A = kit.Asset("cottage-tom", __file__, seed=202)
B = A.B

X0, X1, Y0, Y1 = -3.0, 3.0, -2.1, 2.1
FOOT = 0.45  # top of the stone footing
EAVE = 2.55
PITCH = math.radians(38)
BLUE = mix(srgb("#4f83f0"), srgb("#3f7f8a"), 0.45)
BLUE = mix(BLUE, srgb("#9a8f80"), 0.22)
TRIM = "#efe6d2"
DOOR_RED = mix(srgb("#ef4a3c"), srgb("#7a4e3a"), 0.4)
GREY_WOOD = srgb("#8f8273")
SHINGLES = ["#7d7268", "#8f8273", "#6e655c", "#9a8a72", "#857a6c", "#a08f78", "#7d7268", "#8f8273", "#8a7462"]

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]

# --- roof geometry ---
over_eave, over_gable = 0.42, 0.35
slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + over_gable, 0.0, (Y1 - Y0) / 2 + over_eave,
                               EAVE + 0.1 - over_eave * math.tan(PITCH), PITCH, sag=0.13)
deck_at_wall = ridge_z - (Y1 - Y0) / 2 * math.tan(PITCH)

# --- the paint: blue, faded in the sun, flaking to grey wood in patches, greener near the ground ---
def weathered_paint(world, base):
    x, y, z = world[:, 0], world[:, 1], world[:, 2]
    n = fbm(x * 3.7 + y * 2.9, z * 4.1 + x * 0.7, 21) / 2.2
    peel = smoothstep(0.42, 0.75, n + 0.1 * np.sin(z * 9))[:, None]
    c = mix(base, GREY_WOOD * 1.05, peel * 0.85)
    low = smoothstep(FOOT + 0.8, FOOT, z)[:, None]
    c = mix(c, srgb("#5f6a4a"), low * 0.3)
    return c * (0.92 + 0.08 * smoothstep(-1, 1, n)[:, None])

# --- core and footing ---
box(B["wood"], (X1 - X0 - 0.1, Y1 - Y0 - 0.1, EAVE - 0.1), (0, 0, (EAVE + 0.1) / 2), colour=srgb("#3e2a2a"))
for x, out in ((X0, -1), (X1, 1)):
    poly = [(Y0 + 0.05, EAVE - 0.1), (Y1 - 0.05, EAVE - 0.1), (0.0, ridge_z - 0.25)]
    R, t = transform((0, 0, math.pi / 2), (x - out * 0.1, 0, 0))
    prism(B["wood"], poly, 0.18, R, t, srgb("#3e2a2a"))
foot_courses = [(-0.25, 0.08), (0.08, FOOT)]
ext = bonded_extend(order, 0.22)
for name in order:
    stone_wall(B["stone"], walls[name], foot_courses, (), depth=0.22, ramp=STONE_WARM + ["#93a3b5"], moss=0.5,
               extend=ext[name], lengths=(0.3, 0.55), colour_fn=moss_fn(1.0, -0.2, 0.5, seed=4))

S = walls["south"].L
openings = {
    "south": [(2.05, 1.0, FOOT, FOOT + 2.0), (4.35, 0.85, 1.25, 2.2)],
    "north": [(2.0, 0.75, 1.3, 2.15), (4.4, 0.55, 1.4, 2.0)],
    "east": [(walls["east"].L / 2 - 0.5, 0.75, 1.3, 2.15), (walls["east"].L / 2, 0.55, 3.0, 3.6)],
    "west": [(walls["west"].L / 2, 0.6, 2.95, 3.55)],
}
for name in order:
    w = walls[name]
    prof = gable_profile(w, deck_at_wall - 0.1, ridge_z - 0.12, inset=0.02) if name in ("east", "west") else None
    top = ridge_z if prof else EAVE
    plank_wall(B["paint"], w, FOOT, top, openings[name], plank_h=0.23, colour=BLUE, profile=prof,
               colour_fn=weathered_paint, lengths=(1.6, 3.4), ext=(0.06, 0.06))
    # corner boards (cream trim)
    for s in (0.0, w.L):
        beam(B["paint"], w.P(s + (0.06 if s == 0 else -0.06), FOOT, 0.08), w.P(s + (0.06 if s == 0 else -0.06),
             EAVE + 0.05, 0.08), 0.13, 0.05, vary(TRIM, 0.04), up=w.nrm, bevel=0.012, colour_fn=weathered_paint)
skin = 0.07  # weatherboards stand this far proud of the wall line

# --- windows: cream frames, wooden sills, no shutters (the sea wind took them) ---
for name in order:
    w = walls[name].offset(skin)
    for (s, wd, zb, zt) in openings[name]:
        if name == "south" and zb == FOOT:
            continue
        window(B, w, s, (zb + zt) / 2, wd, zt - zb, lit=(name == "north" and s < 3) or (name == "east" and zb > 2.5),
               frame=TRIM, frame_mat="paint", shutters=None, recess=0.05, sill="wood", sill_colour="#8f8273",
               panes=(2, 2) if wd > 0.7 else (1, 2), frame_t=0.1,
               flowers=(name == "south"), flower_cols=["#ef4a3c", "#fbf6ea", "#ef4a3c"], box_colour="#8f8273")

south = walls["south"].offset(skin)
nrm, side = south.nrm, south.ux
door_s = 2.05
door(B, south, door_s, FOOT, 1.0, 2.0, colour=DOOR_RED, mat="paint", recess=0.04, frame=TRIM, frame_mat="paint",
     frame_w=0.12)
A.empty("door", south.P(door_s, 0.0, 0.6 + 0.5))
A.villager = south.P(door_s - 1.5, 0, 1.4)
# two wooden steps up to the door
for k, (dz, dy) in enumerate(((FOOT - 0.2, 0.25), (FOOT - 0.42, 0.55))):
    box(B["wood"], (1.3 + 0.15 * k, 0.32, 0.12), south.P(door_s, dz + 0.14, dy), (0, 0, south.rz),
        vary("#8a7a68", 0.06), bevel=0.02)
    for sgn in (-1, 1):
        box(B["wood"], (0.12, 0.3, dz + 0.1), south.P(door_s + sgn * (0.55 + 0.07 * k), (dz + 0.1) / 2, dy),
            (0, 0, south.rz), vary("#6e655c", 0.06), bevel=0.015)

# --- porch hood over the door on two brackets, shingled ---
hood_z = FOOT + 2.55
hx0, hx1 = door_s - 0.85, door_s + 0.85
hood = Slope(walls["south"].a[0] + hx0, walls["south"].a[0] + hx1, Y0 - skin, hood_z, -1, 0.95,
             math.radians(28), sag=0.03)
roof_deck(B, hood, pieces=2, thick=0.05)
roof_cover(B, hood, "shingle", moss=0.3, eave_over=0.04, ramp=SHINGLES)
roof_trim(B, hood, timber="#6e655c", barge_h=0.18)
for sgn in (-1, 1):
    x = walls["south"].a[0] + door_s + sgn * 0.72
    beam(B["wood"], (x, Y0 - skin, hood_z - 0.75), (x, Y0 - skin - 0.75, hood_z - 0.33), 0.1, 0.1, vary("#6e655c"))
    beam(B["wood"], (x, Y0 - skin, hood_z - 0.3), (x, Y0 - skin - 0.85, hood_z - 0.35), 0.12, 0.12, vary("#6e655c"))
lantern(B, south.P(door_s + 0.85, FOOT + 1.85, 0.32), lit=True, bracket_dir=nrm)

# --- the roof: weathered grey shingles, sagging, mossy, a few lifted ---
for sl in slopes:
    roof_deck(B, sl)
    roof_cover(B, sl, "shingle", moss=0.75, lifted=0.035, missing=0.006, ramp=SHINGLES)
    roof_trim(B, sl, timber="#6e655c", barge_h=0.26)
ridge_caps(B, slopes, "shingle")
chimney(B, 1.6, 0.55, EAVE - 0.4, ridge_z + 0.55, w=0.62, d=0.62, soot=0.8, lean=0.03)

# --- nets drying on the west side, between three poles ---
WX = X0 - 1.6
poles = [(WX, -2.6), (WX - 0.4, -0.3), (WX - 0.2, 1.9)]
for k, (x, y) in enumerate(poles):
    top = 2.35 + 0.1 * k
    rod(B["wood"], (x, y, -0.2), (x + 0.03, y, top), 0.055, 0.045, vary("#8a7a68", 0.06), seg=6)
    blob(B["wood"], (x + 0.03, y, top + 0.02), (0.06, 0.06, 0.04), vary("#6e655c", 0.05), subdiv=1)
for (a, b) in zip(poles, poles[1:]):
    pa = np.array([a[0] + 0.03, a[1], 2.3])
    pb = np.array([b[0] + 0.03, b[1], 2.35])
    net(B, pa, pb, 1.55, sag=0.28, colour="#3f5a4a", mesh=0.16, cord=0.026)
# a float basket and a coiled rope at the foot of the nets
rope_coil(B, (WX + 0.5, 0.9, 0.0), r=0.24, turns=4)
for k in range(5):
    blob(B["wood"], (WX + 0.55 + rng.uniform(-0.15, 0.15), -1.3 + rng.uniform(-0.15, 0.15), 0.06),
         (0.06, 0.04, 0.04), vary("#d39a62", 0.08), subdiv=1)

# --- fish-drying rack east of the house: two A-frames, a ridge pole and rails hung with fish ---
RX = X1 + 1.5
for y in (-1.6, 1.4):
    for sgn in (-1, 1):
        rod(B["wood"], (RX + sgn * 0.75, y, -0.15), (RX - sgn * 0.12, y, 2.15), 0.05, 0.04, vary("#8a7a68", 0.06),
            seg=6)
rod(B["wood"], (RX, -1.85, 2.0), (RX, 1.65, 2.0), 0.045, 0.045, vary("#7d7268", 0.05), seg=6)
for sgn in (-1, 1):
    rod(B["wood"], (RX + sgn * 0.42, -1.85, 1.15), (RX + sgn * 0.42, 1.65, 1.15), 0.035, 0.035, vary("#7d7268"),
        seg=6)
for k, y in enumerate(np.linspace(-1.35, 1.2, 8)):
    for x, z, L in ((RX, 2.0, 0.42), (RX - 0.42, 1.15, 0.36), (RX + 0.42, 1.15, 0.36)):
        if (k + int(z)) % 3 == 2 and z < 2:
            continue
        for d in (-0.06, 0.06):
            fish(B, (x + d, y + rng.uniform(-0.03, 0.03), z - 0.04), rng.uniform(1.3, 1.8), L, hang=True)
        rod(B["cloth"], (x - 0.06, y, z - 0.06), (x + 0.06, y, z - 0.06), 0.008, 0.008, srgb("#c9a774"), seg=4,
            caps=False)

# --- oars and a rod against the wall, right of the window ---
ws = walls["south"]
for k, (s, lean) in enumerate(((5.25, 0.55), (5.5, 0.6))):
    oar(B, ws.P(s, 0.02, 0.62 + 0.05 * k) + [0, 0, 0.0], ws.P(s + 0.12, 2.35, skin + 0.06), colour="#b98552",
        blade_colour=mix(BLUE, srgb(TRIM), 0.3))
rp0, rp1 = ws.P(0.55, 0.0, 0.45), ws.P(0.35, 3.1, skin + 0.06)
rod(B["wood"], rp0, rp1, 0.025, 0.008, vary("#c9a774", 0.05), seg=5)
tube(B["cloth"], [rp1, rp1 + [0.05, -0.15, -0.6], rp1 + [0.1, -0.2, -1.5], rp0 + [0.25, -0.3, 0.6]], 0.004,
     srgb("#e8e0cc"), seg=3)

# --- the rowing boat, upside down on two logs, in front and to the west ---
bp = np.array([-3.9, -4.4, 0.0])
for dx in (-0.85, 0.75):
    yaw = math.radians(22)
    q = bp + [dx * math.cos(yaw), dx * math.sin(yaw), 0.12]
    d = np.array([-math.sin(yaw), math.cos(yaw), 0]) * 0.75
    rod(B["bark"], q - d, q + d, 0.12, 0.11, vary("#5a3a26", 0.06), seg=8,
        cap_colour=vary("#d39a62", 0.06))
rowing_boat(B, bp, yaw=math.radians(22), L=3.2, beam_w=1.3, depth=0.52, upside_down=True, lift=0.24 + 0.5,
            colour=mix(BLUE, srgb("#4f83f0"), 0.2), sheer_colour=TRIM, bottom_colour="#6e4a3a")

# --- creels, a barrel, a bucket by the steps ---
for k, (x, y) in enumerate(((X1 - 0.4, Y0 - 1.0), (X1 - 1.0, Y0 - 1.15), (X1 - 0.7, Y0 - 1.05))):
    z = 0.0 if k < 2 else 0.5
    if k == 2:
        x, y = X1 - 0.7, Y0 - 1.08
    c = np.array([x, y, z])
    # a domed willow creel: ribs over a base ring, an entrance hole on top
    cylinder(B["wood"], c, 0.32, 0.32, 0.05, vary("#8a6a3a", 0.06), seg=12, caps=True)
    for r in range(7):
        a = math.pi * r / 7
        d = np.array([math.cos(a), math.sin(a), 0])
        pts = [c + d * 0.32 * math.cos(t) + [0, 0, 0.05 + 0.42 * math.sin(t)] for t in np.linspace(0, math.pi, 9)]
        tube(B["wood"], pts, 0.012, vary("#a88450", 0.08), seg=4, caps=False)
    for zz in (0.18, 0.34):
        rr = 0.32 * math.cos(math.asin(min(1.0, (zz - 0.05) / 0.42)))
        pts = [c + [rr * math.cos(t), rr * math.sin(t), zz] for t in np.linspace(0, 2 * math.pi, 15)]
        tube(B["wood"], pts, 0.01, vary("#a88450", 0.08), seg=4, caps=False)
barrel(B, (X0 + 0.5, Y0 - 0.55, 0.0), 0.9, open_top="water")
bucket(B, south.P(door_s + 0.9, 0, 0.35))
kit.woodpile(B, (X1 + 0.35, 0.2, 0.0), n_rows=3, length=0.9, axis_yaw=math.pi / 2, count0=7)

# --- grass, with reeds and long grass along the north (river) side ---
def blocked(x, y):
    if X0 - 0.35 < x < X1 + 0.4 and Y0 - 0.4 < y < Y1 + 0.35:
        return True
    if abs(x - (X1 - 0.7)) < 0.6 and abs(y - (Y0 - 1.05)) < 0.5:
        return True
    if abs(x - (-3.9)) < 1.9 and abs(y - (-4.4)) < 1.2:
        return True
    if abs(x - (walls["south"].a[0] + door_s)) < 0.8 and Y0 - 1.0 < y < Y0:
        return True
    return False

ground_tufts(B, (0, 0), 6.5, 200, exclude=blocked, height=(0.15, 0.38))
for k in range(26):
    x = rng.uniform(X0 - 2.5, X1 + 2.5)
    y = Y1 + rng.uniform(0.8, 2.4)
    for q in range(rng.randint(3, 6)):
        p = np.array([x + rng.uniform(-0.15, 0.15), y + rng.uniform(-0.15, 0.15), -0.05])
        h = rng.uniform(0.8, 1.4)
        tip = p + [rng.uniform(-0.15, 0.15), rng.uniform(-0.1, 0.1), h]
        kit.blade(B, p, tip, 0.04, vary("#3f7f3a", 0.1))
        if rng.random() < 0.25:
            cylinder(B["wood"], tip - (tip - p) * 0.2, 0.03, 0.03, 0.16, vary("#5a3a26", 0.08), seg=6)

A.finish(close_dir=(1.0, -1.1), close_elev=20)
