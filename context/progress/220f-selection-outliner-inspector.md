# 220f — Selection, Outliner and Inspector

- **Spec:** [220f-selection-outliner-inspector.md](../feature-specs/15b-map-editor/220f-selection-outliner-inspector.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **Selecting in the view (`viewport/selection.ts`, `SelectionView`):**
  - A left click picks an item (`LayoutScene.itemAt` on thin instances); Shift or ⌘ adds or removes it.
  - A left drag that starts on empty ground draws a box and selects every item whose middle projects inside it.
  - Clicking empty ground selects nothing; ⌘A selects every item; Esc clears.
  - Locked and editor-hidden items can't be picked in the view; the outliner still selects them.
  - Selected items get gold wire boxes (each model's catalog bounds times the item's matrix, drawn above everything); selected markers get blue ones.
- **Outliner (`ui/outliner.ts`, rows from the pure `outlinerRows` in `state/selectors.ts`):**
  - **Structure:** group folders (nested, built in one pass with each group's members worked out once), ungrouped items in category folders, markers by kind.
  - **Search:** filters names, ids and models into a flat list.
  - **Clicking:** click selects (a folder selects everything in it), Shift / ⌘ toggles, double-click frames it. A pick in the view opens the folder that holds it and scrolls to it.
  - **Renaming:** F2 renames the item; double-clicking a group renames the group.
  - **Each row:**
    - an eye: hides it **in the editor only**; that isn't saved, and the viewport shows it hidden through `setViewHidden`
    - a lock: saved in the layout; it can't be picked or moved in the view
- **Inspector (`ui/inspector.ts`, fields in `ui/fields.ts`):**
  - **One item:** name, model, position (east / up / north), yaw, pitch, roll, scale, uniform size, group, casts shadow, hidden in game, locked, and its triangles, licence and credit.
    - The model choice is grouped by category; swapping keeps the item's place and turn ("replace one house with another").
  - **Several items:** the fields they share, with differing values shown empty as "mixed"; a typed value goes to all of them.
  - **One marker:** its location or object (dropdowns from `src/content`), number, name, position, facing (a compass dial you drag, in 15° steps, Shift for any angle, with a number box), and for zones and blockers their size and yaw.
  - Every edit is one undoable command (`EditorApp.edit`, built on `changeCommand`).
- **`EditorApp` gained:** `edit`, `select` (replace / toggle / add), `focusSelection` (F), `hidden` / `setHidden` / `onHiddenChange`, and the selection view.

## Verified

- `selectors.test.ts`:
  - items in nested groups
  - folder order and depths with some open
  - hidden rows
  - a search over names, ids, models and markers
  - shared values and `omit`
- In Chromium on the M4 Pro, driving the real page:
  - **swapping Mara's cottage for Pip's house** through the inspector's Model field kept its position (−14, 0, 21.58) and yaw, marked the file unsaved, and added "Swap model" to the history (screenshots before and after)
  - **a click** in the view selected Tom's cottage
  - **a box** dragged from the river selected the 14 items in it, with gold boxes, and the inspector showed their shared fields with "mixed" where they differ
  - **a click** on the river (locked land) cleared the selection
- Typecheck and lint clean.

## Notes

- **Box select is a plain left-drag from empty ground**, not Alt+drag as the spec says: Option/Alt+drag already orbits the camera (220e), and a plain drag that starts on an item is kept for moving it (220g).
- **The spec's "notes" field isn't there:** the layout has no notes field, and a display name covers what a note was for here.
- A drag that starts on an item does nothing until 220g.
