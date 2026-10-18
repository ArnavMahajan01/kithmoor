# 220f — Selection, Outliner and Inspector

Pick things, find things, and change their properties by typing.

## Implementation

1. Selection: click to select, Shift+click to add, Alt+drag for box select, Ctrl+A for all, Esc to clear. Selected things are outlined. Clicking selects the whole placed item, not one of its meshes.

2. Outliner (left): every item, grouped by category and by group, and markers by kind. It has a search box, an eye toggle (hide in editor) and a lock toggle (can't be selected or moved) per row. Double-click focuses the camera, F2 renames.

3. Inspector (right): for the selection:
   - name, and position / yaw / scale as number fields (metres, degrees)
   - **model**, with a picker to swap it for another model while keeping its place and rotation (replace one house with another)
   - cast-shadow and notes
   - for markers: their location or object (a dropdown from `src/content`) and a compass dial for `facing`

   With several things selected, it shows the fields they share and edits them all.

4. Editing a field updates the viewport at once and marks the layout unsaved.

## Scope Limits

- no gizmos or undo yet (220g, 220h)

## Check When Done

- swapping Mara's cottage for another home keeps its position and rotation, and saves
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
