# tavern

## What it is

The village's social hub and biggest building, 11 x 7 m, three storeys counting the roof. A coursed-stone ground floor with pale quoins and big lit windows (three-by-three panes, flower boxes, teal shutters on the smaller ones), a wide plank door and a back door; a half-timbered upper floor jettied 0.5 m over the front on joist ends and a carved bressummer, "man" framing on the front and St Andrew's crosses elsewhere, flower boxes everywhere; a big steep clay-tile roof with three gabled dormers (the third storey) and two chimneys with smoke-blackened tops; lit attic windows in both gables. A tiled porch on three oak posts with braces covers the door, with flagstones, two benches against the wall, barrels, and lanterns on the posts. A painted sign (a foaming mug on teal in a butter-yellow frame, painted on both faces, made 1.3 times life size so it reads from above) hangs on chains from a scrolled wrought-iron bracket on the jetty. Two outdoor trestle tables with benches and pewter mugs stand to the west.

## Size and budget

- Bounds (metres, Blender axes, front = -Y): x -9.687 to 10.036, y -10.924 to 8.868, z -0.3 to 12.05 (overall 19.72 x 19.79 x 12.35 m).
- Triangles: **115,380** as exported (budget 120,000).

| Mesh | Triangles |
|---|---|
| `tavern-cloth` | 120 |
| `tavern-flower` | 5,760 |
| `tavern-foliage` | 5,940 |
| `tavern-glass` | 308 |
| `tavern-glow` | 616 |
| `tavern-grass` | 2,496 |
| `tavern-lamp` | 132 |
| `tavern-metal` | 2,784 |
| `tavern-paint` | 6,220 |
| `tavern-plaster` | 612 |
| `tavern-roof` | 31,796 |
| `tavern-stone` | 36,572 |
| `tavern-wood` | 22,024 |

## Materials

- `cloth`: cloth, rope, sacks, animals
- `flower`: flower heads, fruit, caps, small bright bits
- `foliage`: small leaves, lily pads, moss cushions
- `glass`: window glass, jars
- `glow`: lit windows, coals (emissive)
- `grass`: grass blades, reeds, fern fronds, stems (double-sided, normals up)
- `lamp`: lantern glass (emissive)
- `metal`: iron and bronze fittings, tools, bells
- `paint`: painted wood
- `plaster`: plaster, whitewash, mushroom stems, papers
- `roof`: roof tiles, slates, shingles
- `stone`: stone, rocks, slates for chimneys
- `wood`: timber, planks, frames

Shared names from STYLE.md only. Per-piece vertex colours (`Col`) times our generated textures.

## Notes

- Markers: `door` (in front of the main door, under the porch) and `stand-1` … `stand-4` in front of the
  porch, 1.4 m apart.
- The sign faces south (parallel to the front) rather than sticking out sideways, so the game camera sees its face.
- The dormers are built in their own frame and merged; main-roof tiles continue under them, hidden.

## Ideas to improve it

- Smoke from the chimneys as a game effect.
- A stable yard or a cellar hatch with a barrel ramp.
- Interior later (out of scope).

## Rebuild

`python tavern/build_tavern.py` (runs `build_tavern.py` for this asset only), or `python build_tavern.py -- --only tavern`; with a Blender binary: `blender --background --python tavern/build_tavern.py`. Add `-- --no-render` to skip the previews.

## Credits

References: R5, R6, R7 (and batch A's R8-R10 on jetties and timber framing). Included: none.
