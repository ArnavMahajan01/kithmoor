# cattails

## What it is

Bulrushes about 1.9 m: sixteen broad leaves, some arching over, and five stiff stalks with brown sausage heads and a thin spike above.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.608 to 0.668, y -0.557 to 0.772, z -0.051 to 1.843 (overall 1.28 x 1.33 x 1.89 m).
- Triangles: **454** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `cattails-grass` | 314 |
| `cattails-wood` | 140 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A few heads gone to fluff.

## Rebuild

`python cattails/build_cattails.py` (runs `build_plants.py` for this asset only), or `python build_plants.py -- --only cattails`; with a Blender binary: `blender --background --python cattails/build_cattails.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R9. Included: none.
