# 220p — Prefabs

- **Spec:** [220p-prefabs.md](../feature-specs/15b-map-editor/220p-prefabs.md)
- **Date:** 2026-10-18
- **Status:** ✅ Done

Validated prefab files reuse the layout schema with local positions. Selection saves models, scatter and optional markers about a pivot. Placements namespace ids and create linked groups with anchor metadata, so refreshed definitions preserve moved, rotated and scaled placement. Deleted definition members disappear from linked copies. Unlink retains independent members and a normal group. Nested links are refused.

Prefab definitions open in the regular graphical editor via an isolated `.drafts/prefab-edit-…` layout. Saving writes the definition; returning to the village resolves all linked copies. The game resolves bundled definitions before loading models. Missing definitions preserve the layout's saved members. The bottom asset browser has a Prefabs tab, placement cards and rendered PNG thumbnails. Starter definitions: cottage yard, market corner and riverside fishing spot.

Unit tests verify pivot transforms, compact scatter, schema roundtrips, update after serialization, moved-copy preservation, deletion and unlink. Browser validation covers thumbnails and placement/editing flows. Guide: `guides/15b-map-editor/02-the-editor.md` and `04-edit-the-village.md`.

Graphical browser verification created a temporary definition, edited and saved it in the normal editor, reopened a temporary village with two linked copies, and confirmed both updated. All test files were cleaned up. Whole-group movement carries linked scatter and markers in the same undoable command. Clipboard copies receive independent placement ids and scatter; deletion removes linked members. Starter thumbnails were visually checked and the camera framing corrected to avoid cropping a stall canopy.

Final phase verification: `npm run check` passes (212 files, 1,990 tests), `npm run build` passes (existing large-chunk warning), and `npm run map:check` passes with 0 errors and 11 travel-scale review warnings. Browser workflows pass without page errors. No branch change, commit or push.
