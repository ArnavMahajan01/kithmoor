# 220l — Paths, Water and Bridges

- **Spec:** [220l-paths-water-bridges.md](../feature-specs/15b-map-editor/220l-paths-water-bridges.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **Paths and water in the game (`src/game/map/terrain-features.ts`):**
  - `effectiveGround` makes the ground as it is drawn: a **copy** of the painted ground with every river and pond carved in (banks sloping down to a channel at the water's depth, mud on the banks, sand on the bed) and every path pressed in 4 cm (painted dirt; cobbled and stone paths mostly stone over dirt). The painted ground itself is never changed, so moving a path leaves no trench.
  - `buildWater` makes a surface per river (a ribbon at its level, reaching its banks) and per pond (its outline filled), named `water:<id>`, at alpha 0.82.
  - `waterBlocks` adds a `block:` marker per river segment and per pond, so the navmesh (221) keeps feet out of the water.
  - `buildCobbles` lays cobbles along cobbled paths and stepping stones along stone paths, as one thin-instanced mesh (`path-stones`).
  - `polylineDistance` and `insidePolygon` are the shared shape tests.
- **The layout scene** builds all of this from the layout's `paths` and `water` at load, and again when they change in the editor (`LayoutScene.setFeatures`).
- **Bridges and decks:** a catalog model marked `walkable` has its meshes named `nav:walkable-<model>-<n>`, so its deck is ground for the navmesh. Kenney's Nature Kit bridges (`kenney-bridge-wood`, `kenney-bridge-stone`, CC0) are now in the catalog as walkable models (`CATALOG_ONLY` in `build_village.py`; `village-to-layout.ts` marks `kenney-bridge-*` walkable).
- **The village v1 land became layout data:** the old land model's ground, plaza, paths and river are now the layout's own ground (220k), five paths and the `river-water` river (`village-parts.ts`). The land model is no longer placed.
- **The editor (`tools/editor/ui/feature-tools.ts`):**
  - **Path (P), River and Pond** start drawing. Each click on the ground adds a point, shown at once. Backspace removes the last point, Enter or a double-click finishes, and Esc cancels.
  - A selected path or water shows a handle on each point; dragging one moves it, as one command.
  - A click near a path or on water selects it when no item was hit.
  - Paths and water appear in the outliner. The inspector edits a path's style, width and the two locations it links, and water's width, depth and level. It also edits each point's numbers and adds or removes points.

## Verified

- `terrain-features.test.ts`:
  - line distance and inside or outside an outline
  - the river's bed at its depth, with sand on the bed and mud on the bank; the pond's bed
  - a path 4 cm lower with no grass left in its middle; every point's paint still adds up to 255; the painted ground left untouched
  - water blocks per segment (yaw along the segment) and per pond
  - water surfaces, and cobbles along a cobbled path but none along a dirt one
- **This test caught a painting order** that left a quarter grass in the middle of cobbled paths. It now paints dirt first, then stone.
- `layout-scene.test.ts`: a walkable model's meshes become `nav:walkable-…` and none are left as `model:`. The village's markers are where the `.glb` village had them, plus the river's water blocks, and its only nav mesh is `nav:ground`.
- In Chromium on the M4 Pro:
  - **The editor:** River and Pond drawn by clicking; a path drawn with three clicks and Enter (563 cobbles once set to cobbles); a point dragged; a pond's water and block shown; no console errors.
  - **The game:** with a bridge and a cobbled lane added to the village for the test, the bridge spans the river and the lane leads onto it. The test edits were removed afterwards and the village file restored byte for byte.
  - **A first run found a bug:** finishing a drawing copied the last existing path or water instead of the new one, because the drawing was cleared before it was read. Fixed.
- `npm run map:to-layout` with the bridges added gives the same village layout byte for byte.
- `npm run check`: 206 files, 1,966 tests; typecheck and lint clean.

## Notes

- **The navmesh (221)** must read `nav:walkable-*` meshes along with `nav:ground`, and cut out `block:water-*` boxes and the cells `steepCells` marks.
- **Water doesn't move:** 227 animates it.
- **Paths are straight between points:** they aren't smoothed into curves. Adding more points makes them bend more gently; a curve is an easy later change in `polylineDistance` and `buildCobbles`.
- **The bridges aren't in the village yet.** Placing one is now an editor job.
