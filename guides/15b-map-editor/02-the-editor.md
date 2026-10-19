# The Editor

Covers: specs 220e, 220f, 220g, 220h, 220i, 220j, 220n. Files: [tools/editor/](../../tools/editor). Last updated: 2026-10-19.

How the map editor is put together: a page that edits the layout file (see [the layout village](01-the-layout-village.md)) with the game's own renderer, a small server inside the dev server that reads and writes the repo, and one rule: **every change is a command**. Open it with `npm run editor`.

## The parts

```
 tools/editor/main.ts ─▶ EditorApp (app.ts)
                           ├─ EditorStore (state/store.ts): layout, selection, history ── commands (state/commands.ts)
                           ├─ Viewport (viewport/viewport.ts): createLayoutScene + addLighting + addLook + addEnvironment, camera, grid
                           │    ├─ SelectionView (viewport/selection.ts): click / box select, gold boxes
                           │    └─ TransformTool (viewport/transform-tool.ts): gizmos, ground drag
                           ├─ panels: toolbar, outliner, inspector, bottom tabs (History, …), status (ui/)
                           └─ api.ts ──HTTP──▶ file API in the Vite dev server (server/file-api.ts)
```

- **The store is the truth.** The viewport and the panels only show it. A panel never changes the layout itself: it calls `app.edit(label, changes)`, which builds a command and runs it.
- **The viewport follows.** After each command it changes only the entries the command touched (`touchedIds`): a model placed for the first time is loaded on the way (`ModelCache`), shadows are drawn again, and the lighting is rebuilt when a new model appears.
- **It is the game's renderer.** The village in the editor is built by the same `createLayoutScene` the game uses and uses the same `addLighting`, `addLook` and `addEnvironment`, so what you see is what the game shows. Tilt-shift is off unless switched on, because it is tuned for the game camera, and **Game camera** (V) looks through the game's own overview camera.

## Commands and history

