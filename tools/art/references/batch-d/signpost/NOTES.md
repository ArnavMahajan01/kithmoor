# signpost

## What it is

A leaning signpost 2.6 m: three painted arrow boards (teal, poppy, brown) pointing different ways with pale lettering strokes on both faces, a cap and finial, stones and grass at the foot.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.836 to 0.863, y -0.886 to 0.558, z -0.203 to 2.662 (overall 1.7 x 1.44 x 2.87 m).
- Triangles: **1,124** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `signpost-grass` | 96 |
| `signpost-paint` | 840 |
| `signpost-stone` | 80 |
| `signpost-wood` | 108 |

## Materials

- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `paint`: painted wood
- `stone`: stone, rocks, slates for chimneys
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- Real place names when the map is fixed.

## Rebuild

`python signpost/build_signpost.py` (runs `build_lights_signs.py` for this asset only), or `python build_lights_signs.py -- --only signpost`; with a Blender binary: `blender --background --python signpost/build_signpost.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
