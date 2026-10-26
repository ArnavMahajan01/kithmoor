"""Kithmoor's starter object models (spec 253, remade 2026-10-21). Run from the repository root:

    blender --background --python tools/art/build-objects.py

Original low-poly models in the Meadow palette (context/ui-context.md), no third-party geometry or textures. Each GLB
has a `body` mesh, a `breakable` mesh (hidden when the object is broken) and, for the reliquary, basket and prayer
book, a `lid` mesh whose origin is its hinge on the back edge, so `open` turns it up about X (+1.25 rad). Colours are
the palette's sRGB hex values converted to Blender's linear colour, so they export exactly. Things are drawn larger
than life (`DISPLAY_SCALE`, 1.15 to 1.8 times) so they read beside a 1.6 m villager from the game camera, 26 to 60 m
away.
Models are drawn with their fronts toward -Y and turned 180 degrees at export, so in the game the front (a lock, a
clasp) faces the camera and hinges are at the back.
"""
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

OUT = os.path.abspath("assets/art/objects")
os.makedirs(OUT, exist_ok=True)

# Meadow palette entries (ui-context.md ramps), by role. Roughness per role: wood and cloth matte, metal satin.
PALETTE = {
    "wood": ("8a5a34", 0.8), "wood_dark": ("5a3a26", 0.8), "wood_light": ("b98552", 0.8), "wood_black": ("3e2a2a", 0.8),
    "iron": ("3b4a63", 0.5), "iron_light": ("5d6f86", 0.45), "silver": ("d2dbe2", 0.3), "silver_mid": ("93a3b5", 0.35),
    "gold": ("ffd53d", 0.35), "brass": ("f2b840", 0.4), "bread": ("d39a62", 0.85), "crust": ("9c6a45", 0.85),
    "cream": ("fbf6ea", 0.9), "paper": ("fbecc6", 0.9), "rope": ("ecc489", 0.95), "rope_dark": ("d39a62", 0.95),
    "red": ("ef4a3c", 0.7), "blue": ("4f83f0", 0.25), "lavender": ("b38cf0", 0.8), "water": ("49b8b5", 0.15),
    "water_deep": ("2f8f9a", 0.15), "grass": ("4e9a3c", 0.9), "dirt": ("7a4e3a", 0.95), "glass": ("fff1c9", 0.1),
    "flame": ("ffd53d", 0.5), "black": ("1c3a35", 0.9),
}
# No baked glow: whether a lantern or candle glows is its `lit` property (the game adds the emissive look).
EMISSIVE = {}


