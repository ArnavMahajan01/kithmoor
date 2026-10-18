# grass-clump-1

## What it is

Short grass for instancing: 24 curved, tapering blades of 3 segments, 16-28 cm, bending outward; dark at the root, light at the tip; every normal straight up. Each blade has front and back faces (Babylon's glTF loader turns on two-sided lighting for double-sided materials, which flips back-face normals and would turn them black), which is why it is 24 blades rather than 30-40.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.111 to 0.101, y -0.116 to 0.081, z -0.01 to 0.205 (overall 0.21 x 0.2 x 0.21 m).
- Triangles: **240** as exported (budget 250).

| Mesh | Triangles |
|---|---|
| `grass-clump-1-grass` | 240 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A wind sway in the game's shader, anchored at the root (as the Godot listing does).

## Rebuild

`python grass-clump-1/build_grass-clump-1.py` (runs `build_grass.py` for this asset only), or `python build_grass.py -- --only grass-clump-1`; with a Blender binary: `blender --background --python grass-clump-1/build_grass-clump-1.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R3. Included: none.
