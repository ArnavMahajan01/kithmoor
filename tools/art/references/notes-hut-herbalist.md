# hut-herbalist

**Who:** Wren, the herbalist at the forest edge

## What it is

A small crooked hut, 3.6 × 3.0 m, of grey-brown vertical boards with battens, greening at the foot, on a log sill and stone pads; the whole hut leans east and twists a little. A gentle (30°) turf roof: a lumpy mat of olive and green turf with tufts of grass, daisies, buttercups and lavender, grass hanging over the eaves, a pale birch-bark lip, bargeboards with crossed "horns" at the ridge, a leaning iron stovepipe. A round lit window with a cross bar and three tiny pots on its sill; an arched green door; a lantern. Bunches of herbs (green, grey-green, lavender, tansy-yellow) drying on a line under the eave; a shelf of jars. A cauldron on a tripod over a stone fire ring; a herb garden in a woven wattle bed with rows of lavender, sage, chamomile, mint and rosemary; foxgloves by the wall; red and brown mushrooms at the foot of the walls; ferns behind.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -5.465 to 5.555, y -6.359 to 4.338, z -0.178 to 4.108 (overall 11.02 × 10.7 × 4.29 m, including the yard, props and grass around it).
- Triangles: **25,487** as exported.

| Mesh                    | Triangles |
| ----------------------- | --------- |
| `hut-herbalist-bark`    | 904       |
| `hut-herbalist-cloth`   | 210       |
| `hut-herbalist-flower`  | 2,980     |
| `hut-herbalist-foliage` | 3,090     |
| `hut-herbalist-glass`   | 156       |
| `hut-herbalist-glow`    | 104       |
| `hut-herbalist-grass`   | 9,195     |
| `hut-herbalist-ground`  | 1,172     |
| `hut-herbalist-lamp`    | 44        |
| `hut-herbalist-metal`   | 676       |
| `hut-herbalist-paint`   | 352       |
| `hut-herbalist-plaster` | 280       |
| `hut-herbalist-stone`   | 592       |
| `hut-herbalist-water`   | 44        |
| `hut-herbalist-wood`    | 5,688     |

## Materials

- `bark`: tree bark, logs, birch-bark lip, stumps
- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `ground`: soil beds, dirt patches, turf mat
- `lamp`: lantern glass and candle flames (emissive)
- `metal`: iron fittings, tools, pots
- `paint`: painted wood: shutters, doors, painted boards, fences
- `plaster`: plaster and whitewash, figure, candles, mushroom stems
- `stone`: stone walls, chimneys, steps, slabs, pots
- `water`: water in barrels, troughs and the cauldron (alpha blend)
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `door`.

## Leaves

No trees; ferns are blade cards in `grass`.

## Notes

- The turf mat is in `ground`, its grass in `grass` (double-sided), the bark lip in `bark`.

## Ideas to improve it

- A drying rack of roots and a mortar and pestle on a stump.
- Birds' nest or a crow on the ridge horns.
- It is the smallest home (25k triangles): there is budget for more garden.

## Rebuild

`python hut-herbalist/build_hut-herbalist.py` (bpy module) or `blender --background --python hut-herbalist/build_hut-herbalist.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R11, R12. Included: none.
