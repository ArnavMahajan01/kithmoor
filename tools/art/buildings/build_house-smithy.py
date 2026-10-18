# house-smithy: Bram the blacksmith's smithy. A rough stone workshop with a heavy stone-slate roof, and in front of
# it an open-fronted forge under a tiled lean-to on oak posts: a stone hearth with glowing coals under a sooty hood
# and chimney, a pair of leather bellows on a lever, an anvil on a stump, a quench barrel, a tool rack of tongs and
# hammers, horseshoes, a coal bin, a grindstone, a bench with a vice, iron stock.
#
#   python build_house-smithy.py [-- <out dir>] [--no-render]          (with the bpy module)
#   blender --background --python build_house-smithy.py -- [<out dir>] [--no-render]

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np  # noqa: E402

import kit  # noqa: E402
from kit import (IRON, STONE_WARM, TIMBER, Slope, Wall, barrel, beam, blob, box, box_walls, bonded_extend,  # noqa
                 chimney, course_heights, cylinder, door, gable_profile, gable_slopes, ground_tufts, mix, moss_fn,
                 prism, rng, rod, roof_cover, roof_deck, roof_trim, ridge_caps, slab, smoothstep, soot_fn, srgb,
                 stone_colour, stone_wall, transform, tube, vary, wheel, window, chain)

A = kit.Asset("house-smithy", __file__, seed=505)
B = A.B

X0, X1, Y0, Y1 = -3.1, 3.1, -0.4, 3.7  # the stone workshop
FY = -3.6  # front of the forge lean-to
EAVE = 2.9
PITCH = math.radians(42)
DEPTH = 0.28
STONES = ["#8f8a80", "#7f7b72", "#a8a294", "#8a8478", "#5d6f86", "#9a9284"]
IRONC = srgb(IRON[0])

walls = box_walls(X0, Y0, X1, Y1)
order = ["south", "east", "north", "west"]
over_eave, over_gable = 0.35, 0.3
slopes, ridge_z = gable_slopes(X0 - over_gable, X1 + over_gable, (Y0 + Y1) / 2, (Y1 - Y0) / 2 + over_eave,
                               EAVE + 0.12 - over_eave * math.tan(PITCH), PITCH, sag=0.05)
deck_at_wall = ridge_z - (Y1 - Y0) / 2 * math.tan(PITCH)

# --- the stone workshop: rubble courses, soot creeping up the front ---
mortar = srgb("#8a8174")
box(B["stone"], (X1 - X0 - 0.02, Y1 - Y0 - 0.02, EAVE + 0.3), (0, (Y0 + Y1) / 2, (EAVE - 0.3) / 2), colour=mortar)
for x, out in ((X0, -1), (X1, 1)):
    poly = [(Y0 + 0.05, EAVE - 0.05), (Y1 - 0.05, EAVE - 0.05), ((Y0 + Y1) / 2, ridge_z - 0.2)]
    R, t = transform((0, 0, math.pi / 2), (x - out * 0.15, 0, 0))
    prism(B["stone"], poly, 0.28, R, t, mortar)
S = walls["south"].L
door_s = 4.5
openings = {
    "south": [(door_s, 1.15, 0.0, 2.15), (1.4, 0.8, 1.1, 1.9)],
    "east": [(walls["east"].L / 2, 0.75, 1.1, 1.9)],
    "north": [(S / 2, 0.75, 1.1, 1.9)],
    "west": [(walls["west"].L / 2 + 0.6, 0.55, 3.2, 3.8)],
}
courses = course_heights(-0.25, ridge_z - 0.1, 0.2, 0.3, seed=9)
ext = bonded_extend(order, DEPTH)
front_soot = lambda wp, c: kit.mix(c, srgb("#3a302a"), (smoothstep(1.2, 2.9, wp[:, 2]) *
                                                        smoothstep(Y0 + 0.6, Y0, wp[:, 1]))[:, None] * 0.55)
for name in order:
    w = walls[name]
    prof = gable_profile(w, deck_at_wall - 0.08, ridge_z - 0.08, inset=0.04) if name in ("east", "west") else None
    cs = courses if prof else [c for c in courses if c[0] < EAVE - 0.05]
    if not prof:
        cs[-1] = (cs[-1][0], EAVE)
    stone_wall(B["stone"], w, cs, openings[name], depth=DEPTH, ramp=STONES, moss=0.3, extend=ext[name],
               lengths=(0.3, 0.6), profile=prof, quoin_ramp=["#a8a294", "#b8b2a4"], lintel="wood",
               lintel_b=B["wood"], colour_fn=chain(moss_fn(0.8, -0.2, 0.6, seed=5), front_soot))