A command ([commands.ts](../../tools/editor/state/commands.ts)) is a label and two **patches**: the entries as they were and as they become, by id, per section (null means removed).
- `changeCommand` builds one from "put these in, take these out", reading `before` from the layout, so it undoes exactly.
- `applyPatch` replaces entries in place and adds new ones at the end. An entry coming back from an undone delete returns to the index it had (the patch's `order`), so undoing doesn't reshuffle the file.
- `mergeCommands` joins the steps of one drag into one entry.

The [store](../../tools/editor/state/store.ts) keeps the history (up to 500), redo, and `dirty`. `dirty` is worked out from where the last save sits in the history, so undoing back to the saved point counts as saved, and a saved point that can no longer be reached counts as unsaved.

**Worked example:** delete two lanterns, then undo.
1. Delete runs `changeCommand(layout, "Delete 2", { remove: [a, b] })`. `before` holds both lanterns and their indexes; `after` holds `a → null, b → null`.
2. Undo applies `before`: both come back at their old places. The file is byte-for-byte what it was, and `dirty` is false again.

## Saving, drafts and the file API

- **Saving** (⌘S) writes `serializeLayout`: one entry per line, so `git diff` shows what moved.
- **Drafts:** every 30 s while unsaved, a draft goes to `assets/maps/.drafts/` (gitignored). Opening a file whose draft is newer and different offers it back; "Discard it" overwrites it.
- **The file API** ([server/file-api.ts](../../tools/editor/server/file-api.ts)) is a Vite plugin that exists only while the dev server runs.
  - It reads, writes (to a temporary file, then a rename), lists and opens files, but `resolveAllowed` lets it touch only `assets/maps`, `assets/models`, `assets/third-party`, `assets/CREDITS.md` and `tools/art`. Paths with `..`, absolute paths, and symlinks that lead out are refused with 403.
  - It runs only listed npm scripts, with checked names, through an argument array (never a shell string), and streams their output back.

## Moving around

[camera-controls.ts](../../tools/editor/viewport/camera-controls.ts) drives an orbit camera with its own handlers, so a left click stays free for selecting.

| | Trackpad (the Mac default) | Mouse |
|---|---|---|
| Orbit | two-finger scroll | right-drag |
| Pan | Shift + scroll | middle-drag, Shift + right-drag |
| Zoom | pinch | wheel |
| Both | Option + drag orbits, Option + Shift + drag pans; arrow keys move over the ground (Page Up / Down: up and down); W A S D Q E fly while the right button is held; Home frames the map; F frames the selection | |

## Selecting, the outliner and the inspector

- **In the view** ([selection.ts](../../tools/editor/viewport/selection.ts)):
  - **Click:** picks an item. Thin instances report which copy was hit, `itemAt` names it. Shift or ⌘ adds or removes.
  - **Drag from empty ground:** draws a box and selects every item whose middle is inside it.
  - **Gold wire boxes** show the selection: each model's catalog bounds times the item's matrix. Thin instances can't be highlighted one at a time.
  - **Locked and editor-hidden** items can't be picked here.
- **Groups that move as one** (`together`): a click takes the whole outermost such group (`expandTogether`), and a double-click goes inside it to pick one piece. The chapel, tavern, well and cottages are such groups; the Trees and Flowers folders are not, so a click takes one tree.
- **The outliner** ([outliner.ts](../../tools/editor/ui/outliner.ts), rows from the pure `outlinerRows`):
  - group folders holding their items, then ungrouped items by category, then markers by kind
  - a search box
  - per row: the eye (hidden in the editor only, not saved), the lock (saved), and for groups the chain (moves as one)
  - F2 renames; a pick in the view opens its folder
- **The inspector** ([inspector.ts](../../tools/editor/ui/inspector.ts), fields in [fields.ts](../../tools/editor/ui/fields.ts)):
  - **Items:** name, **model** (swap a house for another and it keeps its place and turn), position, yaw, pitch, roll, scale, group, shadows, hidden in game, locked. With several selected, it shows the fields they share and "mixed" where they differ.
  - **Markers:** location or object from `src/content`, number, facing on a compass dial, size.

## Moving, turning, scaling

[transform-tool.ts](../../tools/editor/viewport/transform-tool.ts) uses Babylon's gizmos on a **proxy node** at the selection's middle.
- **Each drag frame:** the proxy's change since the drag began goes to every selected thing as a preview, straight into the scene. The change is a move, a turn (`inverse(start) × now`, applied after each thing's own turn, about the selection's middle or each one's own), or a scale.
- **The drag's end** is one command.
- **Ground drag:** dragging a selected item with the left button moves the selection across a level plane under the cursor.
- **Snapping:** grid 0.25–2 m, angle 5–90°; Shift+S toggles it, and holding Ctrl flips it for one drag.
- **"On ground"** keeps each thing at its height above the `nav:` ground.
- **Drop:** End stands things on the ground; Shift+End tilts them to its slope.
- **Arranging** ([arrange.ts](../../tools/editor/state/arrange.ts), pure):
  - **line up** a row, at its middle
  - **space evenly** between the first and last
  - **face a point:** at yaw θ a model's front points along (−sin θ, −cos θ), so `yawTowards` is `atan2(−dx, −dz)`
  - **jitter:** a seeded random turn and size
- **The measuring tape** (M) gives metres and game minutes: the village's own scale, the median over the sim's location edges of minutes per metre between their zones.

## Copy, paste, groups

[clipboard.ts](../../tools/editor/state/clipboard.ts):
- **Copy and paste:** copy keeps a group only when all of it is copied; paste gives everything fresh ids (`freshId`) and works across layouts through the system clipboard.
- **Duplicate, delete:** delete also removes groups it leaves empty.
- **Repeat along a line:** n copies, each a step further on.
- **Group and ungroup:** ⌘G, ⌘⇧G.

Every one of them is one command.

## The library

The bottom panel's **Library** tab ([library.ts](../../tools/editor/ui/library.ts)) shows the catalog as cards with thumbnails.
- **Finding a model:** filter by category, favourites and recently used, or search.
- **Thumbnails** are drawn by the editor itself ([thumbnails.ts](../../tools/editor/viewport/thumbnails.ts)): one small offscreen engine, a fixed sun and sky, each model from its front. They are saved to `assets/models/thumbs/` and recorded in the catalog, made in the background for any model without one.
- **Placing** ([placer.ts](../../tools/editor/viewport/placer.ts)): **drag a card into the view.** A ghost of the real model (a thin instance under a reserved id) follows the ground under the cursor, snapped to the grid; the wheel turns it 15° and R 90°. Letting go places it as one command. **Shift+click** a card to paint copies with clicks until Esc.
- **A card's details:** source, licence and credit; how often the layout uses it; **Select all uses**; **Open in Blender**; and for our scripted models **Rebuild**. Rebuild runs `art:build` through the file API, then `Viewport.reloadModel`: `LayoutScene.forgetModel` drops the old templates, the new file loads, and every copy is put back on it.

