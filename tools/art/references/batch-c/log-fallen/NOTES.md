# log-fallen

## What it is

A fallen log 3.6 m long, half sunk in the ground: mossy on top, a sawn west end with rings, a broken east end with a dark rotten core and splinters, two branch stubs, bracket fungi in tiers on the north side, small mushrooms and grass along it.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.86 to 2.115, y -0.747 to 0.74, z -0.085 to 0.9 (overall 3.98 x 1.49 x 0.99 m).
- Triangles: **1,184** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `log-fallen-bark` | 328 |
| `log-fallen-flower` | 240 |
| `log-fallen-grass` | 192 |
| `log-fallen-plaster` | 100 |
| `log-fallen-wood` | 324 |

## Materials

- `bark`: bark, logs, stumps
- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `plaster`: plaster, whitewash, mushroom stems, papers
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Ferns (this batch's `ferns`) placed against it in the map.

## Rebuild

`python log-fallen/build_log-fallen.py` (runs `build_wood.py` for this asset only), or `python build_wood.py -- --only log-fallen`; with a Blender binary: `blender --background --python log-fallen/build_log-fallen.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1. Included: none.
