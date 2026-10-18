# flowers-4

## What it is

Buttercups: fifteen small 5-petal yellow cups.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.381 to 0.341, y -0.424 to 0.31, z -0.01 to 0.412 (overall 0.72 x 0.73 x 0.42 m).
- Triangles: **474** as exported (budget 600).

| Mesh | Triangles |
|---|---|
| `flowers-4-flower` | 300 |
| `flowers-4-grass` | 174 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Taller stems mixed in.

## Rebuild

`python flowers-4/build_flowers-4.py` (runs `build_flowers.py` for this asset only), or `python build_flowers.py -- --only flowers-4`; with a Blender binary: `blender --background --python flowers-4/build_flowers-4.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (palette and STYLE.md only). Included: none.
