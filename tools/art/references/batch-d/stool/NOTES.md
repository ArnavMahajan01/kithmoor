# stool

## What it is

A three-legged stool with a round seat and stretchers.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.19 to 0.235, y -0.236 to 0.19, z -0.007 to 0.48 (overall 0.43 x 0.43 x 0.49 m).
- Triangles: **140** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `stool-wood` | 140 |

## Materials

- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A milking-stool variant.

## Rebuild

`python stool/build_stool.py` (runs `build_furniture.py` for this asset only), or `python build_furniture.py -- --only stool`; with a Blender binary: `blender --background --python stool/build_stool.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
