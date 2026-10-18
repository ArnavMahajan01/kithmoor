# flowers-5

## What it is

Lavender: a grey-green mound with 26 stems carrying purple spikes (two crossed diamonds each).

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.367 to 0.329, y -0.319 to 0.367, z -0.047 to 0.548 (overall 0.7 x 0.69 x 0.6 m).
- Triangles: **456** as exported (budget 600).

| Mesh | Triangles |
|---|---|
| `flowers-5-flower` | 208 |
| `flowers-5-foliage` | 40 |
| `flowers-5-grass` | 208 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A bee or two.

## Rebuild

`python flowers-5/build_flowers-5.py` (runs `build_flowers.py` for this asset only), or `python build_flowers.py -- --only flowers-5`; with a Blender binary: `blender --background --python flowers-5/build_flowers-5.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (palette and STYLE.md only). Included: none.
