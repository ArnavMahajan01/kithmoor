# woodpile

## What it is

Logs stacked five high between stakes with pale cut ends, a chopping block with an axe stuck in it, wood chips.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.09 to 2.064, y -0.818 to 0.3, z -0.1 to 1.3 (overall 3.15 x 1.12 x 1.4 m).
- Triangles: **1,352** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `woodpile-bark` | 916 |
| `woodpile-metal` | 44 |
| `woodpile-wood` | 392 |

## Materials

- `bark`: bark, logs, stumps
- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A covered woodshed variant.

## Rebuild

`python woodpile/build_woodpile.py` (runs `build_yard.py` for this asset only), or `python build_yard.py -- --only woodpile`; with a Blender binary: `blender --background --python woodpile/build_woodpile.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
