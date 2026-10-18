# grass-clump-4

## What it is

Grass with seed heads: 20 blades and three tall stems with nodding heads of small spikelets.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.118 to 0.189, y -0.164 to 0.182, z -0.01 to 0.675 (overall 0.31 x 0.35 x 0.69 m).
- Triangles: **239** as exported (budget 250).

| Mesh | Triangles |
|---|---|
| `grass-clump-4-grass` | 239 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A purple-headed variant.

## Rebuild

`python grass-clump-4/build_grass-clump-4.py` (runs `build_grass.py` for this asset only), or `python build_grass.py -- --only grass-clump-4`; with a Blender binary: `blender --background --python grass-clump-4/build_grass-clump-4.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R3. Included: none.
