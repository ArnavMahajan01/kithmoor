# hay-bale

## What it is

Hay bales as pieces: `square` (a bale tied with two twines, loose straw on top) and `round` (a rolled bale with the spiral on both faces).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.581 to 1.564, y -0.689 to 0.689, z -0.013 to 1.4 (overall 3.14 x 1.38 x 1.41 m).
- Triangles: **1,108** as exported (budget 4,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `square` | (-1.0, 0.0, 0.0) | 332 |
| `round` | (1.0, 0.0, 0.0) | 776 |

| Mesh | Triangles |
|---|---|
| `hay-bale-square-cloth` | 88 |
| `hay-bale-square-thatch` | 244 |
| `hay-bale-round-thatch` | 776 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `thatch`: straw, hay, reed plumes

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A stack of three.

## Rebuild

`python hay-bale/build_hay-bale.py` (runs `build_yard.py` for this asset only), or `python build_yard.py -- --only hay-bale`; with a Blender binary: `blender --background --python hay-bale/build_hay-bale.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
