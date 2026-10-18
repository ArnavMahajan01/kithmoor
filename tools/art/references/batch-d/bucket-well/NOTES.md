# bucket-well

## What it is

The well bucket: coopered with two iron bands and water inside, an iron bail handle, a rope tied on and coiled beside it.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.19 to 0.724, y -0.181 to 0.267, z 0.0 to 0.626 (overall 0.91 x 0.45 x 0.63 m).
- Triangles: **1,326** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `bucket-well-cloth` | 454 |
| `bucket-well-metal` | 300 |
| `bucket-well-water` | 44 |
| `bucket-well-wood` | 528 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `metal`: iron and bronze fittings, tools, bells
- `water`: water surfaces (alpha blend)
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- An empty, dry variant.

## Rebuild

`python bucket-well/build_bucket-well.py` (runs `build_wells.py` for this asset only), or `python build_wells.py -- --only bucket-well`; with a Blender binary: `blender --background --python bucket-well/build_bucket-well.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
