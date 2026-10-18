# rock-3

## What it is

A 2 m rock in cool slate-blue greys, mossy on top, grass round its foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.908 to 0.943, y -1.034 to 1.051, z -0.18 to 1.055 (overall 1.85 x 2.09 x 1.24 m).
- Triangles: **500** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `rock-3-grass` | 180 |
| `rock-3-stone` | 320 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A flat top for sitting.

## Rebuild

`python rock-3/build_rock-3.py` (runs `build_rocks.py` for this asset only), or `python build_rocks.py -- --only rock-3`; with a Blender binary: `blender --background --python rock-3/build_rock-3.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4, R5. Included: none.
