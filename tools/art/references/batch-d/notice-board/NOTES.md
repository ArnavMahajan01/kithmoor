# notice-board

## What it is

A freestanding notice board: two posts, a framed board under a little roof, ten pinned papers with lines of writing.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -1.0 to 1.0, y -0.423 to 0.423, z -0.15 to 2.501 (overall 2.0 x 0.85 x 2.65 m).
- Triangles: **2,268** as exported (budget 4,000).

| Mesh | Triangles |
|---|---|
| `notice-board-metal` | 1,520 |
| `notice-board-plaster` | 440 |
| `notice-board-roof` | 88 |
| `notice-board-wood` | 220 |

## Materials

- `metal`: iron and bronze fittings, tools, bells
- `plaster`: plaster, whitewash, mushroom stems, papers
- `roof`: roof tiles, slates, shingles
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Ideas to improve it

- A torn, flapping paper.

## Rebuild

`python notice-board/build_notice-board.py` (runs `build_lights_signs.py` for this asset only), or `python build_lights_signs.py -- --only notice-board`; with a Blender binary: `blender --background --python notice-board/build_notice-board.py`. Add `-- --no-render` to skip the previews.

## Credits

References: none (general knowledge). Included: none.
