# Converts an imported model for the game (spec 220j), headless:
#
#   blender --background --factory-startup --python convert_model.py -- <spec.json>
#
# spec.json: {"input": path, "output": path.glb, "root": name, "scale": 1, "standUp": false, "turn": 0,
#             "baseOrigin": true, "materials": {"Old": "wood"}}
# Imports .glb / .gltf / .fbx / .obj / .blend, applies the fixes (scale, stand a Y-up model up, turn about the vertical
# so its front faces south, origin to the middle of its base, material renames), parents everything under one empty
# named after the key, and exports a .glb. Prints one line "KITHMOOR_INFO <json>" with its size, triangles and materials.
# Blender: X east, Y north, Z up; a model's front faces south (-Y).

import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

spec = json.load(open(sys.argv[sys.argv.index("--") + 1]))
src = spec["input"]
ext = os.path.splitext(src)[1].lower()

if ext == ".blend":
    bpy.ops.wm.open_mainfile(filepath=src)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=src)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=src)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=src)
    else:
        raise SystemExit(f"can't import {ext}")

# Only what is seen: meshes (and the empties holding them). Cameras and lights from the file are dropped.
for o in list(bpy.data.objects):
    if o.type in ("CAMERA", "LIGHT"):
        bpy.data.objects.remove(o)
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
if not meshes:
    raise SystemExit("the file has no meshes")

# Bake every mesh's world transform into its vertices, so the fixes below act on plain geometry.
bpy.context.view_layer.update()
for o in meshes:
    world = o.matrix_world.copy()
    o.parent = None
    o.data = o.data.copy()
    o.data.transform(world)
    o.matrix_world = Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.type != "MESH":
        bpy.data.objects.remove(o)

fix = Matrix.Scale(spec["scale"], 4)
if spec["standUp"]:
    fix = Matrix.Rotation(math.radians(90), 4, "X") @ fix
if spec["turn"]:
    # Turning clockwise seen from above, like a compass.
    fix = Matrix.Rotation(math.radians(-spec["turn"]), 4, "Z") @ fix
for o in meshes:
    o.data.transform(fix)

if spec["baseOrigin"]:
    lo = Vector((math.inf,) * 3)
    hi = Vector((-math.inf,) * 3)
    for o in meshes:
        for v in o.data.vertices:
            for k in range(3):
                lo[k] = min(lo[k], v.co[k])
                hi[k] = max(hi[k], v.co[k])
    shift = Matrix.Translation(Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    for o in meshes:
        o.data.transform(shift)

renames = spec.get("materials", {})
for m in list(bpy.data.materials):
    new = renames.get(m.name)
    if new and new != m.name:
        existing = bpy.data.materials.get(new)
        if existing and existing != m:
            existing.name = f"{new}-old"
        m.name = new

root = bpy.data.objects.new(spec["root"], None)
bpy.context.scene.collection.objects.link(root)
for o in meshes:
    if o.name not in bpy.context.scene.collection.all_objects:
        bpy.context.scene.collection.objects.link(o)
    o.parent = root

lo = Vector((math.inf,) * 3)
hi = Vector((-math.inf,) * 3)
triangles = 0
for o in meshes:
    o.data.calc_loop_triangles()
    triangles += len(o.data.loop_triangles)
    for v in o.data.vertices:
        for k in range(3):
            lo[k] = min(lo[k], v.co[k])
            hi[k] = max(hi[k], v.co[k])

bpy.ops.export_scene.gltf(filepath=spec["output"], export_format="GLB", export_extras=True, export_yup=True,
                          export_apply=True, export_lights=False, export_cameras=False, use_selection=False)
info = {
    "triangles": triangles,
    # Blender (x east, y north, z up) to the layout's (x east, y up, z north).
    "size": [round(hi.x - lo.x, 3), round(hi.z - lo.z, 3), round(hi.y - lo.y, 3)],
    "materials": sorted({s.material.name for o in meshes for s in o.material_slots if s.material}),
}
print("KITHMOOR_INFO " + json.dumps(info))
