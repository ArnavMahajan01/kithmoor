# 220i — Asset Browser

Every model in the library, ready to drag into the village.

## Implementation

1. A bottom panel showing the catalog (220c): thumbnails, category tabs (buildings, trees, plants, rocks, props, objects, water and path pieces, prefabs), search by name and tag, and size and triangle count on hover. A favourites row and a recently used row.

2. Drag a thumbnail into the viewport: a ghost follows the ground, the wheel or R rotates it while dragging, and dropping places it (one command). Shift+click a thumbnail to paint copies with repeated clicks.

3. Thumbnails: rendered by the editor from each model with a fixed light and camera, saved to `assets/models/thumbs/`, and re-rendered when a model changes.

4. Each model's details:
   - its source (script, pack or imported file) and licence
   - **Rebuild**, which runs `art:build` for it and reloads it in place without reloading the page
   - **Open in Blender**, which opens its `.blend`
   - **Select all uses**, which selects every place it is used

## Scope Limits

- importing new files is 220j

## Check When Done

- dragging a home into the viewport places it where it is dropped, on the ground
- rebuilding a model after editing its script updates every copy in the viewport
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
