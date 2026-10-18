# well

## What it is

The village well: a round well-head 1.9 m across of four courses of shaped stones with a wide coping, moss at the foot, dark water down the shaft; two oak posts with braces on stone pads carrying a small clay-tiled gable roof; a winch drum wound with rope, an iron crank, a coopered bucket on the rope over the water; a stone trough with water beside it, a second bucket, two rings of worn cobbles, grass round about.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -3.326 to 2.951, y -3.494 to 3.278, z -0.25 to 3.368 (overall 6.28 x 6.77 x 3.62 m).
- Triangles: **10,165** as exported (budget 20,000).

| Mesh | Triangles |
|---|---|
| `well-cloth` | 968 |
| `well-foliage` | 160 |
| `well-grass` | 1,119 |
| `well-metal` | 154 |
| `well-roof` | 1,516 |
| `well-stone` | 4,740 |
| `well-water` | 104 |
| `well-wood` | 1,404 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `foliage`: small leaves, lily pads, moss cushions
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `metal`: iron and bronze fittings, tools, bells
- `roof`: roof tiles, slates, shingles
- `stone`: stone, rocks, slates for chimneys
- `water`: water surfaces (alpha blend)
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- Markers: `stand-1`, `stand-2` on the south side (no door).

## Ideas to improve it

- A dipper on the coping; wet stains below the trough.

## Rebuild

`python well/build_well.py` (runs `build_well.py` for this asset only), or `python build_well.py -- --only well`; with a Blender binary: `blender --background --python well/build_well.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R3. Included: none.
