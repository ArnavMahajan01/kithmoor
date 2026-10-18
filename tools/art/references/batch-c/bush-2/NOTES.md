# bush-2

## What it is

A flowering bush about 1.5 m high, dotted with pink and white blossoms.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.069 to 0.965, y -1.044 to 1.028, z -0.068 to 1.46 (overall 2.03 x 2.07 x 1.53 m).
- Triangles: **2,840** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `bush-2-bark` | 80 |
| `bush-2-flower` | 880 |
| `bush-2-grass` | 120 |
| `bush-2-leaf` | 1,760 |

## Materials

- `bark`: bark, logs, stumps
- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

As bush-1.

## Ideas to improve it

- Petal litter on the ground below.

## Rebuild

`python bush-2/build_bush-2.py` (runs `build_bushes.py` for this asset only), or `python build_bushes.py -- --only bush-2`; with a Blender binary: `blender --background --python bush-2/build_bush-2.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2. Included: none.
