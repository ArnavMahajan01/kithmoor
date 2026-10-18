# 220q — Play-Test and Performance

- **Spec:** [220q-playtest-performance.md](../feature-specs/15b-map-editor/220q-playtest-performance.md)
- **Date:** 2026-10-18
- **Status:** ✅ Done

Play writes an isolated current-layout snapshot plus its unsaved ground arrays and opens the real game with `?layout=draft&draft=playtest-…`. Play here changes that snapshot's spawn to the editor camera's ground target. Production ignores draft overrides. Until phase 16 adds a player controller, the camera frames the spawn and there is no walking controller.

Stats reads Babylon's SceneInstrumentation draw-call and CPU frame counters, active triangle and thin-instance counts, and frame interval. Texture bytes are explicitly labelled as an RGBA8+mips estimate. Most expensive full-density catalog models and category overruns are listed. Measure all presets warms and samples each, then restores the original preset. The browser's display cap still applies; uncapped grass measurements are in 220m. A scene budget awaits phase 28.

Screenshot renders a PNG with editor meshes and gizmos hidden, restoring them afterwards. HTML panels never enter the render. In Chromium, an unsaved extra cottage arrived in the play-test snapshot with isolated ground paths, and the game rendered without page errors. The village stayed byte-identical. Clean screenshot inspected and confirmed free of overlays. Dev-only path validation has unit tests.

Counter sources were compared with the installed Babylon Inspector: Active Faces uses `scene.getActiveIndices()/3` and draw calls use the same engine counter exposed by SceneInstrumentation. Preset sampling changes viewport settings without overwriting the user's stored preset.

Final phase verification: `npm run check` passes (212 files, 1,990 tests), `npm run build` passes (existing large-chunk warning), and `npm run map:check` passes with 0 errors and 11 travel-scale review warnings. Browser workflows pass without page errors. No branch change, commit or push.
