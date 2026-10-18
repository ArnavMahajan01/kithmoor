# tree-birch

## What it is

A slim silver birch about 11 m tall: a white trunk with dark horizontal lenticel dashes, black and rough at the foot; five slender limbs; drooping dark-red twigs; a light, airy crown of small yellow-green clumps (the gaps are on purpose).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -4.349 to 6.071, y -4.907 to 4.671, z -0.199 to 10.521 (overall 10.42 x 9.58 x 10.72 m).
- Triangles: **12,380** as exported (budget 15,000).

| Mesh | Triangles |
|---|---|
| `tree-birch-bark` | 5,148 |
| `tree-birch-foliage` | 360 |
| `tree-birch-grass` | 312 |
| `tree-birch-leaf` | 6,560 |

## Materials

- `bark`: bark, logs, stumps
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

Solid leaf clumps (icospheres, lumpy), not alpha cards: normals point mostly away from the crown's centre so the crown lights as one soft shape; vertex colour runs dark underneath to light on top.

## Ideas to improve it

- The bark marks are vertex colours on a 20-ring trunk; a few real geometry bark peels would read better close up.
- More drooping twig ends at the crown's edge.

## Rebuild

`python tree-birch/build_tree-birch.py` (runs `build_trees.py` for this asset only), or `python build_trees.py -- --only tree-birch`; with a Blender binary: `blender --background --python tree-birch/build_tree-birch.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R6, R11. Included: none.
