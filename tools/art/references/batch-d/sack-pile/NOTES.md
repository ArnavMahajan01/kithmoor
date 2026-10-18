# sack-pile

## What it is

Four sacks lying in a heap, a fifth standing, a little spilled grain.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.664 to 0.927, y -0.577 to 0.863, z -0.012 to 0.628 (overall 1.59 x 1.44 x 0.64 m).
- Triangles: **848** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `sack-pile-cloth` | 608 |
| `sack-pile-thatch` | 240 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `thatch`: straw, hay, reed plumes

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A torn sack spilling more grain.

## Rebuild

`python sack-pile/build_sack-pile.py` (runs `build_containers.py` for this asset only), or `python build_containers.py -- --only sack-pile`; with a Blender binary: `blender --background --python sack-pile/build_sack-pile.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
