# river-pieces

## What it is

River crossings and edges as a set of pieces: an arched wooden footbridge (7 m span, 0.75 m rise: curved stringers, plank deck, posts with knobs, a curved top rail, mid rails and braces, trestle braces under the arch, coursed stone abutments with wing walls); a fishing jetty on posts (5 x 1.8 m: cross-braced posts, plank deck, a mooring post with rope, a ladder down, a lantern post); six flat-topped mossy stepping stones; a 2 m stone bank-edge piece battered back into the bank with grass on top.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -9.452 to 8.163, y -2.5 to 2.731, z -1.601 to 1.935 (overall 17.62 x 5.23 x 3.54 m).
- Triangles: **17,264** as exported (budget 20,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `footbridge` | (0.0, 0.0, 0.0) | 10,928 |
| `jetty` | (7.0, -2.5, 0.0) | 3,006 |
| `stepping-stones` | (-7.0, 1.0, 0.0) | 2,184 |
| `bank-edge` | (-7.0, -2.2, 0.0) | 1,146 |

| Mesh | Triangles |
|---|---|
| `river-pieces-footbridge-stone` | 5,852 |
| `river-pieces-footbridge-wood` | 5,076 |
| `river-pieces-jetty-bark` | 252 |
| `river-pieces-jetty-cloth` | 446 |
| `river-pieces-jetty-lamp` | 44 |
| `river-pieces-jetty-metal` | 328 |
| `river-pieces-jetty-wood` | 1,936 |
| `river-pieces-stepping-stones-stone` | 2,184 |
| `river-pieces-bank-edge-grass` | 222 |
| `river-pieces-bank-edge-ground` | 44 |
| `river-pieces-bank-edge-stone` | 880 |

## Materials

- `bark`: bark, logs, stumps
- `cloth`: cloth, rope, sacks, animals
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `ground`: soil, earth beds, turf
- `lamp`: lantern glass (emissive)
- `metal`: iron and bronze fittings, tools, bells
- `stone`: stone, rocks, slates for chimneys
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- Heights: bank top at z = 0, made for a water surface at z = -0.5. The previews add a preview-only water
  plane; the water is not part of the asset.
- The jetty runs from its origin (on the bank) out toward +Y.

## Ideas to improve it

- A moored rowing boat (batch A's Tom has a boat-building function in the kit).

## Rebuild

`python river-pieces/build_river-pieces.py` (runs `build_river.py` for this asset only), or `python build_river.py -- --only river-pieces`; with a Blender binary: `blender --background --python river-pieces/build_river-pieces.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4. Included: none.
