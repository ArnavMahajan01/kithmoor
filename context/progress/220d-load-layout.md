# 220d — Load the Village from a Layout

- **Spec:** [220d-load-layout.md](../feature-specs/15b-map-editor/220d-load-layout.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **`src/game/map/layout-scene.ts`, `createLayoutScene`:** builds a village from a layout.
  - **One template per catalog model:**
    - the loaded container's meshes are copied (`VertexData.ExtractFromMesh`) and baked with the glTF root plus a half turn, so north is +Z and east +X, and `rotation.y` is the compass yaw
    - then `flipFaces(false)`, because the bake's own flip is wrong for a mirrored glTF root
    - hidden source meshes stay in their containers
  - **One thin instance per item:** in an `InstanceSet` with its own matrix buffer; removal moves the last instance into the gap (O(1)); there is an id ↔ index map for picking.
  - **Materials shared by name** across models.
  - **Markers** become nodes named by the conventions: hidden boxes for zones and blockers, points with `facing` in `metadata.gltf.extras`; the land's `nav:` meshes keep their names.
  - **Result:** a `VillageScene` with `north` (0, 0, 1), and `setItem`, `removeItem`, `setMarkers`, `itemAt`, `refreshBounds` for the editor.
- **`VillageScene` gained `casters`:** items with `castShadow: false` don't cast. The world state uses it for the shadow generator.
- **Loading:**
  - The manifest lists two `text` assets: `village-layout` and `model-catalog`. There is a new asset kind and store methods, `text`, `hasText` and `setText`.
  - The loading state reads them (`readLayoutVillage` in `layout-village.ts`) and loads the models the layout uses in a second pass (`layoutModelManifest`). The first pass fills the first tenth of the bar.
  - Model urls come from `model-urls.ts` (`import.meta.glob` over `assets/models/**/*.glb`, so Vite hashes every model).
  - The world state builds the layout village when it was loaded, else the `.glb` village (kept for tests).
- **The first layout, `npm run map:to-layout`** (`tools/maps/village-to-layout.ts`, pure part `village-parts.ts`):
  - `build_village.py` gained `--layout-dir`: it records every placement, box and point, and exports each Kenney piece it used once (scaled and recoloured as in 218) plus the land. Its `main()` now runs only when it is the script Blender runs.
  - The pieces are optimised and measured into `assets/models/kenney/` (54 pieces, 440 KB) and `assets/models/land/`, with catalog entries (source pack, CC0 1.0, credit row).
  - The layout has 468 items in 12 groups, 81 markers, and the land as one locked item.
  - Mara's, Tom's and Elda's cottages became the art kit's homes, turned to face their door markers (`placeAtDoor`, using the catalog's new `door` point, measured from each model's `door` empty), with trees cleared from their footprints.
- **`vite.config.ts`:** models and the JSON files are never inlined as `data:` urls (`assetsInlineLimit`). A few Kenney pieces are under 4 KB, and a `data:` url breaks the loader's folder/file split.

## Verified

- `layout-scene.test.ts` (NullEngine, the real layout and models):
  - every marker is where the `.glb` village has it, within 2 cm, and the `nav:` names match
  - one template per model, with one instance per copy
  - a model's front (south) at yaw 0 turns west at yaw 90, and Tom's door lands 0.6 m from his door marker
  - moving, re-modelling, removing and picking one item
  - unknown models reported; nothing left behind
- `world-state.test.ts`: the world builds the layout village (10 zones, north +Z, the new homes) and removes everything on exit. The scene's own default material, made once for the invisible boxes, stays with the scene.
- In Chromium on the M4 Pro (dev server and production build): the village looks the same as before except the three new homes; screenshots compared side by side.
- **Two bugs found that way:**
  1. Everything was dark, showing inside faces: the winding after baking. Fixed with `flipFaces`.
  2. Each model's newest copy was missing (one riverbank rock): the instance count was set after the buffer update, and an update uploads only `count` matrices. Fixed by setting the count first.

  Neither shows on a NullEngine, which doesn't render.
- **Frame times** (`?perf`, vsync off, 1280 × 720): Low (scale 1) 1.82 ms, Medium 3.91 ms, High 5.02 ms, against 1.38 / 2.76 / 4.23 ms for the old single file. The rise is the three detailed homes (about 170,000 triangles) and more draw calls.
- `npm run check` (197 files, 1,918 tests) and `npm run build` pass: 64 model files are emitted with hashes, and the layout and catalog as hashed JSON.

## Notes

- **The old markers were kept exactly**, as the spec says. The new homes are bigger than the old cottages, so the cottages' zones, doorstep anchors and blockers no longer fit them. The editor's marker tools (220n) and live checks (220o) are where that gets fixed.
- The other six batch A homes are in the library, not yet placed: that is the editor's job.
- Each home's file embeds its own copy of the kit's textures (1–2.7 MB). The GPU shares the materials, but the download doesn't; shipping the textures once is a possible saving.
