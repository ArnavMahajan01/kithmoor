# 220i — Asset Browser

- **Spec:** [220i-asset-browser.md](../feature-specs/15b-map-editor/220i-asset-browser.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **The Library tab** (`ui/library.ts`), the first tab of the bottom panel (`ui/bottom-tabs.ts`, the tab remembered):
  - every catalog model as a card with its thumbnail
  - filter chips: All, ★ Favourites, Recent, Buildings, Trees, Plants, Rocks, Props, Objects, Water & paths, Land
  - a search over names, keys and tags
  - each card's size and triangle count on hover
- **Placing (`viewport/placer.ts`, `Placer`):**
  - **Dragging a card** onto the view shows a ghost of the real model: a thin instance under a reserved id, loaded on the way. It follows the ground under the cursor (snapped to the grid when snapping is on, its height from the `nav:` ground); the wheel turns it 15° and R 90°. Letting go places it as one "Place …" command, with a fresh id, selected. Letting go outside the view cancels.
  - **Shift+clicking a card** (or "Paint copies") places a copy on every click until Esc.
  - The drag is done with pointer events rather than HTML drag and drop, so the wheel and keys work during it.
- **Thumbnails (`viewport/thumbnails.ts`, `ThumbnailRenderer`):**
  - drawn by the editor in one small offscreen engine, from the model's front and a little to one side, with a fixed sun and sky, 256 × 256
  - saved to `assets/models/thumbs/<key>.png`, with the path written into the catalog's `thumbnail` (the catalog is read fresh first, so a build in between isn't lost)
  - missing ones are made in the background when the editor opens; "New thumbnail" redraws one
- **A card's details:**
  - its size, triangles, source, licence and credit, and how often the layout uses it
  - **favourite**
  - **Select all uses**
  - **Rebuild**, for script models: runs `art:build` for it through the file API with the log streamed, reads the catalog again, `Viewport.reloadModel` puts every copy back on the new templates, and a new thumbnail is drawn
  - **Open in Blender** (its `.blend` in `assets/models/.build/`)
- **Model reloading:**
  - `LayoutScene.forgetModel` drops a model's templates and returns the items that were on them. The old container stays in the scene, since other models may share its materials, and the rebuilt file's materials become that model's own.
  - `ModelCache.forget` no longer disposes the old container, for the same reason.
- `EditorApp.onCatalogChange`. The bottom panel's default height went up to 250 px, so a row of cards shows.

## Verified

- In Chromium on the M4 Pro, driving the real page:
  - **all 64 thumbnails** were made in the background on opening (1.3 MB in all), and the Buildings filter showed them (screenshot)
  - **dragging the Cottage Cass card** into the middle of the view showed the ghost and placed it on the square where it was dropped, on the ground at (0, 0.04, 5.5), with a fresh id `cottage-cass-1`, selected, as one command (screenshot)
  - **"Rebuild" on the Market Stall card** with two stalls in the village ran `art:build`, said "every copy updated", and both copies were still there on the rebuilt model's templates (10 meshes × 2 instances, before and after)
- `npm run art:check`: catalog OK, 64 models, with their thumbnails.
- Typecheck and lint clean.

## Notes

- Thumbnails are committed with the models (about 20 KB each), so the browser shows them at once on another machine. They are redrawn when a model is rebuilt from the editor; after an `art:build` from the terminal, use "New thumbnail".
- The rebuild check rebuilt an unchanged script. Editing a script and rebuilding goes through the same path, as the model's file and templates are replaced either way.
