# Kithmoor art kit: shared building blocks for every asset script.
#
# Started from reference/build_detail_test.py (textures, materials, Builder, chamfered boxes, beams, cylinders,
# blobs, stone courses, windows, timber framing, tiled roofs) and grown with: top-chamfered slabs, swept tubes,
# extruded prisms, stone walls with openings and bonded corners, plank walls, slate / shingle / clay / thatch / turf
# roofs, doors, chimneys, small props, a tree, and the Asset class that builds, exports and renders previews.
#
# Blender: X east, Y north, Z up, metres. The front of every asset faces south (-Y). Pieces are added to one Builder
# per material and become one mesh each, named <asset>-<material>.

import math
import os
import random
import struct
import sys
import zlib

import bpy  # noqa: F401  (first: bmesh needs it when running as the bpy module)
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))

rng = random.Random(7)
nrng = np.random.default_rng(7)


def reseed(n):
    global nrng
    rng.seed(n)
    nrng = np.random.default_rng(n)


# --- colour ---------------------------------------------------------------------------------------------------------


def srgb(h):
    if not isinstance(h, str):
        return np.asarray(h, float)
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])


def to_linear(c):
    c = np.asarray(c, dtype=float)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def vary(h, amount=0.06, hue=0.0):
    """A colour (sRGB hex or array) with random brightness and slight per-channel variation."""
    base = srgb(h) if isinstance(h, str) else np.asarray(h, float)
    c = base * (1 + rng.uniform(-amount, amount))
    c = c + np.array([rng.uniform(-hue, hue) for _ in range(3)])
    return np.clip(c, 0, 1)


def mix(a, b, t):
    a = srgb(a) if isinstance(a, str) else np.asarray(a)
    b = srgb(b) if isinstance(b, str) else np.asarray(b)
    return a * (1 - t) + b * t


def pick(ramp, amount=0.07, hue=0.012):
    return vary(rng.choice(ramp), amount, hue)


# The "Meadow" palette (STYLE.md).
GRASS = ["#24503a", "#2e6b3a", "#4e9a3c", "#7fc24a", "#c4e36a"]
DIRT = ["#7a4e3a", "#9c6a45", "#d39a62", "#ecc489"]
WOOD = ["#3e2a2a", "#5a3a26", "#8a5a34", "#b98552"]
TIMBER = "#4a3226"
STONE_WARM = ["#7f7b72", "#8f8a80", "#a8a294", "#b8b2a4", "#c2bcae"]
SLATE = ["#3b4a63", "#5d6f86", "#93a3b5", "#d2dbe2"]
TILE = ["#9a4630", "#a24a33", "#b5543a", "#c4633f", "#cf7246"]
PLASTER = "#f1e4c8"
TEAL, CORNFLOWER, POPPY, BUTTER = "#3f7f8a", "#4f83f0", "#ef4a3c", "#ffd53d"
WATER = ["#1f5a73", "#2f8f9a", "#49b8b5", "#dff6ee"]
FOLIAGE = ["#1c3a35", "#2a5a3a", "#3f7f3a", "#4e9a3c", "#8cc34a"]
MOSS = "#6b7f3a"
FLOWERS = {"poppy": "#ef4a3c", "cornflower": "#4f83f0", "daisy": "#fbf6ea", "buttercup": "#ffd53d",
           "lavender": "#b38cf0"}
IRON = ["#2b2b30", "#3a3a40"]
GLASS, GLOW = "#24384f", "#ffb35c"
STRAW = ["#a8834a", "#c29a55", "#d3ad62", "#e2c27a"]
# Painted colours are the palette paints, muted (mixed a little toward warm grey).
def muted(h, t=0.25):
    return mix(srgb(h), srgb("#9a8f80"), t)


# --- textures (our own, generated) ---------------------------------------------------------------------------------


def write_png(path, rgb):
    """rgb: (H, W, 3) uint8, row 0 at the bottom (Blender's order); written top row first."""
    h, w, _ = rgb.shape
    rows = rgb[::-1]
    raw = b"".join(b"\x00" + rows[y].tobytes() for y in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
    data += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(data)


def periodic_noise(n, beta, seed, stretch=(1.0, 1.0)):
    """Tileable 1/f^beta noise, mean 0 and deviation 1. stretch scales the frequencies on an axis (x, y); the
    smaller one gives streaks that run along U (image rows), as in the wood texture."""
    r = np.random.default_rng(seed)
    spec = np.fft.fft2(r.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * stretch[1]
    fx = np.fft.fftfreq(n)[None, :] * stretch[0]
    f = np.sqrt(fx**2 + fy**2)
    f[0, 0] = 1
    spec = spec / f**beta
    spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec))
    return (out - out.mean()) / out.std()


def normal_map(height, strength):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5 * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5 * strength
    n = np.stack([-dx, -dy, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)


def tint_tex(value, warm=0.0):
    """Greyscale detail (around 1 = no change) to RGB, slightly warm or cool."""
    v = np.clip(value, 0, 1)
    rgb = np.stack([v * (1 + warm), v, v * (1 - warm)], -1)
    return (np.clip(rgb, 0, 1) * 255).astype(np.uint8)


def texture_data(n=512):
    tex = {}
    # Wood: long grain along U, rings from banded noise, fine fibres.
    g = periodic_noise(n, 1.6, 1, stretch=(0.08, 1.0))
    fibres = periodic_noise(n, 0.9, 2, stretch=(0.04, 1.0))
    knots = periodic_noise(n, 2.2, 3)
    bands = 0.5 + 0.5 * np.sin(g * 5.0 + knots * 0.8)
    wood_h = bands * 0.6 + fibres * 0.25
    tex["wood"] = (tint_tex(0.78 + 0.13 * bands + 0.05 * fibres - 0.04 * np.clip(knots, 0, None), 0.03),
                   normal_map(wood_h, 2.2))
    # Plaster: soft mottling, trowel marks and speckles.
    r = np.random.default_rng(40)
    low = periodic_noise(n, 2.0, 4)
    mid = periodic_noise(n, 1.2, 5)
    speck = (r.random((n, n)) > 0.985) * -0.08
    tex["plaster"] = (tint_tex(0.93 + 0.035 * low + 0.02 * mid + speck, 0.01), normal_map(mid * 0.6 + low * 0.3, 1.2))
    # Stone: grainy, a few pits.
    s1 = periodic_noise(n, 1.4, 6)
    s2 = periodic_noise(n, 0.6, 7)
    tex["stone"] = (tint_tex(0.86 + 0.06 * s1 + 0.04 * s2, -0.01), normal_map(s1 * 0.8 + s2 * 0.5, 2.0))
    # Roof (clay tiles, slates, shingles): neutral, slightly streaky down the slope.
    r1 = periodic_noise(n, 1.5, 8, stretch=(1.0, 0.3))
    r2 = periodic_noise(n, 0.7, 9)
    tex["roof"] = (tint_tex(0.86 + 0.07 * r1 + 0.04 * r2, 0.01), normal_map(r1 * 0.5 + r2 * 0.6, 1.6))
    # Thatch: long straw streaks along V, with dark gaps between stems.
    t1 = periodic_noise(n, 1.1, 20, stretch=(1.0, 0.06)).T  # transposed: straws run along V
    t2 = periodic_noise(n, 0.35, 21, stretch=(1.0, 0.04)).T
    stems = 0.5 + 0.5 * np.tanh(t2 * 1.8)
    tex["thatch"] = (tint_tex(0.7 + 0.1 * t1 + 0.2 * stems, 0.02), normal_map(t1 * 0.5 + stems * 2.0, 2.8))
    # Bark: deep vertical furrows along U (the cylinder axis).
    b1 = periodic_noise(n, 1.3, 22, stretch=(0.12, 1.0))
    b2 = periodic_noise(n, 0.8, 23)
    furrow = np.abs(b1)
    tex["bark"] = (tint_tex(0.95 - 0.22 * np.clip(furrow - 0.4, 0, 2) + 0.04 * b2, 0.03),
                   normal_map(-furrow * 1.2 + b2 * 0.3, 3.0))
    # Ground: clumpy mottling and small stones and blades.
    t1 = periodic_noise(n, 1.8, 10)
    t2 = periodic_noise(n, 0.8, 11)
    tex["ground"] = (tint_tex(0.86 + 0.07 * t1 + 0.06 * t2, 0.02), normal_map(t1 * 0.7 + t2 * 0.8, 2.5))
    # Water: only a normal map of small ripples.
    w1 = periodic_noise(n, 1.7, 12, stretch=(1.0, 0.6))
    w2 = periodic_noise(n, 1.2, 13)
    tex["water"] = (tint_tex(np.ones((n, n))), normal_map(w1 * 0.8 + w2 * 0.4, 3.0))
    # Leaves: clustered dabs.
    l1 = periodic_noise(n, 1.0, 14)
    l2 = periodic_noise(n, 1.9, 15)
    tex["leaf"] = (tint_tex(0.84 + 0.08 * l1 + 0.06 * l2, 0.0), normal_map(l1 * 1.2 + l2 * 0.5, 2.5))
    # Cloth: a coarse weave with slubs.
    yy, xx = np.mgrid[0:n, 0:n]
    weave = 0.5 + 0.25 * np.sin(xx * 2 * np.pi / 4) * np.sign(np.sin(yy * 2 * np.pi / 8)) \
        + 0.25 * np.sin(yy * 2 * np.pi / 4) * np.sign(np.sin(xx * 2 * np.pi / 8 + 1))
    slub = periodic_noise(n, 1.4, 24, stretch=(0.2, 1.0))
    tex["cloth"] = (tint_tex(0.88 + 0.06 * weave + 0.03 * slub, 0.0), normal_map(weave * 0.8 + slub * 0.2, 1.5))
    return tex


IMAGES = {}


def make_textures(tex_dir, n=512):
    os.makedirs(tex_dir, exist_ok=True)
    data = texture_data(n)
    for name, (albedo, normal) in data.items():
        for kind, arr, space in (("albedo", albedo, "sRGB"), ("normal", normal, "Non-Color")):
            path = os.path.join(tex_dir, f"{name}-{kind}.png")
            write_png(path, arr)
            img = bpy.data.images.load(path)
            img.name = f"{name}-{kind}"
            img.colorspace_settings.name = space
            img.pack()
            IMAGES[(name, kind)] = img
    return IMAGES


# --- materials ------------------------------------------------------------------------------------------------------


def material(name, tex=None, roughness=0.9, metallic=0.0, emission=None, alpha=None, double=False,
             normal_strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    col = nt.nodes.new("ShaderNodeVertexColor")
    col.layer_name = "Col"
    if tex:
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = IMAGES[(tex, "albedo")]
        mul = nt.nodes.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs["Factor"].default_value = 1.0
        nt.links.new(img.outputs["Color"], mul.inputs[6])
        nt.links.new(col.outputs["Color"], mul.inputs[7])
        nt.links.new(mul.outputs[2], bsdf.inputs["Base Color"])
        nimg = nt.nodes.new("ShaderNodeTexImage")
        nimg.image = IMAGES[(tex, "normal")]
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(nimg.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    else:
        nt.links.new(col.outputs["Color"], bsdf.inputs["Base Color"])
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*to_linear(srgb(emission[0])), 1)
        bsdf.inputs["Emission Strength"].default_value = emission[1]
    if alpha is not None:
        bsdf.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    m.use_backface_culling = not double
    return m


# Shared material names (STYLE.md), with their texture and surface settings.
MATERIALS = {
    "wood": dict(tex="wood", roughness=0.82),
    "paint": dict(tex="wood", roughness=0.7, normal_strength=0.5),
    "plaster": dict(tex="plaster", roughness=0.95),
    "stone": dict(tex="stone", roughness=0.88),
    "roof": dict(tex="roof", roughness=0.8),
    "thatch": dict(tex="thatch", roughness=0.95, normal_strength=1.2),
    "leaf": dict(tex="leaf", roughness=0.9),
    "bark": dict(tex="bark", roughness=0.92),
    "grass": dict(tex=None, roughness=0.85, double=True),
    "flower": dict(tex=None, roughness=0.7),
    "foliage": dict(tex=None, roughness=0.85),
    "glass": dict(tex=None, roughness=0.15),
    "glow": dict(tex=None, roughness=0.2, emission=("#ffb35c", 1.6)),
    "lamp": dict(tex=None, roughness=0.3, emission=("#ffc56a", 2.5)),
    "metal": dict(tex=None, roughness=0.45, metallic=0.7),
    "cloth": dict(tex="cloth", roughness=0.95, double=True),
    "water": dict(tex="water", roughness=0.06, alpha=0.78, normal_strength=0.6),
    "ground": dict(tex="ground", roughness=0.95, normal_strength=0.8),
}


# --- builders -------------------------------------------------------------------------------------------------------


class Builder:
    """Collects pieces for one material: positions, faces, and per-corner uvs, colours and normals."""

    def __init__(self, name, mat):
        self.name, self.mat = name, mat
        self.verts, self.faces, self.uvs, self.cols, self.nors = [], [], [], [], []

    def add(self, pts, faces, uvs, cols, nors):
        base = len(self.verts)
        self.verts.extend(map(tuple, pts))
        for f in faces:
            self.faces.append(tuple(base + i for i in f))
        self.uvs.extend(uvs)
        self.cols.extend(cols)
        self.nors.extend(nors)

    def triangles(self):
        return sum(len(f) - 2 for f in self.faces)

    def build(self, coll):
        if not self.faces:
            return None
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        uv = mesh.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", np.asarray(self.uvs, dtype=np.float32).ravel())
        attr = mesh.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        cols = np.asarray(self.cols, dtype=np.float32)
        lin = np.concatenate([to_linear(np.clip(cols[:, :3], 0, 1)), np.ones((len(cols), 1))], 1).astype(np.float32)
        attr.data.foreach_set("color", lin.ravel())
        mesh.color_attributes.active_color = attr
        mesh.shade_smooth()
        mesh.normals_split_custom_set([tuple(n) for n in self.nors])
        mesh.materials.append(self.mat)
        obj = bpy.data.objects.new(self.name, mesh)
        coll.objects.link(obj)
        return obj


def face_normal(p):
    n = np.zeros(3)
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]
        n += np.array([(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])])
    l = np.linalg.norm(n)
    return n / l if l > 0 else np.array([0, 0, 1.0])


def transform(rot=(0, 0, 0), loc=(0, 0, 0)):
    m = Euler(rot, "XYZ").to_matrix()
    return np.array(m), np.asarray(loc, dtype=float)


def frame_from(x, up=(0, 0, 1)):
    """Rotation matrix whose local X is along x and local Z as close to up as possible."""
    x = np.asarray(x, float)
    x = x / np.linalg.norm(x)
    upv = np.asarray(up, float)
    if abs(np.dot(upv / np.linalg.norm(upv), x)) > 0.95:
        upv = np.array([0, 1.0, 0]) if abs(x[1]) < 0.9 else np.array([1.0, 0, 0])
    y = np.cross(upv, x)
    y /= np.linalg.norm(y)
    z = np.cross(x, y)
    return np.stack([x, y, z], 1)


def emit(b, local, faces, colour, R, t, uv_scale=0.5, uv_off=None, colour_fn=None, flat=True, nors_local=None,
         uv_mode="box"):
    """Adds a piece given in local coordinates. Box-projected uvs from local coords (local X = grain/length).
    colour: sRGB (3,) for the piece; colour_fn(world_pts, base) -> per-vertex colours (optional)."""
    world = local @ R.T + t
    if uv_off is None:
        uv_off = (rng.random() * 4, rng.random() * 4)
    vcols = colour_fn(world, colour) if colour_fn else np.tile(colour, (len(world), 1))
    uvs, cols, nors = [], [], []
    for f in faces:
        pl = local[list(f)]
        n_local = face_normal(pl)
        n_world = R @ n_local
        a = np.argmax(np.abs(n_local))
        for k, i in enumerate(f):
            p = local[i]
            if uv_mode == "box":
                u, v = (p[1], p[2]) if a == 0 else (p[0], p[2]) if a == 1 else (p[0], p[1])
            else:
                u, v = uv_mode(p, n_local)
            uvs.append((u * uv_scale + uv_off[0], v * uv_scale + uv_off[1]))
            cols.append(vcols[i])
            if flat or nors_local is None:
                nors.append(n_world)
            else:
                nors.append(R @ nors_local[i])
    b.add(world, faces, uvs, cols, nors)


def add_world(b, pts, faces, vcols, vnors=None, vuvs=None, uv_scale=0.5):
    """Adds a mesh already in world space. vnors None: flat faces. vuvs None: box projection."""
    pts = np.asarray(pts, float)
    uvs, cols, nors = [], [], []
    for f in faces:
        n = face_normal(pts[list(f)])
        a = np.argmax(np.abs(n))
        for i in f:
            p = pts[i]
            if vuvs is not None:
                uvs.append(tuple(vuvs[i]))
            else:
                u, v = (p[1], p[2]) if a == 0 else (p[0], p[2]) if a == 1 else (p[0], p[1])
                uvs.append((u * uv_scale, v * uv_scale))
            cols.append(vcols[i])
            nors.append(n if vnors is None else vnors[i])
    b.add(pts, faces, uvs, cols, nors)


def _hull_faces(pts):
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in pts]
    bmesh.ops.convex_hull(bm, input=vs)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.001, verts=bm.verts, edges=bm.edges)
    lookup = {tuple(round(c, 4) for c in p): i for i, p in enumerate(pts)}
    faces = []
    arr = np.array(pts)
    for f in bm.faces:
        idx = tuple(lookup[tuple(round(c, 4) for c in v.co)] for v in f.verts)
        # outward winding, so back faces cull correctly
        if np.dot(face_normal(arr[list(idx)]), arr[list(idx)].mean(0)) < 0:
            idx = idx[::-1]
        faces.append(idx)
    bm.free()
    return faces


# Chamfered box: 24 points (3 per corner), faces found once from a convex hull. 44 triangles.
def _chamfer_template():
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for a in range(3):
                    p = [sx * 1.0, sy * 1.0, sz * 1.0]
                    for k in range(3):
                        if k != a:
                            p[k] *= 0.75
                    pts.append(p)
    return _hull_faces(pts)


CHAMFER_FACES = _chamfer_template()


def chamfer_points(hx, hy, hz, r, jitter=0.0):
    r = min(r, 0.45 * min(hx, hy, hz))
    h = (hx, hy, hz)
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                s = (sx, sy, sz)
                for a in range(3):
                    pts.append([s[k] * (h[k] if k == a else h[k] - r) for k in range(3)])
    pts = np.array(pts)
    if jitter:
        # Jitter whole corners together so faces stay nearly planar.
        for c in range(8):
            pts[c * 3 : c * 3 + 3] += np.array([rng.uniform(-jitter, jitter) for _ in range(3)])
    return pts


def box(b, size, loc, rot=(0, 0, 0), colour=None, bevel=0.02, jitter=0.0, colour_fn=None, uv_scale=0.5, R=None):
    """A chamfered box of full size (x, y, z), centred at loc, rotated (radians, XYZ) or by matrix R."""
    if R is None:
        R, t = transform(rot, loc)
    else:
        t = np.asarray(loc, float)
    pts = chamfer_points(size[0] / 2, size[1] / 2, size[2] / 2, bevel, jitter)
    emit(b, pts, CHAMFER_FACES, colour, R, t, uv_scale=uv_scale, colour_fn=colour_fn)


# Slab: a box chamfered on its top edges only (12 points, 18 triangles): tiles, slates, shingles, planks seen
# from one side.
def _slab_template():
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            pts.append([sx, sy, -1.0])
            pts.append([sx, sy, 0.0])
            pts.append([sx * 0.5, sy * 0.5, 1.0])
    return _hull_faces(pts)


SLAB_FACES = _slab_template()


def slab(b, size, loc, rot=(0, 0, 0), colour=None, bevel=0.015, colour_fn=None, uv_scale=0.5, R=None, taper=0.0):
    """size (x, y, z); top edges chamfered by bevel. taper > 0 narrows the +Y end (shingle butts, slates)."""
    if R is None:
        R, t = transform(rot, loc)
    else:
        t = np.asarray(loc, float)
    hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    r = min(bevel, 0.45 * min(hx, hy), 0.9 * hz)
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            k = 1 - taper * (sy > 0)
            pts.append([sx * hx * k, sy * hy, -hz])
            pts.append([sx * hx * k, sy * hy, hz - r])
            pts.append([sx * (hx * k - r), sy * (hy - r), hz])
    emit(b, np.array(pts), SLAB_FACES, colour, R, t, uv_scale=uv_scale, colour_fn=colour_fn)


def beam(b, p0, p1, w, h, colour, bevel=0.025, up=(0, 0, 1), uv_scale=0.5, colour_fn=None, cheap=False):
    """A timber from p0 to p1 (centre line), w wide and h tall across it; local X along it.
    cheap: only the 'up' face is chamfered (18 instead of 44 triangles), for timbers set against a wall."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    L = np.linalg.norm(p1 - p0)
    R = frame_from(p1 - p0, up)
    if cheap:
        slab(b, (L, w, h), (p0 + p1) / 2, R=R, colour=colour, bevel=bevel, uv_scale=uv_scale, colour_fn=colour_fn)
        return
    pts = chamfer_points(L / 2, w / 2, h / 2, bevel)
    emit(b, pts, CHAMFER_FACES, colour, R, (p0 + p1) / 2, uv_scale=uv_scale, colour_fn=colour_fn)


def cylinder(b, loc, r0, r1, length, colour, seg=10, rot=(0, 0, 0), caps=True, cap_colour=None, smooth=True,
             bulge=0.0, rings=1, colour_fn=None, R=None):
    """Along local Z from 0 to length. Smooth side normals; caps flat."""
    if R is None:
        R, t = transform(rot, loc)
    else:
        t = np.asarray(loc, float)
    pts, nors = [], []
    for j in range(rings + 1):
        v = j / rings
        r = r0 + (r1 - r0) * v + bulge * math.sin(math.pi * v)
        for i in range(seg):
            a = 2 * math.pi * i / seg
            pts.append([r * math.cos(a), r * math.sin(a), length * v])
            nors.append([math.cos(a), math.sin(a), (r0 - r1) / max(length, 1e-6)])
    nors = [np.asarray(n) / np.linalg.norm(n) for n in nors]
    faces = []
    for j in range(rings):
        for i in range(seg):
            a, c = j * seg + i, j * seg + (i + 1) % seg
            faces.append((a, c, c + seg, a + seg))
    pts = np.array(pts)
    circ = 2 * math.pi * max(r0, r1)

    def side_uv(p, n):
        ang = math.atan2(p[1], p[0]) % (2 * math.pi)
        return (p[2], ang / (2 * math.pi) * circ)

    emit(b, pts, faces, colour, R, t, flat=not smooth, nors_local=np.array(nors), uv_mode=side_uv,
         colour_fn=colour_fn)
    if caps:
        cc = cap_colour if cap_colour is not None else colour
        for j, sign in ((0, -1), (rings, 1)):
            ring = list(range(j * seg, j * seg + seg))
            face = ring if sign > 0 else ring[::-1]
            emit(b, pts, [tuple(face)], cc, R, t)


def rod(b, p0, p1, r0, r1, colour, seg=6, caps=True, cap_colour=None, smooth=True, colour_fn=None):
    """A cylinder from p0 to p1."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    d = p1 - p0
    L = np.linalg.norm(d)
    R = frame_from(d)
    R = np.stack([R[:, 1], R[:, 2], R[:, 0]], 1)  # local Z along the rod
    cylinder(b, p0, r0, r1, L, colour, seg=seg, caps=caps, cap_colour=cap_colour, smooth=smooth, R=R,
             colour_fn=colour_fn)


