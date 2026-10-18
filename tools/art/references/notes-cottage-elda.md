# cottage-elda

**Who:** Elda, the tavern owner (her own small home, next to the tavern)

## What it is

A half-timbered house, 6.4 × 4.8 m at the ground, two storeys plus attic. A low stone plinth; a ground floor of warm cream plaster in a braced dark timber frame; an upper floor jettied out 0.48 m over both the south and east sides on cantilevered joists, with a diagonal dragon beam and a curved bracket at the corner, framed with St Andrew's crosses and a "man" figure on the front. A steep (52°) clay-tile roof with a little sag and north-side moss, plastered and timbered gables with attic windows, a tiled front dormer, a leaning brick chimney. Flower boxes overflowing with flowers and trailing leaves under every window, teal shutters. An oak plank door with a cat flap, two steps, a lantern, a hanging basket, a climbing red rose; a bench with a back and a teal cushion under the left window with a ginger cat on it; pots of red flowers by the steps; ale barrels and a crate along the east side; a stepping-stone path.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -6.012 to 6.545, y -6.653 to 5.677, z -0.3 to 10.269 (overall 12.56 × 12.33 × 10.57 m, including the yard, props and grass around it).
- Triangles: **69,877** as exported.

| Mesh                   | Triangles |
| ---------------------- | --------- |
| `cottage-elda-cloth`   | 320       |
| `cottage-elda-flower`  | 6,680     |
| `cottage-elda-foliage` | 6,740     |
| `cottage-elda-glass`   | 396       |
| `cottage-elda-glow`    | 308       |
| `cottage-elda-grass`   | 1,683     |
| `cottage-elda-lamp`    | 44        |
| `cottage-elda-metal`   | 1,918     |
| `cottage-elda-paint`   | 5,556     |
| `cottage-elda-plaster` | 508       |
| `cottage-elda-roof`    | 17,024    |
| `cottage-elda-stone`   | 12,852    |
| `cottage-elda-thatch`  | 20        |
| `cottage-elda-wood`    | 15,828    |

## Materials

- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `glow`: lit windows, coals and hot iron (emissive)
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `lamp`: lantern glass and candle flames (emissive)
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

Solid clumps (rose, flower boxes); no alpha cards.

## Notes

- The cat, the cushion and the hanging basket use `cloth`/`thatch` materials.
- The dormer is built in its own frame and merged (kit `Asset.sub()`/`merge()`); main roof tiles under it are
  hidden inside it.

## Ideas to improve it

- It sits right at the 70,000 triangle budget: the flower boxes and the clay tiles are most of it.
  Merging flower heads into fewer bigger clusters would free budget for more wear.
- A tavern sign pointing next door, or a keg on the step, to tie it to the tavern (batch B).

## Rebuild

`python cottage-elda/build_cottage-elda.py` (bpy module) or `blender --background --python cottage-elda/build_cottage-elda.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R8, R9, R10. Included: none.
