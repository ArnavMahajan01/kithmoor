# rock-2

## What it is

A 1.3 m rock, mossier, with grass tufts at its foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.663 to 0.669, y -0.604 to 0.577, z -0.108 to 0.631 (overall 1.33 x 1.18 x 0.74 m).
- Triangles: **410** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `rock-2-grass` | 90 |
| `rock-2-stone` | 320 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Lichen spots (pale dots) on the sides.

## Rebuild

`python rock-2/build_rock-2.py` (runs `build_rocks.py` for this asset only), or `python build_rocks.py -- --only rock-2`; with a Blender binary: `blender --background --python rock-2/build_rock-2.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4, R5. Included: none.
