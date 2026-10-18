# bench

## What it is

A rough bench: two split planks on four splayed round legs with pegs, seat 0.45 m.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.832 to 0.809, y -0.237 to 0.237, z -0.015 to 0.48 (overall 1.64 x 0.47 x 0.49 m).
- Triangles: **208** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `bench-wood` | 208 |

## Materials

- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A bench with a back (the kit's `bench(back=True)` used in batch A).

## Rebuild

`python bench/build_bench.py` (runs `build_furniture.py` for this asset only), or `python build_furniture.py -- --only bench`; with a Blender binary: `blender --background --python bench/build_bench.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
