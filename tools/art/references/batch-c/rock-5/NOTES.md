# rock-5

## What it is

The boulder: about 4.8 m across and 2.9 m high, with a smaller stone leaning on it, heavily mossed on top, sitting in a ring of grass.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.077 to 2.773, y -2.304 to 2.165, z -0.28 to 2.608 (overall 4.85 x 4.47 x 2.89 m).
- Triangles: **1,990** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `rock-5-grass` | 390 |
| `rock-5-stone` | 1,600 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Ferns in its shade.

## Rebuild

`python rock-5/build_rock-5.py` (runs `build_rocks.py` for this asset only), or `python build_rocks.py -- --only rock-5`; with a Blender binary: `blender --background --python rock-5/build_rock-5.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4, R5. Included: none.
