# 220o — Live Checks

- **Spec:** [220o-live-checks.md](../feature-specs/15b-map-editor/220o-live-checks.md)
- **Date:** 2026-10-18
- **Status:** ✅ Done

Moved scene conventions and content facts to `src/game/map/checks/`, retaining compatibility exports for the old GLB tooling. Oriented rectangles handle rotated zones/blockers. Layout checks cover conventions, content references, path edges and walking-distance reports, missing models and credits, category budgets, conservative building overlaps and ground placement. Assembled building groups are exempt from individual-origin ground warnings, since roofs and upper walls are intentionally raised.

Problems refresh within 200 ms, select/frame subjects and expose undoable ground-drop and missing-anchor fixes. Saving remains allowed and reports the problem count. `npm run map:check` defaults to the layout, with explicit GLB support preserved. The village passes with zero errors. Per-rule checks and the existing scene convention tests pass.

No whole-scene numerical triangle budget or physical speed conversion exists in ui-context. This is recorded as an open question in the tracker. Costs and path metres/content-minutes are reported for review, without inventing thresholds. Warnings are not errors.

Final phase verification: `npm run check` passes (212 files, 1,990 tests), `npm run build` passes (existing large-chunk warning), and `npm run map:check` passes with 0 errors and 11 travel-scale review warnings. Browser workflows pass without page errors. No branch change, commit or push.
