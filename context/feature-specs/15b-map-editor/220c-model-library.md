# 220c — Model Library

Every model the editor can place, in one catalog, with where it came from and its licence.

## Implementation

1. Bring the art kit into the repo: `tools/art/kit.py` and the batch A scripts (the nine homes, from `kithmoor-art-A`) into `tools/art/<category>/build_<name>.py`. `npm run art:build [name…]` runs each in Blender headless, drops the per-asset `-grass` and `-ground` meshes (the map makes its own ground), optimises with glTF Transform (meshopt, WebP) and writes `assets/models/<category>/<name>.glb`.

2. `assets/models/catalog.json`, checked by a Zod schema in `src/game/map/catalog.ts`. Each entry has:
   - `key`, `file`, `category` (building, tree, plant, rock, prop, object, water, path-piece) and `tags`
   - footprint size, height and triangle count (measured by the build)
   - `walkable` for bridges and decks
   - `source` (a build script, a third-party pack file, or an imported file), `licence` and `credit` (the id of its line in `assets/CREDITS.md`)
   - `thumbnail`

3. `npm run art:check`: every entry's file exists, matches its measured size, has a credit (or is marked own work), and is within the triangle budget for its category (the budgets from the art brief, kept in `src/game/map/catalog.ts`).

4. Merge batch A's `CREDITS.md` (references only, no outside files) into `assets/CREDITS.md`, and record in `context/art-sources-3d.md` that our own scripted models are the main art source.

## Scope Limits

- no editor UI; the catalog is edited by `art:build` and, later, the import flow (220j)

## Check When Done

- `npm run art:build` rebuilds the nine homes with the same triangle counts as batch A's report
- `npm run art:check` passes
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
