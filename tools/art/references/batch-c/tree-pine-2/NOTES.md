# tree-pine-2

## What it is

A taller, slimmer, older pine about 12 m: a longer bare trunk with dead branch stubs, darker needles, a slight lean.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.276 to 2.256, y -2.131 to 2.252, z -0.152 to 11.95 (overall 4.53 x 4.38 x 12.1 m).
- Triangles: **13,286** as exported (budget 15,000).

| Mesh | Triangles |
|---|---|
| `tree-pine-2-bark` | 332 |
| `tree-pine-2-foliage` | 360 |
| `tree-pine-2-grass` | 192 |
| `tree-pine-2-leaf` | 12,402 |

## Materials

- `bark`: bark, logs, stumps
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

As tree-pine-1.

## Ideas to improve it

- A broken top or a woodpecker hole.

## Rebuild

`python tree-pine-2/build_tree-pine-2.py` (runs `build_trees.py` for this asset only), or `python build_trees.py -- --only tree-pine-2`; with a Blender binary: `blender --background --python tree-pine-2/build_tree-pine-2.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1. Included: none.
