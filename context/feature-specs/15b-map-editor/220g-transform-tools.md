# 220g — Move, Rotate, Scale

Move, rotate and scale things directly in the viewport, and line them up.

## Implementation

1. Gizmos: W move, E rotate, R scale, with a local / world toggle and a pivot choice (each item's own, or the selection's centre). Dragging a selected item on the ground moves it without the gizmo.

2. Snapping:
   - **grid:** 0.25, 0.5, 1 or 2 m
   - **angle:** 5, 15, 45 or 90°
   - **toggle:** hold Ctrl to flip snapping
   - **ground:** "drop to ground" (End), and "stay on ground" while dragging
   - **slope:** "align to slope" for rocks and logs

3. Arranging rows:
   - align the selection on east-west or north-south
   - distribute evenly between the first and last
   - face a point: turn every selected item to face it, e.g. houses facing the square
   - random rotation and scale jitter, for natural-looking trees

4. A measuring tape: the distance between two clicked points, and a walking-time estimate at villager speed, to check paths against the sim's 5–20 minute edges.

## Scope Limits

- undo comes in 220h

## Check When Done

- a tree rotated 90° with snapping saves yaw 90; a row of five fences distributes evenly
- unit tests for snapping, align, distribute and face-a-point
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
