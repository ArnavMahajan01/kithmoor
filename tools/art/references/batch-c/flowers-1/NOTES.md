# flowers-1

## What it is

A patch of about ten poppies: thin stems, 4-petal cup heads about 1.5 times real size in palette poppy red with dark centres, leaves at the base.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.45 to 0.422, y -0.319 to 0.39, z -0.01 to 0.585 (overall 0.87 x 0.71 x 0.59 m).
- Triangles: **304** as exported (budget 600).

| Mesh | Triangles |
|---|---|
| `flowers-1-flower` | 170 |
| `flowers-1-grass` | 134 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Seed pods and buds.

## Rebuild

`python flowers-1/build_flowers-1.py` (runs `build_flowers.py` for this asset only), or `python build_flowers.py -- --only flowers-1`; with a Blender binary: `blender --background --python flowers-1/build_flowers-1.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (palette and STYLE.md only). Included: none.
