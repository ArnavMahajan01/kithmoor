# 220r — Editor Handbook

- **Spec:** [220r-editor-handbook.md](../feature-specs/15b-map-editor/220r-editor-handbook.md)
- **Date:** 2026-10-18
- **Status:** ✅ Done

Help (?) reads the actual toolbar titles and shortcut registrations, plus pointer/drawing instructions. Browser coverage assertion verified all 30 registered shortcut ids and all 49 toolbar controls appear. It links to the guide map's editor walkthrough. A first browser run caught an invalid dataset property preventing the overlay from opening; fixed and rerun successfully.

The guides now cover ground/paths/water/scatter and an edit-the-village workflow: import, place, arrange, paint, markers, checks, prefabs, play and screenshots. Both new guides have story entries, guide-map scenes, executable walkthroughs and quizzes. Existing map walkthrough references follow the moved shared checker functions. Architecture, overview, guide index and file map updated. ui-context already states the layout is the source, Blender makes models and the editor places them.

Final phase verification: `npm run check` passes (212 files, 1,990 tests), `npm run build` passes (existing large-chunk warning), and `npm run map:check` passes with 0 errors and 11 travel-scale review warnings. Browser workflows pass without page errors. No branch change, commit or push.
