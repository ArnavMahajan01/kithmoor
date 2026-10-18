# bush-3

## What it is

A low spreading shrub, 2.8 x 2 m and under 1 m high, in darker greens.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.374 to 1.387, y -1.017 to 1.028, z -0.225 to 0.738 (overall 2.76 x 2.05 x 0.96 m).
- Triangles: **1,736** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `bush-3-bark` | 96 |
| `bush-3-grass` | 120 |
| `bush-3-leaf` | 1,520 |

## Materials

- `bark`: bark, logs, stumps
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

As bush-1.

## Ideas to improve it

- A second, broken-up variant for hedgerows.

## Rebuild

`python bush-3/build_bush-3.py` (runs `build_bushes.py` for this asset only), or `python build_bushes.py -- --only bush-3`; with a Blender binary: `blender --background --python bush-3/build_bush-3.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2. Included: none.