def tube(b, pts, radius, colour, seg=6, up=(0, 0, 1), caps=True, smooth=True, colour_fn=None, uv_scale=0.5,
         cap_colour=None):
    """A swept tube along a polyline. radius: scalar, (n,) or (n, 2) for an ellipse (across, up)."""
    pts = np.asarray(pts, float)
    n = len(pts)
    rad = np.asarray(radius, float)
    if rad.ndim == 0:
        rad = np.full((n, 2), float(rad))
    elif rad.ndim == 1 and len(rad) == 2 and n != 2:
        rad = np.tile(rad, (n, 1))  # one ellipse (across, up) for the whole tube
    elif rad.ndim == 1:
        rad = np.stack([rad, rad], 1)
    tang = np.zeros_like(pts)
    for i in range(n):
        d = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]
        ln = np.linalg.norm(d)
        tang[i] = d / ln if ln > 1e-9 else (tang[i - 1] if i else np.array([0, 0, 1.0]))
    upv = np.asarray(up, float)
    u = np.cross(upv, tang[0])
    if np.linalg.norm(u) < 1e-4:
        u = np.cross([1.0, 0, 0], tang[0])
    u /= np.linalg.norm(u)
    P, N, UV = [], [], []
    arc = 0.0
    for i in range(n):
        if i:
            u = u - np.dot(u, tang[i]) * tang[i]
            u /= np.linalg.norm(u)
            arc += np.linalg.norm(pts[i] - pts[i - 1])
        v = np.cross(tang[i], u)
        rx, ry = rad[i]
        for k in range(seg):
            a = 2 * math.pi * k / seg
            P.append(pts[i] + u * math.cos(a) * rx + v * math.sin(a) * ry)
            nn = u * math.cos(a) / max(rx, 1e-5) + v * math.sin(a) / max(ry, 1e-5)
            N.append(nn / np.linalg.norm(nn))
            UV.append((arc * uv_scale, a / (2 * math.pi) * 2 * math.pi * rad[i].mean() * uv_scale))
    faces = []
    for i in range(n - 1):
        for k in range(seg):
            a, c = i * seg + k, i * seg + (k + 1) % seg
            faces.append((a, c, c + seg, a + seg))
    P = np.array(P)
    vc = colour_fn(P, colour) if colour_fn else np.tile(colour, (len(P), 1))
    add_world(b, P, faces, vc, vnors=N if smooth else None, vuvs=UV)
    if caps:
        cc = cap_colour if cap_colour is not None else None
        for i, rev in ((0, True), (n - 1, False)):
            ring = list(range(i * seg, i * seg + seg))
            face = ring[::-1] if rev else ring
            cols = vc if cc is None else np.tile(cc, (len(P), 1))
            add_world(b, P, [tuple(face)], cols, vuvs=[(p[0] * uv_scale, p[1] * uv_scale) for p in P])


def prism(b, poly, thickness, R, t, colour, colour_fn=None, uv_scale=0.5):
    """A flat polygon (2D points in local X, Z; counter-clockwise seen from -Y) extruded along local Y by
    thickness (centred). For gables and odd-shaped boards."""
    poly = [tuple(p) for p in poly]
    n = len(poly)
    pts = [[x, -thickness / 2, z] for x, z in poly] + [[x, thickness / 2, z] for x, z in poly]
    pts = np.array(pts)
    front = tuple(range(n))  # faces -Y when CCW seen from -Y
    back = tuple(range(2 * n - 1, n - 1, -1))
    faces = [front, back]
    for i in range(n):
        j = (i + 1) % n
        faces.append((j, i, n + i, n + j))
    # make sure every face points out
    c = pts.mean(0)
    fixed = []
    for f in faces:
        fp = pts[list(f)]
        if np.dot(face_normal(fp), fp.mean(0) - c) < 0:
            f = f[::-1]
        fixed.append(f)
    emit(b, pts, fixed, colour, R, t, uv_scale=uv_scale, colour_fn=colour_fn)


ICO = {}


def icosphere(subdiv):
    if subdiv not in ICO:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
        bm.verts.index_update()
        ICO[subdiv] = (np.array([v.co[:] for v in bm.verts]), [tuple(v.index for v in f.verts) for f in bm.faces])
        bm.free()
    return ICO[subdiv]


def blob(b, loc, scale, colour, subdiv=1, jitter=0.15, flat=True, colour_fn=None, centre=None, rot=(0, 0, 0),
         normal_soft=0.0, up_normals=False):
    pts, faces = icosphere(subdiv)
    p = pts * (1 + np.array([[rng.uniform(-jitter, jitter)] for _ in range(len(pts))]))
    p = p * np.asarray(scale)
    R, t = transform(rot, loc)
    nors = None
    if not flat:
        # Foliage: normals point away from the whole canopy's centre, so clumps light as one soft shape.
        c = (np.asarray(centre) - t) @ R if centre is not None else np.zeros(3)
        d = p - c
        nors = d / np.linalg.norm(d, axis=1, keepdims=True)
        if normal_soft:
            own = pts / np.linalg.norm(pts, axis=1, keepdims=True)
            nors = nors * (1 - normal_soft) + own * normal_soft
            nors /= np.linalg.norm(nors, axis=1, keepdims=True)
        if up_normals:
            nors = np.tile(R.T @ np.array([0, 0, 1.0]), (len(p), 1))
    emit(b, p, faces, colour, R, t, flat=flat, nors_local=nors, colour_fn=colour_fn, uv_scale=0.6)


def star(b, p, r, colour, points=5, centre_col="#ffd53d", tilt=0.3):
    """A flower head: a flat star facing up, its centre yellow."""
    pts = [[0, 0, 0.01]]
    for i in range(points * 2):
        a = math.pi * i / points
        rr = r if i % 2 == 0 else r * 0.45
        pts.append([rr * math.cos(a), rr * math.sin(a), 0.0])
    pts = np.array(pts)
    n = points * 2
    faces = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    R, t = transform((rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt), rng.uniform(0, 6.28)), p)
    centre = srgb(centre_col)
    emit(b, pts, faces, colour, R, t, colour_fn=lambda w, c: np.vstack([centre, np.tile(c, (len(w) - 1, 1))]))


# --- noise and weathering -------------------------------------------------------------------------------------------


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def fbm(x, y, seed=0):
    v = np.zeros(np.shape(x))
    amp, f = 1.0, 0.08
    for o in range(4):
        ph = seed * 3.1 + o * 1.7
        v += amp * np.sin(x * f + ph) * np.cos(y * f * 1.3 + ph * 0.7)
        v += amp * 0.5 * np.sin((x + y) * f * 0.7 + ph * 2.1)
        amp *= 0.5
        f *= 2.1
    return v


def grime(strength, z0, z1):
    """Darkens towards the bottom: weathering splashed up from the ground."""
    def fn(world, base):
        t = smoothstep(z1, z0, world[:, 2])[:, None]
        return base * (1 - strength * t)
    return fn


def moss_fn(amount, z0, z1, seed=7, north_bias=0.0, scale=2.3):
    """Soft moss patches, strongest low down (z0 -> z1 fades out) and on the north (+Y) side."""
    def fn(world, base):
        x, y, z = world[:, 0], world[:, 1], world[:, 2]
        patch = smoothstep(0.55, 0.92, fbm(x * scale + z * 0.8, y * scale - z * 0.7, seed) / 2.4 + 0.5)
        low = smoothstep(z1, z0, z)
        north = np.clip(0.5 + north_bias * np.sign(y), 0, 1) if north_bias else 1.0
        t = np.clip(patch * (0.35 + 0.65 * low) * north * amount, 0, 0.85)[:, None]
        return mix(base, srgb(MOSS) * 0.95, t)
    return fn


def chain(*fns):
    def fn(world, base):
        c = np.tile(base, (len(world), 1)) if np.ndim(base) == 1 else base
        for f in fns:
            c = f(world, c)
        return c
    return fn


def soot_fn(z0, z1, strength=0.8):
    """Blackened (warm dark brown) towards the top: chimney soot."""
    dark = srgb("#2e2622")
    def fn(world, base):
        t = smoothstep(z0, z1, world[:, 2])[:, None] * strength
        return mix(base, dark, t)
    return fn


# --- walls ----------------------------------------------------------------------------------------------------------


class Wall:
    """A straight wall line from a to b (ground points). Its outward normal is on the right of a -> b, so walls
    listed counter-clockwise (seen from above) all face out."""

    def __init__(self, a, b, out=1.0):
        self.a = np.array([a[0], a[1], 0.0])
        self.b = np.array([b[0], b[1], 0.0])
        d = self.b - self.a
        self.L = float(np.linalg.norm(d))
        self.ux = d / self.L
        self.nrm = np.array([self.ux[1], -self.ux[0], 0]) * out
        self.yaw = math.atan2(self.nrm[1], self.nrm[0])  # angle of the outward normal
        self.rz = self.yaw - math.pi / 2  # rotation that puts local X along the wall and -Y... local Y outward

    def P(self, s, z, off=0.0):
        return self.a + self.ux * s + self.nrm * off + np.array([0, 0, z])

    def offset(self, d):
        """The same wall line moved d metres outward (s keeps its meaning)."""
        w = Wall((0, 0), (1, 0))
        w.__dict__.update(self.__dict__)
        w.a = self.a + self.nrm * d
        w.b = self.b + self.nrm * d
        return w

    def R(self):
        """Local Y outward, Z up, local X along the wall from b towards a (right-handed, so windings stay outward)."""
        return np.stack([-self.ux, self.nrm, np.array([0, 0, 1.0])], 1)


def box_walls(x0, y0, x1, y1):
    """The four walls of a rectangle, counter-clockwise from the south wall: south, east, north, west."""
    return {"south": Wall((x0, y0), (x1, y0)), "east": Wall((x1, y0), (x1, y1)),
            "north": Wall((x1, y1), (x0, y1)), "west": Wall((x0, y1), (x0, y0))}


def subtract(intervals, a, b):
    out = []
    for s0, s1 in intervals:
        if b <= s0 or a >= s1:
            out.append((s0, s1))
            continue
        if a > s0:
            out.append((s0, a))
        if b < s1:
            out.append((b, s1))
    return out


def stone_colour(ramp=STONE_WARM, moss=0.0, amount=0.08):
    c = vary(rng.choice(ramp), amount, 0.012)
    if moss > 0 and rng.random() < moss:
        c = mix(c, srgb(MOSS), rng.uniform(0.15, 0.4))
    return c


def course_heights(z0, z1, lo=0.2, hi=0.3, seed=None):
    r = random.Random(seed) if seed is not None else rng
    zs = [z0]
    while zs[-1] < z1 - 0.05:
        zs.append(min(zs[-1] + r.uniform(lo, hi), z1))
    if z1 - zs[-1] > 0.001:
        zs[-1] = z1
    return list(zip(zs, zs[1:]))


def stone_wall(b, wall, courses, openings=(), depth=0.26, ramp=STONE_WARM, moss=0.2, gap=0.014, lengths=(0.32, 0.62),
               extend=None, profile=None, colour_fn=None, quoin_ramp=None, lintel_h=0.24, lintel="stone", lintel_b=None):
    """Coursed stones on the outside of a wall line. openings: (s, w, zb, zt). Stones skip openings and the lintel
    zone above them, splitting in height where a course straddles an edge. extend(course_index) -> (start, end)
    extra length past each end (for bonded corners: the first / last stone is then a big quoin). profile(z) ->
    (smin, smax) limits a course (for gables)."""
    blocked = []
    for s, w, zb, zt in openings:
        blocked.append((s - w / 2, s + w / 2, zb, zt))
        blocked.append((s - w / 2 - 0.22, s + w / 2 + 0.22, zt, zt + lintel_h))
    R = wall.R()
    for s, w, zb, zt in openings:
        p = wall.P(s, zt + lintel_h / 2, depth / 2 - 0.01)
        if lintel == "stone":
            box(b, (w + 0.44, depth + 0.02, lintel_h - 0.012), p, (0, 0, wall.rz),
                vary(rng.choice(quoin_ramp or ramp), 0.04), bevel=0.04, jitter=0.01, colour_fn=colour_fn)
        elif lintel == "wood":
            box(lintel_b or b, (w + 0.44, depth + 0.02, lintel_h - 0.012), p, (0, 0, wall.rz), vary(TIMBER, 0.05),
                bevel=0.03)
    for ci, (za, zb_) in enumerate(courses):
        e0, e1 = extend(ci) if extend else (0.0, 0.0)
        smin, smax = -e0, wall.L + e1
        if profile:
            pa, pb = profile(zb_)
            smin, smax = max(smin, pa), min(smax, pb)
            if smax - smin < 0.12:
                continue
        # pieces: (s0, s1, z0, z1) bands of this course
        bands = [([(smin, smax)], za, zb_)]
        for (r0, r1, rz0, rz1) in blocked:
            nb = []
            for ivs, z0b, z1b in bands:
                if rz1 <= z0b + 0.03 or rz0 >= z1b - 0.03:
                    nb.append((ivs, z0b, z1b))
                    continue
                nb.append((subtract(ivs, r0, r1), z0b, z1b))
                # parts of the course height outside the blocked rect still get stones over the blocked span
                for lo_, hi_ in ((z0b, rz0), (rz1, z1b)):
                    if hi_ - lo_ > 0.06:
                        span = [(max(r0, s0), min(r1, s1)) for s0, s1 in ivs if min(r1, s1) - max(r0, s0) > 0.05]
                        if span:
                            nb.append((span, lo_, hi_))
            bands = nb
        for ivs, z0b, z1b in bands:
            for s0, s1 in ivs:
                s = s0 - (rng.uniform(0, 0.2) if ci % 2 else 0.0)
                first = True
                while s < s1 - 0.02:
                    ln = rng.uniform(*lengths)
                    quoin = (first and s0 < -0.01) or (s + ln >= s1 and s1 > wall.L + 0.01)
                    if quoin:
                        ln = max(ln, 0.5)
                    e = min(s + ln, s1)
                    a = max(s, s0)
                    if s1 - e < 0.1:
                        e = s1
                    if e - a > 0.06:
                        mid = (a + e) / 2
                        hgt = z1b - z0b
                        p = wall.P(mid, z0b + hgt / 2, depth / 2 - 0.02 + rng.uniform(0, 0.03))
                        if quoin and quoin_ramp:
                            col = vary(rng.choice(quoin_ramp), 0.05, 0.008)
                        else:
                            col = stone_colour(ramp, moss if ci == 0 else moss * 0.3)
                        # a slab with its chamfered face outward: only the face and its edges are ever seen
                        Rj = R @ np.array(Euler((rng.uniform(-0.03, 0.03) - math.pi / 2, rng.uniform(-0.03, 0.03),
                                                 rng.uniform(-0.02, 0.02)), "XYZ").to_matrix())
                        slab(b, (e - a - gap, hgt - gap, depth), p, colour=col, bevel=0.05, R=Rj,
                             colour_fn=colour_fn)
                    s = e
                    first = False


def bonded_extend(walls_order, depth):
    """extend() functions so that courses alternate which wall covers each corner (a bonded corner)."""
    fns = {}
    for j, name in enumerate(walls_order):
        def ext(ci, j=j):
            on = (ci + j) % 2 == 0
            return (depth if on else 0.0, depth if on else 0.0)
        fns[name] = ext
    return fns


def gable_profile(wall, z_base, z_apex, inset=0.0):
    """Course limits for a triangular gable on wall (apex over its middle)."""
    half = wall.L / 2

    def prof(z):
        f = np.clip((z - z_base) / (z_apex - z_base), 0, 1)
        w = half * (1 - f) - inset
        return (half - w, half + w)
    return prof


def plank_wall(b, wall, z0, z1, openings=(), plank_h=0.24, colour=None, ramp=None, overlap=0.04, thick=0.05,
               colour_fn=None, lengths=(1.4, 3.2), profile=None, ext=(0.0, 0.0), tilt=0.06):
    """Horizontal weatherboards (clapboards), lower edge kicked out. colour: base sRGB, varied per board."""
    R = wall.R()
    z = z0
    row = 0
    while z < z1 - 0.03:
        h = min(plank_h, z1 - z + overlap)
        smin, smax = -ext[0], wall.L + ext[1]
        if profile:
            pa, pb = profile(z + h)
            smin, smax = max(smin, pa), min(smax, pb)
        ivs = [(smin, smax)]
        for s, w, zb, zt in openings:
            if zt > z + 0.02 and zb < z + h - 0.02:
                ivs = subtract(ivs, s - w / 2, s + w / 2)
        for s0, s1 in ivs:
            s = s0 - rng.uniform(0, 1.0) * (row % 2)
            while s < s1 - 0.05:
                ln = rng.uniform(*lengths)
                a, e = max(s, s0), min(s + ln, s1)
                if e - a > 0.08:
                    col = vary(colour if colour is not None else rng.choice(ramp), 0.08, 0.015)
                    p = wall.P((a + e) / 2, z + h / 2, thick / 2 + 0.01 + 0.015 * (row % 2) * 0)
                    Rk = R @ np.array(Euler((-tilt + rng.uniform(-0.015, 0.015), 0, 0), "XYZ").to_matrix())
                    # local Y is outward: the slab's chamfered top faces outward
                    Rk = Rk @ np.array(Euler((-math.pi / 2, 0, 0), "XYZ").to_matrix())
                    slab(b, (e - a - 0.01, h, thick), p, colour=col, bevel=0.012, R=Rk, colour_fn=colour_fn)
                s += ln
        z += plank_h - overlap
        row += 1


def board_wall(b, wall, z0, z1, openings=(), board_w=0.22, colour=None, ramp=None, thick=0.05, battens=True,
               colour_fn=None, profile=None, ragged=0.05, lean=0.0):
    """Vertical boards (board-and-batten). profile(z) as for stone_wall; ragged: random length variation."""
    R = wall.R()
    Rv = R @ np.array(Euler((-math.pi / 2, 0, 0), "XYZ").to_matrix())
    s = 0.0
    while s < wall.L - 0.02:
        w = min(board_w * rng.uniform(0.85, 1.15), wall.L - s)
        mid = s + w / 2
        top = z1 + rng.uniform(-ragged, ragged * 0.5)
        if profile:
            # the board's top follows the gable line
            pa, pb = profile(z0)
            zz = z0
            while zz < z1 + 3 and (lambda pr: pr[0] <= mid <= pr[1])(profile(zz + 0.02)):
                zz += 0.02
            top = zz
        bot = z0 + rng.uniform(0, ragged)
        segs = [(bot, top)]
        for so, wo, zb, zt in openings:
            if abs(mid - so) < wo / 2:
                nseg = []
                for a, e in segs:
                    if zb > a:
                        nseg.append((a, min(zb, e)))
                    if zt < e:
                        nseg.append((max(zt, a), e))
                segs = nseg
        col = vary(colour if colour is not None else rng.choice(ramp), 0.09, 0.015)
        for a, e in segs:
            if e - a > 0.08:
                p = wall.P(mid, (a + e) / 2, thick / 2 + 0.005)
                Rk = R @ np.array(Euler((0, rng.uniform(-0.012, 0.012) + lean, 0), "XYZ").to_matrix())
                Rk = Rk @ np.array(Euler((-math.pi / 2, 0, 0), "XYZ").to_matrix())
                slab(b, (w - 0.012, e - a, thick), p, colour=col, bevel=0.012, R=Rk, colour_fn=colour_fn)
        s += w


def plaster_wall(b, wall, z0, z1, thickness=0.3, colour=PLASTER, grime_amt=0.25, colour_fn=None):
    centre = (wall.a + wall.b) / 2 - wall.nrm * thickness / 2
    fn = colour_fn or grime(grime_amt, z0, z0 + 1.0)
    box(b, (wall.L, thickness, z1 - z0), (centre[0], centre[1], (z0 + z1) / 2), (0, 0, wall.rz),
        vary(colour, 0.03), bevel=0.03, colour_fn=fn, uv_scale=0.35)