# heavy stone-slate roof: thick warm sandstone slabs in diminishing courses, sooty near the chimney
STONE_SLATES = ["#8f8a80", "#7f7b72", "#a8a294", "#9a9284", "#857d70"]
roof_soot = lambda wp, c: kit.mix(c, srgb("#3a302a"), (smoothstep(2.2, 0.4, np.hypot(wp[:, 0] + 1.6, wp[:, 1] - 0.2)))
                                  [:, None] * 0.5)
for sl in slopes:
    roof_deck(B, sl)
    roof_cover(B, sl, "slate", moss=0.6, ramp=STONE_SLATES, colour_fn=roof_soot)
    roof_trim(B, sl, timber="#3e2a2a", barge_h=0.24)
ridge_caps(B, slopes, "slate", colour="#7f7b72")

for name in order:
    w = walls[name].offset(DEPTH)
    for (s, wd, zb, zt) in openings[name]:
        if zb == 0.0:
            continue
        window(B, w, s, (zb + zt) / 2, wd, zt - zb, lit=name in ("east", "west"), frame="#4a3226", shutters=None,
               recess=DEPTH - 0.03, sill="stone", panes=(2, 2) if wd > 0.6 else (1, 2), frame_t=0.1)
south = walls["south"].offset(DEPTH)
door(B, south, door_s, 0.0, 1.15, 2.15, colour="#5a3a26", mat="wood", recess=DEPTH - 0.06, frame=None, n_planks=7)
# a horseshoe over the door, points up for luck
hc = south.P(door_s, 2.7, 0.03)
pts = [hc + south.ux * 0.12 * math.cos(a) + np.array([0, 0, 0.12 * math.sin(a) - 0.06]) for a in
       np.linspace(-0.4, math.pi + 0.4, 9)]
tube(B["metal"], pts, 0.018, IRONC, seg=4)

# --- the forge lean-to: oak posts, a beam, a tiled roof falling south ---
LZ_HI, LZ_LO = 2.75, 2.25
LX1 = 0.7  # the lean-to covers the hearth half; the anvil works in the open yard
for x in (X0 + 0.15, (X0 + LX1) / 2, LX1 - 0.15):
    beam(B["wood"], (x, FY + 0.15, -0.05), (x, FY + 0.15, LZ_LO + 0.02), 0.22, 0.22, vary(TIMBER, 0.06))
    box(B["stone"], (0.36, 0.36, 0.18), (x, FY + 0.15, 0.04), colour=stone_colour(STONES), bevel=0.04)
    beam(B["wood"], (x, FY + 0.15, LZ_LO - 0.65), (x, FY + 0.75, LZ_LO + 0.05), 0.14, 0.14, vary(TIMBER, 0.05))
beam(B["wood"], (X0 - 0.1, FY + 0.15, LZ_LO + 0.1), (LX1 + 0.1, FY + 0.15, LZ_LO + 0.1), 0.24, 0.26, vary(TIMBER, 0.05))
lean_pitch = math.atan2(LZ_HI - LZ_LO, Y0 - FY)
lslope = Slope(X0 - 0.3, LX1 + 0.3, Y0, LZ_HI + 0.2, -1, (Y0 - FY + 0.45) / math.cos(lean_pitch), lean_pitch, sag=0.04)
roof_deck(B, lslope)
roof_cover(B, lslope, "clay", moss=0.25, ramp=["#8a4630", "#9a4630", "#7f4a3a", "#a24a33"], colour_fn=roof_soot)
roof_trim(B, lslope, timber="#3e2a2a", barge_h=0.22)
for x in np.linspace(X0, LX1, 5):  # rafters seen from below
    beam(B["wood"], (x, Y0, LZ_HI + 0.08), (x, FY - 0.2, LZ_LO + 0.08 - 0.15), 0.1, 0.14, vary(TIMBER, 0.06))
# packed earth and cinder floor
box(B["ground"], (X1 - X0 + 0.4, Y0 - FY + 0.3, 0.06), (0, (Y0 + FY) / 2, 0.0), colour=srgb("#5a4a3e"), bevel=0.02)

