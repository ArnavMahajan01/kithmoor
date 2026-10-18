# sack

## What it is

A standing grain sack: a slumped, soft body (smooth normals) with a tied neck and a gathered top.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.245 to 0.247, y -0.216 to 0.224, z -0.018 to 0.648 (overall 0.49 x 0.44 x 0.67 m).
- Triangles: **208** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `sack-cloth` | 208 |

## Materials

- `cloth`: cloth, rope, sacks, animals

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A patched variant.

## Rebuild

`python sack/build_sack.py` (runs `build_containers.py` for this asset only), or `python build_containers.py -- --only sack`; with a Blender binary: `blender --background --python sack/build_sack.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
