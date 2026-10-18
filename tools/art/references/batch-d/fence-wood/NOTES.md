# fence-wood

## What it is

A rough split-rail fence as pieces: `straight` (2 m, two crooked posts and two rails), `corner` (an L with 1 m arms), `gate` (two taller posts with iron hinge straps) and `gate-leaf` (a braced five-bar leaf whose origin is on the hinge, so the game can swing it), and `broken` (a leaning post, a top rail dropped to the ground, a snapped bottom rail with splinters, grass).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -4.39 to 5.252, y -0.242 to 1.085, z -0.258 to 1.404 (overall 9.64 x 1.33 x 1.66 m).
- Triangles: **1,640** as exported (budget 4,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `straight` | (-3.3, 0.0, 0.0) | 216 |
| `corner` | (-1.0, 0.0, 0.0) | 368 |
| `gate` | (1.6, 0.0, 0.0) | 216 |
| `gate-leaf` | (0.83, -0.08, 0.0) | 308 |
| `broken` | (4.0, 0.0, 0.0) | 532 |

| Mesh | Triangles |
|---|---|
| `fence-wood-straight-wood` | 216 |
| `fence-wood-corner-wood` | 368 |
| `fence-wood-gate-metal` | 88 |
| `fence-wood-gate-wood` | 128 |
| `fence-wood-gate-leaf-metal` | 44 |
| `fence-wood-gate-leaf-wood` | 264 |
| `fence-wood-broken-grass` | 72 |
| `fence-wood-broken-wood` | 460 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- Straight pieces run from x = -1 to +1 with a post at each end (two posts meet where pieces join).

## Ideas to improve it

- A stile piece.

## Rebuild

`python fence-wood/build_fence-wood.py` (runs `build_fences.py` for this asset only), or `python build_fences.py -- --only fence-wood`; with a Blender binary: `blender --background --python fence-wood/build_fence-wood.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