def frame_wall(B, wall, z0, z1, openings, pattern, beam_w=0.2, timber=TIMBER, bay=1.6, crooked=0.03, ext=0.1):
    """Timber framing in front of a plaster wall, facing out. openings: (s, w, zb, zt) where no braces go.
    pattern: 'braced', 'man' (the Mann figure) or 'cross' (St Andrew's crosses)."""
    L = wall.L
    col = lambda: vary(timber, 0.08, 0.01)
    nrm = wall.nrm
    wob = lambda: np.array([rng.uniform(-crooked, crooked), rng.uniform(-crooked, crooked) * 0.3, 0])
    P = lambda s, z: wall.P(s, z, 0.05)
    beam(B["wood"], P(-ext, z0 + beam_w / 2), P(L + ext, z0 + beam_w / 2), beam_w, beam_w + 0.04, col(), up=nrm, cheap=True)
    beam(B["wood"], P(-ext, z1 - beam_w / 2), P(L + ext, z1 - beam_w / 2), beam_w, beam_w + 0.04, col(), up=nrm, cheap=True)
    posts = {0.0 + beam_w / 2, L - beam_w / 2}
    for s, w, zb, zt in openings:
        posts.add(s - w / 2 - 0.16)
        posts.add(s + w / 2 + 0.16)
    posts = sorted(p for p in posts if 0 <= p <= L)
    full = list(posts)
    for p0, p1 in zip(posts, posts[1:]):
        n = int((p1 - p0) / bay)
        for k in range(1, n + 1):
            full.append(p0 + (p1 - p0) * k / (n + 1))
    full = sorted(full)
    zb0, zt0 = z0 + beam_w, z1 - beam_w
    for s in full:
        beam(B["wood"], P(s, zb0) + wob() * 0.5, P(s, zt0) + wob(), beam_w, beam_w, col(), up=nrm, cheap=True)
    zm = z0 + (z1 - z0) * 0.45
    for k, (p0, p1) in enumerate(zip(full, full[1:])):
        mid = (p0 + p1) / 2
        opening = next((o for o in openings if abs(o[0] - mid) < o[1] / 2 + 0.2), None)
        if opening:
            s, w, zb, zt = opening
            if zb > zb0 + 0.3:
                beam(B["wood"], P(p0 + beam_w / 2, zb - 0.12), P(p1 - beam_w / 2, zb - 0.12), 0.16, 0.16, col(),
                     up=nrm, cheap=True)
            if zt < zt0 - 0.3:
                beam(B["wood"], P(p0 + beam_w / 2, zt + 0.12), P(p1 - beam_w / 2, zt + 0.12), 0.16, 0.16, col(),
                     up=nrm, cheap=True)
            continue
        if pattern == "man":
            beam(B["wood"], P(p0 + 0.1, zb0 + 0.1), P(mid, zm + 0.5), 0.17, 0.17, col(), up=nrm, cheap=True)
            beam(B["wood"], P(p1 - 0.1, zb0 + 0.1), P(mid, zm + 0.5), 0.17, 0.17, col(), up=nrm, cheap=True)
            beam(B["wood"], P(p0 + 0.1, zm), P(p1 - 0.1, zm), 0.15, 0.15, col(), up=nrm, cheap=True)
        elif pattern == "cross":
            beam(B["wood"], P(p0 + 0.1, zb0 + 0.05), P(p1 - 0.1, zt0 - 0.05), 0.15, 0.15, col(), up=nrm, cheap=True)
            beam(B["wood"], P(p1 - 0.1, zb0 + 0.05), P(p0 + 0.1, zt0 - 0.05), 0.15, 0.15, col(), up=nrm, cheap=True)
        else:
            if (k + rng.randint(0, 1)) % 2:
                beam(B["wood"], P(p0 + 0.1, zb0 + 0.05), P(p1 - 0.1, zt0 - 0.05), 0.17, 0.17, col(), up=nrm, cheap=True)
            else:
                beam(B["wood"], P(p1 - 0.1, zb0 + 0.05), P(p0 + 0.1, zt0 - 0.05), 0.17, 0.17, col(), up=nrm, cheap=True)
            beam(B["wood"], P(p0 + 0.1, zm), P(p1 - 0.1, zm), 0.15, 0.15, col(), up=nrm, cheap=True)


def plaster_gable(B, wall, z0, ridge_z, colour=PLASTER, thickness=0.3, timbers=True, timber=TIMBER):
    """Triangular plaster gable on a wall line (apex above the middle), with timbers."""
    L = wall.L
    tri = [(0.05, z0), (L - 0.05, z0), (L / 2, ridge_z - 0.12)]
    poly = [(x - L / 2, z) for x, z in tri]
    c = wall.P(L / 2, 0, -thickness / 2)
    prism(B["plaster"], poly, thickness, wall.R(), c, vary(colour, 0.03), uv_scale=0.35)
    if not timbers:
        return
    col = lambda: vary(timber, 0.08, 0.01)
    P = lambda s, z: wall.P(s, z, 0.05)
    nrm = wall.nrm
    beam(B["wood"], P(0.1, z0 + 0.1), P(L - 0.1, z0 + 0.1), 0.2, 0.22, col(), up=nrm, cheap=True)
    beam(B["wood"], P(L / 2, z0 + 0.2), P(L / 2, ridge_z - 0.25), 0.2, 0.2, col(), up=nrm, cheap=True)
    f = 0.45
    zc = z0 + (ridge_z - z0) * f
    half_at = (L / 2) * (1 - f)
    beam(B["wood"], P(L / 2 - half_at + 0.2, zc), P(L / 2 + half_at - 0.2, zc), 0.17, 0.17, col(), up=nrm, cheap=True)
    for sgn in (-1, 1):
        beam(B["wood"], P(L / 2 + sgn * (half_at - 0.25), zc + 0.1), P(L / 2 + sgn * 0.12, ridge_z - 0.5), 0.15,
             0.15, col(), up=nrm, cheap=True)
        beam(B["wood"], P(L / 2 + sgn * (L / 2 - 0.4), z0 + 0.25), P(L / 2 + sgn * 0.12, zc - 0.1), 0.16, 0.16,
             col(), up=nrm, cheap=True)


# --- openings -------------------------------------------------------------------------------------------------------


def window(B, wall, s, zc, w=0.9, h=1.1, lit=False, frame="#5a3a26", frame_mat="wood", shutters=TEAL, flowers=False,
           recess=0.0, sill="wood", panes=(2, 2), flower_cols=None, box_colour="#6b4a2e", sill_colour="#6b4a2e",
           frame_t=0.11):
    """A window in wall at (s, zc centre). The glass sits recess metres behind the wall face; frame, sill, shutters
    and flower box stand on the face."""
    nrm, side = wall.nrm, wall.ux
    c = wall.P(s, zc, -recess)
    face = wall.P(s, zc, 0.0)
    rz = wall.rz
    fcol = vary(frame, 0.04)
    box(B["glow" if lit else "glass"], (w - 0.06, 0.03, h - 0.06), c + nrm * 0.02, (0, 0, rz),
        vary(GLOW if lit else GLASS, 0.05), bevel=0.005)
    t = frame_t
    fb = B[frame_mat]
    for sgn in (-1, 1):
        beam(fb, c + side * sgn * (w / 2) - [0, 0, h / 2 + 0.02] + nrm * 0.03,
             c + side * sgn * (w / 2) + [0, 0, h / 2 + 0.02] + nrm * 0.03, t, t, fcol, up=nrm)
        beam(fb, c + nrm * 0.03 + [0, 0, sgn * h / 2] - side * (w / 2 + t / 2),
             c + nrm * 0.03 + [0, 0, sgn * h / 2] + side * (w / 2 + t / 2), t, t, fcol)
    # glazing bars
    nx, nz = panes
    for k in range(1, nx):
        x = -w / 2 + w * k / nx
        beam(fb, c + side * x - [0, 0, h / 2] + nrm * 0.035, c + side * x + [0, 0, h / 2] + nrm * 0.035, 0.05, 0.05,
             fcol, up=nrm, bevel=0.012)
    for k in range(1, nz):
        z = -h / 2 + h * k / nz + 0.04
        beam(fb, c - side * w / 2 + nrm * 0.035 + [0, 0, z], c + side * w / 2 + nrm * 0.035 + [0, 0, z], 0.05, 0.05,
             fcol, bevel=0.012)
    if recess > 0.05:
        # deep reveal lining (dark timber) so the opening reads as a hole in a thick wall
        for sgn in (-1, 1):
            box(B["wood"], (0.04, recess, h), c + side * sgn * (w / 2 + 0.02) + nrm * recess / 2, (0, 0, rz),
                vary("#4a3226", 0.05), bevel=0.005)
        box(B["wood"], (w + 0.08, recess, 0.04), c + nrm * recess / 2 + [0, 0, h / 2 + 0.02], (0, 0, rz),
            vary("#4a3226", 0.05), bevel=0.005)
    if sill == "wood":
        box(B["wood"], (w + 0.36, 0.24 + recess, 0.08), face + nrm * (0.1 - recess / 2) - [0, 0, h / 2 + 0.08],
            (0, 0, rz), vary(sill_colour, 0.05))
    elif sill == "stone":
        box(B["stone"], (w + 0.4, 0.26 + recess, 0.1), face + nrm * (0.09 - recess / 2) - [0, 0, h / 2 + 0.07],
            (0, 0, rz), stone_colour(), bevel=0.03, jitter=0.01)
    if shutters is not None:
        paint = vary(shutters, 0.06)
        for sgn in (-1, 1):
            hinge = face + side * sgn * (w / 2 + 0.08) + nrm * 0.08
            n_planks = 4
            pw = (w / 2) / n_planks
            for k in range(n_planks):
                off = (k + 0.5) * pw
                pos = hinge + side * sgn * off + nrm * 0.02
                Rs = np.array(Euler((0, 0, rz), "XYZ").to_matrix()) @ np.array(
                    Euler((-math.pi / 2, 0, 0), "XYZ").to_matrix())
                slab(B["paint"], (pw - 0.01, h - 0.02, 0.035), pos, R=Rs, colour=paint * rng.uniform(0.93, 1.05),
                     bevel=0.01)
            mid = hinge + side * sgn * (w / 4) + nrm * 0.05
            for dz in (-h / 2 + 0.15, h / 2 - 0.15):
                box(B["paint"], (w / 2 - 0.04, 0.03, 0.08), mid + [0, 0, dz], (0, 0, rz), paint * 0.92, bevel=0.008)
            box(B["paint"], (0.08, 0.03, h - 0.3), mid, (0, math.atan2(w / 2 - 0.1, h - 0.3) * sgn * -1, rz),
                paint * 0.9, bevel=0.008)
            # iron hinge straps
            for dz in (-h / 2 + 0.15, h / 2 - 0.15):
                beam(B["metal"], hinge + nrm * 0.07 + [0, 0, dz], hinge + side * sgn * 0.18 + nrm * 0.07 + [0, 0, dz],
                     0.03, 0.02, srgb(IRON[0]), bevel=0.006, up=nrm, cheap=True)
    if flowers:
        flower_box(B, face + nrm * 0.26 - [0, 0, h / 2 + 0.26], rz, nrm, side, w + 0.25, flower_cols,
                   box_colour)


def flower_box(B, p, rz, nrm, side, w, cols=None, box_colour="#6b4a2e", trailing=True):
    """A chunky window box overflowing with flowers and trailing leaves (exaggerated to read from far)."""
    box(B["wood"], (w, 0.3, 0.26), p, (0, 0, rz), vary(box_colour, 0.06), bevel=0.02)
    for sgn in (-1, 1):
        box(B["wood"], (0.05, 0.22, 0.2), p + side * sgn * (w / 2 - 0.2) - nrm * 0.08 - [0, 0, 0.2], (0, 0, rz),
            vary("#4a3226", 0.05), bevel=0.01)
    cols = cols or ["#ef4a3c", "#ffd53d", "#fbf6ea", "#b38cf0", "#ef4a3c"]
    n = max(5, int(w / 0.11))
    for k in range(n):
        q = p + side * (-w / 2 + 0.08 + (w - 0.16) * (k + rng.random() * 0.6) / n) \
            + nrm * rng.uniform(-0.08, 0.1) + [0, 0, 0.17]
        blob(B["foliage"], q, (0.13, 0.12, 0.11), vary(rng.choice(["#3f7f3a", "#4e9a3c", "#2a5a3a"]), 0.1))
        col = rng.choice(cols)
        for _ in range(2):
            pp = q + [rng.uniform(-0.09, 0.09), rng.uniform(-0.07, 0.07), 0.08 + rng.uniform(0, 0.06)]
            blob(B["flower"], pp, (0.065, 0.065, 0.045), vary(col, 0.06), subdiv=1, jitter=0.05)
    if trailing:
        for k in range(int(w / 0.3)):
            q = p + side * rng.uniform(-w / 2 + 0.1, w / 2 - 0.1) + nrm * 0.15 + [0, 0, 0.08]
            for j in range(rng.randint(2, 4)):
                blob(B["foliage"], q + nrm * 0.02 * j - [0, 0, 0.1 * j], (0.06, 0.05, 0.07),
                     vary("#4e9a3c", 0.12))


def door(B, wall, s, z_floor, w=1.05, h=2.05, colour="#7a4e30", mat="paint", arch=0.0, cat_flap=False,
         frame=TIMBER, frame_mat="wood", recess=0.0, n_planks=6, ring=True, frame_w=0.18, lintel=True):
    """A plank door on wall at s, its bottom at z_floor, set recess behind the face. Planks, two battens, strap
    hinges, a ring pull. arch: rounded top rise. cat_flap: a little hinged flap at the bottom."""
    nrm, side, rz = wall.nrm, wall.ux, wall.rz
    base = wall.P(s, z_floor, -recess)
    for k in range(n_planks):
        off = -w / 2 + (k + 0.5) * w / n_planks
        hk = h - arch * (abs(off) / (w / 2)) ** 2
        c = vary(colour, 0.08, 0.015)
        box(B[mat], (w / n_planks - 0.012, 0.06, hk), base + side * off + nrm * 0.03 + [0, 0, hk / 2], (0, 0, rz),
            c, bevel=0.01)
    for dz in (0.35, h - 0.45 - arch * 0.5):
        box(B[mat], (w - 0.1, 0.05, 0.14), base + nrm * 0.085 + [0, 0, dz], (0, 0, rz), vary(colour, 0.06) * 0.85)
        box(B["metal"], (w * 0.6, 0.02, 0.06), base + nrm * 0.115 + [0, 0, dz] - side * (w / 2 - w * 0.3),
            (0, 0, rz), srgb(IRON[0]), bevel=0.005)
    if ring:
        cylinder(B["metal"], base + nrm * 0.12 + side * (w * 0.32) + [0, 0, 1.0], 0.06, 0.06, 0.02, srgb(IRON[0]),
                 seg=10, rot=(math.pi / 2, 0, wall.yaw + math.pi / 2), caps=False)
    if cat_flap:
        cf = base + side * (w * 0.22) + nrm * 0.07 + [0, 0, 0.16]
        box(B["wood"], (0.34, 0.03, 0.32), cf, (0, 0, rz), vary("#3e2a2a", 0.04), bevel=0.01)
        box(B["paint"], (0.26, 0.03, 0.24), cf + nrm * 0.015 - [0, 0, 0.01], (0.12, 0, rz),
            mix(vary(colour, 0.05), srgb("#d39a62"), 0.45), bevel=0.008)
        box(B["metal"], (0.24, 0.02, 0.025), cf + nrm * 0.03 + [0, 0, 0.1], (0, 0, rz), srgb(IRON[1]), bevel=0.004)
    if frame:
        fc = lambda: vary(frame, 0.05)
        for sgn in (-1, 1):
            beam(B[frame_mat], wall.P(s + sgn * (w / 2 + frame_w / 2 - 0.02), z_floor, 0.04),
                 wall.P(s + sgn * (w / 2 + frame_w / 2 - 0.02), z_floor + h + 0.1, 0.04), frame_w, 0.16, fc(),
                 up=nrm)
        if lintel:
            beam(B[frame_mat], wall.P(s - w / 2 - frame_w - 0.08, z_floor + h + 0.12, 0.05),
                 wall.P(s + w / 2 + frame_w + 0.08, z_floor + h + 0.12, 0.05), frame_w + 0.02, 0.2, fc())


def steps(B, wall, s, z_top, w=1.4, n=2, depth=0.36, rise=0.16, ramp=STONE_WARM):
    """Stone steps in front of a door: worn, lighter top edges."""
    for k in range(n):
        top = z_top - k * rise
        hgt = top + 0.25
        p = wall.P(s, top - hgt / 2, depth * (k + 0.5) + 0.02)
        wk = w + 0.25 * k
        box(B["stone"], (wk, depth + 0.02, hgt), p, (0, 0, wall.rz + rng.uniform(-0.03, 0.03)),
            stone_colour(ramp, 0.0), bevel=0.05, jitter=0.012,
            colour_fn=lambda wp, c, top=top: mix(c, np.clip(c * 1.18, 0, 1), smoothstep(top - 0.06, top, wp[:, 2])[:, None]))


# --- roofs ----------------------------------------------------------------------------------------------------------


class Slope:
    """One roof slope: ridge line along X at (ridge_y, ridge_z) from x0 to x1, falling to the side (-1 south, +1
    north) over slope_len at pitch. sag: the ridge dips by this much in the middle (an old, tired roof)."""

    def __init__(self, x0, x1, ridge_y, ridge_z, side, slope_len, pitch, sag=0.0):
        self.x0, self.x1, self.ridge_y, self.ridge_z = x0, x1, ridge_y, ridge_z
        self.side, self.slope_len, self.pitch, self.sag = side, slope_len, pitch, sag
        self.down = np.array([0, side * math.cos(pitch), -math.sin(pitch)])
        self.normal = np.array([0, side * math.sin(pitch), math.cos(pitch)])
        self.rx = pitch * (-side)

    def P(self, x, s, off=0.0):
        """Point at x, s metres down the slope from the ridge, off metres above the deck."""
        u = (x - self.x0) / (self.x1 - self.x0)
        sag = self.sag * math.sin(math.pi * np.clip(u, 0, 1)) * (0.45 + 0.55 * (1 - s / self.slope_len))
        return np.array([x, self.ridge_y, self.ridge_z]) + self.down * s + self.normal * off - np.array([0, 0, sag])

    def R(self, tilt=0.0, yaw=0.0, roll=0.0):
        """Local X along the ridge, local Y down the slope... rotated so local Z is the slope normal."""
        return np.array(Euler((self.rx + (-tilt if self.side < 0 else tilt), roll, yaw), "XYZ").to_matrix())


def gable_slopes(x0, x1, ridge_y, half_span, eave_z, pitch, sag=0.0):
    rise = half_span * math.tan(pitch)
    ridge_z = eave_z + rise
    slope_len = half_span / math.cos(pitch)
    return [Slope(x0, x1, ridge_y, ridge_z, side, slope_len, pitch, sag) for side in (-1, 1)], ridge_z


ROOF_KINDS = {
    # tile size across, along the slope, exposure (how much of each shows), thickness, tilt range (deg), ramp
    "clay": dict(w=(0.36, 0.4), l=0.46, exp=0.3, t=0.05, tilt=(6, 10), ramp=TILE, var=0.08, hue=0.02, bevel=0.016),
    "slate": dict(w=(0.24, 0.42), l=0.5, exp=0.21, t=0.035, tilt=(3, 6), ramp=["#3b4a63", "#5d6f86", "#4b5a72",
                  "#6d7f94"], var=0.07, hue=0.01, bevel=0.01),
    "shingle": dict(w=(0.14, 0.27), l=0.48, exp=0.19, t=0.035, tilt=(4, 9),
                    ramp=["#7d7268", "#8f8273", "#6e655c", "#9a8a72", "#8a5a34"], var=0.09, hue=0.012, bevel=0.012),
}


def roof_cover(B, slope, kind, mat="roof", moss=0.35, missing=0.0, lifted=0.0, end_pad=0.0, eave_over=0.06,
               ramp=None, colour_fn=None, size=1.0):
    """Lays separate pieces in staggered courses from the eave up to the ridge. kind in ROOF_KINDS.
    Slates get smaller towards the ridge (diminishing courses). size scales the pieces (chunkier, fewer)."""
    K = dict(ROOF_KINDS[kind])
    K["w"] = (K["w"][0] * size, K["w"][1] * size)
    K["l"], K["exp"] = K["l"] * size, K["exp"] * size
    ramp = ramp or K["ramp"]
    north = slope.side > 0
    mfn = moss_fn(moss * (1.0 if north else 0.45), slope.P(0, slope.slope_len)[2],
                  slope.ridge_z - 0.3, seed=11 if north else 13)
    fn = chain(mfn, colour_fn) if colour_fn else mfn
    s = slope.slope_len + eave_over  # distance from the ridge of the lower edge of the current course
    row = 0
    while s > 0.12:
        f = s / slope.slope_len
        dim = (0.75 + 0.3 * f) if kind == "slate" else 1.0
        l = K["l"] * dim
        exp = K["exp"] * dim
        top = max(s - l, -0.02)
        x = slope.x0 - end_pad - rng.uniform(0, K["w"][1]) * (row % 2)
        while x < slope.x1 + end_pad - 0.04:
            w = rng.uniform(*K["w"])
            if kind == "clay":
                w = K["w"][0] + (K["w"][1] - K["w"][0]) * 0.5
            x0 = max(x, slope.x0 - end_pad)
            x1 = min(x + w, slope.x1 + end_pad)
            if x1 - x0 > 0.06 and rng.random() >= missing:
                cx = (x0 + x1) / 2 + rng.uniform(-0.008, 0.008)
                sc = (s + top) / 2
                lift = math.radians(rng.uniform(8, 18)) if rng.random() < lifted else 0.0
                tilt = math.radians(rng.uniform(*K["tilt"])) + lift
                pos = slope.P(cx, sc, 0.035 + K["t"] / 2 + 0.01 * (row % 2) + lift * 0.08)
                c = vary(rng.choice(ramp), K["var"], K["hue"])
                R = slope.R(tilt, rng.uniform(-0.03, 0.03), rng.uniform(-0.02, 0.02))
                # local Y of the piece runs along the slope; slab's +Y end is toward the ridge... keep symmetric
                slab(B[mat], (x1 - x0 - 0.014, s - top, K["t"]), pos, colour=c, bevel=K["bevel"], R=R,
                     colour_fn=fn, uv_scale=1.2)
            x += w
        s -= exp
        row += 1


def roof_deck(B, slope, end_pad=0.0, colour="#3e2a2a", pieces=6, thick=0.08):
    """Boards under the cover (seen at the eaves and gable ends), in pieces so they follow the sag."""
    xs = np.linspace(slope.x0 - end_pad, slope.x1 + end_pad, pieces + 1)
    for a, b in zip(xs, xs[1:]):
        p = slope.P((a + b) / 2, slope.slope_len / 2 + 0.02, -thick / 2)
        box(B["wood"], (b - a + 0.01, slope.slope_len + 0.12, thick), p, R=slope.R(), colour=srgb(colour), bevel=0.01)


