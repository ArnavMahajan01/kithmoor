# rock-1

## What it is

A small stone (about 0.5 m): a squashed sphere sliced by ten random planes into big flat facets with softly rounded edges between them (auto-smoothed normals); faintly mossy on top.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.191 to 0.306, y -0.318 to 0.224, z -0.058 to 0.331 (overall 0.5 x 0.54 x 0.39 m).
- Triangles: **320** as exported (budget 3,000).

| Mesh | Triangles |
|---|---|
| `rock-1-stone` | 320 |

## Materials

- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A cluster of three pebbles as a variant.

## Rebuild

`python rock-1/build_rock-1.py` (runs `build_rocks.py` for this asset only), or `python build_rocks.py -- --only rock-1`; with a Blender binary: `blender --background --python rock-1/build_rock-1.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4, R5. Included: none.
