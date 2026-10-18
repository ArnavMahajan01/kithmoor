# crate-stack

## What it is

Three crates of different sizes and woods, stacked.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.61 to 0.94, y -0.49 to 0.459, z 0.0 to 1.407 (overall 1.55 x 0.95 x 1.41 m).
- Triangles: **3,804** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `crate-stack-metal` | 240 |
| `crate-stack-wood` | 3,564 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A tarpaulin over the stack.

## Rebuild

`python crate-stack/build_crate-stack.py` (runs `build_containers.py` for this asset only), or `python build_containers.py -- --only crate-stack`; with a Blender binary: `blender --background --python crate-stack/build_crate-stack.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
