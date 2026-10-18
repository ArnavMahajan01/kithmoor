# barrel-open

## What it is

Two open barrels as pieces: `water` (rain water inside) and `apples` (heaped with red and green apples). The staves are two-faced (inside and out) so the inside shows.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.744 to 0.744, y -0.344 to 0.344, z 0.0 to 1.002 (overall 1.49 x 0.69 x 1.0 m).
- Triangles: **3,072** as exported (budget 4,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `water` | (-0.4, 0.0, 0.0) | 1,276 |
| `apples` | (0.4, 0.0, 0.0) | 1,796 |

| Mesh | Triangles |
|---|---|
| `barrel-open-water-metal` | 512 |
| `barrel-open-water-water` | 60 |
| `barrel-open-water-wood` | 704 |
| `barrel-open-apples-flower` | 520 |
| `barrel-open-apples-metal` | 512 |
| `barrel-open-apples-wood` | 764 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `metal`: iron and bronze fittings, tools, bells
- `water`: water surfaces (alpha blend)
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A barrel of fish or of grain.

## Rebuild

`python barrel-open/build_barrel-open.py` (runs `build_containers.py` for this asset only), or `python build_containers.py -- --only barrel-open`; with a Blender binary: `blender --background --python barrel-open/build_barrel-open.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1. Included: none.
