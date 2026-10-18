# lantern-hanging

## What it is

A wall lantern: an iron wall plate 2.2 m up (the origin is on the wall at ground level below it), a braced scrolled bracket reaching 0.55 m out (toward -Y) and a lit lantern on a short chain.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.11 to 0.11, y -0.62 to 0.02, z 1.66 to 2.36 (overall 0.22 x 0.64 x 0.7 m).
- Triangles: **712** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `lantern-hanging-lamp` | 44 |
| `lantern-hanging-metal` | 668 |

## Materials

- `lamp`: lantern glass (emissive)
- `metal`: iron and bronze fittings, tools, bells

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A rusty variant.

## Rebuild

`python lantern-hanging/build_lantern-hanging.py` (runs `build_lights_signs.py` for this asset only), or `python build_lights_signs.py -- --only lantern-hanging`; with a Blender binary: `blender --background --python lantern-hanging/build_lantern-hanging.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
