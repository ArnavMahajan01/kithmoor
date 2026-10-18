# Kithmoor art: batch B (landmarks) report

Date: 2026-10-18. Made by script in Blender 5.2.2 (the `bpy` module from PyPI); previews in Cycles.

## What was made

All six landmarks of batch B. Each asset folder has `build_<asset>.py` (it runs the script at the batch root for
that asset), the `.blend`, `.glb`, two previews, `stats.json` and `NOTES.md`.

| Asset | Script | Pieces | Triangles | Budget |
|---|---|---|---|---|
| tavern | `build_tavern.py` | — | 115,380 | 120,000 |
| chapel | `build_chapel.py` | — | 84,293 | 120,000 |
| well | `build_well.py` | — | 10,165 | 20,000 |
| square-pieces | `build_square.py` | cobble-tile, market-cross, notice-board, lamp-post, stone-bench | 10,310 | 20,000 |
| farm-pieces | `build_farm.py` | barn, hay-stack, field-wheat, field-cabbage, scarecrow, chicken-coop | 83,028 | 90,000 |
| river-pieces | `build_river.py` | footbridge, jetty, stepping-stones, bank-edge | 17,264 | 20,000 |

- **tavern**: stone ground floor with big lit windows, jettied half-timbered upper floor, big clay roof with three
  dormers and two smoke-blackened chimneys, a tiled porch with benches, barrels and lanterns, a painted mug sign on
  a wrought-iron bracket (facing south so the game camera reads it), two outdoor tables with benches and mugs.
  Markers: `door`, `stand-1` … `stand-4`.
- **chapel**: shaped-stone walls, stepped buttresses, pointed lancets with diamond lead cames (triple lancet at the
  altar end), an iron-banded pointed double door up worn steps, slate roof with stone gable coping, a bellcote with a
  bronze bell, a graveyard corner with four headstones, a cross and a dry-stone wall. Markers: `door`,
  `stand-1` … `stand-3`.
- **well**: coursed round well-head, posts and braces, tiled roof, rope-wound winch with a crank, a bucket over the
  water, a trough, worn cobbles, moss. Markers: `stand-1`, `stand-2`.
- **square-pieces**, **farm-pieces**, **river-pieces** are **sets of pieces**: under the root empty, each piece is an
  empty named after it holding its own meshes (`<asset>-<piece>-<material>`), built around its own origin, so the
  game can place them separately. In the file they are laid out as a small square, farmyard and river crossing for
  the previews.

## Not started

Nothing in batch B. (Interiors of the tavern and chapel are a later phase, as the brief says.)

## How it is built

`kit.py` is batch C's kit plus: `pointed_arch()` and `arch_opening()` (voussoirs, spandrel infill and leaded glass
for a pointed opening left in a `stone_wall()`), `buttress()`, `bell()`, `table()`, `dormer()` (a gabled dormer built
in its own frame and merged into the main roof), `hen()`, `octagon_step()`, and preview-only water
(`Asset.preview_water`) for assets that stand in a river.

## How to rebuild

```
pip install bpy==5.2.2
python build_all.py                 # all six with previews (about 6 minutes on 4 CPU cores)
python build_all.py chapel --no-render
python tavern/build_tavern.py
python check_all.py
```

## Checks done

`check_all.py` loads every `.glb` back into a fresh Blender scene and checks names, budgets, triangle windings,
depth below the ground and previews. **All six pass.** Fixed on the way: the tavern was over budget (127k) until its
second chimney became stone and its tiles a little chunkier; a haystack roll was thinner than its own thickness and
turned inside out; the chapel's footing went 1 cm too deep and the well's shaft 0.6 m (now 0.25 m, hidden under the
water).

Every asset was rendered and looked at: the chapel's gable stones stuck out past the roof until a stone coping was
added; the headstones faced away from the camera; the wheat field read as bare soil until it got a golden canopy per
row; the cobble tile's earth bed sat under the ground; the river pieces were hidden by the preview ground until the
previews got water.

## Known problems and things to know

- **Research could not open pages** (only the search service resolved). See CREDITS.md.
- **river-pieces go down to z = -1.6** on purpose: abutments, jetty posts and stepping stones stand in the river bed.
  They were made for a bank at z = 0 and a water surface at z = -0.5; the water itself is not in the asset.
- **farm-pieces' budget** is taken as the barn's (a house, 70k) plus 20k for the small pieces: 90k in all (83k used).
- The tavern's porch, jetty and dormers hide some roof tiles and walls inside them (no interiors).
- Grass tufts round each asset are in its `-grass` meshes; drop them if the map places its own.
- The `.glb` files embed their own copies of the generated textures.

## Time spent

About 1 hour 10 minutes of the session (research 5 minutes, building with render-and-fix passes about 50 minutes,
clean rebuild, checks and write-up about 15 minutes).
