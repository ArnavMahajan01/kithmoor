"""Prepare supplied GLBs for art import: strip decorative grass and export set pieces at their own origin.

Initial ingestion uses the user's supplied GLBs; category build wrappers reproduce them from source later.
Time/space O(V) for each source model's vertices. Run in Blender, with the repository as working directory.
"""
import json
from pathlib import Path
import bpy
from mathutils import Matrix

root = Path.cwd()
models = json.loads((root / "tools/art/batch-models.json").read_text())
prepared = root / "assets/models/.build/batch-imports/prepared"
prepared.mkdir(parents=True, exist_ok=True)
parents = {}
for model in models:
    parents.setdefault((model["batch"], model["parent"]), []).append(model)
for (batch, parent), children in parents.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path = root / "assets/models/.build/batch-imports" / batch / parent / (parent + ".glb")
    bpy.ops.import_scene.gltf(filepath=str(path))
    for model in children:
        bpy.ops.object.select_all(action="DESELECT")
        if model["piece"]:
            node = bpy.data.objects.get(model["piece"])
            if node is None:
                raise ValueError(f"{parent}: no piece {model['piece']}")
            objects = [node] + list(node.children_recursive)
            saved = node.matrix_world.copy()
            # Descendants keep their local vertices and hinge origins; the preview arrangement is discarded.
            node.matrix_world = Matrix.Identity(4)
        else:
            node, saved = None, None
            objects = list(bpy.context.scene.objects)
        for obj in objects:
            if obj.type == "MESH" and model["category"] not in ("plant", "land"):
                if obj.data.materials and all(mat and mat.name == "grass" for mat in obj.data.materials):
                    continue
            obj.select_set(True)
        bpy.context.view_layer.update()
        bpy.ops.export_scene.gltf(filepath=str(prepared / (model["key"] + ".glb")), export_format="GLB",
            use_selection=True, export_extras=True, export_vertex_color="ACTIVE", export_normals=True,
            export_image_format="AUTO")
        if node:
            node.matrix_world = saved
        print("PREPARED", model["key"])
