# cottage-mara

**Who:** Mara, the chapel keeper (devout, tidy, careful)

## What it is

A small stone cottage, one storey and an attic, 7.0 × 4.8 m. Neat coursed stone in pale warm greys with lighter dressed quoins that bond across the corners, stone lintels and sills, deep window reveals. A steep (47°) blue-grey slate roof in diminishing courses with a stone ridge, a little moss on the north slope, an outside stone chimney on the west gable. Whitewashed window frames; attic windows in both gables. A muted cornflower door up a worn stone step. By the door: an arched shrine niche with a small robed saint with a gold halo, a lit candle and daisies; on the other side, a round carved sun-cross plaque. Terracotta herb pots in rows along the front and on the sills (sage, rosemary, thyme, parsley, lavender, mint, chamomile), a broom, two clipped box balls. A tidy white-washed picket fence with an arched gate encloses a front garden: a flagstone path, and beds of lavender, cornflowers and daisies edged with small stones.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -7.494 to 7.522, y -8.401 to 6.326, z -0.3 to 6.624 (overall 15.02 × 14.73 × 6.92 m, including the yard, props and grass around it).
- Triangles: **61,034** as exported.

| Mesh                   | Triangles |
| ---------------------- | --------- |
| `cottage-mara-flower`  | 3,250     |
| `cottage-mara-foliage` | 2,288     |
| `cottage-mara-glass`   | 220       |
| `cottage-mara-glow`    | 88        |
| `cottage-mara-grass`   | 3,552     |
| `cottage-mara-ground`  | 88        |
| `cottage-mara-lamp`    | 20        |
| `cottage-mara-leaf`    | 160       |
| `cottage-mara-metal`   | 284       |
| `cottage-mara-paint`   | 5,304     |
| `cottage-mara-plaster` | 68        |
| `cottage-mara-roof`    | 20,276    |
| `cottage-mara-stone`   | 23,332    |
| `cottage-mara-thatch`  | 20        |
| `cottage-mara-wood`    | 2,084     |

## Materials

- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `ground`: soil beds, dirt patches, turf mat
- `lamp`: lantern glass and candle flames (emissive)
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

- Empties: `door` (0.6 m in front of the step).

## Leaves

Solid clumps (the two box balls); no alpha cards.

## Notes

- The stone walls are one-sided slabs on a solid mortar-coloured core: nothing inside.
- The fence, garden and grass tufts are part of the asset (they are in their own meshes: `-paint`, `-ground`,
  `-grass`, `-flower`), so the game can drop them if the map has its own.

## Ideas to improve it

- A small dormer would break the long slate roof from above.
- Ivy on the west chimney; a bird bath or bee skep in the garden.
- The stones are one size band; a few bigger foundation stones at the base would add weight.

## Rebuild

`python cottage-mara/build_cottage-mara.py` (bpy module) or `blender --background --python cottage-mara/build_cottage-mara.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R5, R6. Included: none.
