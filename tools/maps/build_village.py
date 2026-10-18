# Builds the first village scene (spec 218) in Blender from the Kenney packs (spec 214), following the scene
# conventions in context/ui-context.md -> Maps (spec 217). Run through `npm run map:build`, which runs:
#
#   blender --background --python tools/maps/build_village.py -- <raw .glb out>
#
# It writes assets/maps/village.blend (the editable source, textures packed in), the recoloured palette textures in
# assets/art/maps/, and an unoptimised .glb that tools/maps/build-village.ts then optimises into assets/maps/.
# Everything is placed from fixed numbers and one seeded random generator, so every run builds the same village.
#
# Blender's coordinates: X east, Y north, Z up, 1 unit = 1 metre. The exporter converts to glTF's Y up.

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PACKS = os.path.join(ROOT, "assets", "third-party")
TOWN = os.path.join(PACKS, "kenney-fantasy-town-kit", "Models", "GLB format")
NATURE = os.path.join(PACKS, "kenney-nature-kit", "Models", "GLTF format")
SURVIVAL = os.path.join(PACKS, "kenney-survival-kit", "Models", "GLB format")
ART = os.path.join(ROOT, "assets", "art", "maps")
BLEND_OUT = os.path.join(ROOT, "assets", "maps", "village.blend")

# The Kenney kits are about 1 unit to 2.5 m (spec 214 record): every piece is scaled up by this.
KIT_SCALE = 2.5
CELL = KIT_SCALE  # one building grid cell, in metres

rng = random.Random(218)

# --- the Meadow palette (context/ui-context.md -> World palette) ---------------------------------------------------

MEADOW = {
    "grass": ["#24503a", "#2e6b3a", "#4e9a3c", "#7fc24a", "#c4e36a"],
    "dirt": ["#7a4e3a", "#9c6a45", "#d39a62", "#ecc489"],
    "wood": ["#3e2a2a", "#5a3a26", "#8a5a34", "#b98552"],
    "stone": ["#3b4a63", "#5d6f86", "#93a3b5", "#d2dbe2"],
    "water": ["#1f5a73", "#2f8f9a", "#49b8b5", "#dff6ee"],
    "foliage": ["#1c3a35", "#2a5a3a", "#3f7f3a"],
    "flowers": ["#ef4a3c", "#4f83f0", "#fbf6ea", "#ffd53d", "#b38cf0"],
    "light": ["#fff1c9", "#bfe3f5"],
}
PALETTE = np.array(
    [[int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)] for family in MEADOW.values() for h in family]
)


def hex_rgb(h):
    return tuple(int(h[i : i + 2], 16) / 255 for i in (1, 3, 5))


def srgb_to_lab(rgb):
    """sRGB (0-1, ... x 3) to CIE Lab, for picking the perceptually nearest palette colour."""
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


PALETTE_LAB = srgb_to_lab(PALETTE)


def meadow_snap(rgb, strength=0.8, families=None):
    """Moves colours towards the nearest Meadow colour (only from `families` if given), keeping each pixel's own
    light and shade (the gradients in Kenney's swatches). rgb: (..., 3) in sRGB 0-1. Time O(N * P) for N pixels and P
    palette colours."""
    palette, palette_lab = PALETTE, PALETTE_LAB
    if families:
        palette = np.array([hex_rgb(h) for f in families for h in MEADOW[f]])
        palette_lab = srgb_to_lab(palette)
    lab = srgb_to_lab(rgb)
    # Hue and chroma decide the family; lightness differences matter less.
    d = ((lab[..., None, :] - palette_lab) * np.array([0.5, 1.0, 1.0])) ** 2
    target = palette[d.sum(-1).argmin(-1)]
    lum = lambda x: x @ np.array([0.2126, 0.7152, 0.0722])
    ratio = (lum(rgb) + 0.02) / (lum(target) + 0.02)
    shaded = np.clip(target * ratio[..., None], 0, 1)
    return rgb * (1 - strength) + shaded * strength


# --- collections and pieces -----------------------------------------------------------------------------------------

