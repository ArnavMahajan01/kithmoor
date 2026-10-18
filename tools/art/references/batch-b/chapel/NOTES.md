# chapel

## What it is

The stone chapel, 10.4 x 6.4 m, entrance gable to the south. Thick walls (0.36 m stone faces on a core) of shaped, regular stone blocks with pale dressed quoins; stepped two-stage buttresses along the sides and paired at the corners; three tall pointed lancet windows on each side and a taller triple lancet at the altar (north) end, each with a dressed arch of voussoirs, stone infill above the curve, a stone sill, glass with diamond lead cames and a stone mullion (some lit); a heavy pointed-arched double door of planks under a dressed arch, three iron bands with studs, ring handles, up two worn stone steps (paler in the middle where feet go); a small lancet high in the entrance gable. A steep slate roof with stone coping along the gables; a stone bellcote on the entrance apex with two piers, a little slate roof, a bronze bell on a beam and a cross; a plain cross on the altar gable. East of it, a graveyard corner: a low dry-stone wall, four weathered, mossy, rounded headstones with carved crosses over grassy mounds, and a stone cross on a stepped base.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -8.986 to 9.037, y -9.249 to 7.93, z -0.302 to 11.116 (overall 18.02 x 17.18 x 11.42 m).
- Triangles: **84,293** as exported (budget 120,000).

| Mesh | Triangles |
|---|---|
| `chapel-glass` | 280 |
| `chapel-glow` | 280 |
| `chapel-grass` | 3,753 |
| `chapel-ground` | 320 |
| `chapel-metal` | 5,584 |
| `chapel-roof` | 31,428 |
| `chapel-stone` | 41,176 |
| `chapel-wood` | 1,472 |

## Materials

- `glass`: window glass, jars
- `glow`: lit windows, coals (emissive)
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `ground`: soil, earth beds, turf
- `metal`: iron and bronze fittings, tools, bells
- `roof`: roof tiles, slates, shingles
- `stone`: stone, rocks, slates for chimneys
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- Modelled with the ridge along X and turned -90 degrees so the door faces south.
- Markers: `door`, `stand-1` … `stand-3` in front of the door, 1.5 m apart.
- The reliquary (batch E) is inside; there is no interior yet.

## Ideas to improve it

- A lych-gate at the graveyard wall.
- Ivy on the north wall; a yew tree.

## Rebuild

`python chapel/build_chapel.py` (runs `build_chapel.py` for this asset only), or `python build_chapel.py -- --only chapel`; with a Blender binary: `blender --background --python chapel/build_chapel.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R1, R2, R8. Included: none.
