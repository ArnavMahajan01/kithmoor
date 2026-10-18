# 220n — Game Markers

Place everything the game reads from the map: zones, anchors, the spawn, doors, object spots and blockers.

## Implementation

1. A tool for every marker kind in the scene conventions (217), each in its own colour with a label, shown only in the editor (toggle):
   - **zones:** boxes with handles on the corners and height
   - **anchors and doors:** with a facing dial
   - **the rest:** the player spawn, object points and slots, and `block:` boxes

2. A Locations panel listing every location in `src/content/locations.ts`, with its zone, anchors, slots and door against what the conventions require (red when short). Clicking a missing marker creates it in the right place.

3. Helpers:
   - block boxes generated around every building from its catalog footprint
   - an indoor location's zone made from its building footprint plus the 2.8 m doorstep strip
   - a row of anchors spaced 1.2 m apart on walkable ground

4. Markers save into the layout. The game turns them into the same named nodes (220d), so 221–225 read them unchanged.

## Scope Limits

- what the game does with markers stays in 221–225

## Check When Done

- deleting and re-making the well's zone and anchors in the editor gives a layout the game accepts
- tests for the requirement counts
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
