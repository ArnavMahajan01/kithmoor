# tree-pine-1

## What it is

A full pine about 10 m tall and 5 m across. A tapering trunk with root flares and a short bare stretch at the foot; thirteen tiers, each made of five to seven separate drooping sprays (fans with a toothed, jagged rim that dips and turns up at the tip), with a darker inner layer between tiers; lighter new growth at the rims, dark undersides, soft normals pointing out from the trunk and up; a spiky leader.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.604 to 2.627, y -2.549 to 2.713, z -0.242 to 9.65 (overall 5.23 x 5.26 x 9.89 m).
- Triangles: **13,262** as exported (budget 15,000).

| Mesh | Triangles |
|---|---|
| `tree-pine-1-bark` | 308 |
| `tree-pine-1-foliage` | 360 |
| `tree-pine-1-grass` | 192 |
| `tree-pine-1-leaf` | 12,402 |

## Materials

- `bark`: bark, logs, stumps
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

No broadleaf clumps: thirteen tiers of drooping branch sprays.

## Ideas to improve it

- Pine cones on the lower tiers and on the ground.
- Vary spray colour per tier a little more.

## Rebuild

`python tree-pine-1/build_tree-pine-1.py` (runs `build_trees.py` for this asset only), or `python build_trees.py -- --only tree-pine-1`; with a Blender binary: `blender --background --python tree-pine-1/build_tree-pine-1.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1. Included: none.
