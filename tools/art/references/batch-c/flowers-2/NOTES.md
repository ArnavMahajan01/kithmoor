# flowers-2

## What it is

Cornflowers: twelve stems with ragged 8-pointed blue heads layered over a lighter inner star, dark centres.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.353 to 0.394, y -0.32 to 0.375, z -0.01 to 0.51 (overall 0.75 x 0.69 x 0.52 m).
- Triangles: **486** as exported (budget 600).

| Mesh | Triangles |
|---|---|
| `flowers-2-flower` | 336 |
| `flowers-2-grass` | 150 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A few in bud.

## Rebuild

`python flowers-2/build_flowers-2.py` (runs `build_flowers.py` for this asset only), or `python build_flowers.py -- --only flowers-2`; with a Blender binary: `blender --background --python flowers-2/build_flowers-2.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (palette and STYLE.md only). Included: none.