## Importing a model

Drop a `.glb`, `.gltf` (with its files), `.fbx`, `.obj` or `.blend` on the editor ([import.ts](../../tools/editor/ui/import.ts)).
1. **Upload:** the files go to a staging folder.
2. **Check:** `npm run import:model -- inspect` ([import-model.ts](../../tools/editor/server/import-model.ts)) converts them in a headless Blender ([convert_model.py](../../tools/editor/server/convert_model.py)) with the fixes you chose (scale, stand it up, turn to face south, origin at its base, material names), optimises and measures the result, and the dialog shows a preview, the size against the wrong-units warnings, and the triangles against the category's budget.
3. **Import:** you fill in the author, the page it came from and its licence; `commit` checks them ([import-rules.ts](../../tools/editor/server/import-rules.ts)).
   - **Refused:** licence text that says non-commercial, no derivatives (every model is converted) or editorial use; the creator's own licence without its words pasted; a missing page. Nothing is written.
   - **Otherwise** it writes what the `asset-licensing` skill asks: the original unmodified in `assets/third-party/<pack>/` with `SOURCE.md` and the licence, the model in `assets/models/`, a catalog entry, and a row under "Imported models" in `assets/CREDITS.md`.

## Testing

- `server/file-api.test.ts`: a real Node server over a temporary folder with a symlink that leads out; every route refuses outside paths.
- `server/import-rules.test.ts`: which licences are refused, the form, the size warnings, `SOURCE.md`, the licence file and the credits rows.
- `state/store.test.ts`, `state/selectors.test.ts`, `state/arrange.test.ts`, `state/clipboard.test.ts`, including a property test: **200 random commands, then undo to the start, give a byte-identical file**. It found the undo-order bug on its first run.
- In Chromium, scripted:
  - opening, saving byte-for-byte, the draft offer
  - swapping a house in the inspector, click and box selection
  - a gizmo turn, a ground drag, undo
  - duplicate, delete, a moving-as-one click, the tape
  - all thumbnails, dragging a house card into place, rebuilding a model with copies placed
  - an OBJ in centimetres imported through the dialog (and a non-commercial one refused)

## Game markers (220n)

[marker-tools.ts](../../tools/editor/ui/marker-tools.ts) adds a **Locations** tab. Each location shows zone, anchor, slot and door counts against the content requirements. Red counts create the missing markers: anchors search clear ground within the zone, and indoor slots use the building footprint; if there is insufficient room the tool reports that instead of placing an invalid standing point. The seven **Place** buttons place a chosen marker at the next ground click. **Markers** toggles the coloured labels and wire boxes. Select a zone or blocker to drag its four ground corners or its top height handle; W/E/R gizmos and the inspector also move, rotate and resize it. Anchors and doors have the inspector's compass facing dial.

[markers.ts](../../tools/editor/state/markers.ts) holds the pure helpers. `markerRequirements` counts content placements, fixed points and outdoor spare slots. `makeMarker` allocates fresh ids and the first unused positive anchor/slot index. `markerSpots` finds positions at least 1.2 m apart and rejects building, path and water exclusions. **Block buildings** uses each whole building's catalog footprint. **Zone from selected building** includes the 2.8 m doorstep strip towards its catalog door. Doors search a clear doorstep position and face away from the building blocker. All operations create commands and undo normally; they never edit content. Markers serialize into the layout and become the game's named nodes when loaded.

## Live checks (220o)

[layout-checks.ts](../../src/game/map/checks/layout-checks.ts) and [scene-rules.ts](../../src/game/map/checks/scene-rules.ts) run in both the editor and the CLI. `npm run map:check` now defaults to the village layout; an explicit `.glb` still uses the original scene reader and the same scene conventions. Rotated zone and blocker tests use their oriented rectangles. Checks cover marker requirements, content ids, spacing, zones, walkable points, linked path edges, asset budgets and credits, whole-building overlaps, and item origins above or below their sampled ground. Footprint overlap is a conservative warning. Paths report metres alongside content minutes; no speed conversion or whole-scene triangle threshold has been defined yet.

