# bush-1

## What it is

A round bush about 1.3 m high: 18 clumps on a sphere plus inner filler, darker underneath, woody stems at the foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.867 to 0.959, y -0.874 to 0.822, z -0.068 to 1.228 (overall 1.83 x 1.7 x 1.3 m).
- Triangles: **1,960** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `bush-1-bark` | 80 |
| `bush-1-grass` | 120 |
| `bush-1-leaf` | 1,760 |

## Materials

- `bark`: bark, logs, stumps
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

Solid clumps with soft normals from the bush's centre.

## Ideas to improve it

- Berries for autumn.

## Rebuild

`python bush-1/build_bush-1.py` (runs `build_bushes.py` for this asset only), or `python build_bushes.py -- --only bush-1`; with a Blender binary: `blender --background --python bush-1/build_bush-1.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2. Included: none.