# --- the hearth: a stone block, a fire bed of glowing coals, the hood and the chimney ---
HX, HY = -1.75, Y0 - 0.85
hs = (1.5, 1.2, 0.8)
for k in range(4):  # coursed stone block
    for face in range(4):
        ang = face * math.pi / 2
        ln = hs[0] if face % 2 == 0 else hs[1]
        off = hs[1] / 2 if face % 2 == 0 else hs[0] / 2
        nvec = np.array([math.cos(ang - math.pi / 2), math.sin(ang - math.pi / 2), 0])
        evec = np.array([math.cos(ang), math.sin(ang), 0])
        s = -ln / 2 + (0.12 if k % 2 else 0)
        while s < ln / 2 - 0.05:
            e = min(s + rng.uniform(0.3, 0.5), ln / 2 + 0.08)
            p = np.array([HX, HY, 0.1 + k * 0.2]) + nvec * (off - 0.08) + evec * (s + e) / 2
            box(B["stone"], (e - s - 0.015, 0.2, 0.19), p, (0, 0, ang), stone_colour(STONES), bevel=0.035,
                colour_fn=soot_fn(0.3, 0.9, 0.5))
            s = e
box(B["stone"], (hs[0] + 0.1, hs[1] + 0.1, 0.12), (HX, HY, hs[2] + 0.04), colour=vary("#6e675e", 0.04), bevel=0.04,
    colour_fn=soot_fn(0.7, 0.95, 0.6))
# fire bed: coals in a shallow pit, hottest in the middle
for k in range(26):
    a, r = rng.uniform(0, 6.28), 0.42 * math.sqrt(rng.random())
    p = (HX + r * math.cos(a), HY + r * math.sin(a) * 0.8, hs[2] + 0.12)
    hot = 1 - r / 0.42
    if rng.random() < 0.35 + 0.6 * hot:
        blob(B["glow"], p, (0.08, 0.08, 0.05), mix(srgb("#ff6a2a"), srgb("#ffd27a"), hot), subdiv=1, jitter=0.2)
    else:
        blob(B["stone"], p, (0.08, 0.08, 0.05), vary("#2e2622", 0.1), subdiv=1, jitter=0.2)
blob(B["glow"], (HX, HY, hs[2] + 0.2), (0.25, 0.2, 0.1), srgb("#ffc56a"), subdiv=2, jitter=0.25)
# hood: a tapering sooty brick funnel over the fire, then the chimney up past the workshop roof
for k in range(7):
    z = 1.55 + k * 0.13
    f = 1 - k / 7 * 0.55
    w, d = 1.45 * f + 0.25, 1.15 * f + 0.2
    for face in range(4):
        ang = face * math.pi / 2
        ln = w if face % 2 == 0 else d
        off = d / 2 if face % 2 == 0 else w / 2
        nvec = np.array([math.cos(ang - math.pi / 2), math.sin(ang - math.pi / 2), 0])
        evec = np.array([math.cos(ang), math.sin(ang), 0])
        s = -ln / 2 + (0.13 if k % 2 else 0) - 0.06
        while s < ln / 2:
            e = min(s + 0.27, ln / 2 + 0.06)
            p = np.array([HX, HY, z]) + nvec * (off - 0.06) + evec * (s + e) / 2
            Rb = np.array(transform((0, 0, ang))[0]) @ np.array(transform((math.pi / 2 + 0.25, 0, 0))[0])
            slab(B["stone"], (e - s - 0.012, 0.12, 0.12), p, R=Rb, colour=mix(vary("#8a4a35", 0.12),
                 srgb("#2e2622"), 0.35 + 0.08 * k), bevel=0.015)
            s = e
box(B["stone"], (1.9, 1.5, 0.14), (HX, HY, 1.48), colour=vary("#4a3a32", 0.05), bevel=0.03)
chimney(B, HX, HY + 0.1, 2.4, ridge_z + 0.5, w=0.75, d=0.7, ramp=STONES, soot=0.9, lean=0.0)
# the bellows: two teardrop boards with leather between, on a frame, worked by a lever
BX, BY, BZ = HX - 1.15, HY + 0.05, 0.95
for dz, col in ((0.0, "#6b4a2e"), (0.24, "#6b4a2e")):
    poly = [(-0.55, 0.0), (-0.3, -0.32), (0.25, -0.12), (0.45, -0.05), (0.45, 0.05), (0.25, 0.12), (-0.3, 0.32)]
    R, t = transform((math.pi / 2, 0, -math.pi / 2), (BX, BY, BZ + dz))
    prism(B["wood"], [(x, y) for x, y in poly], 0.05, R, t, vary(col, 0.06))
blob(B["cloth"], (BX, BY + 0.05, BZ + 0.12), (0.33, 0.45, 0.11), vary("#5a3a26", 0.05), subdiv=2, jitter=0.05)
rod(B["metal"], (BX, BY - 0.45, BZ + 0.12), (HX - 0.7, HY - 0.05, 0.75), 0.04, 0.03, IRONC, seg=6)
for dy in (-0.4, 0.4):
    beam(B["wood"], (BX - 0.2, BY + dy, 0.0), (BX - 0.2, BY + dy, BZ - 0.05), 0.1, 0.1, vary(TIMBER, 0.05))
    beam(B["wood"], (BX + 0.2, BY + dy, 0.0), (BX + 0.2, BY + dy, BZ - 0.05), 0.1, 0.1, vary(TIMBER, 0.05))
