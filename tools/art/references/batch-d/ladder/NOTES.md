# ladder

## What it is

A 3 m wooden ladder leaning at about 75 degrees: its feet at the origin, its top 0.8 m toward +Y where a wall would be; ten rungs, one darker replacement.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -0.255 to 0.255, y -0.021 to 0.798, z -0.004 to 2.902 (overall 0.51 x 0.82 x 2.91 m).
- Triangles: **248** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `ladder-wood` | 248 |

## Materials

- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A shorter step-ladder.

## Rebuild

`python ladder/build_ladder.py` (runs `build_yard.py` for this asset only), or `python build_yard.py -- --only ladder`; with a Blender binary: `blender --background --python ladder/build_ladder.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
