# cottage-pip

**Who:** Pip's family (Pip is a child)

## What it is

A small, cheerful one-and-a-half-storey cottage, 5.6 × 4.4 m, washed butter-yellow over a stone footing, with dark corner posts and a wall plate; a brown clay-tile roof (45°) with moss, a leaning brick chimney, a round lit attic window in the east gable. Cornflower-blue shutters and flower boxes, a muted red door under a little tiled hood, a rag doll sitting on the step. West: an old branching tree with a rope swing hanging from a long low branch, the grass worn bare under it. In front: a red toy cart with wooden blocks, a red ball, a stepping-stone path, pots of flowers. East: a washing line on two T-posts with small clothes in bright colours (made about 1.4 × real size so they read from above) and a basket of washing. Daisies in the grass.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -9.792 to 7.005, y -7.855 to 5.77, z -0.26 to 6.733 (overall 16.8 × 13.63 × 6.99 m, including the yard, props and grass around it).
- Triangles: **40,371** as exported.

| Mesh                  | Triangles |
| --------------------- | --------- |
| `cottage-pip-bark`    | 1,402     |
| `cottage-pip-cloth`   | 484       |
| `cottage-pip-flower`  | 1,210     |
| `cottage-pip-foliage` | 1,020     |
| `cottage-pip-glass`   | 132       |
| `cottage-pip-glow`    | 140       |
| `cottage-pip-grass`   | 3,279     |
| `cottage-pip-ground`  | 80        |
| `cottage-pip-leaf`    | 4,400     |
| `cottage-pip-metal`   | 508       |
| `cottage-pip-paint`   | 2,868     |
| `cottage-pip-plaster` | 192       |
| `cottage-pip-roof`    | 9,656     |
| `cottage-pip-stone`   | 9,664     |
| `cottage-pip-thatch`  | 44        |
| `cottage-pip-wood`    | 5,292     |

## Materials

- `bark`: tree bark, logs, birch-bark lip, stumps
- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `ground`: soil beds, dirt patches, turf mat
- `leaf`: tree and hedge leaf clumps (soft normals)
- `metal`: iron fittings, tools, pots
- `paint`: painted wood: shutters, doors, painted boards, fences
- `plaster`: plaster and whitewash, figure, candles, mushroom stems
- `roof`: roof tiles, slates or shingles, ridge tiles, chimney pots
- `stone`: stone walls, chimneys, steps, slabs, pots
- `thatch`: straw thatch, hay, brooms, baskets
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `door`.

## Leaves

The tree crown is solid leaf clumps on the branch ends (soft normals away from the crown centre, darker underneath); no alpha cards. Batch C's trees will be better; this one can be swapped for one.

## Notes

- The tree is part of this asset (needed for the swing).

## Ideas to improve it

- Chalk marks or a hopscotch grid on the path; a wooden sword; a small dog.
- The tree could be replaced with a batch-C oak, keeping the swing branch.

## Rebuild

`python cottage-pip/build_cottage-pip.py` (bpy module) or `blender --background --python cottage-pip/build_cottage-pip.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R19. Included: none.