beam(B["wood"], (BX, BY - 0.45, BZ - 0.03), (BX, BY + 0.45, BZ - 0.03), 0.5, 0.06, vary(TIMBER, 0.05))
rod(B["wood"], (BX, BY + 0.2, BZ + 0.27), (BX + 0.2, BY + 0.3, 2.0), 0.035, 0.03, vary("#8a5a34"), seg=6)
rod(B["wood"], (BX - 0.6, BY + 0.3, 1.95), (BX + 0.9, BY + 0.3, 2.1), 0.04, 0.04, vary("#8a5a34"), seg=6)
tube(B["cloth"], [(BX + 0.9, BY + 0.3, 2.1), (BX + 0.92, BY + 0.3, 1.3)], 0.012, srgb("#c9a774"), seg=4)

# --- anvil on a stump ---
AX, AY = 1.35, -2.0
cylinder(B["bark"], (AX, AY, 0.0), 0.36, 0.32, 0.5, vary("#5a3a26", 0.05), seg=12, cap_colour=vary("#c99a62", 0.05))
for r in (0.12, 0.22):
    cylinder(B["wood"], (AX, AY, 0.5), r, r, 0.005, vary("#8a5a34", 0.06), seg=12, caps=True)
anv = np.array([AX, AY, 0.5])
box(B["metal"], (0.42, 0.28, 0.12), anv + [0, 0, 0.06], colour=IRONC, bevel=0.02)
box(B["metal"], (0.24, 0.16, 0.2), anv + [0, 0, 0.22], colour=IRONC, bevel=0.02)
box(B["metal"], (0.6, 0.2, 0.14), anv + [0, 0, 0.38], colour=srgb("#3a3a40"), bevel=0.02)
box(B["metal"], (0.56, 0.18, 0.02), anv + [0, 0, 0.455], colour=srgb("#6a6a72"), bevel=0.005)
rod(B["metal"], anv + [0.29, 0, 0.38], anv + [0.62, 0, 0.42], 0.075, 0.012, srgb("#3a3a40"), seg=8)
box(B["metal"], (0.14, 0.12, 0.1), anv + [-0.35, 0, 0.4], colour=srgb("#3a3a40"), bevel=0.015)
# a bar of iron on the face, still glowing from the fire (reads from above as a hot orange stroke)
box(B["glow"], (0.4, 0.05, 0.04), anv + [0.05, -0.04, 0.48], (0, 0, 0.25), srgb("#ff8a3a"), bevel=0.01)
# a hammer resting on the face, tongs leaning on the stump
rod(B["wood"], anv + [-0.05, 0.02, 0.48], anv + [0.25, 0.25, 0.48], 0.02, 0.02, vary("#b98552"), seg=5)
box(B["metal"], (0.08, 0.16, 0.07), anv + [-0.07, 0.0, 0.5], (0, 0, 0.8), IRONC, bevel=0.01)
for d in (-0.02, 0.02):
    rod(B["metal"], (AX - 0.35, AY + d, 0.0), (AX - 0.3, AY + 0.08 + d, 0.65), 0.012, 0.012, IRONC, seg=4)

# --- quench barrel, coal bin, iron stock ---
barrel(B, (2.25, -1.25, 0.0), 0.95, open_top="water")
cb = np.array([X0 - 0.75, -1.6, 0.0])
for sgn in (-1, 1):
    box(B["wood"], (1.1, 0.05, 0.42), cb + [0, sgn * 0.45, 0.21], colour=vary("#5a3a26", 0.06), bevel=0.01)
    box(B["wood"], (0.05, 0.95, 0.42), cb + [sgn * 0.55, 0, 0.21], colour=vary("#5a3a26", 0.06), bevel=0.01)
for k in range(30):
    p = cb + [rng.uniform(-0.48, 0.48), rng.uniform(-0.4, 0.4), 0.3 + rng.uniform(0, 0.18)]
    blob(B["stone"], p, (0.07, 0.07, 0.06), vary("#2b2b30", 0.15), subdiv=1, jitter=0.25)
for k in range(6):
    a = np.array([X1 - 0.3 - k * 0.05, Y0 - 0.15, 0.0])
    rod(B["metal"], a, a + [0.04, -0.25, 1.6], 0.018, 0.018, srgb("#4a4a52"), seg=4)

