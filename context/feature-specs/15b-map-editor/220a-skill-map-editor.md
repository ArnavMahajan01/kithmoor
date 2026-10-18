# 220a — Skill: Map Editor

The village is edited in our own map editor: a browser page built on Babylon.js that runs beside the dev server. One skill holds how it is built, so every editor spec follows the same rules.

## Implementation

1. Write `.claude/skills/map-editor/SKILL.md` from the installed Babylon.js version (check `node_modules/@babylonjs/core`, not memory): `GizmoManager` and the position / rotation / scale / bounding-box gizmos, `UtilityLayerRenderer`, scene picking and `PointerDragBehavior`, `HighlightLayer` or the outline renderer, thin instances and `InstancedMesh`, rendering a thumbnail with a `RenderTargetTexture`.

2. Record the editor's rules:
   - it writes only the layout file (220b), the model library (220c) and the credits, always through the dev-server file API (220e)
   - every change is an undoable command (220h)
   - it never edits sim content (`src/content`); it only reads it to know the locations
   - it renders with the game's own lighting and look (`src/game/look/`), so what you see is what the game shows

3. Record where Blender fits: models are made by scripts in Blender (`tools/art/`, the art kit); placing, rotating and arranging them is done in the editor. Blender can still open any model's `.blend` from the editor (220i).

4. Record why it is a browser page, not a separate application: it uses the same engine, code and look as the game, needs no install, and reaches the repo through the dev server. It never ships in the game build. A desktop wrapper can come with phase 36 if wanted.

5. Add it to `.claude/skills/README.md`.

## Scope Limits

- no editor code

## Check When Done

- the skill names real Babylon.js 9.31 APIs (checked in `node_modules`) and is listed in the skills index
