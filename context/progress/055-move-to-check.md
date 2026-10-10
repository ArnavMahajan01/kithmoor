# 055 — Move-To Precondition

- **Spec:** [055-move-to-check.md](../feature-specs/03-actions/055-move-to-check.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/actions/move-to.ts`: `checkMoveTo(world, actorId, to)` returns the route to take (`Result<Route, Rejection>`).
- Rejections: `busy` (still mid-action), `unknown_place`, `already_there`, and `unreachable` (no route in the graph). It throws only if the actor doesn't exist, which would be a bug in the caller.
- Works for villagers and the player.

## Verified

- `move-to.test.ts`: each code is covered by its own test (`unknown_place`, `already_there`, `unreachable` using a place with no paths, `busy` after setting off and with a hand-set busy time); a collected-codes test confirms exactly these three plus `busy`.
- Success returns the same route `findRoute` gives (Mara's cottage → square, 13 minutes). The world is not changed.
- `npm run check` passes.

## Notes

- The `busy` check is here rather than in the spec's list because starting a walk while busy would overwrite the walk in progress. The action executor (066) can reuse it for every action.