# --- tool rack on the workshop wall: tongs, hammers, horseshoes ---
rack0, rack1 = south.P(0.4, 1.75, 0.08), south.P(2.4, 1.75, 0.08)
beam(B["wood"], rack0, rack1, 0.08, 0.12, vary("#6b4a2e"))
for k in range(9):
    p = rack0 + (rack1 - rack0) * (k + 0.5) / 9 + south.nrm * 0.06
    kind = ["tongs", "hammer", "tongs", "shoe", "hammer", "tongs", "shoe", "hammer", "tongs"][k]
    if kind == "tongs":
        for d in (-0.03, 0.03):
            rod(B["metal"], p, p + south.ux * d * 2 - [0, 0, 0.62], 0.01, 0.01, IRONC, seg=4)
    elif kind == "hammer":
        rod(B["wood"], p, p - [0, 0, 0.45], 0.018, 0.018, vary("#b98552"), seg=5)
        box(B["metal"], (0.16, 0.06, 0.06), p - [0, 0, 0.47], (0, 0, south.rz), IRONC, bevel=0.01)
    else:
        c = p - [0, 0, 0.14]
        pts = [c + south.ux * 0.08 * math.cos(a) + np.array([0, 0, 0.09 * math.sin(a)]) for a in
               np.linspace(-0.5, math.pi + 0.5, 8)]
        tube(B["metal"], pts, 0.014, IRONC, seg=4)

# --- workbench with a vice along the east side ---
wb = np.array([X1 - 0.45, FY + 1.4, 0.0])
box(B["wood"], (0.75, 1.9, 0.1), wb + [0, 0, 0.85], colour=vary("#8a5a34", 0.06), bevel=0.02)
for dx in (-0.3, 0.3):
    for dy in (-0.85, 0.85):
        beam(B["wood"], wb + [dx, dy, 0.0], wb + [dx, dy, 0.82], 0.1, 0.1, vary(TIMBER, 0.05))
box(B["metal"], (0.14, 0.24, 0.18), wb + [-0.32, -0.4, 1.0], colour=IRONC, bevel=0.02)
rod(B["metal"], wb + [-0.45, -0.4, 0.98], wb + [-0.45, -0.4, 1.12], 0.015, 0.015, IRONC, seg=4)
for k in range(3):
    box(B["metal"], (0.12, 0.05, 0.03), wb + [rng.uniform(-0.2, 0.2), rng.uniform(0.0, 0.7), 0.92],
        (0, 0, rng.uniform(0, 3)), srgb("#4a4a52"), bevel=0.008)

# --- grindstone out front ---
gx, gy = X1 - 0.6, FY - 0.9
wheel_c = np.array([gx, gy, 0.62])
cylinder(B["stone"], wheel_c - [0.07, 0, 0], 0.42, 0.42, 0.14, vary("#b8b2a4", 0.04), seg=16, rot=(0, math.pi / 2, 0))
for dy in (-0.3, 0.3):
    beam(B["wood"], (gx - 0.25, gy + dy, 0.0), (gx, gy + dy, 0.66), 0.08, 0.08, vary(TIMBER))
    beam(B["wood"], (gx + 0.25, gy + dy, 0.0), (gx, gy + dy, 0.66), 0.08, 0.08, vary(TIMBER))
rod(B["metal"], wheel_c - [0, 0.38, 0], wheel_c + [0, 0.38, 0], 0.02, 0.02, IRONC, seg=5)
rod(B["metal"], wheel_c + [0, 0.38, 0], wheel_c + [0, 0.38, -0.2], 0.015, 0.015, IRONC, seg=4)

# --- markers: the door, and places to stand and watch the smith ---
A.empty("door", south.P(door_s, 0.0, 0.6))
for k, x in enumerate((-1.5, 0.0, 1.5)):
    A.empty(f"stand-{k + 1}", (x, FY - 1.2, 0.0))
A.villager = np.array([-1.0, FY - 1.3, 0.0])

def blocked(x, y):
    if X0 - 1.4 < x < X1 + 0.4 and FY - 0.3 < y < Y1 + 0.4:
        return True
    if abs(x - gx) < 0.6 and abs(y - gy) < 0.6:
        return True
    if abs(x) < 2.5 and FY - 2.0 < y < FY:
        return True
    return False

ground_tufts(B, (0, 0), 7.0, 170, exclude=blocked, height=(0.12, 0.32))
# trampled, cinder-strewn ground in front
box(B["ground"], (6.0, 2.0, 0.04), (0, FY - 1.0, -0.01), colour=srgb("#6a5446"), bevel=0.02)

A.finish(close_dir=(0.8, -1.2), close_elev=18)
