# 220g — Move, Rotate, Scale

- **Spec:** [220g-transform-tools.md](../feature-specs/15b-map-editor/220g-transform-tools.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **The transform tool (`viewport/transform-tool.ts`, `TransformTool`):**
  - Babylon's gizmos (`GizmoManager`, made once, attached by hand) drag a proxy node at the selection's middle.
  - **Each drag frame** works out the proxy's change since the drag began: a move, a turn (`inverse(start) × now`, applied after each thing's own turn), or a scale. That change goes to every selected unlocked item and every selected marker, as a **preview** straight into the layout scene (`Viewport.preview`), not the store.
  - **The drag's end** is one command ("Move", "Turn 3", "Scale").
  - Markers move too; a turn turns their facing or yaw, and scaling resizes zone and blocker boxes.
- **Choices:**
  - **Tools:** Q select only, W move, E turn, R scale. While the right button is held these keys fly the camera instead (`CameraControls.flying`).
  - **Axes:** local (follow the item) or world.
  - **Pivot:** the selection's middle, or each thing about its own middle.
  - **Snapping:** grid 0.25 / 0.5 / 1 / 2 m, angle 5 / 15 / 45 / 90°, scale in steps of 0.1; Shift+S switches it on or off, and **holding Ctrl flips it for one drag**.
  - **"On ground":** keeps each thing at its height above the ground while moving (the ground is found by a ray down onto the `nav:` surfaces).
  - All choices are remembered.
- **Dragging an item across the ground:** a left drag that starts on an item (it is selected first if it wasn't) moves the selection across a level plane under the cursor, with the same snapping and "on ground".
- **Drop to ground:** End stands the selection on the ground; Shift+End also tilts items to the slope (pitch and roll from the ground's normal).
- **Arranging (`state/arrange.ts`, pure), from the toolbar:**
  - **line up:** the same east–west or north–south position, at the middle
  - **space evenly:** between the first and the last on an axis
  - **face a point:** `yawTowards`; at yaw θ a model's front points along (−sin θ, −cos θ); click the point
  - **jitter:** a random turn and a 0.85–1.15 size from the seeded `Rng`, so the same press repeats
- **Measuring tape (M or "Tape"):** click two points. It shows the distance on the ground and an estimate in game minutes at the village's own scale: `minutesPerMetre` is the median, over the sim's location edges, of each edge's minutes divided by the distance between its two zones' middles.
- **Clicking a point on the ground** for the tape and face-a-point is a one-shot request that takes the next left click before selection and the camera; Esc cancels.
- **The toolbar** now wraps onto a second row instead of scrolling.

## Verified

- `arrange.test.ts`:
  - grid snapping and angle wrapping
  - a row lined up at its middle
  - **five fences spaced evenly** between the first and last (unordered input, ends kept)
  - facing south, north, east and west, and a house turning to face the square
  - jitter repeats for the same seed, within its ranges
  - game minutes per metre from edges and zones (an edge to a missing zone ignored)
- In Chromium on the M4 Pro, driving the real page:
  - **a lantern turned a quarter turn** through the turn gizmo's proxy went from yaw 0 to 90 in place ("Turn")
  - **Tom's cottage dragged with the mouse** moved 5.5 m east on the 0.5 m grid in one "Move" (its height followed the path's surface, 0.03 m)
  - two undos brought both back, and the file counted as saved again
  - the move gizmo shows on the selection (screenshot)
  - the tape measured 32.4 m ≈ 12.4 game minutes
- Typecheck and lint clean.

## Notes

- **Scaling a turned item** scales along its own axes as the gizmo shows them only for yaw 0; for a turned item a non-uniform scale follows the world axes. Uniform scaling, the usual case, is exact.
- The minutes estimate is only as good as where the zones stand; the real walking speed comes with movement in phase 16.