def collection(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


COLLECTIONS = {}
LIBRARY = {}
MATERIALS = {}
GROUPS = {}  # scenery group name -> list of objects, joined into one object at the end
# What was placed and marked, for writing the village as a layout (spec 220d, `--layout-dir`).
PLACEMENTS = []  # (group, kit, name, x, y, z, rot, scale, height)
BOXES = []  # (name, x0, y0, x1, y1, height): zones and blockers
EMPTIES = []  # (name, x, y, facing)
PATHS = []  # (from, to, [(x, y), ...], width): the dirt paths, for a layout's own paths (spec 220l)


def recoloured_texture(kit, image):
    """One recoloured copy of a kit's palette texture, saved to assets/art/maps/ and packed into the .blend."""
    key = f"meadow-{kit}-colormap"
    if key in bpy.data.images:
        return bpy.data.images[key]
    w, h = image.size
    px = np.array(image.pixels[:]).reshape(h, w, 4)
    rgb = px[..., :3]
    # Blender gives linear float pixels for sRGB images; convert, snap, convert back.
    srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
    snapped = meadow_snap(srgb)
    lin = np.where(snapped <= 0.04045, snapped / 12.92, ((snapped + 0.055) / 1.055) ** 2.4)
    out = bpy.data.images.new(key, w, h, alpha=True)
    out.pixels[:] = np.concatenate([lin, px[..., 3:]], -1).ravel()
    os.makedirs(ART, exist_ok=True)
    out.filepath_raw = os.path.join(ART, f"{key}.png")
    out.file_format = "PNG"
    out.save()
    out.pack()
    return out


# The nature kit names its flat-colour materials by what they are, so each recolours within the right family (an
# open nearest-colour match turned leaf green into the water's teal).
NATURE_FAMILIES = [
    ("leafs", ["foliage", "grass"]),
    ("grass", ["grass"]),
    ("plant", ["grass", "foliage"]),
    ("wood", ["wood"]),
    ("dirt", ["dirt"]),
    ("stone", ["stone"]),
    ("rock", ["stone"]),
    ("water", ["water"]),
    ("color", ["flowers"]),
]


def nature_families(material_name):
    lower = material_name.lower()
    for prefix, families in NATURE_FAMILIES:
        if lower.startswith(prefix):
            return families
    return None


def canonical_material(kit, mat):
    """One shared material per kit material, recoloured to the Meadow palette (fewer materials, fewer draw calls)."""
    base = mat.name.split(".")[0]
    key = f"{kit}-{base}"
    if key in MATERIALS:
        return MATERIALS[key]
    new = mat.copy()
    new.name = key
    nodes = new.node_tree.nodes if new.use_nodes else []
    for node in nodes:
        if node.type == "TEX_IMAGE" and node.image:
            node.image = recoloured_texture(kit, node.image)
        if node.type == "BSDF_PRINCIPLED":
            col = node.inputs["Base Color"].default_value
            rgb = np.array([[col[0], col[1], col[2]]])
            srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
            s = meadow_snap(srgb, families=nature_families(base))[0]
            lin = np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
            node.inputs["Base Color"].default_value = (lin[0], lin[1], lin[2], col[3])
    MATERIALS[key] = new
    return new


def piece(kit, name):
    """A kit model as one mesh template (not in the scene), scaled to metres, with the canonical materials."""
    key = f"{kit}/{name}"
    if key in LIBRARY:
        return LIBRARY[key]
    folder = {"town": TOWN, "nature": NATURE, "survival": SURVIVAL}[kit]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(folder, f"{name}.glb"))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    for m in meshes:
        world = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = world
    for o in new:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    if len(meshes) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for m in meshes:
            m.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.join()
    template = meshes[0]
    template.data = template.data.copy()
    template.data.transform(template.matrix_world)
    template.matrix_world.identity()
    template.data.transform(Matrix.Scale(KIT_SCALE, 4))
    for slot in template.material_slots:
        if slot.material:
            slot.material = canonical_material(kit, slot.material)
    for c in list(template.users_collection):
        c.objects.unlink(template)
    template.name = f"template-{kit}-{name}"
    LIBRARY[key] = template
    return template


def place(group, kit, name, x, y, z=0.0, rot=0.0, scale=1.0, height=1.0):
    """A copy of a piece in the scenery, joined later into the object named `group`. rot: degrees about Z; height
    stretches it vertically (gable fills)."""
    o = piece(kit, name).copy()
    PLACEMENTS.append((group, kit, name, x, y, z, rot, scale, height))
    # The glTF importer leaves objects in quaternion mode, where rotation_euler is ignored.
    o.rotation_mode = "XYZ"
    o.location = (x, y, z)
    o.rotation_euler = (0, 0, math.radians(rot))
    o.scale = (scale, scale, scale * height)
    COLLECTIONS["scenery"].objects.link(o)
    GROUPS.setdefault(group, []).append(o)
    return o


