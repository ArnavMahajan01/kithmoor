# wall-stone-low

## What it is

A dry-stone wall 0.9 m high as pieces: `straight` (2 m) and `corner`. Two faces of stones battered in toward the top, through-stones showing on both faces, a row of upright cope stones along the top, moss low down and on the copes, grass tufts at the foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.431 to 2.015, y -0.54 to 1.018, z -0.02 to 1.017 (overall 4.45 x 1.56 x 1.04 m).
- Triangles: **7,052** as exported (budget 8,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `straight` | (-1.4, 0.0, 0.0) | 3,400 |
| `corner` | (1.0, 0.0, 0.0) | 3,652 |

| Mesh | Triangles |
|---|---|
| `wall-stone-low-straight-grass` | 144 |
| `wall-stone-low-straight-stone` | 3,256 |
| `wall-stone-low-corner-grass` | 132 |
| `wall-stone-low-corner-stone` | 3,520 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `stone`: stone, rocks, slates for chimneys

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- Budget: two pieces of 4,000 each (3,400 and 3,652 triangles).

## Ideas to improve it

- A gap/stile piece and a collapsed piece.

## Rebuild

`python wall-stone-low/build_wall-stone-low.py` (runs `build_fences.py` for this asset only), or `python build_fences.py -- --only wall-stone-low`; with a Blender binary: `blender --background --python wall-stone-low/build_wall-stone-low.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge of dry-stone walling). Included: none.
