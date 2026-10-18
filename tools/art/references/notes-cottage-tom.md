# cottage-tom

**Who:** Tom, the fisherman (lives near the river)

## What it is

A timber cottage, 6.0 × 4.2 m, one storey with an attic, on a low mossy stone footing. Horizontal weatherboards painted a faded blue that peels to grey wood in patches and greens near the ground, cream corner boards and window frames. A sagging, weathered grey wooden-shingle roof (38°) with moss on the north, a few lifted and missing shingles, and a leaning stone chimney. A small shingled hood on brackets over a muted red door, a lit lantern, wooden steps, a flower box. West of the house: fishing nets hanging to dry on three poles, with cork floats and lead weights, and a coil of rope. East: a fish-drying rack (two A-frames, a ridge pole, two rails) with fish hanging in tied pairs, and a woodpile. Oars and a fishing rod with its line lean against the front wall. A clinker rowing boat (3.2 m, blue with a cream top strake and a brown bottom strake) lies upside down on two logs in front. Three willow creels, a water barrel, a bucket. Reeds and tall grass along the north (river) side.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -6.208 to 6.381, y -6.544 to 6.324, z -0.252 to 5.321 (overall 12.59 × 12.87 × 5.57 m, including the yard, props and grass around it).
- Triangles: **50,947** as exported.

| Mesh                  | Triangles |
| --------------------- | --------- |
| `cottage-tom-bark`    | 56        |
| `cottage-tom-cloth`   | 2,016     |
| `cottage-tom-flower`  | 400       |
| `cottage-tom-foliage` | 1,760     |
| `cottage-tom-glass`   | 176       |
| `cottage-tom-glow`    | 88        |
| `cottage-tom-grass`   | 3,684     |
| `cottage-tom-lamp`    | 44        |
| `cottage-tom-metal`   | 892       |
| `cottage-tom-paint`   | 5,611     |
| `cottage-tom-roof`    | 23,116    |
| `cottage-tom-stone`   | 4,648     |
| `cottage-tom-water`   | 52        |
| `cottage-tom-wood`    | 8,404     |

## Materials

- `bark`: tree bark, logs, birch-bark lip, stumps
- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `lamp`: lantern glass and candle flames (emissive)
- `metal`: iron fittings, tools, pots
- `paint`: painted wood: shutters, doors, painted boards, fences
- `roof`: roof tiles, slates or shingles, ridge tiles, chimney pots
- `stone`: stone walls, chimneys, steps, slabs, pots
- `water`: water in barrels, troughs and the cauldron (alpha blend)
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `door`.

## Leaves

No trees; reeds are blade cards in the `grass` material (double-sided).

## Notes

- Fish, the cat-sized creel ribs and the boat use the shared materials `foliage`, `wood`, `paint` (no
  new materials).
- The nets are thin double-sided ribbons in `cloth`.

## Ideas to improve it

- A short jetty or mooring post would tie it to the river when placed.
- More nets: a heap of net in the boat's lee; a gutted-fish bench.
- The boat's clinker steps are subtle from above; a painted name or eye on the bow would add character.

## Rebuild

`python cottage-tom/build_cottage-tom.py` (bpy module) or `blender --background --python cottage-tom/build_cottage-tom.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R7, R16, R17, R18. Included: none.
