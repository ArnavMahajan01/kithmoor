# 220e — Editor Page and Viewport

- **Spec:** [220e-editor-page.md](../feature-specs/15b-map-editor/220e-editor-page.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **`npm run editor`** opens `tools/editor/index.html`, a dev-only page; Vite never builds it into the game.
  - **Layout:** toolbar on top, outliner left, inspector right, asset browser at the bottom, viewport in the middle, status bar below.
  - **Panels:** resized by dragging their dividers and collapsed from the toolbar; sizes and toggles are remembered in `localStorage`, through `ui/prefs.ts`, which survives storage being unavailable.
  - **UI:** plain DOM with small helpers (`ui/dom.ts`: `h`, `fill`, `toast`, `dialog`) and its own dark theme (`editor.css`).
- **Viewport (`viewport/viewport.ts`):**
  - The village is built by the game's own `createLayoutScene` (pickable), lit by `addLighting` and graded by `addLook`, with a Low / Medium / High switch.
  - **Tilt-shift** is off by default: it is tuned for the game camera, about 110 m away. A toolbar toggle turns it on.
  - **Game camera** (V) looks through the game's own `createOverviewCamera`.
  - **Following the store:** after each command, only the entries it touched are changed in the scene (`touchedIds`). A model placed for the first time is loaded on the way (`viewport/models.ts`, `ModelCache`; a version stamp makes a rebuilt model load fresh). Changes are applied in order through a promise queue. Shadows are drawn again after each change, and the lighting is rebuilt when new templates appear.
  - **Ground overlays (`viewport/grid.ts`):** a metre grid with 10 m lines and the axes, and each location's zone tinted in a colour taken from its name (`locationColour`).
  - **Compass:** turns with the camera.
- **Camera (`viewport/camera-controls.ts`):** our own handlers on an `ArcRotateCamera`, so a left click stays free for selecting.
  - **Trackpad mode** (the default on a Mac): scroll orbits, Shift+scroll pans, pinch zooms.
  - **Mouse mode:** the wheel zooms.
  - **Both:** right-drag orbits (Shift pans), middle-drag pans, Option/Alt+left-drag orbits.
  - **Moving:** the arrows move over the ground (Page Up / Page Down up and down), and W A S D Q E do too while the right button is held. W, E and R stay free for the gizmos (220g).
  - **Home** frames the map.
- **File API (`tools/editor/server/file-api.ts`, registered in `vite.config.ts`, serve only):** list, read, write (atomic: a temporary file, then a rename), open with the system, and run.
  - **Paths:** only inside `assets/maps`, `assets/models`, `assets/third-party`, `assets/CREDITS.md` and `tools/art`. `resolveAllowed` refuses empty, absolute, NUL, backslash and `..` paths, and symlinks that lead out.
  - **Commands:** only from a fixed list (`art:build` with checked names, `art:check`, `map:check`), spawned with an argument array, with their output streamed. The constants shared with the page are in `file-api-paths.ts`.
- **App (`tools/editor/app.ts`):**
  - opens `?file=` (default `assets/maps/village.layout.json`), with an Open dialog listing `assets/maps/*.layout.json`
  - saves with ⌘S through `serializeLayout`
  - autosaves a draft every 30 s while unsaved, to `assets/maps/.drafts/` (gitignored), and offers it back on opening when it differs from the file
  - warns before leaving with unsaved changes
- **State (`tools/editor/state/`):** the command and history core, written now because saving and the dirty mark need it. Spec 220h adds its controls.
  - **Commands** (`commands.ts`): a label and two patches; `changeCommand` computes `before` from the layout, plus `applyPatch`, `mergeCommands` and `touchedIds`.
  - **Store** (`store.ts`): the layout, the selection, the history, `dirty` (worked out from where the last save sits in the history), and listeners.
- **Shortcuts:** in one registry (`ui/shortcuts.ts`), shown in tooltips, for 220r's help overlay. ⌘ is "Mod", so they work as Ctrl elsewhere.

## Verified

- `file-api.test.ts`, on a real Node server over a temporary folder with a symlink planted inside `assets/models` pointing at `src/`:
  - allowed and refused paths
  - read, write, list and 404
  - 403 on every route for everything outside, including the symlink
  - open, and refused commands (`rm`, names with `;`)
- `store.test.ts`:
  - patches add, replace in place and remove, and undo exactly
  - merged steps undo to the start
  - run, undo, redo and the saved point
  - a save point that becomes unreachable makes the file unsaved, also when a drag merges into the saved command
  - the selection keeps only ids that exist
  - a draft loads as unsaved
- In Chromium on the M4 Pro:
  - the editor opens the 468-item village with the game's look, the grid, the zone tints and the compass
  - **saving without changes wrote a byte-identical file** (same MD5 before and after) and the draft
  - a planted, different draft was offered back on opening (screenshot)
- Typecheck and lint clean.

## Notes

- The bottom panel is empty until the asset browser (220i), and the outliner and inspector until 220f.
- The only console message on opening is the browser logging the 404 of the draft check when there is no draft; that 404 is expected.
