# 239 — Paths on the Navmesh

- Spec: [239-navmesh-paths.md](../feature-specs/17-npc-rendering/239-navmesh-paths.md)
- Status: ✅ Done
- Date: 2026-10-19
- Branch: `feature/17-npc-rendering`

## What was done

`src/game/map/paths.ts`: `findPath` asks the navmesh for the string-pulled corners of the walk and `simplifyCorners` keeps a short list (corners within 0.15 m merge, turns under 4° are dropped); `walkPath` stores each corner's distance along it; `pointAlong` finds the point at a distance by binary search. No path means a straight line, so the model still follows the sim. Dev: `?paths` draws every villager's walk as a gold line and `?paths=river,chapel` the path between two places' first anchors.

## Verified

- ✅/note on the check "the path from the river to the chapel goes around buildings and the well (debug line)": in the current layout nothing stands between the river and the chapel anchors (the straight line passes 0.6 m from the west stall, more than the 0.35 m villager radius), so that path is correctly nearly straight. The debug line was drawn and inspected in the browser (`?paths=river,chapel`). `paths.test.ts` checks, on the real layout village, that every half metre of every river-anchor-to-chapel-anchor (and door) path is on walkable ground, and that paths do go round the well (well anchor 1 to 2: 8.2 m for 5.0 m straight) and round buildings (Elda's door to the tavern's), with more than two corners.
- ✅ Unit tests for corner simplification, `pointAlong` and the straight-line fallback.
- ✅ `npm run check` passes (236 test files, 2,077 tests at the end of the phase); `npm run typecheck`, `npm run lint` and `npm run build` pass (the existing chunk-size warning remains).

## Notes

The test helper that loads the layout village into an asset store moved from `world-state.test.ts` into `test-village.ts` (`storeLayoutVillage`) for reuse.
