# tree-oak-1

## What it is

A broad oak about 10.6 m tall and 12 m across. A flared, slightly twisting trunk with five root flares, splitting low into four heavy limbs at about 58 degrees that branch three more times, curving and tapering; about 80 leaf clumps on the branch ends plus a dozen big inner clumps make a wide, lumpy dome. Mossy bark, grass and fallen leaves at the foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -7.301 to 5.014, y -6.432 to 6.3, z -0.212 to 10.137 (overall 12.31 x 12.73 x 10.35 m).
- Triangles: **13,092** as exported (budget 15,000).

| Mesh | Triangles |
|---|---|
| `tree-oak-1-bark` | 5,220 |
| `tree-oak-1-foliage` | 360 |
| `tree-oak-1-grass` | 312 |
| `tree-oak-1-leaf` | 7,200 |

## Materials

- `bark`: bark, logs, stumps
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

Solid leaf clumps (icospheres, lumpy), not alpha cards: normals point mostly away from the crown's centre so the crown lights as one soft shape; vertex colour runs dark underneath to light on top.

## Ideas to improve it

- A few dead twigs poking out of the crown (polycount advice) would break the silhouette.
- Alpha leaf-card fringes on the outer clumps for a leafier edge.

## Rebuild

`python tree-oak-1/build_tree-oak-1.py` (runs `build_trees.py` for this asset only), or `python build_trees.py -- --only tree-oak-1`; with a Blender binary: `blender --background --python tree-oak-1/build_tree-oak-1.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2, R7, R11. Included: none.
