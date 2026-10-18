# 220a — Skill: Map Editor

- **Spec:** [220a-skill-map-editor.md](../feature-specs/15b-map-editor/220a-skill-map-editor.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- Searched for a community skill first (`npx skills find "level editor"`, `npx skills find "map editor"`). The only matches were three copies of `build-game-map-editor` (Three.js, 3–5 installs), generic and for another engine; none kept. Recorded in `.claude/skills/README.md`.
- `.claude/skills/map-editor/SKILL.md`:
  - what the editor is (a dev-only browser page on the game's own code), and why a page rather than an application
  - what it may write, and that it never edits `src/content`
  - where Blender fits (it makes models by script; the editor places them)
  - the coordinates written out: layout `x` east, `y` up, `z` north, compass yaw; north = Babylon +Z in a layout village; the glTF root's mirror plus a 180° turn baked into each model template
  - how a layout becomes a scene: one template per model, one thin instance per item, swap-remove of instances, materials shared by name, markers as convention-named nodes, redrawing the once-only shadow map after an edit
  - editing: commands with do/undo on plain data, gizmos on a proxy node, the wire-box selection, pure logic tested in Node
  - the dev-server file API's path and command rules
  - the files table
- Listed in `.claude/skills/README.md`.

## Verified

- Every Babylon API named was checked in `node_modules/@babylonjs/core` 9.31.0:
  - `GizmoManager` (`usePointerToAttachGizmos`, `attachToNode`, `positionGizmoEnabled`, `coordinatesMode`, `utilityLayer`)
  - the gizmos' `snapDistance` and drag observables
  - the thin instance methods (`thinInstanceAdd`, `thinInstanceSetMatrixAt`, `thinInstanceSetBuffer`, `thinInstanceBufferUpdated`, `thinInstanceRefreshBoundingInfo`, `thinInstanceEnablePicking`) and `PickingInfo.thinInstanceIndex`
  - `bakeTransformIntoVertices` flipping faces when the determinant is negative
- The skill appeared in the session's skill list right after it was written.

## Notes

- `.claude/` is gitignored (open follow-up), so the skill isn't in git.
