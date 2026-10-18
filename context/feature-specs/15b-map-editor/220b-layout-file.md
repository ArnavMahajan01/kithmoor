# 220b — Layout File

The village becomes data: a list of placed models, ground, paths, water and markers that the editor edits and the game loads. Until now it was one baked `.glb` that only a script could change.

## Implementation

1. `src/game/map/layout.ts`: a Zod schema `MapLayout` (version 1) and its type. Axes are written out so nobody guesses them: `x` east, `y` up, `z` north, metres; yaw in compass degrees (0 = facing north, 90 = east).
   - `items`: `{ id, model, position, yaw, pitch?, roll?, scale, group?, hidden?, locked?, castShadow? }`, where `model` is a catalog key (220c) and `id` is stable across saves
   - `markers`: every kind from the scene conventions (217): zone boxes (centre, size, yaw), `spawn`, `anchor` (with `facing`), `point`, `slot`, `door` (with `facing`), `block` boxes, each with its location or object id
   - `groups`, and optional `ground`, `paths`, `water` and `scatter` sections that 220k–220m fill in

2. `parseLayout` (with clear error paths) and `serializeLayout`: stable key order and one item per line, so a git diff shows exactly what moved. A `migrations` table upgrades older versions on load.

3. `checkLayoutModels(layout, catalog)` lists items whose model key is not in the catalog.

4. Tests: round trip is byte-identical; bad files fail with the path of the bad field; an unknown model key is reported; a version-0 test file migrates.

## Scope Limits

- nothing loads or edits a layout yet

## Check When Done

- a hand-written sample layout parses, serialises unchanged, and rejects a broken copy
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
