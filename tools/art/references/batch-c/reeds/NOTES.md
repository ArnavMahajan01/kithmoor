# reeds

## What it is

A clump of common reed about 2 m tall: 30 tall narrow leaves in greens and yellow-greens and seven stems with drooping purple-brown plumes. Origin at the water's edge ground; it can stand in shallow water.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.546 to 0.565, y -0.598 to 0.604, z -0.051 to 2.06 (overall 1.11 x 1.2 x 2.11 m).
- Triangles: **658** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `reeds-grass` | 476 |
| `reeds-thatch` | 182 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `thatch`: straw, hay, reed plumes

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A winter variant in straw colours.

## Rebuild

`python reeds/build_reeds.py` (runs `build_plants.py` for this asset only), or `python build_plants.py -- --only reeds`; with a Blender binary: `blender --background --python reeds/build_reeds.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge of common reed). Included: none.
