# lamp-post

## What it is

A wooden lamp post 3.2 m on a mossy stone base, iron collars and finial, a scrolled iron arm with a lit lantern hanging toward -Y.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.256 to 0.251, y -0.725 to 0.259, z -0.049 to 3.201 (overall 0.51 x 0.98 x 3.25 m).
- Triangles: **688** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `lamp-post-lamp` | 44 |
| `lamp-post-metal` | 556 |
| `lamp-post-stone` | 44 |
| `lamp-post-wood` | 44 |

## Materials

- `lamp`: lantern glass (emissive)
- `metal`: iron and bronze fittings, tools, bells
- `stone`: stone, rocks, slates for chimneys
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- An unlit variant for day.

## Rebuild

`python lamp-post/build_lamp-post.py` (runs `build_lights_signs.py` for this asset only), or `python build_lights_signs.py -- --only lamp-post`; with a Blender binary: `blender --background --python lamp-post/build_lamp-post.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
