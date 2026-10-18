# 220h — History, Clipboard and Groups

- **Spec:** [220h-history-clipboard-groups.md](../feature-specs/15b-map-editor/220h-history-clipboard-groups.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **Undo and redo (the command core is from 220e):**
  - ⌘Z, and ⇧⌘Z or ⌘Y; toolbar ↶ ↷.
  - **A History tab** in the bottom panel (`ui/bottom-tabs.ts`, `ui/edit-controls.ts`) lists what can be undone and, greyed, what can be redone; clicking an entry jumps there (`EditorStore.undoTo` / redo).
  - One gizmo or ground drag is already one entry (220g).
- **Copy, cut, paste, duplicate, delete (`state/clipboard.ts`, pure):**
  - **Copy** (⌘C) keeps a group with the copy only when all of its items are copied. The copy goes to the system clipboard as tagged JSON, and to the editor's own copy when the clipboard is refused.
  - **Paste** (⌘V) reads the system clipboard first, so pasting into **another layout** works. Pasted things are checked with the layout schema, moved two grid steps, and given fresh ids (`freshId`: the trailing number dropped, then the smallest unused `-n`), with group links following.
  - **Duplicate** (⌘D) copies beside the original and switches to Move.
  - **Delete** (Delete / Backspace) also removes groups it leaves empty.
- **Repeat along a line ("Repeat…"):** n copies, each a set step east and north further on, for fence rows and tree lines (`arrayChanges`).
- **Groups:**
  - ⌘G groups the selected items (named in a dialog) into a new group inside the group they shared; ⌘⇧G ungroups them into their group's parent and removes groups left empty.
  - **Moves as one:** the layout's groups gained `together`. A group made with ⌘G moves as one: a click in the view takes the whole outermost such group (`expandTogether`), and a double-click goes inside it to pick one piece, until the selection is cleared.
  - **Folders stay folders:** plain groups (the old village's Trees, Flowers, Farm) stay folders, so clicking a tree takes one tree. The converter marks the groups made of building pieces, and the three new homes, as moving as one: the chapel, tavern, well and the three cottages. A chain button on each group row in the outliner switches this.
- **Undo puts things back where they stood:** removed entries return to their place in their list, not the end (patches carry an `order`), so undoing a delete doesn't move lines in the file.

## Verified

- `clipboard.test.ts`:
  - fresh ids
  - copying whole and partial groups
  - pasting with fresh ids and moved positions, with groups kept together
  - clipboard text that isn't ours refused
  - delete removing an emptied group
  - group and ungroup
  - repeat with distinct ids
  - a click taking a moving-as-one group unless entered
- **The spec's check, as a property test:** 200 random commands (moves, pastes, deletes, groups, ungroups, repeats, some merged) from the seeded `Rng`, then undo to the start, gives a byte-identical file. **On its first run it found that undoing a delete moved the entry to the end of its list**; fixed with the `order` record.
- In Chromium on the M4 Pro, by keyboard in the real page:
  - ⌘D duplicated a lantern as `square-11`, Delete removed it, and two ⌘Z returned to the saved state
  - a click on one chapel wall selected all 64 chapel pieces; a double-click picked just that wall
- Typecheck and lint clean.
- **Two fixes found while testing:**
  - The draft offer now only appears when the draft was written after the file. Regenerating the layout made an older draft differ.
  - "Discard it" now overwrites the draft, so the question isn't asked again.

## Notes

- `map:to-layout` was run again for the `together` flags. The layout is otherwise the same (468 items, 81 markers).
