# tree-stump

## What it is

A sawn stump, 0.55 m high and about 0.8 m across: mossy bark, six root flares running into the ground, a slightly tilted cut face with growth rings, a dark heart and a bark lip, a few splinters left standing at one side, moss cushions on the rim, small brown mushrooms and grass at the foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.817 to 0.823, y -0.742 to 0.878, z -0.111 to 0.763 (overall 1.64 x 1.62 x 0.87 m).
- Triangles: **982** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `tree-stump-bark` | 388 |
| `tree-stump-flower` | 80 |
| `tree-stump-foliage` | 100 |
| `tree-stump-grass` | 120 |
| `tree-stump-plaster` | 80 |
| `tree-stump-wood` | 214 |

## Materials

- `bark`: bark, logs, stumps
- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `plaster`: plaster, whitewash, mushroom stems, papers
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- An axe left in it (batch E has no axe; the woodpile in batch D has one).

## Rebuild

`python tree-stump/build_tree-stump.py` (runs `build_wood.py` for this asset only), or `python build_wood.py -- --only tree-stump`; with a Blender binary: `blender --background --python tree-stump/build_tree-stump.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1. Included: none.
