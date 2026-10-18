# Checks every exported .glb in batch B by loading it back into a fresh Blender scene:
#   - it imports without errors
#   - object and material names are lowercase/digits/hyphens with no .001 endings
#   - the triangle count is within the STYLE.md budget
#   - faces wind the same way their normals point (a flipped face shows as a hole when back faces are culled)
#   - the asset stands on z = 0 (nothing below -0.3 m), and both preview images exist
#
#   python check_all.py            (with the bpy module)
#   blender --background --python check_all.py

import os
import re
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build_all import ASSETS, BUDGET, ZMIN  # noqa: E402
NAME = re.compile(r"^[a-z0-9-]+$")
# Leaf and foliage clumps get soft normals that point away from the whole crown's centre (STYLE.md), so on the
# inner side of a clump they point against the face; that is intended, so those meshes are only reported.
# Thin blades (grass, reeds, fern fronds, stems, flower spikes) are built two-sided: each face has a reversed twin,
# and both carry straight-up normals (STYLE.md), so half of them face against their normal on purpose.
SOFT = re.compile(r"-(leaf|foliage|grass)$|^flowers-5-flower$")


def check(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glb = os.path.join(HERE, name, f"{name}.glb")
    bpy.ops.import_scene.gltf(filepath=glb)
    problems = []
    tris = 0
    flipped = 0
    flipped_by = {}
    zmin = 1e9
    for o in bpy.data.objects:
        # Blender may add its own name to the glTF's root node; the asset's own nodes must be clean
        if not NAME.match(o.name):
            problems.append(f"object name {o.name!r}")
        if o.type != "MESH":
            continue
        me = o.data
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        M = np.array(o.matrix_world)
        co = np.array([M[:3, :3] @ np.array(v.co) + M[:3, 3] for v in me.vertices])
        zmin = min(zmin, co[:, 2].min()) if len(co) else zmin
        # compare each triangle's winding with the normals stored on its corners
        cn = np.zeros((len(me.loops), 3))
        me.corner_normals.foreach_get("vector", cn.ravel()) if hasattr(me, "corner_normals") else None
        for t in me.loop_triangles:
            a, b, c = (co[i] for i in t.vertices)
            gn = np.cross(b - a, c - a)
            if np.linalg.norm(gn) < 1e-12:
                continue
            n = cn[list(t.loops)].mean(0)
            n = M[:3, :3] @ n
            if np.dot(gn, n) < 0:
                flipped_by[o.name] = flipped_by.get(o.name, 0) + 1
                if not SOFT.search(o.name):
                    flipped += 1
    for m in bpy.data.materials:
        if not NAME.match(m.name):
            problems.append(f"material name {m.name!r}")
    budget = BUDGET[name]
    if tris > budget:
        problems.append(f"{tris} triangles > budget {budget}")
    if flipped:
        problems.append(f"{flipped} triangles wound against their normals")
    if zmin < ZMIN.get(name, -0.3) - 0.005:
        problems.append(f"goes down to z = {zmin:.2f}")
    for img in ("preview-game.png", "preview-close.png"):
        if not os.path.exists(os.path.join(HERE, name, img)):
            problems.append(f"missing {img}")
    mats = sorted(m.name for m in bpy.data.materials)
    soft = {k: v for k, v in flipped_by.items() if SOFT.search(k)}
    if soft:
        print(f"   (soft foliage normals facing away from their faces, by design: {soft})")
    print(f"{name:16s} {tris:6d}/{budget:6d} tris  zmin {zmin:5.2f}  {len(mats)} materials  "
          f"{'OK' if not problems else 'PROBLEMS: ' + '; '.join(problems)}")
    return not problems


ok = all([check(n) for n in ASSETS])
sys.exit(0 if ok else 1)
