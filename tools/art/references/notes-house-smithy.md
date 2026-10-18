# house-smithy

**Who:** Bram, the blacksmith

## What it is

A rough stone workshop, 6.2 × 4.1 m, of mixed warm and slate-blue rubble with pale quoins, soot creeping up the front wall, under a heavy roof of warm sandstone slates in diminishing courses (42°), sooty near the chimney. In front, an open-fronted forge under a tiled lean-to on three oak posts (over the west half only, so the anvil yard reads from above): a coursed stone hearth 0.8 m high with a bed of glowing coals (`glow`), a tapering sooty brick hood and a tall stone chimney rising past the ridge, a pair of leather bellows on a frame with a rocking lever and pull, a tool rack of tongs, hammers and horseshoes on the wall. In the open: an anvil (horn, heel, face) on a stump with a bar of iron still glowing on it, a hammer, tongs; a quench barrel of water; a workbench with a vice; iron stock leaning on the wall; a coal bin; a grindstone; a horseshoe over the workshop door. A trampled cinder yard in front.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -6.695 to 7.041, y -6.92 to 6.994, z -0.3 to 5.846 (overall 13.74 × 13.91 × 6.15 m, including the yard, props and grass around it).
- Triangles: **51,672** as exported.

| Mesh                  | Triangles |
| --------------------- | --------- |
| `house-smithy-bark`   | 44        |
| `house-smithy-cloth`  | 92        |
| `house-smithy-glass`  | 88        |
| `house-smithy-glow`   | 512       |
| `house-smithy-grass`  | 2,772     |
| `house-smithy-ground` | 88        |
| `house-smithy-metal`  | 1,260     |
| `house-smithy-roof`   | 17,316    |
| `house-smithy-stone`  | 23,836    |
| `house-smithy-water`  | 52        |
| `house-smithy-wood`   | 5,612     |

## Materials

- `bark`: tree bark, logs, birch-bark lip, stumps
- `cloth`: cloth, rope, nets, cushions, animals
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `ground`: soil beds, dirt patches, turf mat
- `metal`: iron fittings, tools, pots
- `roof`: roof tiles, slates or shingles, ridge tiles, chimney pots
- `stone`: stone walls, chimneys, steps, slabs, pots
- `water`: water in barrels, troughs and the cauldron (alpha blend)
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `door` (the workshop door, inside the lean-to's line), `stand-1`, `stand-2`, `stand-3` (in front of the forge, 1.5 m apart).

## Leaves

No trees.

## Notes

- The glow material's emission colour is fixed (#ffb35c); the coals' vertex colours vary their base
  colour only.

## Ideas to improve it

- Smoke from the chimney is left to the game (a particle effect reads better than geometry).
- A horse-shoeing post and a waiting horse's tether ring; sparks as a game effect at the anvil.
- The hearth glow could use a stronger emission in the game so it reads under the lean-to.

## Rebuild

`python house-smithy/build_house-smithy.py` (bpy module) or `blender --background --python house-smithy/build_house-smithy.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R5, R13, R14, R15. Included: none.
