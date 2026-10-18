# 217 — Village Scene Conventions

- **Spec:** [217-scene-conventions.md](../feature-specs/15-maps/217-scene-conventions.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `context/ui-context.md` → new **Maps** section: units and axes (1 unit = 1 m, Y up, the square at the origin, north = Blender +Y, the camera looks north, about 80 × 60 m), ids in names, the table of nodes the game reads (`zone:`, `spawn:player-start`, `anchor:`, `point:`, `slot:`, `door:`, `nav:`, `block:`) with counts and placement rules, unique names (a `.NNN` Blender duplicate suffix is an error), custom properties, the four Blender collections (`scenery`, `zones`, `points`, `nav`), paths only along content edges, props grouped around anchors and doors, and files (one `.glb` per area in `assets/maps/`, the `.blend` beside it).
- Decisions the spec left open, made so later specs can read the scene:
  - Names use an id's **name part** (`zone:well`, `point:reliquary`); the game adds the prefix back and checks it exists in content. Ids' name parts can't contain `:`, so names split cleanly.
  - An anchor's facing (needed by spec 224) is an optional custom property `facing` in compass degrees (0 = north), not the empty's rotation, so it doesn't depend on axis conversions between Blender, glTF and Babylon. Without it the villager faces the zone's centre.
  - Counts: one zone per location, no overlaps; at least 4 anchors per outdoor and 2 per indoor location; slots for every object that starts at a location plus 2 spare outdoors; one door per indoor location; `block:` around buildings, the well, fences and water.
  - The well is a location, not an object, so it has no `point:`; the only fixed object in v1 is the reliquary.
- The `gltf-scenes` skill now points to these name and facing rules.

## Verified

- The section exists (`## Maps` in `ui-context.md`) and every rule matches the specs that read the scene: 219 (which nodes are hidden), 221 (`nav:` / `block:`), 222 (zones, ids validated), 224 (spawn, anchors with facing), 225 (points and slots), 243 (anchors per location), 250 (doors for indoor locations).
- No code changed.
