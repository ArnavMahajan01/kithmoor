# 220b — Layout File

- **Spec:** [220b-layout-file.md](../feature-specs/15b-map-editor/220b-layout-file.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `src/game/map/layout.ts` is the village as data (`MapLayout`, version 1), checked by Zod. Axes are written in the file's header comment: `x` east, `y` up, `z` north, metres, with a compass `yaw`.
  - **items:** id, catalog model, position, yaw / pitch / roll, scale, and optionally a display name, a group, a prefab link, hidden, locked, castShadow
  - **groups:** nested through `parent`
  - **markers:** every kind from spec 217 (zone and block boxes with size and yaw; spawn, anchor, point, slot and door with `facing` where the conventions have it)
  - **later sections, defined now so files don't need a migration later:**
    - `ground`: a height grid and paint weights in binary files beside the layout (220k)
    - `paths` (220l)
    - `water`: rivers and ponds (220l)
    - `scatter`: six numbers per copy (220m)
- **`parseLayout`:**
  - upgrades older versions through a `MIGRATIONS` table, one step at a time (none yet)
  - checks the schema; errors name the field's path, e.g. `items.1.position`
  - then checks that ids are unique across every section, and that groups exist and don't contain themselves
- **`serializeLayout`:**
  - fixed key order per entry
  - defaults left out (yaw 0, unit scale, castShadow true, …)
  - numbers rounded to the millimetre (thousandths of a degree), with no `-0`
  - one entry per line, so a git diff shows exactly what moved
- **Helpers:** `markerNodeName` gives a marker's scene name by the conventions (`anchor:well:1`); `layoutModels` and `checkLayoutModels` list the models a layout uses and the ones a catalog lacks; `emptyLayout` makes a new, empty layout.

## Verified

- `layout.test.ts` (7 tests):
  - a hand-written sample in the file's own form parses and serialises back byte for byte
  - rounding and defaults
  - field paths in errors
  - bad ids, duplicate ids, missing groups and group loops
  - a version-0 file upgraded by a migration (and refused when there is none)
  - the marker names
  - the model lists
- Typecheck and lint clean.

## Notes

- The spec asked for "a version-0 test file migrates". No version 0 exists, so the test passes its own migration table (renaming `title` to `name`) to `parseLayout`. That tests the mechanism without inventing a format the game never had.
