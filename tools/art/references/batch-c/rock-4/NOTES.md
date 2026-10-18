# rock-4

## What it is

A 3.4 m low, flat-topped boulder, mossy, set in grass.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.413 to 1.351, y -1.75 to 1.665, z -0.27 to 1.277 (overall 2.76 x 3.42 x 1.55 m).
- Triangles: **1,550** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `rock-4-grass` | 270 |
| `rock-4-stone` | 1,280 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A crack with a small plant growing out.

## Rebuild

`python rock-4/build_rock-4.py` (runs `build_rocks.py` for this asset only), or `python build_rocks.py -- --only rock-4`; with a Blender binary: `blender --background --python rock-4/build_rock-4.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4, R5. Included: none.
