# grass-clump-3

## What it is

Dry grass: 24 straw-yellow blades, some bent right over, pale tips.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.211 to 0.221, y -0.208 to 0.251, z -0.01 to 0.323 (overall 0.43 x 0.46 x 0.33 m).
- Triangles: **240** as exported (budget 250).

| Mesh | Triangles |
|---|---|
| `grass-clump-3-grass` | 240 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A half-green, half-dry variant.

## Rebuild

`python grass-clump-3/build_grass-clump-3.py` (runs `build_grass.py` for this asset only), or `python build_grass.py -- --only grass-clump-3`; with a Blender binary: `blender --background --python grass-clump-3/build_grass-clump-3.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R3. Included: none.