The **Problems** tab refreshes 200 ms after an edit. Click a problem to select and frame its entries; **Fix** drops an item to ground or adds a missing anchor as an undoable command. Saving remains allowed and reports the number of outstanding problems. The CLI exits with failure for errors and prints warnings separately.

## Prefabs (220p)

The asset browser's **Prefabs** tab contains cottage yard, market corner and riverside fishing spot starters. Click a card, then ground to place a linked group. **Save selection as prefab** stores models, selected scatter layers and optional markers about a pivot in `assets/models/prefabs/<key>.json`, with a rendered PNG thumbnail. Selecting a linked copy and choosing **Edit definition** opens its local layout in the same graphical editor. Save there to update the definition, then **Return to village**: every linked copy resolves from the new definition. **Refresh linked copies** reloads definitions without reopening. **Unlink** keeps a normal group with independent members. Nested prefab links are refused.

[prefabs.ts](../../src/game/map/prefabs.ts) validates definitions through the layout schema, namespaces member ids per placement, applies transforms, and records the original local anchor transform. `resolvePrefabs` recovers a moved copy's placement from that anchor before applying a changed definition. Removing a definition member removes it from linked copies. Missing definitions leave saved members intact. The game bundles definitions through [prefab-files.ts](../../src/game/map/prefab-files.ts); the editor reads current files through its file API. Prefab edits and play-test snapshots live in the ignored `.drafts` folder.

## Play-testing, stats and screenshots (220q)

**Play** opens an isolated snapshot of the current unsaved layout, including its unsaved height and paint arrays. **Play here** changes that snapshot's player-start marker to the editor camera target projected onto ground. The game opens with `?layout=draft&draft=playtest-…`; only development builds accept this override. The game camera frames that spawn; the player controller will consume the marker when movement is built in phase 16. The editable village and its normal draft are untouched.

**Stats** shows Babylon's active triangle, draw-call and thin-instance counters, CPU frame time and display-limited frame interval. Texture memory is an RGBA8 plus mip estimate, not a GPU heap query. The Stats tab ranks full-density model costs and marks catalog category-budget overruns. **Measure all presets** warms Low, Medium and High for one second each and samples 60 frame intervals, then restores your preset. These intervals include the display's vsync cap; the uncapped measurements in the progress records use a separate browser run. No whole-scene budget is invented where the context has none.

**Screenshot** downloads a PNG rendered without grid, marker meshes, selection or gizmos. HTML labels and panels are outside the rendered scene and never enter it. Put the downloaded image in the relevant socials folder when writing a post.

## Help (220r)

Press **?** or click **Help ?**. The overlay reads shortcut labels from the live shortcut registry and tool descriptions from the actual toolbar titles, so help and tooltips share their source. It also describes mouse and trackpad gestures, brush and drawing controls, and links to the [edit-the-village walkthrough](04-edit-the-village.md).

## Detailed terrain while editing

The viewport now owns [addEnvironment](../../src/game/look/environment.ts#addEnvironment): terrain textures, curved wind grass, animated water, road/bank stones and the outer hill ring replace the previous flat preview. The graphics selector uses the game's tiers: Medium has 2K maps and up to 10,800 grass clumps, High 4K and 18,000, Low omits these extra details. Reduced-motion preferences stop the wind and water.

`Viewport` restores source materials before terrain, feature or model mutations, then refreshes material bindings. It keeps the same terrain material and texture objects across brush dabs and path/river edits. Replaced water materials are released. Texture blending follows paint changes immediately. Grass, stones and hills refresh after a 180 ms pause during a brush or drag, and immediately on committed changes, undo and redo. The environment clock continues across refreshes.

[editorMeadowSurface](../../tools/editor/viewport/meadow-surface.ts#editorMeadowSurface) uses a spatial grid of rotated blocker footprints to keep editor grass out of buildings. It does not build Recast for each brush movement or define gameplay navigation. The game still places its grass using its actual navmesh. The existing path, water and paint masks are shared. Backgrounds and vegetation remain unpickable, so brush and selection rays reach the authored ground and models.

Changing graphics presets, opening another map, reloading models or disposing the viewport releases the previous environment's owned resources and pending decoration timer. Decorations stay outside camera framing and saved layout data. Nothing is baked into the layout by viewing it.