def roof_trim(B, slope, timber=TIMBER, barge=True, fascia=True, end_pad=0.0, barge_h=0.3):
    """Bargeboards along both gable ends and a fascia along the eave."""
    if barge:
        for x in (slope.x0 - end_pad - 0.04, slope.x1 + end_pad + 0.04):
            p_top = slope.P(x, -0.05, 0.0) - [0, 0, 0.06]
            p_bot = slope.P(x, slope.slope_len + 0.08, 0.0) - [0, 0, 0.06]
            beam(B["wood"], p_top, p_bot, 0.07, barge_h, vary(timber, 0.05), up=slope.normal)
    if fascia:
        n = 5
        xs = np.linspace(slope.x0 - end_pad, slope.x1 + end_pad, n + 1)
        for a, b in zip(xs, xs[1:]):
            pa = slope.P(a, slope.slope_len + 0.02, 0.0) - [0, 0, 0.1]
            pb = slope.P(b, slope.slope_len + 0.02, 0.0) - [0, 0, 0.1]
            beam(B["wood"], pa, pb, 0.07, 0.2, vary(timber, 0.05))


def ridge_caps(B, slopes, kind, end_pad=0.0, colour=None):
    s0 = slopes[0]
    x = s0.x0 - end_pad
    x1 = s0.x1 + end_pad
    while x < x1 - 0.05:
        seg = min(0.42, x1 - x)
        p = s0.P(x + seg / 2, 0.0, 0.0)
        if kind == "clay":
            cylinder(B["roof"], (x, p[1], p[2] + 0.04), 0.14, 0.14, seg - 0.02,
                     vary(colour or "#8f4030", 0.06), seg=8, rot=(0, math.pi / 2, 0))
        elif kind == "slate":
            box(B["stone"], (seg - 0.02, 0.24, 0.24), (x + seg / 2, p[1], p[2] + 0.02), (math.pi / 4, 0, 0),
                vary(colour or "#7f7b72", 0.06), bevel=0.03, jitter=0.01)
        else:
            for sgn in (-1, 1):
                box(B["wood"], (seg - 0.01, 0.26, 0.04), (x + seg / 2, p[1] + sgn * 0.09, p[2] + 0.06),
                    (sgn * math.radians(40), 0, 0), vary(colour or "#6e655c", 0.08), bevel=0.01)
        x += seg


def thatch_roof(B, x0, x1, ridge_y, eave_z, half_span, pitch, sag=0.06, thick=0.42, overhang=0.55, moss=0.4,
                ridge_pattern=True, seed=3):
    """A thick, rounded, layered thatch: each course is a lumpy swept roll of straw lying along the roof, the eave
    and the gable verges are fat rounded rolls, and the ridge is a raised block ridge with a cut scalloped edge,
    held by hazel liggers and crossed spars. Returns the ridge height (top of the thatch)."""
    span = half_span + overhang * 0.6
    slopes, ridge_z = gable_slopes(x0 - overhang, x1 + overhang, ridge_y, span, eave_z - 0.15, pitch, sag)
    straw = lambda age: mix(vary(rng.choice(STRAW), 0.06, 0.012), srgb("#8a7d62"), age)
    r = random.Random(seed)

    def straw_patches(world, base):
        x, y, z = world[:, 0], world[:, 1], world[:, 2]
        n = fbm(x * 3.3 + z, y * 2.9 - z * 1.3, seed + 40) / 2.4
        return base * (0.9 + 0.16 * n[:, None])
    for sl in slopes:
        north = sl.side > 0
        mfn = moss_fn(moss * (1.0 if north else 0.35), sl.P(0, sl.slope_len)[2], sl.ridge_z - 0.6,
                      seed=17 if north else 19, scale=1.6)
        # inner body: a thick slab under the courses so no gaps show
        xs = np.linspace(sl.x0, sl.x1, 7)
        for a, b in zip(xs, xs[1:]):
            p = sl.P((a + b) / 2, sl.slope_len / 2, thick * 0.35)
            box(B["thatch"], (b - a + 0.05, sl.slope_len, thick * 0.7), p, R=sl.R(), colour=straw(0.35),
                bevel=0.05)
        # courses: rolls from the eave up, each lying over the one below
        course = 0.36
        s = sl.slope_len - 0.05
        k = 0
        while s > 0.5:
            age = 0.55 * (s / sl.slope_len)
            n = max(14, int((sl.x1 - sl.x0) / 0.32))
            xs = np.linspace(sl.x0 + 0.12, sl.x1 - 0.12, n)
            pts, rad = [], []
            ph = r.uniform(0, 6.28)
            for i, x in enumerate(xs):
                u = i / (n - 1)
                # round the ends down over the verges; lumps and a wavy lower edge along the course
                endf = smoothstep(0.12, 0.0, min(u, 1 - u))
                lump = 0.5 * math.sin(x * 2.3 + ph) + 0.5 * math.sin(x * 5.1 + ph * 1.7)
                p = sl.P(x, s - course * 0.5 + endf * 0.05 + 0.05 * lump, thick * 0.7 + 0.02 - endf * 0.18
                         + 0.03 * lump + r.uniform(-0.015, 0.015))
                pts.append(p)
                rad.append((course * 0.66 * (1 - 0.25 * endf) * (1 + 0.12 * lump), 0.14 * (1 + 0.3 * lump)))
            col = straw(age)
            tube(B["thatch"], pts, rad, col, seg=7, up=sl.normal, caps=True, colour_fn=chain(straw_patches, mfn),
                 uv_scale=0.9)
            s -= course * 0.82
            k += 1
        # the eave: a fat roll along the lower edge
        n = 16
        xs = np.linspace(sl.x0 + 0.05, sl.x1 - 0.05, n)
        pts = [sl.P(x, sl.slope_len - 0.02, thick * 0.45 + r.uniform(-0.03, 0.03)) for x in xs]
        rr = [(0.26 * r.uniform(0.9, 1.12), 0.25 * r.uniform(0.9, 1.1)) for x in xs]
        tube(B["thatch"], pts, rr, straw(0.5), seg=8, up=sl.normal, caps=True, colour_fn=chain(straw_patches, mfn),
             uv_scale=0.9)
        # gable verges: rolls running down each end
        for xe in (sl.x0 + 0.06, sl.x1 - 0.06):
            m = 9
            pts = [sl.P(xe, 0.3 + (sl.slope_len - 0.35) * j / (m - 1), thick * 0.45) for j in range(m)]
            tube(B["thatch"], pts, (0.24, 0.26), straw(0.3), seg=7, up=(1, 0, 0), caps=True, colour_fn=mfn,
                 uv_scale=0.9)
    # block ridge
    s0 = slopes[0]
    rx0, rx1 = s0.x0 + 0.25, s0.x1 - 0.25
    n = 18
    xs = np.linspace(rx0, rx1, n)
    ridge_col = vary("#dcbd72", 0.04)
    top_z = None
    for i, x in enumerate(xs):
        pass
    pts = []
    for x in xs:
        p = s0.P(x, 0.0, thick + 0.12)
        pts.append(p)
    top_z = pts[n // 2][2] + 0.26
    tube(B["thatch"], pts, (0.62, 0.34), ridge_col, seg=10, up=(0, 0, 1), caps=True, uv_scale=0.9)
    if ridge_pattern:
        for sl in slopes:
            # scalloped / pointed cut edge of the block ridge: a row of points along each side
            x = rx0 + 0.1
            while x < rx1 - 0.2:
                wv = 0.5
                p = sl.P(x + wv / 2, 0.62, thick + 0.1)
                poly = [(-wv / 2, 0.0), (wv / 2, 0.0), (0.0, -0.4)]
                Rr = sl.R()
                # prism lies in local X/Z: rotate so its "down" runs down the slope
                Rp = Rr @ np.array(Euler((-math.pi / 2, 0, 0), "XYZ").to_matrix())
                prism(B["thatch"], [(a, -bq) for a, bq in poly][::-1], 0.12, Rp, p, vary("#c9a35a", 0.05))
                x += wv
            # liggers: hazel rods along the ridge, and crossed spars between them
            for off_s in (0.22, 0.58):
                pts = [sl.P(x, off_s, thick + 0.18 - off_s * 0.12) for x in np.linspace(rx0 + 0.1, rx1 - 0.1, 10)]
                tube(B["wood"], pts, 0.025, vary("#b98552", 0.06), seg=5, up=sl.normal)
            x = rx0 + 0.15
            k = 0
            while x < rx1 - 0.35:
                a = sl.P(x, 0.22, thick + 0.17)
                b = sl.P(x + 0.3, 0.58, thick + 0.12)
                if k % 2:
                    a = sl.P(x, 0.58, thick + 0.12)
                    b = sl.P(x + 0.3, 0.22, thick + 0.17)
                rod(B["wood"], a, b, 0.02, 0.02, vary("#b98552", 0.06), seg=4)
                x += 0.3
                k += 1
    return slopes, top_z


def turf_roof(B, slopes, thick=0.22, moss=0.5, flowers=True, end_pad=0.3, grass_n=160):
    """Sod roof: birch bark lip curling at the eaves, a lumpy turf mat, grass tufts and a few flowers."""
    for sl in slopes:
        # birch bark edge
        xs = np.linspace(sl.x0 - end_pad, sl.x1 + end_pad, 10)
        for a, b in zip(xs, xs[1:]):
            p = sl.P((a + b) / 2, sl.slope_len + 0.03, 0.02)
            box(B["bark"], (b - a, 0.18, 0.03), p, R=sl.R(-0.5), colour=vary("#d8cdb8", 0.05), bevel=0.01)
        # turf mat: a displaced sheet
        nx, ns = 16, 8
        P, N, C = [], [], []
        for j in range(ns + 1):
            for i in range(nx + 1):
                x = sl.x0 - end_pad + (sl.x1 - sl.x0 + 2 * end_pad) * i / nx
                s = sl.slope_len * j / ns
                h = thick * (0.7 + 0.5 * fbm(x * 3.1, s * 3.3, 4 + sl.side) / 2.2)
                edge = smoothstep(0, 0.4, min(i, nx - i) / nx * 6)
                p = sl.P(x, s, 0.04 + h * (0.6 + 0.4 * edge))
                P.append(p)
                N.append(sl.normal)
                g = mix(srgb("#7a8f3a"), srgb("#3f6b32"), float(np.clip(0.5 + 0.45 * fbm(x * 1.7, s * 1.9, 9), 0, 1)))
                g = mix(g, srgb("#9a9a4a"), float(np.clip(0.5 * fbm(x * 2.9, s * 2.3, 2) + 0.1, 0, 0.7)) * moss)
                C.append(np.clip(g * rng.uniform(0.92, 1.08), 0, 1))
        faces = []
        for j in range(ns):
            for i in range(nx):
                a = j * (nx + 1) + i
                f = (a, a + 1, a + nx + 2, a + nx + 1)
                if sl.side > 0:
                    f = f[::-1]
                faces.append(f)
        P = np.array(P)
        # make winding outward (up)
        fp = P[list(faces[0])]
        if np.dot(face_normal(fp), sl.normal) < 0:
            faces = [f[::-1] for f in faces]
        add_world(B["ground"], P, faces, C, vnors=N, vuvs=[(p[0] / 1.5, p[1] / 1.5 + p[2] / 1.5) for p in P])
        # the cut earth edge at the eave
        xs = np.linspace(sl.x0 - end_pad, sl.x1 + end_pad, 8)
        for a, b in zip(xs, xs[1:]):
            p = sl.P((a + b) / 2, sl.slope_len - 0.05, thick * 0.5)
            box(B["ground"], (b - a + 0.04, 0.14, thick * 0.9), p, R=sl.R(), colour=vary("#5a3a26", 0.08),
                bevel=0.04, jitter=0.02)
        # grass tufts
        for k in range(grass_n):
            x = rng.uniform(sl.x0 - end_pad + 0.1, sl.x1 + end_pad - 0.1)
            s = rng.uniform(0.15, sl.slope_len - 0.05)
            base = sl.P(x, s, thick * 0.9)
            tuft(B, base, rng.uniform(0.18, 0.4), blades=5, spread=0.07,
                 colour=mix(srgb("#7fc24a"), srgb("#c9b45a"), rng.random() * 0.6))
        # some tufts hang over the eave
        for k in range(28):
            x = rng.uniform(sl.x0 - end_pad + 0.1, sl.x1 + end_pad - 0.1)
            base = sl.P(x, sl.slope_len - 0.02, thick * 0.6)
            droop = sl.down * 0.25 - np.array([0, 0, 0.2])
            for q in range(4):
                tip = base + droop * rng.uniform(0.6, 1.3) + np.array([rng.uniform(-0.08, 0.08), 0, 0])
                blade(B, base + [rng.uniform(-0.05, 0.05), 0, 0], tip, 0.03, srgb("#4e9a3c"))
        if flowers:
            for k in range(40):
                x = rng.uniform(sl.x0, sl.x1)
                s = rng.uniform(0.3, sl.slope_len - 0.3)
                p = sl.P(x, s, thick * 1.0 + 0.2)
                star(B["flower"], p, 0.08, vary(rng.choice([FLOWERS["daisy"], FLOWERS["buttercup"],
                                                             FLOWERS["lavender"]]), 0.05))


# --- grass and plants -----------------------------------------------------------------------------------------------


def blade(B, base, tip, w, colour, mat="grass"):
    base, tip = np.asarray(base, float), np.asarray(tip, float)
    d = tip - base
    side = np.cross(d, [0, 0, 1.0])
    if np.linalg.norm(side) < 1e-5:
        side = np.array([1.0, 0, 0])
    side = side / np.linalg.norm(side) * w / 2
    mid = base + d * 0.5 + np.array([0, 0, np.linalg.norm(d) * 0.08])
    pts = np.array([base - side, base + side, mid + side * 0.6, mid - side * 0.6, tip])
    dark = np.asarray(colour) * 0.55
    tipc = np.clip(mix(colour, srgb("#c4e36a"), 0.35) * 1.05, 0, 1)
    cols = [dark, dark, mix(dark, tipc, 0.5), mix(dark, tipc, 0.5), tipc]
    up = np.array([0, 0, 1.0])
    add_world(B[mat], pts, [(0, 1, 2, 3), (3, 2, 4)], cols, vnors=[up] * 5,
              vuvs=[(0, 0), (1, 0), (1, 0.5), (0, 0.5), (0.5, 1)])


def tuft(B, base, height, blades=6, spread=0.06, colour=None):
    colour = colour if colour is not None else srgb("#4e9a3c")
    for k in range(blades):
        a = rng.uniform(0, 2 * math.pi)
        lean = rng.uniform(0.15, 0.45) * height
        p = np.asarray(base) + [rng.uniform(-spread, spread), rng.uniform(-spread, spread), -0.02]
        tip = p + [math.cos(a) * lean, math.sin(a) * lean, height * rng.uniform(0.7, 1.15)]
        blade(B, p, tip, rng.uniform(0.035, 0.055), np.clip(colour * rng.uniform(0.85, 1.12), 0, 1))


def ground_tufts(B, centre, radius, n, exclude=None, height=(0.15, 0.35), ring=None):
    """Grass tufts scattered on the ground around an asset, avoiding exclude(x, y) -> True areas."""
    k = 0
    tries = 0
    while k < n and tries < n * 20:
        tries += 1
        a = rng.uniform(0, 2 * math.pi)
        r = radius * math.sqrt(rng.random()) if ring is None else rng.uniform(*ring)
        x, y = centre[0] + r * math.cos(a), centre[1] + r * math.sin(a)
        if exclude and exclude(x, y):
            continue
        col = mix(srgb(rng.choice(["#4e9a3c", "#2e6b3a", "#7fc24a"])), srgb("#c4e36a"), rng.random() * 0.25)
        tuft(B, (x, y, 0.0), rng.uniform(*height), blades=rng.randint(4, 7), colour=col)
        k += 1


def herb(B, p, kind="sage", s=1.0):
    """A small herb plant: sage (grey-green mound), lavender (spikes), rosemary (needles), chamomile (daisies),
    parsley (bright mound)."""
    p = np.asarray(p, float)
    if kind == "lavender":
        for k in range(9):
            a = rng.uniform(0, 6.28)
            tip = p + [math.cos(a) * 0.12 * s, math.sin(a) * 0.12 * s, 0.32 * s * rng.uniform(0.8, 1.1)]
            rod(B["foliage"], p + [0, 0, 0.02], tip, 0.012, 0.008, vary("#5f7f5a", 0.08), seg=4, caps=False)
            blob(B["flower"], tip, (0.025 * s, 0.025 * s, 0.06 * s), vary(FLOWERS["lavender"], 0.08))
        blob(B["foliage"], p + [0, 0, 0.05 * s], (0.12 * s, 0.12 * s, 0.07 * s), vary("#7f9a7a", 0.06))
    elif kind == "chamomile":
        blob(B["foliage"], p + [0, 0, 0.06 * s], (0.11 * s, 0.11 * s, 0.08 * s), vary("#4e9a3c", 0.08))
        for k in range(6):
            q = p + [rng.uniform(-0.09, 0.09) * s, rng.uniform(-0.09, 0.09) * s, 0.14 * s + rng.uniform(0, 0.05)]
            star(B["flower"], q, 0.035 * s, vary(FLOWERS["daisy"], 0.04))
    else:
        col = {"sage": "#8aa080", "rosemary": "#4f6f4a", "parsley": "#5fae3c", "mint": "#4e9a3c",
               "thyme": "#6f8a52"}.get(kind, "#4e9a3c")
        centre = p + [0, 0, 0.05 * s]
        for k in range(4):
            q = p + [rng.uniform(-0.07, 0.07) * s, rng.uniform(-0.07, 0.07) * s, 0.07 * s + rng.uniform(0, 0.05) * s]
            blob(B["foliage"], q, (0.08 * s, 0.08 * s, 0.07 * s), vary(col, 0.08), subdiv=1, flat=False,
                 centre=centre, normal_soft=0.4)


def flower_pot(B, p, r=0.13, h=0.2, plant="sage", colour="#b5603e"):
    p = np.asarray(p, float)
    cylinder(B["stone"], p, r * 0.75, r, h, vary(colour, 0.08), seg=10, cap_colour=srgb("#5a3a26"))
    cylinder(B["stone"], p + [0, 0, h - 0.04], r + 0.015, r + 0.02, 0.05, vary(colour, 0.06), seg=10, caps=False)
    if plant:
        herb(B, p + [0, 0, h - 0.02], plant, s=r / 0.13)


# --- props ----------------------------------------------------------------------------------------------------------


def barrel(B, p, scale=1.0, open_top=None, hoops=4):
    h, r = 0.95 * scale, 0.29 * scale
    cylinder(B["wood"], p, r, r, h, vary("#8a5a34", 0.1, 0.02), seg=14, smooth=False, bulge=0.05 * scale, rings=4,
             cap_colour=vary("#6b4a2e", 0.06))
    for v in (0.1, 0.9, 0.32, 0.68)[:hoops]:
        rr = r + 0.05 * scale * math.sin(math.pi * v) + 0.012
        cylinder(B["metal"], (p[0], p[1], p[2] + h * v - 0.03), rr, rr, 0.06, srgb("#3a3a40"), seg=14, caps=False)
    if open_top == "water":
        cylinder(B["water"], (p[0], p[1], p[2] + h - 0.06), r - 0.02, r - 0.02, 0.02, srgb("#1f5a73"), seg=14)


def crate(B, p, s=0.7, yaw=0.0, colour="#b98552", fill=None):
    p = np.asarray(p, float)
    box(B["wood"], (s - 0.04, s - 0.04, s - 0.04), p + np.array([0, 0, s / 2]), (0, 0, yaw), vary(colour, 0.08),
        bevel=0.02)
    c = vary("#8a5a34", 0.08)
    R, _ = transform((0, 0, yaw))
    for a in (-1, 1):
        for bsgn in (-1, 1):
            off = R @ np.array([a * (s / 2 - 0.04), bsgn * (s / 2 - 0.04), 0])
            box(B["wood"], (0.09, 0.09, s), p + off + [0, 0, s / 2], (0, 0, yaw), c, bevel=0.012)
    for z in (0.06, s - 0.06):
        for ang in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
            off = R @ np.array([math.cos(ang) * (s / 2 - 0.01), math.sin(ang) * (s / 2 - 0.01), 0])
            box(B["wood"], (s, 0.03, 0.1), p + off + [0, 0, z], (0, 0, yaw + ang + math.pi / 2), c, bevel=0.01)


def open_crate(B, p, w=0.6, d=0.42, h=0.3, yaw=0.0, fill=None, fill_cols=None):
    """A slatted open crate (top open) heaped with produce: fill in 'apples', 'cabbage', 'fish', 'roll', None."""
    p = np.asarray(p, float)
    R, _ = transform((0, 0, yaw))
    c = vary("#b98552", 0.08)
    box(B["wood"], (w, d, 0.03), p + [0, 0, 0.03], (0, 0, yaw), c * 0.9, bevel=0.01)
    for k in range(3):
        z = 0.06 + k * (h - 0.06) / 3 + (h - 0.06) / 6
        for sgn in (-1, 1):
            off = R @ np.array([0, sgn * (d / 2 - 0.015), 0])
            box(B["wood"], (w, 0.025, (h - 0.06) / 3 - 0.02), p + off + [0, 0, z], (0, 0, yaw), vary(c, 0.06),
                bevel=0.006)
            off = R @ np.array([sgn * (w / 2 - 0.015), 0, 0])
            box(B["wood"], (0.025, d, (h - 0.06) / 3 - 0.02), p + off + [0, 0, z], (0, 0, yaw), vary(c, 0.06),
                bevel=0.006)
    for a in (-1, 1):
        for b_ in (-1, 1):
            off = R @ np.array([a * (w / 2 - 0.02), b_ * (d / 2 - 0.02), 0])
            box(B["wood"], (0.045, 0.045, h + 0.02), p + off + [0, 0, h / 2 + 0.01], (0, 0, yaw), c * 0.8,
                bevel=0.008)
    if fill:
        for k in range(int(w * d / 0.012)):
            q = p + R @ np.array([rng.uniform(-w / 2 + 0.06, w / 2 - 0.06), rng.uniform(-d / 2 + 0.06, d / 2 - 0.06),
                                  0]) + [0, 0, h - 0.02 + rng.uniform(0, 0.06)]
            if fill == "apples":
                blob(B["flower"], q, (0.045, 0.045, 0.042), vary(rng.choice(fill_cols or ["#c23a2c", "#d9502f",
                     "#9fbf3a", "#e0662f"]), 0.08), subdiv=1, jitter=0.05)
            elif fill == "cabbage":
                blob(B["foliage"], q, (0.08, 0.08, 0.07), vary(rng.choice(["#7fc24a", "#8cc34a", "#9fcf6a"]), 0.06),
                     subdiv=1)
                if rng.random() < 0.3:
                    break
            elif fill == "fish":
                fish(B, q, rng.uniform(0, 6.28), 0.28)
            elif fill == "bread":
                blob(B["wood"], q, (0.08, 0.07, 0.05), vary("#c98a46", 0.08), subdiv=1, jitter=0.05)


def fish(B, p, yaw, L=0.32, hang=False):
    """A fish: a flattened silver-brown body and a tail. hang=True: hangs head-down from p."""
    p = np.asarray(p, float)
    col = mix(vary("#93a3b5", 0.06), srgb("#8a6a4a"), rng.uniform(0.0, 0.4))
    if hang:
        blob(B["metal" if False else "foliage"], p - [0, 0, L * 0.45], (L * 0.12, L * 0.05, L * 0.42), col,
             subdiv=1, rot=(0, 0, yaw), jitter=0.03)
        blob(B["foliage"], p - [0, 0, L * 0.02], (L * 0.12, L * 0.03, L * 0.1), col * 0.85, subdiv=1,
             rot=(0, 0, yaw), jitter=0.05)
    else:
        blob(B["foliage"], p, (L * 0.42, L * 0.12, L * 0.06), col, subdiv=1, rot=(0, 0, yaw), jitter=0.03)
        R, _ = transform((0, 0, yaw))
        blob(B["foliage"], p + R @ np.array([-L * 0.5, 0, 0]), (L * 0.1, L * 0.12, L * 0.03), col * 0.85, subdiv=1,
             rot=(0, 0, yaw), jitter=0.05)


def sack(B, p, s=1.0, colour="#c9b48a", yaw=0.0):
    p = np.asarray(p, float)
    blob(B["cloth"], p + [0, 0, 0.22 * s], (0.22 * s, 0.18 * s, 0.24 * s), vary(colour, 0.06), subdiv=2, jitter=0.08,
         rot=(0, 0, yaw))
    blob(B["cloth"], p + [0, 0, 0.47 * s], (0.08 * s, 0.07 * s, 0.07 * s), vary(colour, 0.06) * 0.9, subdiv=1,
         jitter=0.1)


def woodpile(B, p, n_rows=4, length=1.0, axis_yaw=0.0, count0=6):
    R, _ = transform((0, 0, axis_yaw))
    for r in range(n_rows):
        count = count0 - r
        for k in range(count):
            off = R @ np.array([-length / 2 + rng.uniform(-0.05, 0.05), (k - (count - 1) / 2) * 0.27, 0])
            z = p[2] + 0.13 + r * 0.23
            Rr = R @ np.array(Euler((0, math.pi / 2, 0), "XYZ").to_matrix())
            cylinder(B["wood"], np.array([p[0], p[1], z]) + off, 0.12 + rng.uniform(-0.02, 0.02),
                     0.12, length, vary("#5a3a26", 0.1), seg=8, R=Rr, cap_colour=vary("#d39a62", 0.08))


def lantern(B, p, lit=True, bracket_dir=None, scale=1.0):
    p = np.asarray(p, float)
    s = scale
    if bracket_dir is not None:
        d = np.asarray(bracket_dir, float)
        beam(B["metal"], p - d * 0.35 + [0, 0, 0.3 * s], p + [0, 0, 0.3 * s], 0.03, 0.03, srgb(IRON[0]))
        beam(B["metal"], p - d * 0.35 + [0, 0, 0.05], p - d * 0.12 + [0, 0, 0.3 * s], 0.02, 0.02, srgb(IRON[0]))
    box(B["metal"], (0.2 * s, 0.2 * s, 0.04 * s), p + [0, 0, 0.17 * s], colour=srgb(IRON[0]), bevel=0.01)
    cylinder(B["metal"], p + [0, 0, 0.19 * s], 0.09 * s, 0.02 * s, 0.1 * s, srgb(IRON[0]), seg=6)
    box(B["lamp" if lit else "glass"], (0.15 * s, 0.15 * s, 0.24 * s), p, colour=srgb("#ffd27a" if lit else GLASS),
        bevel=0.01)
    for a in (-1, 1):
        for b_ in (-1, 1):
            box(B["metal"], (0.025, 0.025, 0.26 * s), p + [a * 0.08 * s, b_ * 0.08 * s, 0], colour=srgb(IRON[1]),
                bevel=0.004)
    box(B["metal"], (0.2 * s, 0.2 * s, 0.04 * s), p - [0, 0, 0.14 * s], colour=srgb(IRON[0]), bevel=0.01)


def wheel(B, centre, axis, r=0.55, spokes=10, tyre=True, colour="#8a5a34", width=0.08):
    """A spoked cart wheel: rim of felloe segments, hub, spokes, an iron tyre."""
    centre = np.asarray(centre, float)
    ax = np.asarray(axis, float)
    ax = ax / np.linalg.norm(ax)
    u = np.cross(ax, [0, 0, 1.0])
    if np.linalg.norm(u) < 1e-3:
        u = np.cross(ax, [1.0, 0, 0])
    u /= np.linalg.norm(u)
    v = np.cross(ax, u)
    n = 12
    rim = [centre + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * (r - 0.05)
           for k in range(n + 1)]
    col = vary(colour, 0.08)
    for a, b in zip(rim, rim[1:]):
        beam(B["wood"], a, b, width, 0.1, col * rng.uniform(0.92, 1.05), up=ax, bevel=0.015)
    if tyre:
        rim2 = [centre + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r
                for k in range(n + 1)]
        for a, b in zip(rim2, rim2[1:]):
            beam(B["metal"], a, b, width + 0.01, 0.025, srgb(IRON[1]), up=ax, bevel=0.006)
    for k in range(spokes):
        a = 2 * math.pi * (k + 0.5) / spokes
        d = u * math.cos(a) + v * math.sin(a)
        rod(B["wood"], centre + d * 0.09, centre + d * (r - 0.08), 0.022, 0.018, col * 0.95, seg=5, caps=False)
    rod(B["wood"], centre - ax * 0.12, centre + ax * 0.12, 0.1, 0.085, vary("#5a3a26", 0.06), seg=10)
    rod(B["metal"], centre - ax * 0.13, centre - ax * 0.09, 0.105, 0.105, srgb(IRON[0]), seg=10)


def bench(B, p, yaw=0.0, L=1.5, colour="#8a5a34", back=False, cushion=None):
    p = np.asarray(p, float)
    R, _ = transform((0, 0, yaw))
    ux, uy = R @ np.array([1.0, 0, 0]), R @ np.array([0, 1.0, 0])
    col = vary(colour, 0.06)
    for k, dy in enumerate((-0.11, 0.11)):
        box(B["wood"], (L, 0.2, 0.06), p + uy * dy + [0, 0, 0.44], (0, 0, yaw + rng.uniform(-0.01, 0.01)),
            vary(col, 0.05), bevel=0.012)
    for sgn in (-1, 1):
        for dy in (-0.15, 0.15):
            q = p + ux * sgn * (L / 2 - 0.15) + uy * dy
            beam(B["wood"], q + [0, 0, 0.0], q + [0, 0, 0.42] - uy * dy * 0.3, 0.07, 0.07, col * 0.9, up=ux)
        box(B["wood"], (0.06, 0.4, 0.06), p + ux * sgn * (L / 2 - 0.15) + [0, 0, 0.2], (0, 0, yaw), col * 0.85,
            bevel=0.01)
    if back:
        for sgn in (-1, 1):
            q = p + ux * sgn * (L / 2 - 0.15) + uy * 0.17
            beam(B["wood"], q + [0, 0, 0.4], q + uy * 0.08 + [0, 0, 0.9], 0.06, 0.06, col * 0.9, up=ux)
        for z in (0.62, 0.82):
            box(B["wood"], (L - 0.1, 0.04, 0.12), p + uy * (0.21 + (z - 0.4) * 0.16) + [0, 0, z],
                (math.radians(-10), 0, yaw), vary(col, 0.05), bevel=0.01)
    if cushion is not None:
        box(B["cloth"], (0.5, 0.36, 0.08), p - ux * 0.3 + [0, 0, 0.51], (0, 0, yaw + 0.05), vary(cushion, 0.05),
            bevel=0.035)


def bucket(B, p, r=0.16, h=0.3, colour="#8a5a34"):
    p = np.asarray(p, float)
    cylinder(B["wood"], p, r * 0.85, r, h, vary(colour, 0.08), seg=10, smooth=False, cap_colour=vary("#5a3a26", 0.05))
    for v in (0.2, 0.8):
        rr = r * (0.85 + 0.15 * v) + 0.008
        cylinder(B["metal"], p + [0, 0, h * v - 0.015], rr, rr, 0.03, srgb(IRON[1]), seg=10, caps=False)


def rope_coil(B, p, r=0.22, turns=4, thick=0.025, colour="#c9a774"):
    p = np.asarray(p, float)
    pts = []
    for k in range(turns * 14 + 1):
        a = 2 * math.pi * k / 14
        rr = r - (k / 14) * 0.02
        pts.append(p + [rr * math.cos(a), rr * math.sin(a), thick + (k / 14) * thick * 1.6])
    tube(B["cloth"], pts, thick, vary(colour, 0.05), seg=5)


def hang_line(p0, p1, sag, n=10):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    return np.array([p0 + (p1 - p0) * t - np.array([0, 0, sag * 4 * t * (1 - t)]) for t in np.linspace(0, 1, n)])


def cloth_sheet(B, top_left, top_right, height, colour, n=(6, 6), sag=0.04, wave=0.04, mat="cloth", stripes=None,
                colour_fn=None):
    """A hanging cloth (washing, awning valance): a grid from a top edge down by height, with gentle folds."""
    a, b = np.asarray(top_left, float), np.asarray(top_right, float)
    nx, nz = n
    across = b - a
    outn = np.cross(across, [0, 0, 1.0])
    outn = outn / np.linalg.norm(outn)
    P, C, UV = [], [], []
    ph = rng.uniform(0, 6.28)
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            p = a + across * u - np.array([0, 0, height * v]) - np.array([0, 0, sag * 4 * u * (1 - u)])
            p = p + outn * (wave * math.sin(u * 7 + ph) * (0.3 + v))
            P.append(p)
            col = colour
            if stripes:
                col = stripes[int(u * len(stripes) * 2) % len(stripes)]
            C.append(np.asarray(col) * (0.92 + 0.08 * math.sin(u * 7 + ph)))
            UV.append((u * np.linalg.norm(across), -v * height))
    P = np.array(P)
    if colour_fn:
        C = colour_fn(P, np.array(C))
    faces = []
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + nx + 1, k + nx + 2, k + 1))
    add_world(B[mat], P, faces, C, vuvs=UV)


