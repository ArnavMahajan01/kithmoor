# trough

## What it is

A hewn stone water trough 1.6 m: thick walls, water inside, moss creeping up from the ground, a wooden dipper, grass round it.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.945 to 0.81, y -0.512 to 0.562, z -0.02 to 0.645 (overall 1.76 x 1.07 x 0.66 m).
- Triangles: **444** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `trough-grass` | 96 |
| `trough-stone` | 264 |
| `trough-water` | 44 |
| `trough-wood` | 40 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `stone`: stone, rocks, slates for chimneys
- `water`: water surfaces (alpha blend)
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A wooden trough variant.

## Rebuild

`python trough/build_trough.py` (runs `build_wells.py` for this asset only), or `python build_wells.py -- --only trough`; with a Blender binary: `blender --background --python trough/build_trough.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
