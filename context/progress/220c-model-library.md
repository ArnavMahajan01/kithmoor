# 220c — Model Library

- **Spec:** [220c-model-library.md](../feature-specs/15b-map-editor/220c-model-library.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **The art kit is in the repo.** `tools/art/kit.py` and batch A's nine scripts, from `kithmoor-art-A-2026-10-18.zip`, made in a cloud session from the art brief.
  - The scripts live in `tools/art/buildings/build_<name>.py`. Each one still finds the kit through its parent folder, so they are unchanged.
  - Batch A's credits and report, and each asset's notes, are in `tools/art/references/`.
- **One kit change: `--skip a,b`.** It leaves those materials' meshes out (the map makes its own grass). It is an addition: the brief says batches extend the kit, never change it.
  - Only `grass` is skipped. Batch A's `ground` meshes are real parts of the assets (garden beds, the smithy's yard, the stall's dirt patch), so they stay.
- **`npm run art:build [-- name …]`** (`tools/art/build-art.ts`):
  1. runs each script in a fresh headless Blender into `assets/models/.build/<name>/` (gitignored: the `.blend` and the raw export)
  2. optimises with glTF Transform (`tools/art/optimise.ts`, the `gltf-scenes` skill's order) into `assets/models/<category>/<name>.glb`
  3. measures the result (`tools/art/measure-model.ts`: Babylon's loader on a NullEngine, bounds turned into the layout's axes)
  4. writes the entry into `assets/models/catalog.json`

  The scripts' folders decide the category (`ART_FOLDERS`).
- **`src/game/map/catalog.ts`:**
  - the Zod schema: key, name, file, category, tags, bounds in layout axes, triangles, walkable, source (script / pack / import), licence, credit, thumbnail
  - `parseCatalog` (with duplicate keys), `catalogIndex`, `footprint`, `serializeCatalog` (sorted, one model per line)
  - the category triangle budgets from the brief (`TRIANGLE_BUDGETS`; a building tagged `hero` gets 120,000)
- **`npm run art:check`** (`tools/art/check-art.ts`, pure checks in `tools/art/catalog-tools.ts`) checks that every file:
  - exists, and has the triangles and size (to 1 cm) the catalog says
  - is within budget
  - has a credit that is a row in `assets/CREDITS.md`
  - has its source there
- **Credits and sources:** `assets/CREDITS.md` gained "Our own models" with the `Kithmoor art kit` row. `context/art-sources-3d.md` now says our scripted models come first.
- The Node meshopt setup moved out of `test-village.ts`'s loader into `useMeshoptInNode` / `loadGlbFile`, so the tools share it.

## Verified

- `npm run art:build` built all nine in 51 s (about 5 s each). Each model's triangles equal batch A's reported count minus its grass ring, exactly, for all nine (e.g. Tom's cottage 50,947 − 3,684 = 47,263).
- `npm run art:check`: catalog OK, 9 models.
- Tests: `catalog.test.ts` (the real catalog parses; round trip; duplicate keys and bad fields; budgets; footprint) and `tools/art/catalog-tools.test.ts` (finding scripts, entries keeping a person's name and tags, upsert, credit names, every kind of check problem).
- Typecheck and lint clean.

## Notes

- **Each model embeds its own copy of the kit's textures:** 1–2.7 MB per house, 18 MB for the nine. The same textures could ship once (a shared texture set, the models referring to it by material name). That is a later saving; 220d shares the loaded materials by name so the GPU uses one set.
- The spec's check said "the same triangle counts as batch A's report". The report counted the grass rings, which are now skipped, so the comparison is against the report minus the grass.