def linear(hex_):
    def one(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(one(int(hex_[i : i + 2], 16)) for i in (0, 2, 4)) + (1.0,)


def material(name):
    hex_, rough = PALETTE[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = linear(hex_)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0.0
    if name in EMISSIVE:
        bsdf.inputs["Emission Color"].default_value = linear(hex_)
        bsdf.inputs["Emission Strength"].default_value = EMISSIVE[name]
    m.diffuse_color = linear(hex_)
    return m


# --- building blocks: each returns an object already in the current object's part list -------------------------------

PARTS = {}  # group name -> objects
MATS = {}


def use(obj, mat, group, smooth=True):
    if mat not in MATS:
        MATS[mat] = material(mat)
    obj.data.materials.clear()
    obj.data.materials.append(MATS[mat])
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
        # Keep hard edges hard, so bevelled boxes stay crisp and cylinder caps stay flat.
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    PARTS.setdefault(group, []).append(obj)
    return obj


def apply(obj, bevel=0.0, segments=2):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def box(p, size, mat, group="body", bevel=0.012, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot)
    o = bpy.context.object
    o.scale = size
    return use(apply(o, bevel), mat, group)


def cyl(p, r, depth, mat, group="body", verts=20, r2=None, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth, location=p, rotation=rot)
    return use(apply(bpy.context.object, bevel), mat, group)


def rod(a, b, r, mat, group="body", verts=12, r2=None):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return use(apply(o), mat, group)


def ball(p, scale, mat, group="body", seg=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=p)
    o = bpy.context.object
    o.scale = scale
    return use(apply(o), mat, group)


def torus(p, R, r, mat, group="body", rot=(0, 0, 0), major=28, minor=8, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_segments=major, minor_segments=minor, major_radius=R, minor_radius=r, location=p, rotation=rot)
    o = bpy.context.object
    o.scale = scale
    return use(apply(o), mat, group)


def tube(points, r, mat, group="body", sides=8, smooth_curve=True, resolution=6):
    """A rope or wire through `points` (a poly or smooth curve with a round bevel), as a mesh."""
    data = bpy.data.curves.new("tube", "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = r
    data.bevel_resolution = max(1, sides // 4)
    data.use_fill_caps = True
    spline = data.splines.new("NURBS" if smooth_curve else "POLY")
    spline.points.add(len(points) - 1)
    for point, co in zip(spline.points, points):
        point.co = (*co, 1)
    if smooth_curve:
        spline.order_u = min(4, len(points))
        spline.use_endpoint_u = True
        spline.resolution_u = resolution
    o = bpy.data.objects.new("tube", data)
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return use(bpy.context.object, mat, group)


def prism(outline, z0, z1, mat, group="body", bevel=0.004):
    """A flat shape from a 2D outline (x, y) between heights z0 and z1."""
    mesh = bpy.data.meshes.new("prism")
    bm = bmesh.new()
    bottom = [bm.verts.new((x, y, z0)) for x, y in outline]
    top = [bm.verts.new((x, y, z1)) for x, y in outline]
    bm.faces.new(list(reversed(bottom)))
    bm.faces.new(top)
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bottom[i], bottom[j], top[j], top[i]))
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new("prism", mesh)
    bpy.context.collection.objects.link(o)
    return use(apply(o, bevel, 1), mat, group)


def arch(width, half_depth, z, height, mat, group, n=16):
    """A closed half-round lid along X: radius `half_depth` across, flattened to `height`, its flat side at `z`."""
    mesh = bpy.data.meshes.new("arch")
    bm = bmesh.new()
    rows = []
    for x in (-width / 2, width / 2):
        rows.append([bm.verts.new((x, half_depth * math.cos(math.pi * i / n), z + height * math.sin(math.pi * i / n))) for i in range(n + 1)])
    left, right = rows
    for i in range(n):
        bm.faces.new((left[i], right[i], right[i + 1], left[i + 1]))
    bm.faces.new((left[0], left[n], right[n], right[0]))
    bm.faces.new(list(reversed(left)))
    bm.faces.new(right)
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new("arch", mesh)
    bpy.context.collection.objects.link(o)
    return use(o, mat, group)


def arc(cx, cz, r, a0, a1, y=0.0, n=10):
    return [(cx + r * math.cos(a), y, cz + r * math.sin(a)) for a in [a0 + (a1 - a0) * i / n for i in range(n + 1)]]


# --- the models ---------------------------------------------------------------------------------------------------


def relic():
    # A silver locket on a little red cushion, with a blue stone in the middle.
    box((0, 0, 0.035), (0.26, 0.2, 0.07), "red", bevel=0.03)
    for x in (-0.12, 0.12):
        for y in (-0.09, 0.09):
            ball((x, y, 0.07), (0.018, 0.018, 0.018), "gold", seg=8, rings=6)
    ball((0, 0, 0.17), (0.085, 0.03, 0.11), "silver")
    torus((0, 0, 0.17), 0.09, 0.012, "gold", rot=(math.pi / 2, 0, 0), scale=(1, 1, 1.25))
    torus((0, 0, 0.305), 0.025, 0.007, "gold", rot=(math.pi / 2, 0, 0), major=16, minor=6)
    ball((0, -0.035, 0.17), (0.032, 0.014, 0.04), "blue", group="breakable", seg=10, rings=6)


def chest(w, d, h, lid_h, wood, band, trim, lock_group="breakable"):
    # Body: dark planks between iron bands, gold corner caps, little feet.
    box((0, 0, 0.04 + h / 2), (w, d, h), wood, bevel=0.015)
    for x in (-w * 0.3, w * 0.3):
        box((x, 0, 0.04 + h / 2), (0.05, d + 0.02, h + 0.01), band, bevel=0.006)
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            box((x, y, 0.04 + h - 0.03), (0.06, 0.06, 0.07), trim, bevel=0.008)
            box((x * 0.92, y * 0.9, 0.02), (0.06, 0.06, 0.04), band, bevel=0.006)
    # Lid: an arched top over the body, hinged on its back edge.
    top = 0.04 + h
    arch(w + 0.02, d / 2 + 0.01, top, lid_h, wood, "lid")
    for x in (-w * 0.3, w * 0.3):
        pts = [(x, d / 2 * math.cos(a) * 1.02, top + lid_h * math.sin(a) * 1.04) for a in [math.pi * i / 12 for i in range(13)]]
        tube(pts, 0.012, band, "lid", smooth_curve=False)
    # The lock on the front.
    box((0, -d / 2 - 0.012, top - 0.07), (0.1, 0.03, 0.11), trim, group=lock_group, bevel=0.01)
    box((0, -d / 2 - 0.03, top - 0.08), (0.02, 0.01, 0.035), "wood_black", group=lock_group, bevel=0.002)
    return top


def reliquary():
    chest(0.9, 0.55, 0.36, 0.14, "wood_dark", "iron", "gold")


def chapel_key():
    # A big brass key lying on its side.
    z = 0.025
    torus((0, 0.13, z), 0.065, 0.02, "brass", major=24)
    for a in (0, 2.09, 4.19):
        torus((0.06 * math.sin(a), 0.13 + 0.06 * math.cos(a), z), 0.028, 0.012, "brass", major=16, minor=6)
    rod((0, 0.065, z), (0, -0.21, z), 0.017, "brass")
    cyl((0, 0.05, z), 0.03, 0.03, "brass", rot=(math.pi / 2, 0, 0), verts=14)
    prism([(0.012, -0.2), (0.075, -0.2), (0.075, -0.175), (0.05, -0.175), (0.05, -0.155), (0.075, -0.155), (0.075, -0.13), (0.012, -0.13)], z - 0.012, z + 0.012, "brass", group="breakable")


def fishing_rod():
    # Standing on its butt, as before (held in the hand it hangs from the same end).
    cyl((0, 0, 0.04), 0.045, 0.08, "wood_black", verts=14)
    cyl((0, 0, 0.3), 0.034, 0.44, "rope_dark", verts=14, r2=0.03)
    rod((0, 0, 0.5), (0, 0, 1.75), 0.024, "wood", r2=0.012)
    cyl((0.06, 0, 0.42), 0.055, 0.035, "silver_mid", rot=(0, math.pi / 2, 0), verts=18)
    rod((0.02, 0, 0.42), (0.06, 0, 0.42), 0.008, "iron")
    for z in (0.75, 1.05, 1.35, 1.65):
        torus((0.02, 0, z), 0.014, 0.004, "iron", rot=(0, math.pi / 2, 0), major=10, minor=4)
    rod((0, 0, 1.75), (0.18, 0, 2.2), 0.012, "wood", group="breakable", r2=0.007)
    tube([(0.18, 0, 2.2), (0.24, 0, 1.6), (0.26, 0, 1.0), (0.27, 0, 0.62)], 0.004, "cream", group="breakable", smooth_curve=False)
    ball((0.27, 0, 0.58), (0.04, 0.04, 0.04), "red", group="breakable", seg=12, rings=8)
    ball((0.27, 0, 0.54), (0.041, 0.041, 0.03), "cream", group="breakable", seg=12, rings=6)


def rope():
    # A coil of rope on the ground with a loose end.
    turns, r0 = 4.5, 0.2
    pts = []
    for i in range(int(turns * 10) + 1):
        a = 2 * math.pi * i / 10
        r = r0 - 0.012 * (i / 10)
        pts.append((r * math.cos(a), r * math.sin(a), 0.03 + 0.04 * (i / 10)))
    tube(pts, 0.03, "rope", sides=8, resolution=2)
    end = pts[-1]
    tube([end, (end[0] + 0.05, end[1] - 0.12, 0.12), (end[0] + 0.12, end[1] - 0.28, 0.04), (end[0] + 0.2, end[1] - 0.38, 0.03)], 0.028, "rope_dark", group="breakable")
    torus((0, 0, 0.11), 0.17, 0.012, "rope_dark", major=24)


def staves(r0, r1, h, z0, n, light, dark, group="body"):
    for i in range(n):
        a = 2 * math.pi * i / n
        width = 2 * math.pi * r0 / n * 0.93
        mid = (r0 + r1) / 2
        box((mid * math.cos(a), mid * math.sin(a), z0 + h / 2), (0.022, width, h), light if i % 2 else dark, group, bevel=0.005, rot=(0, 0, a))


def bucket():
    r0, r1, h = 0.16, 0.2, 0.34
    cyl((0, 0, 0.02), r0 + 0.005, 0.03, "wood_dark", verts=16)
    staves(r0, r1, h, 0.01, 16, "wood", "wood_light")
    for z, r in ((0.07, r0 + 0.01), (h - 0.05, r1 - 0.002)):
        torus((0, 0, z), r + 0.012, 0.013, "iron", major=28, minor=6)
    cyl((0, 0, h - 0.05), r1 - 0.012, 0.01, "water", verts=24)
    for x in (-r1 - 0.01, r1 + 0.01):
        box((x, 0, h - 0.03), (0.03, 0.05, 0.06), "iron", bevel=0.006)
    tube(arc(0, h - 0.03, r1 + 0.01, 0, math.pi, n=14), 0.012, "iron", group="breakable", smooth_curve=False)


def lantern():
    box((0, 0, 0.03), (0.24, 0.24, 0.06), "iron", bevel=0.01)
    for x in (-0.105, 0.105):
        for y in (-0.105, 0.105):
            box((x, y, 0.2), (0.025, 0.025, 0.3), "iron", bevel=0.004)
    for x, y, sx, sy in ((0.105, 0, 0.012, 0.19), (-0.105, 0, 0.012, 0.19), (0, 0.105, 0.19, 0.012)):
        box((x, y, 0.2), (sx, sy, 0.26), "glass", bevel=0.002)
    box((0, -0.105, 0.2), (0.19, 0.012, 0.26), "glass", group="breakable", bevel=0.002)
    cyl((0, 0, 0.12), 0.035, 0.12, "cream", verts=12)
    ball((0, 0, 0.21), (0.022, 0.022, 0.045), "flame", seg=10, rings=6)
    box((0, 0, 0.36), (0.26, 0.26, 0.04), "iron", bevel=0.008)
    cyl((0, 0, 0.43), 0.17, 0.1, "iron", verts=4, r2=0.03, rot=(0, 0, math.pi / 4))
    torus((0, 0, 0.52), 0.05, 0.012, "iron", rot=(math.pi / 2, 0, 0), major=18, minor=6)


def basket():
    w, d, h = 0.52, 0.36, 0.26
    box((0, 0, h / 2 + 0.01), (w - 0.02, d - 0.02, h), "wood_light", bevel=0.02)
    # Woven bands round the body.
    for i, z in enumerate([0.04 + k * 0.045 for k in range(5)]):
        box((0, 0, z), (w + 0.004, d + 0.004, 0.03), "rope" if i % 2 else "rope_dark", bevel=0.012)
    for x in [-w / 2 + 0.05 + k * (w - 0.1) / 6 for k in range(7)]:
        for y in (-d / 2 - 0.004, d / 2 + 0.004):
            box((x, y, h / 2 + 0.01), (0.018, 0.01, h - 0.02), "wood", bevel=0.003)
    box((0, 0, h + 0.01), (w + 0.02, d + 0.02, 0.03), "wood", bevel=0.01)
    # Lid on a back hinge, and side handles.
    box((0, 0, h + 0.045), (w + 0.01, d + 0.01, 0.04), "rope", group="lid", bevel=0.015)
    for x in [-w / 2 + 0.06 + k * (w - 0.12) / 4 for k in range(5)]:
        box((x, 0, h + 0.068), (0.02, d - 0.02, 0.008), "rope_dark", group="lid", bevel=0.003)
    for x in (-w / 2 - 0.01, w / 2 + 0.01):
        tube([(x, -0.08, h - 0.02), (x * 1.08, -0.06, h + 0.06), (x * 1.1, 0, h + 0.09), (x * 1.08, 0.06, h + 0.06), (x, 0.08, h - 0.02)], 0.014, "wood")
    box((0, -d / 2 - 0.012, h - 0.01), (0.07, 0.016, 0.09), "dirt", group="breakable", bevel=0.006)
    box((0, -d / 2 - 0.022, h - 0.035), (0.03, 0.01, 0.025), "brass", group="breakable", bevel=0.003)


def bread():
    # A scored loaf and a roll (it starts in the basket, so no board under it).
    ball((-0.04, 0, 0.07), (0.17, 0.11, 0.08), "bread", seg=18, rings=10)
    ball((-0.04, 0, 0.09), (0.15, 0.095, 0.06), "crust", seg=18, rings=10)
    for x in (-0.12, -0.04, 0.04):
        box((x, 0, 0.15), (0.02, 0.13, 0.014), "cream", rot=(0, 0, 0.5), bevel=0.003)
    ball((0.15, 0.04, 0.045), (0.07, 0.065, 0.05), "bread", group="breakable", seg=14, rings=8)
    ball((0.15, 0.04, 0.06), (0.06, 0.055, 0.038), "crust", group="breakable", seg=14, rings=8)


def ale_mug():
    r, h = 0.11, 0.24
    cyl((0, 0, 0.012), r + 0.01, 0.024, "wood_dark", verts=18)
    cyl((0, 0, h / 2 + 0.01), r - 0.004, h, "wood", verts=18)
    staves(r, r, h, 0.02, 12, "wood", "wood_light")
    for z in (0.06, h - 0.03):
        torus((0, 0, z), r + 0.013, 0.012, "iron", major=24, minor=6)
    ball((0, 0, h + 0.02), (r + 0.01, r + 0.01, 0.045), "cream", seg=16, rings=8)
    ball((0.05, -0.03, h + 0.045), (0.045, 0.045, 0.03), "cream", seg=10, rings=6)
    tube(arc(r + 0.005, h * 0.55, 0.075, -math.pi / 2 - 0.2, math.pi / 2 + 0.2, n=14), 0.017, "wood_dark", group="breakable", smooth_curve=False)


def knife():
    z = 0.02
    box((0, 0.14, z), (0.05, 0.19, 0.04), "wood", bevel=0.014)
    for y in (0.09, 0.19):
        cyl((0, y, z + 0.021), 0.009, 0.006, "brass", verts=10)
    box((0, 0.035, z), (0.085, 0.02, 0.045), "brass", bevel=0.006)
    prism([(-0.03, 0.02), (0.03, 0.02), (0.03, -0.12), (-0.03, -0.12)], z - 0.006, z + 0.006, "silver")
    prism([(-0.03, -0.12), (0.03, -0.12), (0.022, -0.2), (-0.03, -0.26)], z - 0.006, z + 0.006, "silver", group="breakable")


def shovel():
    # Standing in a little heap of earth.
    ball((0, 0, 0.0), (0.2, 0.17, 0.07), "dirt", seg=14, rings=8)
    rod((0, 0, 0.38), (0, 0, 1.1), 0.026, "wood")
    cyl((0, 0, 0.36), 0.032, 0.1, "iron", verts=12, r2=0.028)
    tube([(-0.07, 0, 1.08), (-0.07, 0, 1.22), (0.07, 0, 1.22), (0.07, 0, 1.08)], 0.016, "wood", smooth_curve=False)
    rod((-0.07, 0, 1.08), (0.07, 0, 1.08), 0.02, "wood")
    prism([(-0.13, 0.32), (0.13, 0.32), (0.13, 0.08), (0.06, -0.02), (0, -0.05), (-0.06, -0.02), (-0.13, 0.08)], -0.012, 0.012, "silver_mid", group="breakable")
    # The blade's outline is drawn in x/y; stand it up in x/z.
    blade = PARTS["breakable"][-1]
    blade.rotation_euler = (math.pi / 2, 0, 0)
    blade.location = (0, 0, 0.0)
    apply(blade)


def ring():
    # A gold ring standing up, with a red stone in a four-claw setting.
    torus((0, 0, 0.09), 0.075, 0.018, "gold", rot=(math.pi / 2, 0, 0), major=32, minor=10)
    cyl((0, 0, 0.17), 0.028, 0.02, "gold", verts=12, r2=0.034)
    for a in (0.785, 2.356, 3.927, 5.498):
        rod((0.024 * math.cos(a), 0.024 * math.sin(a), 0.175), (0.03 * math.cos(a), 0.03 * math.sin(a), 0.205), 0.005, "gold", verts=6)
    ball((0, 0, 0.198), (0.03, 0.03, 0.026), "red", group="breakable", seg=8, rings=5)


def candle():
    cyl((0, 0, 0.012), 0.12, 0.024, "brass", verts=24)
    torus((0, 0, 0.025), 0.118, 0.01, "brass", major=28, minor=6)
    cyl((0, 0, 0.045), 0.045, 0.04, "brass", verts=16, r2=0.035)
    torus((0.13, 0, 0.03), 0.035, 0.009, "brass", rot=(math.pi / 2, 0, 0), major=16, minor=6)
    cyl((0, 0, 0.15), 0.045, 0.18, "cream", verts=16)
    for a, z in ((0.5, 0.2), (2.4, 0.17), (4.2, 0.22)):
        ball((0.044 * math.cos(a), 0.044 * math.sin(a), z), (0.014, 0.014, 0.03), "cream", seg=8, rings=6)
    cyl((0, 0, 0.275), 0.045, 0.07, "cream", group="breakable", verts=16, r2=0.04)
    rod((0, 0, 0.31), (0, 0, 0.335), 0.004, "black", group="breakable", verts=6)
    ball((0, 0, 0.36), (0.022, 0.022, 0.045), "flame", group="breakable", seg=10, rings=6)


def prayer_book():
    w, d = 0.32, 0.42
    box((0, 0, 0.01), (w, d, 0.02), "red", bevel=0.006)
    box((0.005, -0.005, 0.045), (w - 0.03, d - 0.03, 0.05), "paper", bevel=0.004)
    for z in (0.03, 0.045, 0.06):
        box((0.005, -d / 2 + 0.013, z), (w - 0.035, 0.002, 0.003), "cream", bevel=0)
    cyl((0, d / 2 - 0.01, 0.045), 0.035, w, "red", rot=(0, math.pi / 2, 0), verts=16)
    box((0.06, -d / 2 - 0.02, 0.03), (0.025, 0.06, 0.004), "lavender", bevel=0.001)
    # Front cover: hinged at the spine (+Y).
    box((0, 0, 0.08), (w, d, 0.02), "red", group="lid", bevel=0.006)
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        for y in (-d / 2 + 0.03, d / 2 - 0.03):
            box((x, y, 0.092), (0.05, 0.05, 0.008), "gold", group="lid", bevel=0.004)
    # A cross with its bar toward the spine, so it stands upright once the model is turned to face the camera.
    box((0, 0.01, 0.092), (0.03, 0.17, 0.008), "gold", group="lid", bevel=0.002)
    box((0, -0.035, 0.092), (0.11, 0.03, 0.008), "gold", group="lid", bevel=0.002)
    box((0, -d / 2 - 0.006, 0.05), (0.06, 0.02, 0.09), "brass", group="breakable", bevel=0.005)


MODELS = {
    "relic": relic, "reliquary": reliquary, "chapel-key": chapel_key, "fishing-rod": fishing_rod, "rope": rope,
    "bucket": bucket, "lantern": lantern, "basket": basket, "bread": bread, "ale-mug": ale_mug, "knife": knife,
    "shovel": shovel, "ring": ring, "candle": candle, "prayer-book": prayer_book,
}


# How much larger than life each thing is drawn, so it reads beside a 1.6 m villager from 26 to 60 m away. Things in a
# hand are shown at 0.65 of this (src/game/objects/held-items.ts).
DISPLAY_SCALE = {
    "relic": 1.6, "reliquary": 1.15, "chapel-key": 1.6, "fishing-rod": 1.15, "rope": 1.5, "bucket": 1.5,
    "lantern": 1.5, "basket": 1.4, "bread": 1.5, "ale-mug": 1.5, "knife": 1.6, "shovel": 1.3, "ring": 1.8,
    "candle": 1.5, "prayer-book": 1.4,
}


def join(group, name):
    objs = PARTS.get(group, [])
    if not objs:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    o.data.name = name
    return o


def build(key):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    PARTS.clear()
    MATS.clear()
    MODELS[key]()
    body = join("body", "body")
    breakable = join("breakable", "breakable")
    lid = join("lid", "lid")
    # Every part's origin at the model's origin, then the display scale, then the lid's origin on its hinge.
    scale = DISPLAY_SCALE[key]
    for o in (body, breakable, lid):
        if o:
            bpy.context.scene.cursor.location = (0, 0, 0)
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
            o.scale = (scale, scale, scale)
            # Turned to face +Y: glTF and Babylon put Blender's +Y on the side the game camera sees.
            o.rotation_euler = (0, 0, math.pi)
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if lid:
        lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
        for v in lid.data.vertices:
            co = lid.matrix_world @ v.co
            lo = Vector(map(min, lo, co))
            hi = Vector(map(max, hi, co))
        bpy.context.scene.cursor.location = (0, lo.y, lo.z)
        bpy.ops.object.select_all(action="DESELECT")
        lid.select_set(True)
        bpy.context.view_layer.objects.active = lid
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
    path = os.path.join(OUT, f"item-{key}.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_apply=True)
    print(f"built {key}: {tris} triangles, parts {[o.name for o in bpy.data.objects]}")


if __name__ == "__main__":
    for key in MODELS:
        build(key)
