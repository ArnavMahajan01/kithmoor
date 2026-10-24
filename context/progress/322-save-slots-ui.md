# 322 — Save Slots UI

Date: 2026-10-25
Status: Done
Branch: feature/25-save-load

The pause menu opens a parchment Save/Load modal with three manual slots and auto, checked day/location/saved-time metadata, empty states and disabled invalid loads. Saving reports success only after the storage commit and metadata refresh. Loading closes the menu and resumes an unfinished world, while a final outcome stays paused. The bridge exposes display summaries instead of hidden world facts. No thumbnails. Async responses are discarded after unmount/feed changes.

The real 3D browser saved then loaded through pause-menu buttons with no page errors and resumed play. UI tests cover four slots, save refresh and the selected load. The first test needed an additional async render flush, corrected without changing the application flow. Full suite passes: 277 files, 2,298 tests. Final typecheck, lint and production build pass, with the existing Babylon chunk warning.

Normal and 1.5× UI-scale browser checks at 1280×720 found a shared percentage/grid height issue. Modals now use a dynamic-viewport maximum and scrollable body. Rechecks: normal bounds top 20/bottom 708, enlarged top 30/bottom 702, no horizontal overflow and vertical scrolling available. Cards retain 16×24 scaled padding (24×36 enlarged). Guide, story and foundation guide updated. Existing videos remain unchanged.