# --- trees ----------------------------------------------------------------------------------------------------------


def tree(B, p, height=5.0, seed=1, crown=1.0, leaf_ramp=("#2a5a3a", "#3f7f3a", "#4e9a3c"), fruit=None, lean=(0.1, 0)):
    """A branching tree: a slightly twisted trunk with root flare, two or three levels of tapering branches, and a
    lumpy crown of leaf clumps sitting on the branch ends (light top, dark underside, soft normals).
    Returns the list of first-level branch (start, end) segments, for swings and such."""
    r = random.Random(seed)
    p = np.asarray(p, float)
    bark = vary("#5a3a26", 0.06)
    trunk_r = 0.2 * height / 5
    n = 7
    pts = []
    for k in range(n + 1):
        v = k / n
        pts.append(p + np.array([lean[0] * v * v * height + 0.06 * math.sin(v * 5 + seed),
                                 lean[1] * v * v * height + 0.05 * math.cos(v * 4 + seed), v * height * 0.62]))
    rad = [trunk_r * (1.35 - 0.55 * (k / n)) * (1 + 0.45 * smoothstep(0.25, 0.0, k / n)) for k in range(n + 1)]
    tube(B["bark"], pts, rad, bark, seg=9, uv_scale=0.6)
    # root flare
    for k in range(5):
        a = 2 * math.pi * k / 5 + r.uniform(-0.3, 0.3)
        d = np.array([math.cos(a), math.sin(a), 0])
        tube(B["bark"], [p + [0, 0, 0.45], p + d * 0.35 + [0, 0, 0.12], p + d * 0.7 - [0, 0, 0.05]],
             [trunk_r * 0.6, trunk_r * 0.4, trunk_r * 0.15], bark, seg=6, uv_scale=0.6)
    top = pts[-1]
    centre = top + np.array([0, 0, height * 0.18])
    ends, firsts = [], []

    def branch(a, d, length, rr, level):
        b_ = a + d * length
        mid = (a + b_) / 2 + np.array([r.uniform(-0.1, 0.1), r.uniform(-0.1, 0.1), r.uniform(0, 0.15)])
        tube(B["bark"], [a, mid, b_], [rr, rr * 0.8, rr * 0.55], bark, seg=6 if level == 0 else 5, uv_scale=0.6)
        if level == 0:
            firsts.append((a, b_))
        if level >= 2 or length < 0.5:
            ends.append(b_)
            return
        for k in range(2 if level else 3):
            nd = d + np.array([r.uniform(-0.7, 0.7), r.uniform(-0.7, 0.7), r.uniform(0.1, 0.6)])
            nd /= np.linalg.norm(nd)
            branch(b_, nd, length * r.uniform(0.55, 0.7), rr * 0.6, level + 1)

    k0 = r.uniform(0, 6.28)
    for k in range(4):
        a = k0 + 2 * math.pi * k / 4 + r.uniform(-0.3, 0.3)
        start = pts[n - 2 + (k % 2)]
        d = np.array([math.cos(a), math.sin(a), r.uniform(0.5, 0.9)])
        d /= np.linalg.norm(d)
        branch(start, d, height * 0.3 * crown, trunk_r * 0.55, 0)
    lo = min(e[2] for e in ends) - 0.6
    hi = max(e[2] for e in ends) + 1.0

    def leaf_colour(world, base):
        t = np.clip((world[:, 2] - lo) / (hi - lo), 0, 1)[:, None]
        lit = mix(base, srgb("#8cc34a"), 0.5)
        return mix(base * 0.62, lit, t)

    ccentre = np.mean(ends, 0)
    for e in ends:
        for q in range(2):
            rr = r.uniform(0.55, 0.85) * height / 5 * crown
            pp = e + np.array([r.uniform(-0.3, 0.3), r.uniform(-0.3, 0.3), r.uniform(0.0, 0.35)])
            shade = vary(r.choice(leaf_ramp), 0.06)
            blob(B["leaf"], pp, (rr, rr, rr * 0.85), shade, subdiv=2, jitter=0.12, flat=False, centre=ccentre,
                 colour_fn=leaf_colour, normal_soft=0.3)
            if fruit:
                for f in range(3):
                    d = np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.6, 0.6)])
                    d /= np.linalg.norm(d)
                    blob(B["flower"], pp + d * rr * 0.92, (0.07, 0.07, 0.07), vary(fruit, 0.08), subdiv=1)
    # a few inner clumps fill the crown
    for k in range(4):
        pp = ccentre + np.array([r.uniform(-0.5, 0.5), r.uniform(-0.5, 0.5), r.uniform(0, 0.4)])
        rr = height * 0.2 * crown
        blob(B["leaf"], pp, (rr, rr, rr * 0.8), vary(leaf_ramp[0], 0.05), subdiv=2, jitter=0.1, flat=False,
             centre=ccentre, colour_fn=leaf_colour, normal_soft=0.3)
    return firsts


# --- chimneys -------------------------------------------------------------------------------------------------------


def chimney(B, cx, cy, z0, top, w=0.9, d=0.7, ramp=None, brick=False, soot=0.7, lean=0.0, pot=True):
    """A coursed chimney stack from z0 to top, blackened at the top, with a cap and a clay pot."""
    z = z0
    row = 0
    fn = soot_fn(top - 1.0, top + 0.1, soot)
    while z < top:
        bh = 0.13 if brick else rng.uniform(0.18, 0.26)
        dx = lean * (z - z0)
        for face in range(4):
            ang = face * math.pi / 2
            ln = w if face % 2 == 0 else d
            ox = d / 2 if face % 2 == 0 else w / 2
            nx_, ny_ = math.cos(ang - math.pi / 2), math.sin(ang - math.pi / 2)
            ex, ey = math.cos(ang), math.sin(ang)
            s = -ln / 2 + (0.14 if row % 2 else 0.0) - 0.12
            while s < ln / 2 + 0.1:
                bl = min(0.27 if brick else rng.uniform(0.25, 0.42), ln / 2 + 0.12 - s)
                a = max(s, -ln / 2 - 0.06)
                e = min(s + bl, ln / 2 + 0.06)
                if e - a > 0.05:
                    if brick:
                        c = vary("#a24a33", 0.12, 0.03) if rng.random() < 0.75 else stone_colour()
                    else:
                        c = stone_colour(ramp or STONE_WARM)
                    Rb = np.array(Euler((0, 0, ang), "XYZ").to_matrix()) @ np.array(
                        Euler((math.pi / 2, rng.uniform(-0.02, 0.02), 0), "XYZ").to_matrix())
                    slab(B["stone"], (e - a - 0.012, bh - 0.012, 0.13),
                         (cx + dx + nx_ * (ox - 0.06) + ex * (a + e) / 2, cy + ny_ * (ox - 0.06) + ey * (a + e) / 2,
                          z + bh / 2), R=Rb, colour=c, bevel=0.018 if brick else 0.035, colour_fn=fn)
                s += bl
        z += bh
        row += 1
    dx = lean * (top - z0)
    box(B["stone"], (w + 0.18, d + 0.18, 0.12), (cx + dx, cy, top + 0.06), colour=stone_colour(), bevel=0.03,
        colour_fn=fn)
    box(B["stone"], (w - 0.1, d - 0.1, 0.6), (cx + dx, cy, top - 0.25), colour=srgb("#2e2622"), bevel=0.01)
    if pot:
        cylinder(B["roof"], (cx + dx, cy, top + 0.1), 0.16, 0.12, 0.38, vary("#a24a33", 0.06), seg=10,
                 cap_colour=srgb("#2e2622"), colour_fn=soot_fn(top + 0.3, top + 0.5, 0.6))


# --- the asset: build, export, preview ------------------------------------------------------------------------------


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    opts = {"render": True, "out": None, "samples": 48, "only": None}
    rest = []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--no-render":
            opts["render"] = False
        elif a == "--only":
            opts["only"] = argv[i + 1].split(",")
            i += 1
        elif a == "--samples":
            opts["samples"] = int(argv[i + 1])
            i += 1
        else:
            rest.append(a)
        i += 1
    if rest:
        opts["out"] = rest[0]
    return opts


class Builders(dict):
    def __init__(self, asset, prefix=None):
        super().__init__()
        self.asset = asset
        self.prefix = prefix or asset.name

    def __missing__(self, key):
        if key not in MATERIALS:
            raise KeyError(f"unknown material {key}")
        mat = bpy.data.materials.get(key) or material(key, **MATERIALS[key])
        b = Builder(f"{self.prefix}-{key}", mat)
        self[key] = b
        return b


