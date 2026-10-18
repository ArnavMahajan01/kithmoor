# washing-line

## What it is

Two T-posts 4 m apart, a sagging line with five pieces of adult washing on pegs (shirt, blue smock, brown cloth, sheet, teal apron), a basket of washing.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.05 to 2.05, y -1.14 to 0.3, z -0.201 to 2.001 (overall 4.1 x 1.44 x 2.2 m).
- Triangles: **862** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `washing-line-cloth` | 250 |
| `washing-line-thatch` | 44 |
| `washing-line-wood` | 568 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `thatch`: straw, hay, reed plumes
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Wind movement in the game.

## Rebuild

`python washing-line/build_washing-line.py` (runs `build_yard.py` for this asset only), or `python build_yard.py -- --only washing-line`; with a Blender binary: `blender --background --python washing-line/build_washing-line.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