def flat_material(name, hex_colour):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    r, g, b = hex_rgb(hex_colour)
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in (r, g, b)]
    bsdf.inputs["Base Color"].default_value = (*lin, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    return m


def mesh_object(name, coll, build, material=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    COLLECTIONS[coll].objects.link(o)
    if material:
        o.data.materials.append(material)
    return o


def quad(bm, corners):
    verts = [bm.verts.new(c) for c in corners]
    bm.faces.new(verts)


def box(name, coll, x0, y0, x1, y1, height=3.0):
    """An axis-aligned box standing on the ground (zones and blockers)."""
    BOXES.append((name, x0, y0, x1, y1, height))

    def build(bm):
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x = x0 + (v.co.x + 0.5) * (x1 - x0)
            v.co.y = y0 + (v.co.y + 0.5) * (y1 - y0)
            v.co.z = (v.co.z + 0.5) * height

    o = mesh_object(name, coll, build)
    o.display_type = "WIRE"
    return o


def empty(name, x, y, facing=None):
    """A named point (spawn, anchor, point, slot, door). `facing`: compass degrees, 0 = north (Blender +Y)."""
    EMPTIES.append((name, x, y, facing))
    o = bpy.data.objects.new(name, None)
    o.empty_display_type = "SINGLE_ARROW" if facing is not None else "PLAIN_AXES"
    o.empty_display_size = 0.6
    o.location = (x, y, 0.0)
    if facing is not None:
        o["facing"] = float(facing)
        # Point the arrow (local +Z) along the facing, only so it reads in Blender; the game reads `facing`.
        o.rotation_euler = (math.radians(90), 0, math.radians(-facing))
    COLLECTIONS["points"].objects.link(o)
    return o


# --- buildings ------------------------------------------------------------------------------------------------------

SOUTH, EAST, NORTH, WEST = 180, 90, 0, 270


def building(group, cx, cy, w, d, storeys, door_side, door_at=None, wood=False, high_roof=False):
    """A closed building from modular walls and a gable roof. w, d: cells along X and Y; the door is in the middle of
    `door_side` (or cell `door_at`). Returns the footprint (x0, y0, x1, y1) and the door's outside position."""
    prefix = "wall-wood" if wood else "wall"
    x0, y0 = cx - w * CELL / 2, cy - d * CELL / 2
    door_cell = door_at if door_at is not None else ((w if door_side in (NORTH, SOUTH) else d) - 1) // 2
    windows = ["window-shutters", "window-small", "window-glass"]
    for level in range(storeys):
        z = level * CELL
        for i in range(w):
            for j in range(d):
                px, py = x0 + (i + 0.5) * CELL, y0 + (j + 0.5) * CELL
                edges = []
                if i == w - 1:
                    edges.append((EAST, j))
                if i == 0:
                    edges.append((WEST, j))
                if j == d - 1:
                    edges.append((NORTH, i))
                if j == 0:
                    edges.append((SOUTH, i))
                for side, k in edges:
                    # The kit's wall stands on a cell's +X edge; turn it to face `side`.
                    rot = {EAST: 0, NORTH: 90, WEST: 180, SOUTH: 270}[side]
                    if level == 0 and side == door_side and k == door_cell:
                        kind = "door"
                    elif (i + j + level) % 2 == 0:
                        kind = windows[(i * 3 + j + level) % len(windows)]
                    else:
                        kind = None
                    name = f"{prefix}-{kind}" if kind else prefix
                    place(group, "town", name, px, py, z, rot)
    # Roof: slopes rising in steps from both eaves to a ridge along the longer side. The kit's `roof` piece is one
    # cell of slope, low on its -X side. Keep the side across the ridge even: the odd middle row's ridge piece
    # (`roof-gable`) doesn't seat cleanly, so every building in this village has an even number of rows. Inner rows
    # are raised one step per row, with stretched wall pieces filling the gable ends under them.
    roof = "roof-high" if high_roof else "roof"
    rise = (2.85 if high_roof else 1.575) - 0.05  # the piece's height in metres (spec 214 sizes x 2.5)
    top = storeys * CELL
    along_x = w > d  # ridge along X when the building is wider than deep
    rows, cols = (d, w) if along_x else (w, d)
    half = rows // 2
    for c in range(cols):
        for r in range(rows):
            if along_x:
                px, py = x0 + (c + 0.5) * CELL, y0 + (r + 0.5) * CELL
            else:
                px, py = x0 + (r + 0.5) * CELL, y0 + (c + 0.5) * CELL
            if rows % 2 == 1 and r == half:
                place(group, "town", "roof-high-gable" if high_roof else "roof-gable", px, py, top + half * rise, 0 if along_x else 90)
                continue
            step = r if r < half else rows - 1 - r
            # The low side faces the nearer eave: -Y/+Y when the ridge runs along X, -X/+X otherwise.
            if along_x:
                rot = 90 if r < half else 270
            else:
                rot = 0 if r < half else 180
            place(group, "town", roof, px, py, top + step * rise, rot)
            # An inner row starts higher than the eaves: fill the gap under it at both gable ends.
            if step > 0 and c in (0, cols - 1):
                if along_x:
                    end_rot = 180 if c == 0 else 0
                else:
                    end_rot = 270 if c == 0 else 90
                place(group, "town", prefix, px, py, top, end_rot, 1.0, step * rise / CELL)
    if rng.random() < 0.7:
        place(group, "town", "chimney", x0 + (w - 0.7) * CELL, y0 + (d - 0.5) * CELL, top - 0.4)
    footprint = (x0, y0, x0 + w * CELL, y0 + d * CELL)
    # The door's outside point: 1.2 m out from the wall, in the middle of the door cell.
    if door_side in (NORTH, SOUTH):
        dx = x0 + (door_cell + 0.5) * CELL
        dy = footprint[3] + 1.2 if door_side == NORTH else footprint[1] - 1.2
    else:
        dy = y0 + (door_cell + 0.5) * CELL
        dx = footprint[2] + 1.2 if door_side == EAST else footprint[0] - 1.2
    return footprint, (dx, dy)


# --- the village ----------------------------------------------------------------------------------------------------

def piece_key(kit, name):
    """A catalog key for a kit piece: `tree_pineDefaultA` -> `kenney-tree-pine-default-a`."""
    import re

    words = re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", name).replace("_", "-").lower()
    return f"kenney-{words}"


def export_selected(objs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_extras=True, export_yup=True,
                              export_apply=True, export_lights=False, export_cameras=False, use_selection=True)


# Kit pieces the village doesn't use yet but the editor's library offers (exported to the catalog too): the bridges,
# walkable over water (spec 220l).
CATALOG_ONLY = [("nature", "bridge_wood"), ("nature", "bridge_stone")]


def write_layout_parts(out_dir):
    """The village as parts for a layout (spec 220d): every kit piece used, once, as its own .glb; the ground, paths
    and river as one `land` .glb (their `nav:` names kept); and parts.json with every placement and marker. The
    TypeScript side (tools/maps/village-to-layout.ts) turns these into catalog models and a layout file."""
    import json

    os.makedirs(out_dir, exist_ok=True)
    temp = collection("layout-export")
    for kit, name in CATALOG_ONLY:
        piece(kit, name)
    pieces = {}
    for (kit, name), template in [(tuple(k.split("/")), t) for k, t in LIBRARY.items()]:
        key = piece_key(kit, name)
        o = template.copy()
        o.name = key
        temp.objects.link(o)
        path = os.path.join(out_dir, f"{key}.glb")
        export_selected([o], path)
        temp.objects.unlink(o)
        pieces[key] = {"kit": kit, "name": name, "file": path}
    land = [o for o in COLLECTIONS["nav"].objects if o.type == "MESH" and o.name.startswith("nav:")]
    land += [bpy.data.objects["river-water"], bpy.data.objects["river-far-bank"]]
    land_path = os.path.join(out_dir, "village-v1-land.glb")
    export_selected(land, land_path)
    parts = {
        "pieces": pieces,
        "land": land_path,
        "placements": [
            {"group": g, "key": piece_key(k, n), "x": x, "y": y, "z": z, "rot": r, "scale": sc, "height": h}
            for g, k, n, x, y, z, r, sc, h in PLACEMENTS
        ],
        "boxes": [{"name": n, "x0": a, "y0": b, "x1": c, "y1": d, "height": h} for n, a, b, c, d, h in BOXES],
        "empties": [{"name": n, "x": x, "y": y, "facing": f} for n, x, y, f in EMPTIES],
        # The land as shapes, for a layout's own ground, paths and water (spec 220l): it spans x -48..48 and
        # y -48..36; the plaza is a disc; the river a strip at -0.25; beyond it the darker far bank.
        "paths": [{"from": a, "to": b, "points": [list(p) for p in pts], "width": w} for a, b, pts, w in PATHS],
        "landShapes": {"x0": -48, "y0": -48, "x1": 48, "y1": 36, "plaza": 9,
                 "river": {"y0": -33, "y1": -25, "level": -0.25}, "farBank": -33},
    }
    with open(os.path.join(out_dir, "parts.json"), "w") as f:
        json.dump(parts, f, indent=1)
    print(f"village parts: {len(pieces)} pieces, {len(PLACEMENTS)} placements -> {out_dir}")


LAYOUT_DIR = None


def main():
    global LAYOUT_DIR
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if "--layout-dir" in args:
        LAYOUT_DIR = args[args.index("--layout-dir") + 1]
    out_glb = args[0] if args and not args[0].startswith("--") else os.path.join(ROOT, "village.raw.glb")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in ("scenery", "zones", "points", "nav"):
        COLLECTIONS[name] = collection(name)

    grass = flat_material("meadow-grass", "#4e9a3c")
    dirt = flat_material("meadow-dirt-path", "#d39a62")
    plaza = flat_material("meadow-plaza", "#ecc489")
    water = flat_material("meadow-water", "#2f8f9a")
    far_bank = flat_material("meadow-grass-dark", "#2e6b3a")

    blocks = []  # (name, x0, y0, x1, y1)

    def block(name, x0, y0, x1, y1, margin=0.3):
        blocks.append((name, x0 - margin, y0 - margin, x1 + margin, y1 + margin))

    # Ground (walkable), the river and the far bank. The village is about 80 x 60 m around the square.
    mesh_object("nav:ground", "nav", lambda bm: quad(bm, [(-48, -25, 0), (48, -25, 0), (48, 36, 0), (-48, 36, 0)]), grass)
    mesh_object("river-water", "scenery", lambda bm: quad(bm, [(-48, -33, -0.25), (48, -33, -0.25), (48, -25, -0.25), (-48, -25, -0.25)]), water)
    mesh_object("river-far-bank", "scenery", lambda bm: quad(bm, [(-48, -48, 0), (48, -48, 0), (48, -33, 0), (-48, -33, 0)]), far_bank)
    block("river", -48, -33, 48, -25, margin=0.0)

    # Square: a round plaza at the origin.
    def disc(bm, r=9.0, n=40, z=0.04):
        centre = bm.verts.new((0, 0, z))
        ring = [bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        for k in range(n):
            bm.faces.new([centre, ring[k], ring[(k + 1) % n]])

    mesh_object("nav:square-plaza", "nav", disc, plaza)

    # Buildings. Doors face the paths that lead to them.
    chapel, chapel_door = building("chapel", 0, 17.5, 4, 5, 2, SOUTH, high_roof=True)
    mara, mara_door = building("cottage-mara", -14, 21, 3, 2, 1, SOUTH, wood=True)
    tavern, tavern_door = building("tavern", 19.5, 2, 5, 4, 2, WEST)
    elda, elda_door = building("cottage-elda", 29, 11, 2, 2, 1, WEST, wood=True)
    tom, tom_door = building("cottage-tom", -27, -19, 3, 2, 1, EAST, wood=True)
    for name, fp in (("chapel", chapel), ("cottage-mara", mara), ("tavern", tavern), ("cottage-elda", elda), ("cottage-tom", tom)):
        block(name, *fp)

    # The well: a round stone basin with two posts and a little roof.
    wx, wy = -14, -12
    place("well", "town", "fountain-round", wx, wy, 0, 0, 0.55)
    for sx in (-1.0, 1.0):
        place("well", "town", "pillar-wood", wx + sx, wy, 0.2, 0, 1.0)
    place("well", "town", "roof-point", wx, wy, 2.6, 0, 0.9)
    place("well", "survival", "bucket", wx + 1.2, wy - 0.8)
    block("well", wx - 1.5, wy - 1.5, wx + 1.5, wy + 1.5)

    # Farm: a windmill, crop rows behind a fence, a cart and tools.
    place("farm", "town", "windmill", 27, -9, 0, 0, 1.0)
    block("windmill", 25.5, -12, 28.5, -6)
    for r in range(4):
        for c in range(5):
            x, y = 15 + c * 2.0, -18 + r * 2.2
            place("farm", "nature", "crops_dirtRow", x, y, 0.02, 0, 0.8)
            place("farm", "nature", "crops_wheatStageB" if (r + c) % 3 else "crops_cornStageC", x, y, 0.02, rng.uniform(0, 360), 0.9)
    for c in range(6):
        place("farm", "nature", "fence_simple", 14 + c * CELL, -19.6, 0, 0)
    place("farm", "town", "cart", 30, -15, 0, 30)
    block("cart", 29, -16.5, 31, -13.5)
    place("farm", "survival", "workbench", 22, -8, 0, 180)
    place("farm", "nature", "log_stack", 31, -11, 0, 90)

    # Square props: market stalls, lanterns, barrels and a signpost, grouped at the edges.
    place("square", "town", "stall-red", -6.5, 4.5, 0, 0)
    place("square", "town", "stall-green", 6.5, 4.5, 0, 0)
    block("stall-west", -7.8, 3.2, -5.2, 5.8)
    block("stall-east", 5.2, 3.2, 7.8, 5.8)
    for x, y in ((-8.5, -2), (8.5, -2), (-3, 8), (3, 8)):
        place("square", "town", "lantern", x, y)
    for x, y in ((-7.6, 6.2), (-5.4, 6.4), (7.4, 6.3)):
        place("square", "survival", "barrel", x, y, 0, rng.uniform(0, 360))
    place("square", "survival", "signpost", 1.5, -7.5, 0, 0)

    # Tavern: barrels and crates by the door, a banner.
    for x, y in ((11.3, -2.5), (12.0, -2.7), (11.2, 5.4)):
        place("tavern", "survival", "barrel", x, y, 0, rng.uniform(0, 360))
    place("tavern", "survival", "box-large", 12.0, 6.2, 0, 90)
    place("tavern", "town", "banner-red", tavern[0] - 0.1, 4.6, 2.6, 180)

    # Cottages: a flower bed either side of each door, along the wall.
    for (dx, dy), side in ((mara_door, SOUTH), (elda_door, WEST), (tom_door, EAST)):
        along = (1, 0) if side in (NORTH, SOUTH) else (0, 1)
        back = {SOUTH: (0, 0.6), NORTH: (0, -0.6), WEST: (0.6, 0), EAST: (-0.6, 0)}[side]
        for s_ in (-3.4, -2.8, -2.2, 2.2, 2.8, 3.4):
            x = dx + along[0] * s_ + back[0] + rng.uniform(-0.15, 0.15)
            y = dy + along[1] * s_ + back[1] + rng.uniform(-0.15, 0.15)
            place("gardens", "nature", rng.choice(["flower_redA", "flower_yellowA", "flower_purpleA"]), x, y, 0, rng.uniform(0, 360))
    # Tom's fishing nets: poles and planks on the riverbank.
    place("cottage-tom", "town", "poles", -23.8, -22.4, 0, 0)
    place("cottage-tom", "survival", "campfire-fishing-stand", -19.5, -23.2, 0, 0)

    # Chapel: an obelisk and lanterns by the door.
    place("chapel", "town", "lantern", chapel_door[0] - 2.4, chapel_door[1] + 0.4)
    place("chapel", "town", "lantern", chapel_door[0] + 2.4, chapel_door[1] + 0.4)
    place("chapel", "nature", "statue_obelisk", -6.5, 13, 0, 0)

    # Riverbank: rocks, a fallen log and reeds.
    for x, y in ((-13, -24.2), (-2, -24.5), (2.5, -24.0)):
        place("river", "nature", rng.choice(["rock_largeA", "rock_largeB", "rock_smallA"]), x, y, 0, rng.uniform(0, 360))
    place("river", "nature", "log_large", -9, -20.5, 0, 75)
    for k in range(10):
        place("river", "nature", "grass_large", -14 + k * 2.1 + rng.uniform(-0.4, 0.4), -24.6 + rng.uniform(-0.3, 0.3), 0, rng.uniform(0, 360))

    # Paths: dirt strips along the content's location edges (src/content/locations.ts starterLocationEdges), each
    # from the place's centre or door. A path exists only where the sim has an edge.
    ends = {
        "square": (0, 0),
        "tavern": tavern_door,
        "chapel": chapel_door,
        "farm": (17, -9),
        "well": (wx, wy),
        "river": (-6, -22),
        "cottage-tom": tom_door,
        "forest-edge": (33, -22),
        "cottage-mara": mara_door,
        "cottage-elda": elda_door,
    }
    via = {("tavern", "cottage-elda"): [(12.0, 8.5)]}
    edges = [
        ("square", "tavern"), ("square", "well"), ("square", "chapel"), ("square", "farm"), ("well", "river"),
        ("well", "cottage-tom"), ("river", "cottage-tom"), ("river", "forest-edge"), ("farm", "forest-edge"),
        ("chapel", "cottage-mara"), ("tavern", "cottage-elda"),
    ]
    path_lines = []
    for a, b in edges:
        pts = [ends[a], *via.get((a, b), []), ends[b]]
        path_lines.append(pts)
        PATHS.append((a, b, pts, 2.2))

        def strip(bm, pts=pts, width=2.2, z=0.03):
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                dx, dy = bx - ax, by - ay
                n = math.hypot(dx, dy)
                ox, oy = -dy / n * width / 2, dx / n * width / 2
                quad(bm, [(ax + ox, ay + oy, z), (ax - ox, ay - oy, z), (bx - ox, by - oy, z), (bx + ox, by + oy, z)])
            for px, py in pts:  # round joins
                c = bm.verts.new((px, py, z + 0.001))
                ring = [bm.verts.new((px + width / 2 * math.cos(t), py + width / 2 * math.sin(t), z + 0.001)) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)]
                for k in range(16):
                    bm.faces.new([c, ring[k], ring[(k + 1) % 16]])

        mesh_object(f"nav:path-{a}-{b}", "nav", strip, dirt)

    # Zones (spec 217): one per location, no overlaps. An indoor location's zone is its footprint plus the doorstep.
    def indoor_zone(fp, door, side, step=2.8):
        x0, y0, x1, y1 = fp
        if side == SOUTH:
            return x0, y0 - step, x1, y1
        if side == NORTH:
            return x0, y0, x1, y1 + step
        if side == WEST:
            return x0 - step, y0, x1, y1
        return x0, y0, x1 + step, y1

    zones = {
        "square": (-10, -8, 10, 8),
        "chapel": indoor_zone(chapel, chapel_door, SOUTH),
        "cottage-mara": indoor_zone(mara, mara_door, SOUTH),
        "tavern": indoor_zone(tavern, tavern_door, WEST),
        "cottage-elda": indoor_zone(elda, elda_door, WEST),
        "cottage-tom": indoor_zone(tom, tom_door, EAST),
        "well": (-20, -17, -8, -8.5),
        "river": (-14, -25, 4, -19),
        "farm": (12, -19, 32, -6),
        "forest-edge": (27, -25, 44, -19.5),
    }
    for name, (x0, y0, x1, y1) in zones.items():
        box(f"zone:{name}", "zones", x0, y0, x1, y1)

    # Points: the player's start, anchors, doors, the reliquary and slots.
    empty("spawn:player-start", 0, -6, facing=NORTH)
    anchors = {
        "square": [(-4, -3), (4, -3), (-4, 2), (4, 2), (0, -5), (0, 5)],
        "well": [(-16.5, -12), (-11.5, -12), (-14, -14.5), (-14, -9.6)],
        "river": [(-11, -23), (-7, -23), (-3, -23), (1, -23)],
        "farm": [(14, -7.5), (18, -7.5), (24, -16), (29, -18)],
        "forest-edge": [(30, -22), (34, -21.5), (38, -22), (41, -21)],
    }
    facing_out = {"square": None, "well": None, "river": SOUTH, "farm": None, "forest-edge": None}
    for loc, pts in anchors.items():
        for n, (x, y) in enumerate(pts, 1):
            empty(f"anchor:{loc}:{n}", x, y, facing_out[loc])
    doors = {
        "chapel": (chapel_door, SOUTH),
        "cottage-mara": (mara_door, SOUTH),
        "tavern": (tavern_door, WEST),
        "cottage-elda": (elda_door, WEST),
        "cottage-tom": (tom_door, EAST),
    }
    footprints = {"chapel": chapel, "cottage-mara": mara, "tavern": tavern, "cottage-elda": elda, "cottage-tom": tom}
    for loc, ((dx, dy), side) in doors.items():
        empty(f"door:{loc}", dx, dy, side)
        # Two anchors on the doorstep, a fifth of the way in from each end of the door's wall (a door can sit in an
        # end cell, so "either side of the door" could fall outside the zone).
        x0, y0, x1, y1 = footprints[loc]
        for n, f in enumerate((0.2, 0.8), 1):
            if side in (NORTH, SOUTH):
                empty(f"anchor:{loc}:{n}", x0 + (x1 - x0) * f, dy - (0.4 if side == SOUTH else -0.4), side)
            else:
                empty(f"anchor:{loc}:{n}", dx + (0.4 if side == WEST else -0.4), y0 + (y1 - y0) * f, side)
    empty("point:reliquary", chapel[0] + CELL * 1.5, chapel[3] - 1.5)
    slots = {
        "square": [(-7, -5.5), (7, -5.5)],
        "chapel": [(chapel[0] + 2, chapel[3] - 2.5), (chapel[2] - 2, chapel[3] - 2.5)],
        "tavern": [(tavern[0] + 2.5, tavern[1] + 2), (tavern[0] + 2.5, tavern[3] - 2), (tavern[2] - 2.5, tavern[1] + 2), (tavern[2] - 2.5, tavern[3] - 2)],
        "cottage-tom": [(tom[0] + 2.5, (tom[1] + tom[3]) / 2)],
        "well": [(-17.5, -15.5), (-10.5, -15.5), (-10.5, -10)],
        "river": [(-13, -20.5), (-1, -20.5), (3, -21)],
        "farm": [(16, -6.8), (20.5, -6.8), (29.5, -17.5), (13, -18)],
        "forest-edge": [(32, -24), (40, -24)],
    }
    for loc, pts in slots.items():
        for n, (x, y) in enumerate(pts, 1):
            empty(f"slot:{loc}:{n}", x, y)

    # Blockers (nav collection): buildings, the well, stalls, the cart, the windmill and the river.
    for name, x0, y0, x1, y1 in blocks:
        box(f"block:{name}", "nav", x0, y0, x1, y1)

    # Trees: a forest past the forest edge and along the far bank, and a ring around the village. Placed from the
    # seeded generator, never on a path, a zone, a building or each other.
    def near_path(x, y, clear):
        for pts in path_lines:
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                dx, dy = bx - ax, by - ay
                t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
                if math.hypot(ax + t * dx - x, ay + t * dy - y) < clear:
                    return True
        return False

    def in_box(x, y, b, pad):
        return b[0] - pad <= x <= b[2] + pad and b[1] - pad <= y <= b[3] + pad

    trees = []

    def try_tree(x, y, kinds, scale):
        if near_path(x, y, 2.8):
            return
        if any(in_box(x, y, z, 1.5) for z in zones.values()):
            return
        if any(in_box(x, y, (b[1], b[2], b[3], b[4]), 1.0) for b in blocks if b[0] != "river"):
            return
        if -25.8 < y < -24.2 or -33.5 < y < -25:
            return
        if any(math.hypot(x - tx, y - ty) < 2.4 for tx, ty in trees):
            return
        trees.append((x, y))
        place("trees", "nature", rng.choice(kinds), x, y, 0, rng.uniform(0, 360), scale * rng.uniform(0.85, 1.25))

    pines = ["tree_pineDefaultA", "tree_pineDefaultB", "tree_pineRoundA", "tree_pineRoundC", "tree_pineGroundA"]
    leafy = ["tree_oak", "tree_default", "tree_detailed", "tree_fat"]
    for _ in range(260):  # the forest: south-east of the farm, east of the forest edge
        try_tree(rng.uniform(32, 48), rng.uniform(-24, 0), pines, 1.6)
    for _ in range(220):  # the far bank of the river
        try_tree(rng.uniform(-48, 48), rng.uniform(-47, -34), pines + leafy, 1.4)
    for _ in range(320):  # a loose ring of trees around the village
        x, y = rng.uniform(-48, 48), rng.uniform(-24, 36)
        if abs(x) > 36 or y > 27:
            try_tree(x, y, leafy + pines[:2], 1.5)
    for _ in range(40):  # a few trees inside the village for shade
        try_tree(rng.uniform(-30, 30), rng.uniform(-18, 25), leafy, 1.3)
    # Bushes and flowers in clumps near the anchors' places, not spread evenly.
    for cx, cy in ((-9, 9), (9, -9.5), (-20, 6), (6, 12), (-24, -10), (22, 14)):
        for _ in range(7):
            x, y = cx + rng.gauss(0, 1.4), cy + rng.gauss(0, 1.4)
            if not near_path(x, y, 1.6) and not any(in_box(x, y, (b[1], b[2], b[3], b[4]), 0.3) for b in blocks):
                place("flowers", "nature", rng.choice(["flower_redA", "flower_yellowB", "flower_purpleC", "plant_bush", "plant_bushSmall"]), x, y, 0, rng.uniform(0, 360), 1.0)

    if LAYOUT_DIR:
        write_layout_parts(LAYOUT_DIR)
        return

    # Join each scenery group into one object: fewer nodes and draw calls. Scenery names are never read.
    for group, objs in GROUPS.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.data = o.data.copy()
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = f"scenery-{group}"
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Hide what the game hides, in Blender's viewport too (it still exports).
    for coll in ("zones",):
        for o in COLLECTIONS[coll].objects:
            o.display_type = "WIRE"
    for o in COLLECTIONS["nav"].objects:
        if o.name.startswith("block:"):
            o.display_type = "WIRE"

    for t in LIBRARY.values():
        bpy.data.objects.remove(t)
    bpy.ops.outliner.orphans_purge(do_recursive=True)

    os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0  # no village.blend1 backup beside it
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)

    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        export_extras=True,  # Include > Custom Properties: anchors' and doors' `facing`
        export_yup=True,
        export_apply=True,
        export_lights=False,
        export_cameras=False,
    )
    print(f"village: {len(trees)} trees, {len(blocks)} blockers, {len(zones)} zones -> {out_glb}")


if __name__ == "__main__":
    main()
