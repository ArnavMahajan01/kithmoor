# square-pieces

## What it is

The village square as a set of pieces: a 4 x 4 m tile of irregular round cobbles on packed earth (rows staggered so it repeats edge to edge); a market cross (three octagonal steps with worn pale edges, a socket stone, a tapering octagonal shaft, a cross head with knobs, a few flowers left on the steps); a notice board (two posts, a little shingled roof, nine pinned papers with lines of writing); a lamp post (stone base, wooden post, scrolled iron arm, lit lantern; the square uses two); a stone bench.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -2.065 to 2.0, y -2.28 to 2.011, z -0.1 to 4.113 (overall 4.07 x 4.29 x 4.21 m).
- Triangles: **10,310** as exported (budget 20,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `cobble-tile` | (0.0, 0.0, 0.0) | 7,044 |
| `market-cross` | (0.0, 0.0, 0.02) | 438 |
| `notice-board` | (-1.0, 1.55, 0.0) | 2,072 |
| `lamp-post` | (1.6, -1.6, 0.0) | 624 |
| `stone-bench` | (-1.2, -1.45, 0.0) | 132 |

| Mesh | Triangles |
|---|---|
| `square-pieces-cobble-tile-ground` | 44 |
| `square-pieces-cobble-tile-stone` | 7,000 |
| `square-pieces-market-cross-flower` | 50 |
| `square-pieces-market-cross-stone` | 388 |
| `square-pieces-notice-board-metal` | 1,368 |
| `square-pieces-notice-board-plaster` | 396 |
| `square-pieces-notice-board-wood` | 308 |
| `square-pieces-lamp-post-lamp` | 44 |
| `square-pieces-lamp-post-metal` | 492 |
| `square-pieces-lamp-post-stone` | 44 |
| `square-pieces-lamp-post-wood` | 44 |
| `square-pieces-stone-bench-stone` | 132 |

## Materials

- `flower`: flower heads, fruit, caps, small bright bits
- `ground`: soil, earth beds, turf
- `lamp`: lantern glass (emissive)
- `metal`: iron and bronze fittings, tools, bells
- `plaster`: plaster, whitewash, mushroom stems, papers
- `stone`: stone, rocks, slates for chimneys
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- The cobble tile's earth bed sits from -0.05 to 0.01 m, cobbles up to about 0.07 m.

## Ideas to improve it

- A fountain variant for the centrepiece.
- Worn, darker cobbles along the main paths.

## Rebuild

`python square-pieces/build_square-pieces.py` (runs `build_square.py` for this asset only), or `python build_square.py -- --only square-pieces`; with a Blender binary: `blender --background --python square-pieces/build_square-pieces.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4. Included: none.
