# fence-picket

## What it is

A white-washed picket fence as pieces: `straight` (2 m, pointed pickets on two rails between capped posts, greyer near the ground), `gate` (two capped posts) and `gate-leaf` (pickets with a gently arched top, a brace, iron hinges; its origin is on the hinge so it can swing).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.37 to 1.88, y -0.05 to 0.14, z -0.075 to 1.125 (overall 4.25 x 0.19 x 1.2 m).
- Triangles: **964** as exported (budget 4,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `straight` | (-1.3, 0.0, 0.0) | 456 |
| `gate` | (1.2, 0.0, 0.0) | 176 |
| `gate-leaf` | (0.66, -0.02, 0.0) | 332 |

| Mesh | Triangles |
|---|---|
| `fence-picket-straight-paint` | 456 |
| `fence-picket-gate-paint` | 176 |
| `fence-picket-gate-leaf-metal` | 88 |
| `fence-picket-gate-leaf-paint` | 244 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `paint`: painted wood

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Paint flaking on a few pickets.

## Rebuild

`python fence-picket/build_fence-picket.py` (runs `build_fences.py` for this asset only), or `python build_fences.py -- --only fence-picket`; with a Blender binary: `blender --background --python fence-picket/build_fence-picket.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (the picket shape follows batch A's cottage-mara fence). Included: none.
