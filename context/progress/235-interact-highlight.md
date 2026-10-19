# 235 — Interactable Highlight

- Spec: [235-interact-highlight.md](../feature-specs/16-player-movement/235-interact-highlight.md)
- Status: ✅ Done
- Date: 2026-10-19

## What was done

A small emissive gold marker follows the exact `PlayerInteraction.selected` target. Positions are read live; loss of selection hides it. It bobs gently unless reduced motion is enabled. A custom marker-position callback can use model bounds later. One mesh and material, no extra lights, shadows, outline pass or tooltip. Both are disposed with the world.

## Verified

`npm run check` passes (229 files, 2,035 tests), and `npm run build` passes. Tests use the real interaction selector and marker to check live position changes, hiding out of range, bobbing, reduced motion and complete resource cleanup. The final browser check inspects this same marker against a rendered test target.
