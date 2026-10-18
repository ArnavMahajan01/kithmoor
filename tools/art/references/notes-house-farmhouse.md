# house-farmhouse

**Who:** Hollis, the farmer

## What it is

A long, low farmhouse, 11.6 × 5.0 m, one storey with the attic in the roof. Thick, softly lumpy whitewashed cob walls with rounded corners, grimy at the foot, on a mossy stone footing. A deep, rounded thatch (50°, 0.45 m thick): straw courses laid as lumpy swept rolls, each lapping the one below, greyer and browner low down and on the north, mossy; fat rolled eaves and verges; a raised block ridge in fresher straw with a pointed cut edge, held by hazel liggers and crossed spars; a stone ridge chimney. Small deep windows with green shutters. A green stable door, its top half swung open onto a lit room. On the east end, a plank lean-to with a mossy shingle roof falling east, its front open and heaped with loose hay; hay bales with twine, two cart wheels leaning on it, a pitchfork. A stone trough with water, a milk churn, four hens and scattered straw on a dirt yard. The whole house sways slightly (a gentle bend applied to all of it).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -7.762 to 10.006, y -8.709 to 8.969, z -0.26 to 7.45 (overall 17.77 × 17.68 × 7.71 m, including the yard, props and grass around it).
- Triangles: **55,423** as exported.

| Mesh                      | Triangles |
| ------------------------- | --------- |
| `house-farmhouse-cloth`   | 744       |
| `house-farmhouse-flower`  | 568       |
| `house-farmhouse-foliage` | 320       |
| `house-farmhouse-glass`   | 176       |
| `house-farmhouse-glow`    | 132       |
| `house-farmhouse-grass`   | 4,335     |
| `house-farmhouse-ground`  | 88        |
| `house-farmhouse-metal`   | 1,624     |
| `house-farmhouse-paint`   | 1,888     |
| `house-farmhouse-plaster` | 304       |
| `house-farmhouse-roof`    | 8,736     |
| `house-farmhouse-stone`   | 9,596     |
| `house-farmhouse-thatch`  | 20,128    |
| `house-farmhouse-water`   | 44        |
| `house-farmhouse-wood`    | 6,740     |

## Materials

- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `ground`: soil beds, dirt patches, turf mat
- `metal`: iron fittings, tools, pots
- `paint`: painted wood: shutters, doors, painted boards, fences
- `plaster`: plaster and whitewash, figure, candles, mushroom stems
- `roof`: roof tiles, slates or shingles, ridge tiles, chimney pots
- `stone`: stone walls, chimneys, steps, slabs, pots
- `thatch`: straw thatch, hay, brooms, baskets
- `water`: water in barrels, troughs and the cauldron (alpha blend)
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `door`.

## Leaves

No trees.

## Notes

- The thatch rolls and the ridge are smooth-shaded swept tubes; the `thatch` texture streaks run down the
  slope.
- The hens use `cloth`, `flower` (comb and beak).

## Ideas to improve it

- An eyebrow dormer in the thatch over a window; a thatch fringe over the door.
- A haycart (batch D) could stand in the yard.
- The low eaves hide most of the walls from the game camera: that is true to type but makes the house mostly
  roof from above.

## Rebuild

`python house-farmhouse/build_house-farmhouse.py` (bpy module) or `blender --background --python house-farmhouse/build_house-farmhouse.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2, R3, R4, R7. Included: none.
