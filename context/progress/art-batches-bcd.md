# Import the supplied art batches B–D

- **Date:** 2026-10-18
- **Scope:** Import the author's ZIPs beside the repo and use matching models in the current village.
- **Status:** ✅ Done

## Imported

The supplied `kithmoor-art-B/C/D-2026-10-18.zip` archives contain 61 scripted source assets. Splitting sets into independently placeable pieces yields 82 new catalog entries: 18 landmarks/pieces, 30 nature models and 34 prop variants. The catalog now contains 148 entries, with thumbnails for all 82 imports.

Original family scripts and each batch's own kit are preserved under `tools/art/batches/b/`, `c/`, `d/`. Batch reports, credits and per-model notes are under `tools/art/references/batch-b/`, `batch-c/`, `batch-d/`. The supplied credits state all geometry/textures are generated, with no external files included. These use the existing Kithmoor art-kit own-work credit. Reference links are recorded as supplied, without claiming their pages were opened in this session.

The initial GLBs are staged under ignored `assets/models/.build/batch-imports/`, with component transforms reset to local origins and decorative grass removed where appropriate. Actual grass/flower/plant geometry and crop patches retain their vegetation. glTF Transform produces self-contained meshopt/WebP models, measured with Babylon into the catalog. Bridge path pieces use the supplied river set's 20,000-triangle ceiling; other path pieces retain their 4,000 ceiling. Terrain/crop patches use the existing land category.

Category wrappers route normal `npm run art:build -- <key>` commands through `build-batch-model.py` into isolated batch kits. Rebuilding `bench` through this path succeeded: 208 triangles, approximately 74 KB, 5 seconds. Batch A's kit and original models were not overwritten.

## Current map

`tools/maps/adopt-art-batches.ts` upgrades the existing layout rather than regenerating it. Known tavern, chapel and well assemblies become complete models. The farm gets a barn and four wheat/cabbage patches. Matching trees, flowers, grass, bushes, rocks, fencing, market stalls and props use scripted equivalents, keeping ids, group membership and placement/scale intent. Unmatched props remain available through the old library. The map has 300 items instead of 467, with complete assets replacing many small placeholder pieces.

Markers, ground descriptor/data, paths and water are unchanged. Existing non-placeholder models are retained. Scatter conversion deduplicates model keys, retains every copy and adjusts scale to preserve its previous height. Regression tests cover preservation and repeatability. A byte copy of the old layout is in ignored `assets/models/.build/batch-imports/village-before.layout.json`.

## Tooling fix

Command-line art tools exposed a previous browser-only import in `layout-village.ts`: eagerly importing prefab definitions executed `import.meta.glob` in Node. The pure parser now accepts prefab definitions as an argument, while the game's Vite entry points supply the bundled definitions. The art tools work in Node and prefab resolution remains in the game.

## Verification

- `npm run art:check`: 148 models pass file, measured bounds/triangles, source, credit and budget checks.
- `npm run map:check`: 0 errors, 11 existing travel-scale review warnings. Market stalls were fitted to avoid adding a building-overlap warning.
- Chromium: editor catalog at 148, current layout at 300, all 82 new thumbnails generated, game/editor screenshots inspected, no page exceptions. Development hot reload was paused for the thumbnail-generation test to avoid interrupting it as catalog metadata was saved.
- Full suite/build results recorded after final verification below.

## Updated village frame times

Installed Brave Chromium browser, requested Metal GPU backend, 1280 × 720, vsync/frame limiting disabled, 4-second warmup plus 5-second sample, no model inference running:

| Preset | Mean frame time | p95 |
|---|---|---|
| Low | 4.04 ms | 6.50 ms |
| Medium | 9.59 ms | 14.70 ms |
| High | 10.32 ms | 16.10 ms |

The new village places approximately 3.02 million catalog triangles before visibility culling. These are local scene measurements, not a whole-game budget or a measurement alongside a running LLM. All three presets loaded and measured without page exceptions.

The old barrel picking regression fired its ray through the exact seam between the scripted barrel's lid planks. An isolated ray test confirmed hits slightly off the seam; the integration test now aims there and retains its pick/id assertion. Existing asset-based tests use the new oak/barrel/plant equivalents. The world-state integration test has a 15-second allowance for the larger real-model fixture.

Final checks: `npm run check` passes (213 files, 1,992 tests), `npm run build` passes with the existing large-chunk warning, `npm run art:check` passes all 148 models, and `npm run map:check` reports 0 errors / 11 pre-existing travel-scale warnings. All 82 thumbnails are recorded and present. The branch remains `feature/15-maps`; no commit or push was performed.
