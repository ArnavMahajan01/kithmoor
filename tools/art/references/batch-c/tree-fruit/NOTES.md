# tree-fruit

## What it is

A small apple tree about 5 m tall for gardens: a short leaning trunk splitting into four spreading limbs, a rounded crown, red apples on the clump surfaces and seven windfalls on the grass.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.928 to 2.538, y -2.818 to 3.182, z -0.191 to 4.96 (overall 5.47 x 6.0 x 5.15 m).
- Triangles: **10,528** as exported (budget 15,000).

| Mesh | Triangles |
|---|---|
| `tree-fruit-bark` | 3,084 |
| `tree-fruit-flower` | 2,300 |
| `tree-fruit-grass` | 264 |
| `tree-fruit-leaf` | 4,880 |

## Materials

- `bark`: bark, logs, stumps
- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `leaf`: leaf clumps (soft normals from the crown centre)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Leaves

Solid leaf clumps (icospheres, lumpy), not alpha cards: normals point mostly away from the crown's centre so the crown lights as one soft shape; vertex colour runs dark underneath to light on top.

## Ideas to improve it

- Blossom variant (pink-white flowers instead of apples) for spring.

## Rebuild

`python tree-fruit/build_tree-fruit.py` (runs `build_trees.py` for this asset only), or `python build_trees.py -- --only tree-fruit`; with a Blender binary: `blender --background --python tree-fruit/build_tree-fruit.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R11. Included: none.
