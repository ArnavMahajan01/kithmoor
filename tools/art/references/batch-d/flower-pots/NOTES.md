# flower-pots

## What it is

A group of five terracotta pots (red and yellow flowers, lavender, sage, chamomile) and a tin watering can.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.59 to 1.145, y -0.514 to 0.301, z 0.0 to 0.649 (overall 1.74 x 0.81 x 0.65 m).
- Triangles: **1,392** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `flower-pots-flower` | 520 |
| `flower-pots-foliage` | 472 |
| `flower-pots-metal` | 120 |
| `flower-pots-stone` | 280 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `metal`: iron and bronze fittings, tools, bells
- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A broken pot.

## Rebuild

`python flower-pots/build_flower-pots.py` (runs `build_yard.py` for this asset only), or `python build_yard.py -- --only flower-pots`; with a Blender binary: `blender --background --python flower-pots/build_flower-pots.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
