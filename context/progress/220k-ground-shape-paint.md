# 220k — Ground: Shape and Paint

- **Spec:** [220k-ground-shape-paint.md](../feature-specs/15b-map-editor/220k-ground-shape-paint.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **The ground in the game (`src/game/map/ground.ts`):**
  - **Data:** a height per grid point (little-endian float32) and a weight per paint layer per point (one byte each, adding up to 255), in two files beside the layout: `<name>.ground/heights.f32` and `paint.u8`. `decodeGround` checks their sizes against the layout's `ground` descriptor.
  - **Layers:** grass, grass-dark, grass-dry, flowers, dirt, mud, sand, stone, in Meadow palette colours (`GROUND_LAYERS`, `LAYER_COLOURS`).
  - **The mesh:** `buildGroundMesh` makes one mesh named `nav:ground` (so the navmesh and the camera read it as before). Each point's colour mixes its layers' colours by weight, with a small stable variation per point. `updateGroundMesh` refreshes it after a stroke; `groundHeightAt` samples bilinearly.
  - **Slopes:** `steepCells` marks cells steeper than `MAX_WALKABLE_SLOPE_DEGREES` (35°) for the navmesh (221).
- **Loading in the game:** a `binary` asset kind (`AssetStore.binary`), ground file urls from `groundUrl` (`model-urls.ts`), the files added to the layout's second loading pass by `layoutModelManifest`, and the world state decoding them into `createLayoutScene`, which builds the ground mesh (`LayoutScene.setGround`, `groundMesh`).
- **Layout items gained `followGround`** (default on, written only when off).
- **The brushes (`tools/editor/state/brush.ts`, pure):**
  - shape: raise, lower, smooth (against the heights from before the dab), flatten to a height, roughen (stable noise)
  - paint a layer, and erase back to grass (`paintPoint` keeps every point adding up to 255)
  - all with a smoothstep falloff; each dab returns the rectangle it changed
- **The brush tool (`viewport/ground-brush.ts`):**
  - **B** turns it on; a ring shows its size on the ground; `[` and `]` resize it.
  - Holding the left button dabs as the cursor moves, and keeps dabbing while held still, changing the store's ground in place and showing it at once. Shift+click with Flatten picks the height.
  - **Letting go is one command:** the rectangle as it was and as it is (`GroundEdit`, which the store applies on run, undo and redo), plus every `followGround` item in that rectangle, kept at its height above the ground.
- **The Ground panel (`ui/ground-panel.ts`):** tools, size, strength, the height for Flatten, and layer swatches for Paint. A layout without ground offers "Add flat ground…", sized to the village's extent, as an undoable command. **New…** makes a new layout with flat ground (`EditorApp.newLayout`).
- **The editor reads and writes the ground files** with the layout (`readGround`; a missing or wrong file starts flat with a warning). The store and the viewport carry the ground data (`EditorStore.ground`, `Viewport.previewGround`).

## Verified

- `ground.test.ts`:
  - flat ground; the files round-trip, and a wrong size is refused
  - bilinear sampling
  - **the mesh is named `nav:ground`, faces up** (its normals point up), is coloured by its paint, and updates in a rectangle
  - steep cells
  - **The upward test caught my first winding**, which pointed the normals down; fixed.
- `brush.test.ts`:
  - the falloff
  - a raise making a soft hill, with its rectangle
  - flatten to a height, smooth a spike
  - paint keeping 255 per point
  - one stroke as one command that undoes and redoes the ground and the item standing on it
- In Chromium on the M4 Pro, driving the real page:
  - a new layout "ztest" (40 × 30 m) was made with New
  - B turned on the brush; a held, wiggled drag raised a hill (0.78 m) and a drag with Paint → dirt painted a strip (screenshot)
  - "Raise ground" and "Paint ground" were two history entries
  - ⌘S saved; **reopening gave the same ground**: the same sum of heights and of paint weights
  - the test layout was removed afterwards
- Typecheck and lint clean.

## Notes

- **The village layout has no ground of its own yet:** the old land model is its ground. 220l turns the land into ground, paths and water. Seeing a reshaped ground in the game needs that, or the play-test page (220q).
- **Drafts hold the layout only, not the ground files**; ground changes are written when saving.
