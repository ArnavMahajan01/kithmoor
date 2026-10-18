# crate

## What it is

A 0.7 m crate of horizontal planks with corner battens, a lid of boards with two cleats and nail heads.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.426 to 0.426, y -0.426 to 0.426, z 0.0 to 0.756 (overall 0.85 x 0.85 x 0.76 m).
- Triangles: **1,268** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `crate-metal` | 80 |
| `crate-wood` | 1,188 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Stencilled marks on the side.

## Rebuild

`python crate/build_crate.py` (runs `build_containers.py` for this asset only), or `python build_containers.py -- --only crate`; with a Blender binary: `blender --background --python crate/build_crate.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