class Asset:
    """One asset built alone in an empty scene: add pieces to A.B[<material>], add empties with A.empty(), then
    A.finish() builds the meshes, parents them to a root empty named after the asset, saves the .blend, exports the
    .glb and renders the two preview images."""

    def __init__(self, name, script_file, seed=7):
        self.name = name
        self.opts = parse_args()
        # each asset writes into its own folder next to kit.py (a family script can build several assets)
        self.out_dir = self.opts["out"] or os.path.join(HERE, name)
        self.tex_dir = os.path.join(HERE, "textures")
        reseed(seed)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        make_textures(self.tex_dir)
        self.B = Builders(self)
        self.empties = []
        self.pieces = []  # (name, layout location, Builders) for assets that are a set of separate pieces
        self.villager = None  # where the 1.6 m scale box stands in the previews
        self.preview_scale = 1.0  # < 1 frames small things tighter
        self.preview_water = None  # (water z, ground z): previews show water at that level over a lowered ground

    def piece(self, name, loc=(0, 0, 0)):
        """Starts a separate piece of a set (e.g. one fence section). Build it around its own origin with the
        returned builders; in the file it becomes an empty named after the piece, at loc, holding its meshes."""
        B = Builders(self, prefix=f"{self.name}-{name}")
        self.pieces.append((name, np.asarray(loc, float), B))
        return B

    def empty(self, name, loc):
        self.empties.append((name, np.asarray(loc, float)))

    def all_builders(self):
        return [b for b in self.B.values() if b.faces] + [b for _, _, P in self.pieces for b in P.values()
                                                          if b.faces]

    def world_bounds(self):
        pts = [np.asarray(b.verts) for b in self.B.values() if b.faces]
        pts += [np.asarray(b.verts) + loc for _, loc, P in self.pieces for b in P.values() if b.faces]
        allp = np.concatenate(pts)
        return allp.min(0), allp.max(0)

    def sub(self):
        """A separate set of builders for a part modelled in its own frame; merge() it in afterwards."""
        return Builders(self)

    def merge(self, sub, rot_z=0.0, loc=(0, 0, 0)):
        """Adds a sub's pieces, turned by rot_z about Z and moved to loc."""
        R = np.array(Euler((0, 0, rot_z), "XYZ").to_matrix())
        t = np.asarray(loc, float)
        for key, b in sub.items():
            if not b.faces:
                continue
            V = np.asarray(b.verts, float) @ R.T + t
            N = np.asarray(b.nors, float) @ R.T
            self.B[key].add(V, b.faces, b.uvs, b.cols, [tuple(n) for n in N])

    def rotate_z(self, angle):
        """Turns everything built so far about Z (for buildings modelled along another axis)."""
        R = np.array(Euler((0, 0, angle), "XYZ").to_matrix())
        for b in self.B.values():
            if b.verts:
                b.verts = [tuple(R @ np.asarray(v)) for v in b.verts]
                b.nors = [tuple(R @ np.asarray(n)) for n in b.nors]
        self.empties = [(n, R @ p) for n, p in self.empties]
        if self.villager is not None:
            self.villager = R @ self.villager

    def deform(self, fn, eps=1e-3):
        """Bends everything built so far by fn((N,3)) -> (N,3) (crooked walls, leans). Normals follow."""
        for b in self.B.values():
            if not b.verts:
                continue
            V = np.asarray(b.verts, float)
            W = fn(V)
            J = np.zeros((len(V), 3, 3))
            for k in range(3):
                d = np.zeros(3)
                d[k] = eps
                J[:, :, k] = (fn(V + d) - fn(V - d)) / (2 * eps)
            Jinv_t = np.transpose(np.linalg.inv(J), (0, 2, 1))
            corners = [i for f in b.faces for i in f]
            N = np.asarray(b.nors, float)
            N2 = np.einsum("nij,nj->ni", Jinv_t[corners], N)
            N2 /= np.linalg.norm(N2, axis=1, keepdims=True)
            b.verts = [tuple(v) for v in W]
            b.nors = [tuple(n) for n in N2]
        self.empties = [(n, fn(p[None])[0]) for n, p in self.empties]

    def finish(self, close_dir=(1.0, -1.2), close_elev=22, villager_offset=(1.1, 0.0)):
        coll = bpy.data.collections.new(self.name)
        bpy.context.scene.collection.children.link(coll)
        root = bpy.data.objects.new(self.name, None)
        root.empty_display_type = "PLAIN_AXES"
        coll.objects.link(root)
        stats = {"meshes": {}, "triangles": 0}
        objs = []
        groups = [(None, np.zeros(3), self.B)] + list(self.pieces)
        if self.pieces:
            stats["pieces"] = {}
        for pname, ploc, Bs in groups:
            parent = root
            if pname:
                pe = bpy.data.objects.new(pname, None)
                pe.empty_display_type = "PLAIN_AXES"
                pe.location = Vector(ploc)
                coll.objects.link(pe)
                pe.parent = root
                parent = pe
                stats["pieces"][pname] = {"location": [round(float(v), 3) for v in ploc], "triangles": 0}
            for key in sorted(Bs):
                b = Bs[key]
                o = b.build(coll)
                if o is None:
                    continue
                o.parent = parent
                objs.append(o)
                t = b.triangles()
                stats["meshes"][o.name] = t
                stats["triangles"] += t
                if pname:
                    stats["pieces"][pname]["triangles"] += t
        for name, loc in self.empties:
            e = bpy.data.objects.new(name, None)
            e.empty_display_type = "SINGLE_ARROW" if name == "door" else "CUBE"
            e.empty_display_size = 0.3
            e.location = Vector(loc)
            coll.objects.link(e)
            e.parent = root
        lo, hi = self.world_bounds()
        stats["bounds_min"] = [round(float(v), 3) for v in lo]
        stats["bounds_max"] = [round(float(v), 3) for v in hi]
        stats["size"] = [round(float(v), 2) for v in (hi - lo)]
        stats["materials"] = sorted(set(self.B.keys()).union(*[set(P.keys()) for _, _, P in self.pieces]))
        print(f"{self.name}: {stats['triangles']} triangles; size {stats['size']}")
        for k, v in stats["meshes"].items():
            print(f"  {k}: {v}")
        os.makedirs(self.out_dir, exist_ok=True)
        blend = os.path.join(self.out_dir, f"{self.name}.blend")
        glb = os.path.join(self.out_dir, f"{self.name}.glb")
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=blend)
        bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_extras=True,
                                  export_vertex_color="ACTIVE", export_normals=True, export_image_format="AUTO",
                                  use_selection=False)
        import json
        with open(os.path.join(self.out_dir, "stats.json"), "w") as f:
            json.dump(stats, f, indent=1)
        if self.opts["render"]:
            self.render_previews(lo, hi, close_dir, close_elev, villager_offset)
        return stats

    def render_previews(self, lo, hi, close_dir, close_elev, villager_offset):
        scene = bpy.context.scene
        coll = bpy.data.collections.new("preview-only")
        scene.collection.children.link(coll)
        # ground disc so the asset sits on something, and a 1.6 m villager box for scale
        def plain(name, hexcol, rough=0.95):
            m = bpy.data.materials.new(name)
            m.use_nodes = True
            bsdf = m.node_tree.nodes["Principled BSDF"]
            bsdf.inputs["Base Color"].default_value = (*to_linear(srgb(hexcol)), 1)
            bsdf.inputs["Roughness"].default_value = rough
            return m

        gm = plain("preview-ground", "#5f8f45")
        bm = bmesh.new()
        bmesh.ops.create_circle(bm, cap_ends=True, radius=max(30, float(np.max(hi - lo)) * 4), segments=48)
        me = bpy.data.meshes.new("preview-ground")
        bm.to_mesh(me)
        bm.free()
        me.materials.append(gm)
        g = bpy.data.objects.new("preview-ground", me)
        g.location.z = -0.005 if self.preview_water is None else self.preview_water[1]
        coll.objects.link(g)
        if self.preview_water is not None:
            wm = plain("preview-water", "#2f8f9a", 0.1)
            wme = bpy.data.meshes.new("preview-water")
            bmw = bmesh.new()
            bmesh.ops.create_circle(bmw, cap_ends=True, radius=max(30, float(np.max(hi - lo)) * 4), segments=48)
            bmw.to_mesh(wme)
            bmw.free()
            wme.materials.append(wm)
            wo = bpy.data.objects.new("preview-water", wme)
            wo.location.z = self.preview_water[0]
            coll.objects.link(wo)
        vm = plain("preview-villager", "#d0563c", 0.7)
        bpy.ops.mesh.primitive_cube_add(size=1)
        v = bpy.context.active_object
        v.name = "preview-villager-1.6m"
        v.scale = (0.45, 0.3, 1.6)
        door = next((p for n, p in self.empties if n == "door"), None)
        if self.villager is not None:
            vp = self.villager
        elif door is not None:
            vp = door + np.array([villager_offset[0], villager_offset[1], 0])
        else:
            vp = np.array([lo[0] - 0.7, (lo[1] + hi[1]) / 2 + 0.3, 0])  # beside it, away from the close camera
        v.location = (float(vp[0]), float(vp[1]), float(vp[2]) + 0.8)
        v.data.materials.append(vm)
        for c in v.users_collection:
            c.objects.unlink(v)
        coll.objects.link(v)
        # light and world
        world = bpy.data.worlds.new("preview-world")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes["Background"]
        bg.inputs["Color"].default_value = (*to_linear(srgb("#bfe3f5")), 1)
        bg.inputs["Strength"].default_value = 0.6
        sun_d = bpy.data.lights.new("preview-sun", "SUN")
        sun_d.color = tuple(to_linear(srgb("#fff1c9")))
        sun_d.energy = 4.0
        sun_d.angle = math.radians(3)
        sun = bpy.data.objects.new("preview-sun", sun_d)
        el, az = math.radians(48), math.radians(135)  # from the south-east
        to_sun = Vector((math.cos(el) * math.sin(math.radians(45)), -math.cos(el) * math.cos(math.radians(45)),
                         math.sin(el)))
        sun.rotation_euler = (-to_sun).to_track_quat("-Z", "Y").to_euler()
        coll.objects.link(sun)
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = self.opts["samples"]
        scene.cycles.use_denoising = True
        try:
            scene.cycles.denoiser = "OPENIMAGEDENOISE"
        except Exception:
            pass
        scene.render.resolution_x, scene.render.resolution_y = 1280, 720
        scene.render.resolution_percentage = 100
        scene.render.image_settings.file_format = "PNG"
        try:
            scene.view_settings.view_transform = "AgX"
            scene.view_settings.look = "AgX - Medium High Contrast"
        except Exception:
            pass
        centre = (lo + hi) / 2
        centre[2] = (lo[2] + hi[2]) * 0.42
        radius = float(np.linalg.norm(hi - lo)) / 2 * self.preview_scale
        cam_d = bpy.data.cameras.new("preview-cam")
        cam = bpy.data.objects.new("preview-cam", cam_d)
        coll.objects.link(cam)
        scene.camera = cam

        def shoot(direction, elev, dist, lens, path):
            d = np.array([direction[0], direction[1], 0.0])
            d /= np.linalg.norm(d)
            e = math.radians(elev)
            pos = centre + (d * math.cos(e) + np.array([0, 0, math.sin(e)])) * dist
            cam.location = Vector(pos)
            cam.rotation_euler = Vector(centre - pos).to_track_quat("-Z", "Y").to_euler()
            cam_d.lens = lens
            cam_d.clip_end = 1000
            scene.render.filepath = path
            bpy.ops.render.render(write_still=True)

        shoot((0, -1), 50, radius * 3.4, 50, os.path.join(self.out_dir, "preview-game.png"))
        shoot(close_dir, close_elev, radius * 2.75, 35, os.path.join(self.out_dir, "preview-close.png"))


# --- fences ---------------------------------------------------------------------------------------------------------


def picket_fence(B, pts, gates=(), colour="#f1ece0", height=0.95, spacing=0.16, mat="paint", post_every=2.0,
                 crooked=0.02):
    """White-washed picket fence along a polyline (ground points). gates: list of (segment index, s along it,
    width) where a hinged gate of pickets goes. Pickets face the right-hand side of each segment."""
    col = lambda: np.clip(vary(colour, 0.04, 0.008), 0, 1)
    wear = lambda wp, c: mix(c, srgb("#9a8f80"), smoothstep(0.25, 0.0, wp[:, 2])[:, None] * 0.45)
    for si, (a, b) in enumerate(zip(pts, pts[1:])):
        wall = Wall(a, b)
        R = wall.R()
        gate_here = [(s, w) for (gi, s, w) in gates if gi == si]
        # posts
        n = max(1, int(round(wall.L / post_every)))
        post_s = [wall.L * k / n for k in range(n + 1)]
        for s, w in gate_here:
            post_s += [s - w / 2 - 0.06, s + w / 2 + 0.06]
        for s in post_s:
            p = wall.P(s, 0, -0.06)
            tilt = (rng.uniform(-crooked, crooked), rng.uniform(-crooked, crooked), wall.rz)
            box(B[mat], (0.1, 0.1, height + 0.15), p + [0, 0, (height + 0.15) / 2 - 0.05], tilt, col(), bevel=0.015,
                colour_fn=wear)
            box(B[mat], (0.14, 0.14, 0.05), p + [0, 0, height + 0.12], (0, 0, wall.rz), col(), bevel=0.015)
        # rails, broken at gates
        ivs = [(0.0, wall.L)]
        for s, w in gate_here:
            ivs = subtract(ivs, s - w / 2 - 0.02, s + w / 2 + 0.02)
        for s0, s1 in ivs:
            for z in (0.25, height - 0.22):
                beam(B[mat], wall.P(s0, z, -0.045), wall.P(s1, z, -0.045), 0.04, 0.09, col(), bevel=0.01, up=wall.nrm)
            s = s0 + spacing / 2
            while s < s1 - spacing / 3:
                h = height * rng.uniform(0.97, 1.02)
                poly = [(-0.045, 0.03), (0.045, 0.03), (0.045, h - 0.07), (0.0, h), (-0.045, h - 0.07)]
                Rp = R @ np.array(Euler((0, rng.uniform(-crooked, crooked), 0), "XYZ").to_matrix())
                prism(B[mat], poly, 0.025, Rp, wall.P(s, 0, 0.0), col(), colour_fn=wear)
                s += spacing
        for s, w in gate_here:
            # the gate: pickets on two ledges and a brace, iron hinges and a latch
            g0 = s - w / 2 + 0.02
            for z in (0.25, height - 0.22):
                beam(B[mat], wall.P(g0, z, -0.045), wall.P(s + w / 2 - 0.02, z, -0.045), 0.04, 0.09, col(),
                     bevel=0.01, up=wall.nrm)
            beam(B[mat], wall.P(g0 + 0.05, 0.27, -0.05), wall.P(s + w / 2 - 0.07, height - 0.24, -0.05), 0.035, 0.08,
                 col(), bevel=0.01, up=wall.nrm)
            k = 0
            sp = (w - 0.04) / max(1, round((w - 0.04) / spacing))
            q = g0 + sp / 2
            while q < s + w / 2 - 0.03:
                h = height - 0.05 + 0.12 * math.sin(math.pi * (q - g0) / w)  # gently arched top
                poly = [(-0.045, 0.05), (0.045, 0.05), (0.045, h - 0.07), (0.0, h), (-0.045, h - 0.07)]
                prism(B[mat], poly, 0.025, R, wall.P(q, 0, 0.0), col())
                q += sp
            for z in (0.25, height - 0.22):
                box(B["metal"], (0.2, 0.02, 0.035), wall.P(g0 + 0.08, z, 0.025), (0, 0, wall.rz), srgb(IRON[0]),
                    bevel=0.004)
            box(B["metal"], (0.12, 0.03, 0.03), wall.P(s + w / 2 - 0.02, height - 0.3, 0.02), (0, 0, wall.rz),
                srgb(IRON[0]), bevel=0.004)


def rail_fence(B, pts, height=1.0, post_every=1.8, colour="#6b4a2e", rails=2, crooked=0.06, broken=()):
    """Rough split-rail fence: crooked posts and two rails per bay. broken: bay indices with a dropped rail."""
    bay = 0
    for a, b in zip(pts, pts[1:]):
        a, b = np.asarray(a, float), np.asarray(b, float)
        L = np.linalg.norm(b - a)
        n = max(1, int(round(L / post_every)))
        tops = []
        for k in range(n + 1):
            q = a + (b - a) * k / n
            tilt = (rng.uniform(-crooked, crooked), rng.uniform(-crooked, crooked), rng.uniform(0, 3))
            box(B["wood"], (0.12, 0.12, height + 0.2), (q[0], q[1], height / 2 - 0.05), tilt, vary(colour, 0.12),
                bevel=0.02, jitter=0.01)
            tops.append(np.array([q[0], q[1], height]))
        for p0, p1 in zip(tops, tops[1:]):
            for r in range(rails):
                dz = -0.15 - r * (height - 0.35) / max(1, rails - 1)
                z0, z1 = dz + rng.uniform(-0.03, 0.03), dz + rng.uniform(-0.03, 0.03)
                if bay in broken and r == 0:
                    z1 = -height + 0.1
                beam(B["wood"], p0 + [0, 0, z0], p1 + [0, 0, z1], 0.07, 0.1, vary("#8a5a34", 0.1))
            bay += 1


# --- fishing things -------------------------------------------------------------------------------------------------


def rowing_boat(B, p, yaw=0.0, L=3.1, beam_w=1.3, depth=0.5, strakes=5, upside_down=False, colour="#5d86a8",
                sheer_colour="#efe6d2", bottom_colour="#4a3a32", lift=0.0):
    """A small clinker-built rowing boat: overlapping strakes from keel to gunwale, a transom stern, keel, stem,
    gunwale rail, thwarts. upside_down: turned over (as left on the bank to keep the rain out), resting at lift."""
    p = np.asarray(p, float)
    R, _ = transform((0, 0, yaw))
    half = L / 2
    nx = 18
    xs = np.linspace(-half, half, nx)

    def half_beam(x):
        u = x / half
        if u < 0:  # stern: fuller, cut off by the transom
            return beam_w / 2 * (1 - 0.45 * u * u)
        return beam_w / 2 * max(0.0, 1 - u ** 2.2) ** 0.55

    def sheer(x):
        return 0.1 * (x / half) ** 2 + (0.05 if x > 0 else 0.0) * (x / half) ** 4

    def keel_z(x):
        return -depth + 0.18 * max(0.0, x / half) ** 3 + 0.05 * max(0.0, -x / half) ** 2

    def hull(x, t, sgn):
        hb = half_beam(x)
        y = sgn * hb * math.sin(t * math.pi / 2) ** 0.75
        z = keel_z(x) + (sheer(x) - keel_z(x)) * t ** 1.7
        return np.array([x, y, z])

    def place(q):
        q = np.asarray(q, float)
        if upside_down:
            q = q * np.array([1, -1, -1]) + np.array([0, 0, sheer(0) * 0 + 0.0])
        return p + R @ q + np.array([0, 0, lift])

    for sgn in (-1, 1):
        for k in range(strakes):
            t0, t1 = k / strakes, (k + 1) / strakes + 0.04
            col = vary(sheer_colour if k == strakes - 1 else (bottom_colour if k == 0 else colour), 0.05, 0.01)
            P, C = [], []
            for x in xs:
                for t, lip in ((t0, 0.018), (t1, 0.0)):
                    q = hull(x, min(t, 1.0), sgn)
                    out = np.array([0, sgn, -0.4])
                    out /= np.linalg.norm(out)
                    P.append(place(q + out * lip))
                    C.append(col * rng.uniform(0.97, 1.03))
            faces = []
            for i in range(nx - 1):
                a = 2 * i
                f = (a, a + 2, a + 3, a + 1)
                faces.append(f)
            P = np.array(P)
            # wind every face away from the hull's centre line
            fixed = []
            for f in faces:
                fp = P[list(f)]
                c = fp.mean(0)
                lc = R.T @ (c - p - [0, 0, lift])
                if upside_down:
                    lc = lc * np.array([1, -1, -1])
                axis = place([lc[0], 0, keel_z(lc[0]) * 0.4])
                if np.dot(face_normal(fp), c - axis) < 0:
                    f = f[::-1]
                fixed.append(f)
            add_world(B["paint"], P, fixed, C)
    # transom
    n = 8
    poly = [hull(-half, i / n, -1) for i in range(n, -1, -1)] + [hull(-half, i / n, 1) for i in range(1, n + 1)]
    P = np.array([place(q) for q in poly])
    f = tuple(range(len(P)))
    if np.dot(face_normal(P), place([-half - 1, 0, 0]) - place([0, 0, 0])) < 0:
        f = f[::-1]
    add_world(B["paint"], P, [f], [vary(colour, 0.04)] * len(P))
    # keel, stem, gunwale rails, thwarts
    kp = [place([x, 0, keel_z(x) - 0.03]) for x in np.linspace(-half, half * 0.97, 8)]
    tube(B["wood"], kp, (0.04, 0.04), vary("#5a3a26", 0.05), seg=4, up=R @ np.array([0, 0, 1.0]))
    for sgn in (-1, 1):
        gp = [place(hull(x, 1.0, sgn) + [0, 0, 0.015]) for x in np.linspace(-half, half * 0.98, 10)]
        tube(B["wood"], gp, 0.035, vary("#8a5a34", 0.05), seg=5)
    for x in (-0.6, 0.25):
        hb = half_beam(x) * 0.84
        a = place([x, -hb, sheer(x) - 0.12])
        b = place([x, hb, sheer(x) - 0.12])
        beam(B["wood"], a, b, 0.2, 0.04, vary("#b98552", 0.05), up=R @ np.array([1.0, 0, 0]))


def net(B, p0, p1, height, sag=0.25, mesh=0.13, colour="#5f6a4a", floats=True, cord=0.012):
    """A fishing net hung to dry between two points: a draped lattice of thin cords (flat ribbons, double-sided
    'cloth'), cork floats along the head rope and lead weights along the foot."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    across = p1 - p0
    L = np.linalg.norm(across)
    outn = np.cross(across / L, [0, 0, 1.0])
    nu = max(2, int(L / mesh))
    nz = max(2, int(height / mesh))
    ph = rng.uniform(0, 6)

    def at(u, v):
        top = p0 + across * u - np.array([0, 0, sag * 4 * u * (1 - u)])
        belly = 0.12 * math.sin(math.pi * u) * v + 0.04 * math.sin(u * 9 + ph) * v
        return top - np.array([0, 0, height * v * (1 - 0.25 * math.sin(math.pi * u))]) + outn * belly

    col = srgb(colour)
    w = cord
    for i in range(nu + 1):
        u = i / nu
        pts = [at(u, j / nz) for j in range(nz + 1)]
        ribbon(B["cloth"], pts, w, col * rng.uniform(0.9, 1.1), side=np.array([1.0, 0, 0]) * 0 + across / L)
    for j in range(nz + 1):
        v = j / nz
        pts = [at(i / nu, v) for i in range(nu + 1)]
        ribbon(B["cloth"], pts, w, col * rng.uniform(0.9, 1.1), side=np.array([0, 0, 1.0]))
    tube(B["cloth"], [at(i / nu, 0) for i in range(nu + 1)], 0.012, vary("#c9a774", 0.05), seg=4)
    if floats:
        for i in range(1, nu, 2):
            blob(B["wood"], at(i / nu, 0) - [0, 0, 0.03], (0.05, 0.035, 0.035), vary("#d39a62", 0.08), subdiv=1)
            blob(B["metal"], at(i / nu, 1.0) - [0, 0, 0.02], (0.03, 0.02, 0.02), srgb(IRON[1]), subdiv=1)


def ribbon(b, pts, w, colour, side):
    """A flat strip along pts, w wide across 'side' (projected off the strip's direction)."""
    pts = np.asarray(pts, float)
    side = np.asarray(side, float)
    P = []
    for i, q in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        s = side - d * np.dot(side, d) / max(np.dot(d, d), 1e-9)
        s = s / max(np.linalg.norm(s), 1e-9) * w / 2
        P += [q - s, q + s]
    faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]
    add_world(b, np.array(P), faces, [colour] * len(P))


def oar(B, p_low, p_high, colour="#b98552", blade_colour=None):
    """An oar leaning from p_low (blade on the ground) to p_high (grip)."""
    p_low, p_high = np.asarray(p_low, float), np.asarray(p_high, float)
    d = p_high - p_low
    L = np.linalg.norm(d)
    u = d / L
    rod(B["wood"], p_low + u * 0.55, p_high, 0.03, 0.025, vary(colour, 0.06), seg=6)
    R = frame_from(u)
    box(B["paint"], (0.62, 0.15, 0.025), p_low + u * 0.3, R=R, colour=vary(blade_colour if blade_colour is not None else colour, 0.06),
        bevel=0.01)
    rod(B["wood"], p_high - u * 0.18, p_high + u * 0.02, 0.032, 0.032, vary("#8a5a34", 0.05), seg=6)


# --- small life ------------------------------------------------------------------------------------------------------


