# grass-clump-2

## What it is

Tall grass: 24 blades, 45-70 cm, bending further over.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.257 to 0.249, y -0.277 to 0.218, z -0.01 to 0.527 (overall 0.51 x 0.49 x 0.54 m).
- Triangles: **240** as exported (budget 250).

| Mesh | Triangles |
|---|---|
| `grass-clump-2-grass` | 240 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Mix with clump-1 for meadow edges.

## Rebuild

`python grass-clump-2/build_grass-clump-2.py` (runs `build_grass.py` for this asset only), or `python build_grass.py -- --only grass-clump-2`; with a Blender binary: `blender --background --python grass-clump-2/build_grass-clump-2.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R3. Included: none.
