# market-stall

**Who:** Lune, the travelling peddler

## What it is

A wooden stall, a 3.0 × 1.3 m plank counter with a boarded front and a low shelf, on four posts set on stone pads, under a sloping, gently sagging cloth awning in cream and muted poppy stripes with a scalloped valance (each stripe its own piece, so the colour edges stay crisp) and tie cords. On the counter: open crates of apples, cabbages and bread, four rolls of coloured cloth, jars of honey and pickles with cloth lids, a little price board. Hanging from the front beam: four copper pots, a bundle of herbs and two lit lanterns. Under and around: grain sacks, a crate, a barrel. Beside it, Lune's two-wheeled hand cart with spoked iron-tyred wheels, shafts, an iron-banded chest and a blue cloth bundle. A dirt patch in front.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -4.028 to 4.892, y -4.379 to 4.466, z -0.042 to 2.8 (overall 8.92 × 8.85 × 2.84 m, including the yard, props and grass around it).
- Triangles: **12,008** as exported.

| Mesh                   | Triangles |
| ---------------------- | --------- |
| `market-stall-cloth`   | 900       |
| `market-stall-flower`  | 440       |
| `market-stall-foliage` | 242       |
| `market-stall-glass`   | 112       |
| `market-stall-grass`   | 1,794     |
| `market-stall-ground`  | 44        |
| `market-stall-lamp`    | 88        |
| `market-stall-metal`   | 2,140     |
| `market-stall-plaster` | 44        |
| `market-stall-stone`   | 176       |
| `market-stall-wood`    | 6,028     |

## Materials

- `cloth`: cloth, rope, nets, cushions, animals
- `flower`: flower heads, fruit, small bright bits
- `foliage`: small plants, herbs, flower-box leaves, fish
- `glass`: window glass, jars
- `grass`: grass blades, reeds, ferns (double-sided, normals up)
- `ground`: soil beds, dirt patches, turf mat
- `lamp`: lantern glass and candle flames (emissive)
- `metal`: iron fittings, tools, pots
- `plaster`: plaster and whitewash, figure, candles, mushroom stems
- `stone`: stone walls, chimneys, steps, slabs, pots
- `wood`: timbers, planks, frames, doors (stained), props

All shared names from STYLE.md; no new materials. Colours are per-piece vertex colours (`Col`) multiplied by our generated tileable textures.

## Markers

- Empties: `stand-1`, `stand-2`, `stand-3` in front of the counter, 1.2 m apart. No `door` (a stall has none).

## Leaves

No trees.

## Notes

- The awning is double-sided (`cloth`), so it reads from below too.

## Ideas to improve it

- More goods hanging from the side posts (ribbons, baskets) for a more crowded, travelling look.
- A folded second awning or a canvas cover on the cart.

## Rebuild

`python market-stall/build_market-stall.py` (bpy module) or `blender --background --python market-stall/build_market-stall.py` (from the batch folder). Add `-- --no-render` to skip the previews.

## Credits

References: R20. Included: none.