def cat(B, p, yaw=0.0, colour="#d0803a", sitting=True):
    """A sitting cat (ginger by default) with a curled tail: reads as a tiny warm shape on a bench or step."""
    p = np.asarray(p, float)
    R, _ = transform((0, 0, yaw))
    c = vary(colour, 0.05)
    blob(B["cloth"], p + [0, 0, 0.12], (0.11, 0.09, 0.13), c, subdiv=2, jitter=0.03, rot=(0, 0, yaw))
    head = p + R @ np.array([0, -0.05, 0.0]) + [0, 0, 0.29]
    blob(B["cloth"], head, (0.075, 0.07, 0.065), c, subdiv=2, jitter=0.03, rot=(0, 0, yaw))
    for sgn in (-1, 1):
        e = head + R @ np.array([sgn * 0.045, 0.0, 0]) + [0, 0, 0.06]
        blob(B["cloth"], e, (0.022, 0.012, 0.035), c * 0.9, subdiv=1, jitter=0.0, rot=(0, sgn * 0.3, yaw))
    blob(B["cloth"], head + R @ np.array([0, -0.06, -0.015]), (0.03, 0.02, 0.02), mix(c, srgb("#fbf6ea"), 0.6),
         subdiv=1)
    blob(B["cloth"], p + R @ np.array([0, -0.08, 0]) + [0, 0, 0.1], (0.06, 0.04, 0.09), mix(c, srgb("#fbf6ea"), 0.7),
         subdiv=1)
    tail = [p + R @ np.array([0.0, 0.1, 0.02]), p + R @ np.array([0.12, 0.06, 0.02]),
            p + R @ np.array([0.14, -0.06, 0.02]), p + R @ np.array([0.06, -0.12, 0.05])]
    tube(B["cloth"], tail, [0.03, 0.028, 0.025, 0.02], c * 0.92, seg=5)


def climbing_rose(B, base, wall, height=2.2, spread=0.9, flower="#ef4a3c", seed=1):
    """A climbing rose on a wall: a few woody canes fanning up the face, leaf clumps and flowers."""
    r = random.Random(seed)
    base = np.asarray(base, float)
    for k in range(4):
        s = r.uniform(-spread, spread)
        pts = [base + [0, 0, 0]]
        for j in range(1, 6):
            t = j / 5
            pts.append(base + wall.ux * s * t + wall.nrm * 0.06 + [0, 0, height * t * r.uniform(0.85, 1.05)])
        tube(B["wood"], pts, [0.03, 0.025, 0.02, 0.016, 0.012, 0.01], vary("#5a3a26", 0.05), seg=4)
        for q in pts[1:]:
            for j in range(2):
                lp = q + wall.ux * r.uniform(-0.15, 0.15) + wall.nrm * r.uniform(0.04, 0.12) + [0, 0, r.uniform(-0.1, 0.1)]
                blob(B["foliage"], lp, (0.12, 0.07, 0.1), vary(r.choice(["#2a5a3a", "#3f7f3a"]), 0.06), subdiv=1)
                if r.random() < 0.6:
                    blob(B["flower"], lp + wall.nrm * 0.06, (0.045, 0.035, 0.045), vary(flower, 0.08), subdiv=1)


def hanging_basket(B, hook, flower_cols=("#ef4a3c", "#b38cf0", "#fbf6ea")):
    hook = np.asarray(hook, float)
    for a in range(3):
        ang = 2 * math.pi * a / 3
        rod(B["metal"], hook, hook + [0.17 * math.cos(ang), 0.17 * math.sin(ang), -0.45], 0.006, 0.006,
            srgb(IRON[0]), seg=3, caps=False)
    c = hook - [0, 0, 0.5]
    blob(B["thatch"], c, (0.2, 0.2, 0.1), vary("#7a5a3a", 0.05), subdiv=1)
    blob(B["foliage"], c + [0, 0, 0.08], (0.22, 0.22, 0.1), vary("#3f7f3a", 0.06), subdiv=1)
    for k in range(14):
        a = rng.uniform(0, 6.28)
        q = c + [0.2 * math.cos(a), 0.2 * math.sin(a), rng.uniform(-0.15, 0.12)]
        blob(B["flower"], q, (0.045, 0.045, 0.04), vary(rng.choice(flower_cols), 0.06), subdiv=1)
        if k % 2:
            for j in range(3):
                blob(B["foliage"], q - [0, 0, 0.08 * (j + 1)], (0.04, 0.04, 0.05), vary("#4e9a3c", 0.1), subdiv=1)


# === nature (batch C) ================================================================================================


def run_family(builders, script_file):
    """For family scripts: builds every asset in builders ({name: fn}) or those named with --only a,b."""
    only = parse_args()["only"]
    for name, fn in builders.items():
        if only and name not in only:
            continue
        fn(name)


def add_two_sided(b, P, faces, C, vnors=None, vuvs=None):
    """Adds faces and a reversed copy of them, both with the same (up) normals: thin blades and leaves then light
    the same from both sides even where a renderer flips normals on back faces."""
    add_world(b, P, faces, C, vnors=vnors, vuvs=vuvs)
    add_world(b, P, [tuple(f[::-1]) for f in faces], C, vnors=vnors, vuvs=vuvs)


def autosmooth(P, faces, angle=35):
    """Splits shared vertices so each corner gets the average normal of the faces around it that bend less than
    angle degrees from its own face: smooth within a facet, a crisp edge between facets."""
    fn = [face_normal(P[list(f)]) * 1.0 for f in faces]
    around = {}
    for fi, f in enumerate(faces):
        for i in f:
            around.setdefault(i, []).append(fi)
    cos = math.cos(math.radians(angle))
    NP, NN, NF = [], [], []
    for fi, f in enumerate(faces):
        nf = []
        for i in f:
            acc = np.zeros(3)
            for fj in around[i]:
                if np.dot(fn[fj], fn[fi]) > cos:
                    acc += fn[fj]
            NP.append(P[i])
            NN.append(acc / max(np.linalg.norm(acc), 1e-9))
            nf.append(len(NP) - 1)
        NF.append(tuple(nf))
    return np.array(NP), NF, NN


def vnormals(P, faces):
    """Area-weighted vertex normals."""
    N = np.zeros_like(P)
    for f in faces:
        for k in range(1, len(f) - 1):
            a, b, c = P[f[0]], P[f[k]], P[f[k + 1]]
            n = np.cross(b - a, c - a)
            for i in (f[0], f[k], f[k + 1]):
                N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


def grow_branch(r, start, d, length, rad, level, P, out, gravity=0.0):
    """One branch as a gently curving, tapering tube; spawns children along it. Collects tubes and tips in out."""
    n = P["pts"][min(level, len(P["pts"]) - 1)]
    pts, rads = [start], [rad]
    cur, dirv = np.asarray(start, float), np.asarray(d, float)
    for k in range(1, n):
        dirv = dirv + np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.4, 0.6)]) * P["wobble"] \
            - np.array([0, 0, gravity * k / n])
        dirv /= np.linalg.norm(dirv)
        cur = cur + dirv * length / (n - 1)
        pts.append(cur.copy())
        rads.append(rad * (1 - 0.6 * k / (n - 1)))
    out["tubes"].append((np.array(pts), np.array(rads), level))
    if level >= P["levels"] or length < P["min_len"]:
        out["tips"].append((pts[-1], dirv, level))
        return
    kids = P["kids"][min(level, len(P["kids"]) - 1)]
    for c in range(kids):
        t = r.uniform(P["kid_t"][0], P["kid_t"][1]) if c < kids - 1 else 1.0
        i = min(int(t * (n - 1)), n - 2)
        base = pts[i] + (pts[i + 1] - pts[i]) * (t * (n - 1) - i)
        az = r.uniform(0, 2 * math.pi)
        side = np.cross(dirv, [math.cos(az), math.sin(az), 0.3])
        if np.linalg.norm(side) < 1e-4:
            side = np.array([1.0, 0, 0])
        side /= np.linalg.norm(side)
        ang = math.radians(r.uniform(*P["spread"]))
        nd = dirv * math.cos(ang) + side * math.sin(ang) + np.array([0, 0, P["up"]])
        nd /= np.linalg.norm(nd)
        grow_branch(r, base, nd, length * r.uniform(*P["len_ratio"]), rads[i] * P["rad_ratio"], level + 1, P, out,
                    gravity=P["gravity"] * (level + 1))
        if c < kids - 1 and r.random() < 0.3:
            out["tips"].append((base, nd, level + 1))


TREE_DEFAULTS = dict(pts=[8, 6, 5, 4, 3], wobble=0.18, levels=3, kids=[4, 3, 2, 2], kid_t=(0.4, 0.95),
                     spread=(30, 55), up=0.25, len_ratio=(0.55, 0.75), rad_ratio=0.62, gravity=0.0, min_len=0.25,
                     trunk_split=0.45)


def bark_fn(base_hex="#5a3a26", moss=0.3, seed=1):
    def fn(world, base):
        x, y, z = world[:, 0], world[:, 1], world[:, 2]
        n = fbm(x * 4.1 + z * 2.3, y * 4.3 - z * 1.7, seed) / 2.4
        c = base * (0.9 + 0.16 * n[:, None])
        north = np.clip(0.5 + 0.8 * (y - y.mean()) / (np.ptp(y) + 1e-6), 0, 1) if len(y) > 2 else 0.5
        m = np.clip(smoothstep(1.4, 0.0, z) * 0.7 + 0.25 * north, 0, 1) * moss
        return mix(c, srgb(MOSS), (m * smoothstep(0.2, 0.7, n + 0.5))[:, None])
    return fn


def leaf_clump(B, centre, rad, colour, crown_c, crown_lo, crown_hi, r, subdiv=2, flat_y=0.85, jitter=0.13,
               light="#8cc34a", soft=0.3, mat="leaf"):
    """A lumpy leaf cluster: normals mostly point away from the crown's centre, so the crown lights as one soft
    shape; darker underneath, light on top."""
    def col(world, base):
        t = np.clip((world[:, 2] - crown_lo) / max(crown_hi - crown_lo, 1e-3), 0, 1)[:, None]
        return mix(base * 0.64, mix(base, srgb(light), 0.5), t ** 0.9)
    blob(B[mat], centre, (rad * r.uniform(0.9, 1.15), rad * r.uniform(0.9, 1.15), rad * flat_y), colour,
         subdiv=subdiv, jitter=jitter, flat=False, centre=crown_c, colour_fn=col, normal_soft=soft,
         rot=(0, 0, r.uniform(0, 6.28)))


def broadleaf_tree(B, P, seed, leaf_cols, leaf_rad, clumps_per_tip=1, fruit=None, bark="#5a3a26", trunk_fn=None,
                   light="#8cc34a", inner=6, bark_mat="bark", roots=5, flat_y=0.85, extra_tips=0.0, trunk_pts=7,
                   twig=None):
    """A broadleaf tree: a flared, slightly twisted trunk that splits into main limbs, which branch two or three
    more times and taper; leaf clumps sit on the branch ends. P: TREE_DEFAULTS overrides plus height, trunk_r,
    main (number of main limbs), lean."""
    Q = dict(TREE_DEFAULTS)
    Q.update(P)
    r = random.Random(seed)
    H, R0 = Q["height"], Q["trunk_r"]
    out = {"tubes": [], "tips": []}
    split = H * Q["trunk_split"]
    # trunk: a twisting line up to the split
    n = trunk_pts
    lean = np.array([*Q.get("lean", (0.05, 0.0)), 0])
    tp = [np.array([0.0, 0, -0.15])]
    for k in range(1, n + 1):
        v = k / n
        tp.append(np.array([0.06 * math.sin(v * 4 + seed), 0.05 * math.cos(v * 3 + seed), v * split]) +
                  lean * v * v * split)
    tr = [R0 * (1.25 + 0.5 * smoothstep(0.3, 0.0, k / n)) * (1 - 0.35 * k / n) for k in range(n + 1)]
    out["tubes"].append((np.array(tp), np.array(tr), -1))
    top = tp[-1]
    for k in range(Q["main"]):
        az = 2 * math.pi * k / Q["main"] + r.uniform(-0.35, 0.35)
        d = np.array([math.cos(az), math.sin(az), 0]) * math.sin(math.radians(Q.get("main_angle", 40))) + \
            np.array([0, 0, math.cos(math.radians(Q.get("main_angle", 40)))])
        start = tp[-1 - (k % 2)]
        grow_branch(r, start, d / np.linalg.norm(d), (H - split) * r.uniform(0.6, 0.8), tr[-1] * 0.8, 0, Q, out,
                    gravity=Q["gravity"])
    # a leader up the middle for taller trees
    if Q.get("leader", False):
        grow_branch(r, top, np.array([0.05, 0.0, 1.0]), (H - split) * 0.85, tr[-1] * 0.85, 0, Q, out)
    bfn = trunk_fn or bark_fn(bark, 0.35, seed)
    segs = {-1: 10, 0: 7, 1: 6, 2: 5, 3: 4, 4: 3}
    bcol = vary(bark, 0.05)
    twig_fn = bark_fn(twig, 0.1, seed) if twig else bfn
    for pts, rads, level in out["tubes"]:
        fn = twig_fn if (twig and level >= 1) else bfn
        tube(B[bark_mat], pts, np.maximum(rads, 0.012), vary(twig, 0.05) if (twig and level >= 1) else bcol,
             seg=segs.get(level, 3), colour_fn=fn, uv_scale=0.8, caps=level >= 0)
    # root flare
    for k in range(roots):
        a = 2 * math.pi * k / roots + r.uniform(-0.3, 0.3)
        d = np.array([math.cos(a), math.sin(a), 0])
        L = R0 * r.uniform(2.6, 3.6)
        tube(B[bark_mat], [np.array([0, 0, R0 * 1.8]), d * L * 0.45 + [0, 0, R0 * 0.5], d * L - [0, 0, 0.08]],
             [R0 * 0.62, R0 * 0.42, R0 * 0.12], bcol, seg=6, colour_fn=bfn, uv_scale=0.8)
    # no leaf clumps hanging down near the ground
    tips = [t for t in out["tips"] if t[0][2] > H * Q.get("min_leaf_z", 0.38)]
    tipp = np.array([t[0] for t in tips])
    crown_c = tipp.mean(0) + np.array([0, 0, leaf_rad * 0.3])
    lo, hi = tipp[:, 2].min() - leaf_rad, tipp[:, 2].max() + leaf_rad
    for (p, d, lev) in tips:
        for q in range(clumps_per_tip):
            off = d * leaf_rad * 0.3 + np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.3, 0.8)]) * \
                leaf_rad * 0.45
            leaf_clump(B, p + off, leaf_rad * r.uniform(0.75, 1.1), vary(r.choice(leaf_cols), 0.05), crown_c, lo, hi, r,
                       light=light, flat_y=flat_y)
            if fruit and r.random() < 0.85:
                for f in range(r.randint(1, 3)):
                    dd = np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.7, 0.3)])
                    dd /= np.linalg.norm(dd)
                    blob(B["flower"], p + off + dd * leaf_rad * 0.88, (0.06, 0.06, 0.065), vary(fruit, 0.08),
                         subdiv=1, jitter=0.05)
    # a few big inner clumps so the crown has no see-through holes
    for k in range(inner):
        p = crown_c + np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.8, 0.4)]) * \
            np.array([np.ptp(tipp[:, 0]) / 3.2, np.ptp(tipp[:, 1]) / 3.2, np.ptp(tipp[:, 2]) / 3])
        leaf_clump(B, p, leaf_rad * 1.7, vary(leaf_cols[0], 0.04), crown_c, lo, hi, r, light=light, flat_y=flat_y)
    return out


def conifer_tier(B, centre, radius, droop, r, cols, sectors=6, thick=0.22, rim_pts=3, mat="leaf"):
    """One layer of a pine: several drooping branch sprays around the trunk, each a fan with a jagged, toothed rim
    that dips and turns up a little at the tips; lighter new growth at the rim, dark underneath."""
    centre = np.asarray(centre, float)
    base_az = r.uniform(0, 6.28)
    for k in range(sectors):
        az0 = base_az + 2 * math.pi * k / sectors
        width = 2 * math.pi / sectors * r.uniform(1.15, 1.45)
        rad = radius * r.uniform(0.82, 1.1)
        dr = droop * r.uniform(0.8, 1.25)
        A = rim_pts * 2 + 1
        R_ = 4
        top, bot = [], []
        for j in range(R_ + 1):
            for i in range(A):
                u = j / R_
                a = az0 - width / 2 + width * i / (A - 1)
                tooth = (1.0 if i % 2 == 0 else 0.72) if j == R_ else 1.0
                edge = 1 - 0.25 * abs(2 * i / (A - 1) - 1) ** 2  # sprays are longest in the middle
                rr = rad * u * tooth * edge
                z = -dr * u ** 1.6 + 0.12 * dr * smoothstep(0.75, 1.0, u)
                p = centre + np.array([rr * math.cos(a), rr * math.sin(a), z])
                top.append(p)
                bot.append(p - np.array([0, 0, thick * (1 - u) + 0.03]))
        n_t = len(top)
        Pp = np.array(top + bot)
        faces = []
        for j in range(R_):
            for i in range(A - 1):
                a = j * A + i
                faces.append((a, a + 1, a + A + 1, a + A))  # top (wound up)
                faces.append((n_t + a, n_t + a + A, n_t + a + A + 1, n_t + a + 1))  # underside
        for i in range(A - 1):  # rim skirt
            a = R_ * A + i
            faces.append((a, a + n_t, a + n_t + 1, a + 1))
        for j in range(R_):  # sector sides
            for i in (0, A - 1):
                a, b = j * A + i, (j + 1) * A + i
                f = (a, b, b + n_t, a + n_t)
                faces.append(f if i else f[::-1])
        # fix windings against the intended outward direction (up for the top, down for the underside)
        cen = Pp.mean(0)
        fixed = []
        for f in faces:
            fp = Pp[list(f)]
            fn = face_normal(fp)
            want = fp.mean(0) - cen
            if f[0] < n_t and all(i < n_t for i in f):
                want = np.array([0, 0, 1.0])
            elif all(i >= n_t for i in f):
                want = np.array([0, 0, -1.0])
            if np.dot(fn, want) < 0:
                f = f[::-1]
            fixed.append(f)
        base = vary(r.choice(cols), 0.05)
        C = []
        for idx, p in enumerate(Pp):
            u = np.linalg.norm((p - centre)[:2]) / max(rad, 1e-3)
            if idx < n_t:
                c = mix(base * 0.8, mix(base, srgb("#8cc34a"), 0.35), smoothstep(0.4, 1.0, u))
            else:
                c = base * 0.45
            C.append(np.clip(c, 0, 1))
        # soft normals: out from the trunk and up
        N = []
        for p in Pp:
            radial = (p - centre)
            radial[2] = 0
            ln = np.linalg.norm(radial)
            radial = radial / ln if ln > 1e-6 else np.zeros(3)
            nn = radial * 0.55 + np.array([0, 0, 0.85])
            N.append(nn / np.linalg.norm(nn))
        add_world(B[mat], Pp, fixed, C, vnors=N, vuvs=[(p[0] * 0.8, p[1] * 0.8) for p in Pp])


def rock_shape(size, seed, cuts=7, sub=3, squash=0.7, round_=0.25):
    """Points and faces of a stylised rock: an icosphere squashed to a boulder, sliced flat by a handful of random
    planes (big facets), with soft noise so the edges stay rounded."""
    r = random.Random(seed)
    pts, faces = icosphere(sub)
    P = pts * np.array([r.uniform(0.9, 1.25), r.uniform(0.8, 1.1), squash])
    for k in range(cuts):
        n = np.array([r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.3, 1.0)])
        n /= np.linalg.norm(n)
        d = r.uniform(0.45, 0.72)
        depth = P @ n - d
        P = P - np.outer(np.clip(depth, 0, None), n) * (1 - round_ * 0.3)
    # flat-ish bottom so it sits
    P[:, 2] = np.maximum(P[:, 2], -0.35 * squash * 2)
    noise = np.array([math.sin(p[0] * 5 + seed) * math.cos(p[1] * 4.3 - seed) * math.sin(p[2] * 3.7)
                      for p in P])
    P = P * (1 + 0.04 * noise[:, None])
    return P * size, faces


def rock(B, p, size, seed, moss=0.5, cols=None, cuts=7, sub=3, squash=0.7, yaw=None, sink=0.18, tint=None):
    r = random.Random(seed)
    P, faces = rock_shape(size, seed, cuts, sub, squash)
    R, _ = transform((r.uniform(-0.08, 0.08), r.uniform(-0.08, 0.08), r.uniform(0, 6.28) if yaw is None else yaw))
    P = P @ R.T
    P = P - np.array([0, 0, P[:, 2].min() + sink * size]) + np.asarray(p, float)
    P, faces, N = autosmooth(P, faces, 32)
    base = vary(r.choice(cols or ["#a8a294", "#8f8a80", "#b8b2a4", "#9a9284"]), 0.05)
    if tint is not None:
        base = mix(base, srgb(tint), 0.25)
    zlo, zhi = P[:, 2].min(), P[:, 2].max()
    C = []
    for q, n in zip(P, N):
        t = (q[2] - zlo) / max(zhi - zlo, 1e-3)
        c = base * (0.72 + 0.32 * t)
        # moss on the up-facing top, in soft patches, more on the north
        noise = 0.5 + 0.5 * math.sin(q[0] * 3.1 + seed) * math.cos(q[1] * 2.7 - seed * 0.5)
        m = smoothstep(0.35, 0.85, n[2]) * smoothstep(0.25, 0.75, noise + 0.2 * n[1]) * moss
        c = mix(c, vary(MOSS, 0.0) * (0.9 + 0.2 * t), min(0.85, m))
        C.append(np.clip(c, 0, 1))
    add_world(B["stone"], P, faces, C, vnors=N, uv_scale=0.6)
    return P


def curved_blade(B, base, direction, height, width, bend, colour, segs=4, tip_col=None, mat="grass", twist=0.0,
                 root_dark=0.5, two_sided=True):
    """A curved, tapering grass blade of segs segments (2*segs-1 triangles), bending over along direction.
    Normals point straight up (STYLE.md), colour dark at the root to light at the tip."""
    base = np.asarray(base, float)
    d = np.array([direction[0], direction[1], 0.0])
    d = d / max(np.linalg.norm(d), 1e-6)
    side = np.array([-d[1], d[0], 0.0])
    side = side * math.cos(twist) + np.array([0, 0, 1.0]) * 0 + d * math.sin(twist) * 0.3
    P, C, UV = [], [], []
    tipc = srgb(tip_col) if isinstance(tip_col, str) else (tip_col if tip_col is not None else
                                                          np.clip(mix(colour, srgb("#c4e36a"), 0.4) * 1.05, 0, 1))
    for k in range(segs + 1):
        t = k / segs
        centre = base + np.array([0, 0, height * math.sin(t * math.pi / 2 * (1 - 0.35 * bend)) * (1 - 0.25 * bend * t)])
        centre = centre + d * bend * height * 0.6 * t * t
        if k == segs:
            P.append(centre)
            C.append(tipc)
            UV.append((0.5, 1))
        else:
            w = width * (1 - t) ** 0.8 / 2
            P += [centre - side * w, centre + side * w]
            c = mix(np.asarray(colour) * root_dark, tipc, t ** 0.8)
            C += [c, c]
            UV += [(0, t), (1, t)]
    faces = []
    for k in range(segs - 1):
        a = 2 * k
        faces.append((a, a + 1, a + 3, a + 2))
    a = 2 * (segs - 1)
    faces.append((a, a + 1, len(P) - 1))
    up = np.array([0, 0, 1.0])
    if two_sided:
        add_two_sided(B[mat], np.array(P), faces, C, vnors=[up] * len(P), vuvs=UV)
    else:
        add_world(B[mat], np.array(P), faces, C, vnors=[up] * len(P), vuvs=UV)


