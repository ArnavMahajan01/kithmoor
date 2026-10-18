# mushrooms

## What it is

A cluster on a moss cushion: three fly agarics (red caps with white spots, white stems with a ring) and six small brown mushrooms, with fallen leaves.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.399 to 0.464, y -0.329 to 0.344, z -0.086 to 0.353 (overall 0.86 x 0.67 x 0.44 m).
- Triangles: **1,684** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `mushrooms-flower` | 720 |
| `mushrooms-foliage` | 280 |
| `mushrooms-plaster` | 684 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `plaster`: plaster, whitewash, mushroom stems, papers

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A fairy ring layout as a separate asset.

## Rebuild

`python mushrooms/build_mushrooms.py` (runs `build_plants.py` for this asset only), or `python build_plants.py -- --only mushrooms`; with a Blender binary: `blender --background --python mushrooms/build_mushrooms.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
