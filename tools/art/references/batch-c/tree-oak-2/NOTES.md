# tree-oak-2

## What it is

An older, lopsided oak about 8 m tall: a thick leaning trunk splitting low into five long limbs that spread wide, giving a flatter, wider crown than tree-oak-1.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -4.758 to 7.237, y -4.193 to 7.011, z -0.22 to 8.022 (overall 12.0 x 11.2 x 8.24 m).
- Triangles: **12,152** as exported (budget 15,000).

| Mesh | Triangles |
|---|---|
| `tree-oak-2-bark` | 4,920 |
| `tree-oak-2-foliage` | 360 |
| `tree-oak-2-grass` | 312 |
| `tree-oak-2-leaf` | 6,560 |

## Materials

- `bark`: bark, logs, stumps
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

Solid leaf clumps (icospheres, lumpy), not alpha cards: normals point mostly away from the crown's centre so the crown lights as one soft shape; vertex colour runs dark underneath to light on top.

## Ideas to improve it

- A hollow or a broken limb stub on the trunk.
- Ivy up the trunk.

## Rebuild

`python tree-oak-2/build_tree-oak-2.py` (runs `build_trees.py` for this asset only), or `python build_trees.py -- --only tree-oak-2`; with a Blender binary: `blender --background --python tree-oak-2/build_tree-oak-2.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2, R7, R11. Included: none.