def ring_disc(B, centre, radius, cols, rings=5, seg=12, mat="wood", normal=(0, 0, 1), crack=True, R=None):
    """A cut log face: concentric growth rings in alternating light and darker wood, a dark heart, a bark rim."""
    centre = np.asarray(centre, float)
    if R is None:
        R = frame_from(np.cross(normal, [1, 0, 0]) if abs(normal[0]) < 0.9 else np.cross(normal, [0, 1, 0]),
                       up=normal)
    P = [centre + R @ np.array([0, 0, 0.002])]
    C = [srgb("#7a4e3a")]
    for j in range(1, rings + 1):
        rr = radius * j / rings
        for i in range(seg):
            a = 2 * math.pi * i / seg
            wob = 1 + 0.04 * math.sin(a * 3 + j)
            P.append(centre + R @ np.array([rr * wob * math.cos(a), rr * wob * math.sin(a), 0.002]))
            C.append(srgb(cols[j % 2]) * (0.95 + 0.05 * math.sin(a * 5)))
    faces = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    for j in range(rings - 1):
        for i in range(seg):
            a = 1 + j * seg + i
            b = 1 + j * seg + (i + 1) % seg
            faces.append((a, a + seg, b + seg, b))
    P = np.array(P)
    nrm = R @ np.array([0, 0, 1.0])
    faces = [f if np.dot(face_normal(P[list(f)]), nrm) > 0 else f[::-1] for f in faces]
    add_world(B[mat], P, faces, C, vuvs=[(q[0], q[1]) for q in P])


def petal_cup(B, p, radius, colour, petals=5, cup=0.6, centre_col="#2b2b30", centre_r=0.3, tilt=0.25, mat="flower"):
    """A cup-shaped flower head (poppy, buttercup): petals as quads tilted up around a dark or yellow centre."""
    p = np.asarray(p, float)
    r0 = radius * centre_r
    R, _ = transform((rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt), rng.uniform(0, 6.28)))
    up = R @ np.array([0, 0, 1.0])
    for k in range(petals):
        a0 = 2 * math.pi * k / petals
        a1 = a0 + 2 * math.pi / petals * 1.2
        am = (a0 + a1) / 2
        q = [np.array([r0 * 0.6 * math.cos(a0), r0 * 0.6 * math.sin(a0), 0.0]),
             np.array([radius * math.cos(a0), radius * math.sin(a0), radius * cup]),
             np.array([radius * 1.08 * math.cos(am), radius * 1.08 * math.sin(am), radius * cup * 1.1]),
             np.array([radius * math.cos(a1), radius * math.sin(a1), radius * cup]),
             np.array([r0 * 0.6 * math.cos(a1), r0 * 0.6 * math.sin(a1), 0.0])]
        P = np.array([p + R @ v for v in q])
        f = (0, 1, 2, 3, 4)
        if np.dot(face_normal(P), up) < 0:
            f = f[::-1]
        c = vary(colour, 0.05)
        add_world(B[mat], P, [f], [c * 0.85, c, c * 1.05, c, c * 0.85])
    # centre
    P = [p + R @ np.array([0, 0, radius * 0.12])]
    for k in range(5):
        a = 2 * math.pi * k / 5
        P.append(p + R @ np.array([r0 * math.cos(a), r0 * math.sin(a), 0.01]))
    P = np.array(P)
    faces = [(0, 1 + k, 1 + (k + 1) % 5) for k in range(5)]
    faces = [f if np.dot(face_normal(P[list(f)]), up) > 0 else f[::-1] for f in faces]
    add_world(B[mat], P, faces, [srgb(centre_col)] * len(P))


def stem(B, base, top, colour, w=0.014, mat="grass"):
    """A thin, slightly curved flower stem: a 2-segment ribbon (normals up)."""
    base, top = np.asarray(base, float), np.asarray(top, float)
    mid = (base + top) / 2 + np.array([rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0])
    d = top - base
    side = np.cross(d, [0, 0, 1.0])
    if np.linalg.norm(side) < 1e-6:
        side = np.array([1.0, 0, 0])
    side = side / np.linalg.norm(side) * w / 2
    P = np.array([base - side, base + side, mid + side * 0.8, mid - side * 0.8, top + side * 0.5, top - side * 0.5])
    up = np.array([0, 0, 1.0])
    c = np.asarray(colour)
    add_two_sided(B[mat], P, [(0, 1, 2, 3), (3, 2, 4, 5)], [c * 0.6, c * 0.6, c * 0.85, c * 0.85, c, c],
                  vnors=[up] * 6)


# === landmarks (batch B) =============================================================================================


def pointed_arch(w, spring, apex, n=6):
    """Points (s, z) of a pointed (two-centred) arch over an opening w wide, from the springing height to the apex,
    left to right."""
    half = w / 2
    rise = apex - spring
    # two-centred arch: each side is a circle arc with its centre on the springing line
    R = (half * half + rise * rise) / (2 * half)
    pts = []
    for k in range(n + 1):  # left side, from the springing up to the apex
        t = k / n
        cx = -half + R
        a0 = math.pi
        a1 = math.pi - math.asin(min(1.0, rise / R))
        a = a0 + (a1 - a0) * t
        pts.append((cx + R * math.cos(a), spring + R * math.sin(a)))
    right = [(-s, z) for s, z in reversed(pts[:-1])]
    return pts + right


def arch_opening(B, wall, s, zb, w, spring, apex, depth=0.3, ramp=STONE_WARM, glass=None, lead=True, n=6,
                 surround="#c8c1b1", lit=False, fill_colour="#8a8174"):
    """Dresses a pointed-arch opening that stone_wall() left as a rectangle (s, w, zb, apex): voussoirs round the
    arch, stone infill in the corners above the curve, and optionally a leaded glass window inside it."""
    arc = pointed_arch(w, spring, apex, n)
    R = wall.R()
    # spandrel infill: the two corners between the rectangle's top and the arch, set flush with the stone face
    left = [(-w / 2, apex + 0.01)] + [(x, z) for x, z in arc[: n + 1]][::-1]
    right = [(x, z) for x, z in arc[n:]] + [(w / 2, apex + 0.01)]
    for poly in (left, right):
        pp = [(x, z) for x, z in poly]
        # prism() takes points in local X, Z where local X runs along -ux (Wall.R): flip s
        prism(B["stone"], [(-x, z) for x, z in pp], depth, R, wall.P(s, 0, depth / 2 - 0.02),
              stone_colour(ramp))
    # voussoirs following the curve
    for a, b in zip(arc, arc[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        p0 = wall.P(s + a[0], a[1], depth - 0.0)
        p1 = wall.P(s + b[0], b[1], depth - 0.0)
        beam(B["stone"], p0, p1, 0.12, 0.2, vary(surround, 0.04), up=wall.nrm, bevel=0.03)
    for sgn in (-1, 1):  # dressed jambs up to the springing
        z = zb
        while z < spring - 0.05:
            hh = min(0.32, spring - z)
            box(B["stone"], (0.2, depth + 0.04, hh - 0.012), wall.P(s + sgn * (w / 2 + 0.1), z + hh / 2, depth / 2),
                (0, 0, wall.rz), vary(surround, 0.04), bevel=0.03)
            z += hh
    if glass is not None:
        poly = [(-w / 2 + 0.02, zb)] + [(x * 0.97, z - 0.02) for x, z in arc] + [(w / 2 - 0.02, zb)]
        prism(B["glow" if lit else "glass"], [(-x, z) for x, z in poly], 0.03, R, wall.P(s, 0, 0.06),
              vary(GLOW if lit else glass, 0.05))
        if lead:
            # lead cames: a diamond lattice clipped to the opening, and a mullion
            z0, z1 = zb, apex
            step = 0.2
            segs = []
            for k in range(-12, 12):
                c = k * step
                for sgn in (-1, 1):
                    # lines s = sgn * (z - z0) + c, clipped to the box and below the arch
                    pts = []
                    for zz in np.linspace(z0, z1, 24):
                        x = sgn * (zz - z0) + c
                        inside = abs(x) < w / 2 - 0.04 and (zz < spring or abs(x) < (w / 2) * max(
                            0.0, 1 - (zz - spring) / max(apex - spring, 1e-3)) ** 0.7 - 0.04)
                        pts.append((x, zz) if inside else None)
                    run = []
                    for q in pts + [None]:
                        if q is None:
                            if len(run) >= 2:
                                segs.append((run[0], run[-1]))
                            run = []
                        else:
                            run.append(q)
            for (a, b) in segs:
                beam(B["metal"], wall.P(s + a[0], a[1], 0.085), wall.P(s + b[0], b[1], 0.085), 0.018, 0.018,
                     srgb(IRON[0]), bevel=0.004, up=wall.nrm, cheap=True)
            beam(B["stone"], wall.P(s, zb, 0.1), wall.P(s, apex - 0.05, 0.1), 0.08, 0.1, vary(surround, 0.04),
                 up=wall.nrm, cheap=True)


def buttress(B, wall, s, height, depth=0.7, width=0.6, steps=2, ramp=STONE_WARM, diagonal=None):
    """A stepped buttress against a wall at s: blocks that get shallower going up, each with a sloping top."""
    R = wall.R()
    for k in range(steps):
        z0 = height * k / steps
        z1 = height * (k + 1) / steps
        d = depth * (1 - 0.4 * k)
        p = wall.P(s, (z0 + z1) / 2 - 0.05, d / 2)
        box(B["stone"], (width, d, z1 - z0 - 0.1), p, (0, 0, wall.rz), stone_colour(ramp), bevel=0.04, jitter=0.01,
            colour_fn=moss_fn(0.8, 0.0, 0.8, seed=k))
        # the sloping weathering on top
        poly = [(-width / 2 - 0.03, 0), (width / 2 + 0.03, 0), (width / 2 + 0.03, 0.06), (-width / 2 - 0.03, 0.06)]
        Rt = R @ np.array(Euler((-0.55, 0, 0), "XYZ").to_matrix())
        box(B["stone"], (width + 0.06, d * 0.9, 0.1), wall.P(s, z1 - 0.06, d * 0.45), R=Rt,
            colour=vary("#c2bcae", 0.04), bevel=0.03)


def bell(B, p, h=0.45):
    """A bronze bell hanging mouth-down from p (its crown)."""
    p = np.asarray(p, float)
    col = srgb("#a0743a")
    cylinder(B["metal"], p - [0, 0, h * 0.75], h * 0.32, h * 0.22, h * 0.6, col, seg=12, caps=False)
    cylinder(B["metal"], p - [0, 0, h], h * 0.45, h * 0.32, h * 0.25, col, seg=12, caps=False)
    blob(B["metal"], p - [0, 0, h * 0.18], (h * 0.23, h * 0.23, h * 0.16), col, subdiv=2, jitter=0.0)
    rod(B["metal"], p - [0, 0, h * 0.95], p - [0, 0, h * 1.12], 0.02, 0.02, srgb(IRON[0]), seg=5)
    blob(B["metal"], p - [0, 0, h * 1.15], (0.05, 0.05, 0.05), srgb(IRON[0]), subdiv=1)


def table(B, p, yaw=0.0, L=1.6, W=0.8, colour="#8a5a34", mugs=0):
    """A rough trestle table, top at 0.75 m."""
    p = np.asarray(p, float)
    R, _ = transform((0, 0, yaw))
    ux, uy = R @ np.array([1.0, 0, 0]), R @ np.array([0, 1.0, 0])
    for k in range(4):
        y = -W / 2 + (k + 0.5) * W / 4
        box(B["wood"], (L, W / 4 - 0.012, 0.06), p + uy * y + [0, 0, 0.73], (0, 0, yaw + rng.uniform(-0.01, 0.01)),
            vary(colour, 0.06), bevel=0.012)
    for sgn in (-1, 1):
        q = p + ux * sgn * (L / 2 - 0.22)
        for d in (-1, 1):
            beam(B["wood"], q + uy * d * (W / 2 - 0.12), q + uy * d * 0.12 + [0, 0, 0.7], 0.08, 0.08,
                 vary(colour, 0.06) * 0.85, up=ux)
        box(B["wood"], (0.08, W - 0.1, 0.08), q + [0, 0, 0.66], (0, 0, yaw), vary(colour, 0.06) * 0.8, bevel=0.012)
    beam(B["wood"], p - ux * (L / 2 - 0.25) + [0, 0, 0.25], p + ux * (L / 2 - 0.25) + [0, 0, 0.25], 0.07, 0.07,
         vary(colour, 0.06) * 0.85)
    for k in range(mugs):
        q = p + ux * rng.uniform(-L / 2 + 0.2, L / 2 - 0.2) + uy * rng.uniform(-W / 2 + 0.15, W / 2 - 0.15)
        cylinder(B["metal"], q + [0, 0, 0.76], 0.05, 0.045, 0.13, srgb("#9aa3a8"), seg=8)
        blob(B["cloth"], q + [0, 0, 0.89], (0.045, 0.045, 0.02), srgb("#f1e4c8"), subdiv=1)


def dormer(A, x, y_front, z_front, w=1.5, h=1.2, depth=2.2, pitch=55, roof="clay", wall_col=PLASTER, lit=True,
           flowers=True, timber=True, ramp=None):
    """A gabled dormer on a south-facing roof slope: its front wall stands at (x, y_front) from z_front up, and its
    roof runs back into the main roof. Built facing -X in its own frame, then turned to face south."""
    D = A.sub()
    front = Wall((0, w / 2), (0, -w / 2))
    plaster_wall(D["plaster"], front, -0.3, h, colour=wall_col, thickness=0.2, grime_amt=0.0)
    for y in (-w / 2, w / 2):
        box(D["plaster"], (depth, 0.2, h + 1.2), (depth / 2, y + 0.1 * np.sign(y), (h - 1.2) / 2),
            colour=vary(wall_col, 0.03), bevel=0.02)
    if timber:
        for sgn in (-1, 1):
            beam(D["wood"], (-0.05, sgn * (w / 2 - 0.08), -0.2), (-0.05, sgn * (w / 2 - 0.08), h), 0.18, 0.18,
                 vary(TIMBER, 0.05), up=(-1, 0, 0))
        beam(D["wood"], (-0.05, -w / 2, h - 0.08), (-0.05, w / 2, h - 0.08), 0.18, 0.2, vary(TIMBER, 0.05))
    window(D, front, w / 2, h * 0.47, min(0.8, w - 0.6), h * 0.65, lit=lit, shutters=None, flowers=flowers,
           flower_cols=["#ef4a3c", "#ffd53d", "#fbf6ea"], panes=(2, 2))
    dp = math.radians(pitch)
    dslopes, dridge = gable_slopes(-0.32, depth + 0.4, 0.0, w / 2 + 0.3, h + 0.1 - 0.3 * math.tan(dp), dp, 0.0)
    for sl in dslopes:
        roof_deck(D, sl, pieces=2)
        roof_cover(D, sl, roof, moss=0.3, ramp=ramp)
        roof_trim(D, sl, barge_h=0.24)
    ridge_caps(D, dslopes, roof if roof != "shingle" else "shingle")
    gable = Wall((0, w / 2 + 0.1), (0, -w / 2 - 0.1))
    plaster_gable(D, gable, h, dridge - 0.05, colour=wall_col, thickness=0.2, timbers=False)
    if timber:
        beam(D["wood"], (0.03, 0.0, h + 0.05), (0.03, 0.0, dridge - 0.2), 0.14, 0.14, vary(TIMBER, 0.05),
             up=(-1, 0, 0))
    A.merge(D, rot_z=math.pi / 2, loc=(x, y_front, z_front))


def hen(B, p, yaw, col):
    """A hen: a plump body, a head with a red comb and a yellow beak, a tail, legs."""
    R, _ = transform((0, 0, yaw))
    p = np.asarray(p, float)
    blob(B["cloth"], p + [0, 0, 0.17], (0.15, 0.1, 0.11), vary(col, 0.05), subdiv=2, jitter=0.03, rot=(0, 0.25, yaw))
    blob(B["cloth"], p + R @ np.array([0.13, 0, 0.0]) + [0, 0, 0.29], (0.055, 0.05, 0.065), vary(col, 0.05), subdiv=1)
    blob(B["flower"], p + R @ np.array([0.14, 0, 0.0]) + [0, 0, 0.35], (0.03, 0.012, 0.025), srgb("#ef4a3c"), subdiv=1)
    blob(B["flower"], p + R @ np.array([0.19, 0, 0.0]) + [0, 0, 0.28], (0.025, 0.012, 0.012), srgb("#ffd53d"),
         subdiv=1)
    blob(B["cloth"], p + R @ np.array([-0.14, 0, 0.0]) + [0, 0, 0.26], (0.05, 0.03, 0.08), vary(col, 0.05) * 0.85,
         subdiv=1)
    for dy in (-0.04, 0.04):
        rod(B["flower"], p + R @ np.array([0, dy, 0.0]) + [0, 0, 0.1], p + R @ np.array([0.01, dy, 0]), 0.01, 0.01,
            srgb("#e0a03a"), seg=3, caps=False)


def octagon_step(B, p, r, h, colour, colour_fn=None):
    cylinder(B["stone"], (p[0], p[1], p[2]), r, r, h, colour, seg=8, smooth=False, colour_fn=colour_fn,
             rot=(0, 0, math.pi / 8))


# === props (batch D) =================================================================================================


def stave_barrel(B, p, h=0.95, r=0.29, bulge=0.05, staves=16, hoops=(0.08, 0.3, 0.7, 0.92), open_top=None,
                 colour="#8a5a34", yaw=0.0, fill_cols=None):
    """A coopered barrel: separate bowed staves with small gaps and varied colour, iron hoops, a planked head (or an
    open top showing the inside, with water or a heap of apples)."""
    p = np.asarray(p, float)
    rows = 5
    gap = 0.004
    da = 2 * math.pi / staves
    rad = lambda v: r + bulge * math.sin(math.pi * v)
    for k in range(staves):
        a0, a1 = yaw + k * da + gap / r / 2, yaw + (k + 1) * da - gap / r / 2
        col = vary(colour, 0.09, 0.015)
        P, C = [], []
        for j in range(rows + 1):
            v = j / rows
            rr = rad(v)
            for a, t in ((a0, 0.0), (a1, 0.0), (a0, 0.025), (a1, 0.025)):
                q = rr - t
                P.append(p + [q * math.cos(a), q * math.sin(a), h * v])
                C.append(col * (0.82 + 0.18 * (1 - abs(2 * v - 1))))
        F = []
        for j in range(rows):
            o, n = 4 * j, 4 * (j + 1)
            F.append((o, o + 1, n + 1, n))  # outside
            F.append((o + 2, n + 2, n + 3, o + 3))  # inside
            F.append((o, n, n + 2, o + 2))  # edges
            F.append((o + 1, o + 3, n + 3, n + 1))
        F.append((0, 2, 3, 1))
        o = 4 * rows
        F.append((o, o + 1, o + 3, o + 2))
        P = np.array(P)
        c = p + [0, 0, h / 2]
        # wind: outside faces away from the axis, inside faces toward it, the rest away from the stave's middle
        sc = P.mean(0)
        final = []
        for idx, f in enumerate(F):
            fp = P[list(f)]
            n_ = face_normal(fp)
            m = fp.mean(0)
            radial = (m - c) * np.array([1, 1, 0])
            if idx < 4 * rows and idx % 4 == 1:
                want = -radial
            elif idx < 4 * rows and idx % 4 == 0:
                want = radial
            else:
                want = m - sc
            final.append(f if np.dot(n_, want) >= 0 else f[::-1])
        add_world(B["wood"], P, final, C)
    for v in hoops:
        rr = rad(v) + 0.008
        ring = [p + [rr * math.cos(a), rr * math.sin(a), h * v] for a in np.linspace(0, 2 * math.pi, staves + 1)]
        tube(B["metal"], ring, (0.006, 0.03), srgb(IRON[1]), seg=4, up=(0, 0, 1), caps=False)
    Ry = transform((0, 0, yaw))[0]
    if open_top is None:
        # a dark inner drum so no light shows between the staves
        cylinder(B["wood"], p + [0, 0, 0.02], r - 0.02, r - 0.02, h - 0.05, srgb("#3e2a2a"), seg=staves, caps=False)
        for k in range(4):  # the head: boards inset below the chime
            w = 2 * r * 0.92 / 4
            x = -r * 0.92 + (k + 0.5) * w
            L = 2 * math.sqrt(max(0.0, (r * 0.95) ** 2 - x * x)) - 0.02
            box(B["wood"], (w - 0.01, L, 0.03), p + Ry @ np.array([x, 0, 0]) + [0, 0, h - 0.04], (0, 0, yaw),
                vary("#6b4a2e", 0.06), bevel=0.006)
    else:
        z = h - (0.08 if open_top == "water" else 0.06)
        if open_top == "water":
            cylinder(B["water"], p + [0, 0, z], r - 0.01, r - 0.01, 0.01, srgb(WATER[0]), seg=staves)
        else:
            cylinder(B["wood"], p + [0, 0, h * 0.55], r - 0.02, r - 0.02, 0.01, srgb("#3e2a2a"), seg=staves)
            for k in range(26):
                a, d = rng.uniform(0, 6.28), (r - 0.06) * math.sqrt(rng.random())
                blob(B["flower"], p + [d * math.cos(a), d * math.sin(a), h - 0.04 + 0.05 * (1 - d / r)],
                     (0.05, 0.05, 0.048), vary(rng.choice(fill_cols or ["#c23a2c", "#d9502f", "#9fbf3a", "#d63a2a"]),
                                               0.08), subdiv=1, jitter=0.05)
