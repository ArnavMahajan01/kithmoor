# ferns

## What it is

A fern about 1.6 m across: nine arching fronds, each a rachis with pairs of narrow pinnae longest in the middle, lighter towards the tips; two coiled fiddleheads in the middle.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.79 to 0.759, y -0.822 to 0.797, z -0.034 to 0.57 (overall 1.55 x 1.62 x 0.6 m).
- Triangles: **1,354** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `ferns-foliage` | 200 |
| `ferns-grass` | 1,134 |
| `ferns-ground` | 20 |

## Materials

- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `ground`: soil, earth beds, turf

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A smaller, younger variant.

## Rebuild

`python ferns/build_ferns.py` (runs `build_plants.py` for this asset only), or `python build_plants.py -- --only ferns`; with a Blender binary: `blender --background --python ferns/build_ferns.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R8. Included: none.
