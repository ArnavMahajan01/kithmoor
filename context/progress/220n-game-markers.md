# 220n — Game Markers

- **Spec:** [220n-game-markers.md](../feature-specs/15b-map-editor/220n-game-markers.md)
- **Date:** 2026-10-18
- **Status:** ✅ Done

Seven marker placement tools, colour labels and wire boxes, selectable marker posts, box corner and height handles, inspector facing dials, Locations counts and creation of missing markers. Building-footprint blockers and indoor zones with 2.8 m doorstep strips. Helpers allocate unique ids and anchor/slot indexes and find spaced spots on clear ground. All edits are commands.

Verified content requirement counts and numbering/spacing in unit tests. In the browser, removed the well's zone and anchors, restored its zone, generated four anchors, checked 4/4 and undid the edits back to the original layout. No page errors; screenshot inspected. Browser writes were intercepted, so no test edits were saved. Full check: 208 files, 1,975 tests, typecheck and lint pass.

Guide: `guides/15b-map-editor/02-the-editor.md`, Game markers section.

Final phase verification: `npm run check` passes (212 files, 1,990 tests), `npm run build` passes (existing large-chunk warning), and `npm run map:check` passes with 0 errors and 11 travel-scale review warnings. Browser workflows pass without page errors. No branch change, commit or push.
