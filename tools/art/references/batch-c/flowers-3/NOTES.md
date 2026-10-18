# flowers-3

## What it is

Daisies: fourteen low white stars with yellow centres over a leaf rosette.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.373 to 0.358, y -0.399 to 0.307, z -0.01 to 0.329 (overall 0.73 x 0.71 x 0.34 m).
- Triangles: **446** as exported (budget 600).

| Mesh | Triangles |
|---|---|
| `flowers-3-flower` | 280 |
| `flowers-3-grass` | 166 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Some closed heads.

## Rebuild

`python flowers-3/build_flowers-3.py` (runs `build_flowers.py` for this asset only), or `python build_flowers.py -- --only flowers-3`; with a Blender binary: `blender --background --python flowers-3/build_flowers-3.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (palette and STYLE.md only). Included: none.
