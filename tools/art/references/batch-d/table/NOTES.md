# table

## What it is

A trestle table, top 0.75 m: four planks on two trestles with a stretcher, a forgotten pewter mug and a knife.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.851 to 0.851, y -0.425 to 0.42, z -0.006 to 0.89 (overall 1.7 x 0.85 x 0.9 m).
- Triangles: **732** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `table-metal` | 72 |
| `table-wood` | 660 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A round tavern table.

## Rebuild

`python table/build_table.py` (runs `build_furniture.py` for this asset only), or `python build_furniture.py -- --only table`; with a Blender binary: `blender --background --python table/build_table.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
