# farm-pieces

## What it is

The farm as a set of pieces: a barn (12 x 7 m, timber framed on a stone footing, weathered vertical boards with corner posts, huge double doors with braces and iron straps, the west leaf open onto heaped hay, a loft door with a hoist beam, rope and spilling hay on the east gable, a sagging mossy shingle roof, a rooster weathervane); a beehive haystack of straw rolls with a pole through the top; a 6 x 4 m wheat field tile (ridged soil, rows of ripe wheat as a soft golden canopy with stalks and ears poking out, leaning south); a 6 x 4 m cabbage field tile; a scarecrow (post and crossbar, patched blue shirt, straw hands, sack head, straw hat, a crow on its arm); a chicken coop on legs with a ramp, a fenced run and two hens.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -7.012 to 11.596, y -9.751 to 7.104, z -0.282 to 9.13 (overall 18.61 x 16.85 x 9.41 m).
- Triangles: **83,028** as exported (budget 90,000).

### Pieces

Each piece is an empty of that name under the root, holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin; the location is only where it sits in this file.

| Piece | Location in the file | Triangles |
|---|---|---|
| `barn` | (0.0, 3.0, 0.0) | 58,780 |
| `hay-stack` | (9.5, 4.0, 0.0) | 2,040 |
| `field-wheat` | (-4.0, -6.5, 0.0) | 6,956 |
| `field-cabbage` | (3.0, -6.5, 0.0) | 9,592 |
| `scarecrow` | (-4.0, -9.4, 0.0) | 656 |
| `chicken-coop` | (9.2, -1.8, 0.0) | 5,004 |

| Mesh | Triangles |
|---|---|
| `farm-pieces-barn-cloth` | 20 |
| `farm-pieces-barn-glass` | 44 |
| `farm-pieces-barn-metal` | 244 |
| `farm-pieces-barn-roof` | 46,500 |
| `farm-pieces-barn-stone` | 2,840 |
| `farm-pieces-barn-thatch` | 920 |
| `farm-pieces-barn-wood` | 8,212 |
| `farm-pieces-hay-stack-thatch` | 2,020 |
| `farm-pieces-hay-stack-wood` | 20 |
| `farm-pieces-field-wheat-grass` | 4,800 |
| `farm-pieces-field-wheat-ground` | 396 |
| `farm-pieces-field-wheat-thatch` | 1,760 |
| `farm-pieces-field-cabbage-foliage` | 9,240 |
| `farm-pieces-field-cabbage-ground` | 352 |
| `farm-pieces-scarecrow-cloth` | 340 |
| `farm-pieces-scarecrow-flower` | 20 |
| `farm-pieces-scarecrow-metal` | 40 |
| `farm-pieces-scarecrow-thatch` | 168 |
| `farm-pieces-scarecrow-wood` | 88 |
| `farm-pieces-chicken-coop-cloth` | 240 |
| `farm-pieces-chicken-coop-flower` | 104 |
| `farm-pieces-chicken-coop-glass` | 44 |
| `farm-pieces-chicken-coop-ground` | 44 |
| `farm-pieces-chicken-coop-roof` | 1,560 |
| `farm-pieces-chicken-coop-wood` | 3,012 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `glass`: window glass, jars
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `ground`: soil, earth beds, turf
- `metal`: iron and bronze fittings, tools, bells
- `roof`: roof tiles, slates, shingles
- `stone`: stone, rocks, slates for chimneys
- `thatch`: straw, hay, reed plumes
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- The budget given is the sum of the pieces' budgets: barn 70k (as a house) plus 20k for the rest.

## Ideas to improve it

- A hay cart (batch D's `cart`) by the barn doors.
- A pigsty piece.

## Rebuild

`python farm-pieces/build_farm-pieces.py` (runs `build_farm.py` for this asset only), or `python build_farm.py -- --only farm-pieces`; with a Blender binary: `blender --background --python farm-pieces/build_farm-pieces.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R4, R8. Included: none.
