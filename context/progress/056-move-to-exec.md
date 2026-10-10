# 056 — Move-To Execution

- **Spec:** [056-move-to-exec.md](../feature-specs/03-actions/056-move-to-exec.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `execMoveTo(world, actorId, to)`: runs the check, then makes the actor busy until now plus the route's minutes, records what is in progress, sets their activity to "walking to <place>", and emits a `moved` event (at the start, at the place they left). Their location does not change yet.
- To remember the walk, `ActorState` gained `pending: PendingAction | null` (`{ type: "move_to", from, to }`). `createNpcState` and `createWorld` start it at `null`.
- `tick` now finishes actions with `completeAction` (`src/sim/actions/complete.ts`): a finished walk puts the actor at the destination, frees them, and emits `arrived` stamped with the minute the walk ended, even when one tick jumps past it. Actors who finish in the same tick are handled in the order they finished, ties by id, so the log stays in time order. A busy actor with nothing recorded is simply freed, as before.
- A route that takes no time finishes at once (both `moved` and `arrived` are emitted).
- `checkInvariants` gained rules for a walk in progress: the actor is busy, is still where the walk began, and is heading to a real place.
- Shared helpers in `src/sim/actions/common.ts`: `updateActor`, `requireActor`, `emit`.

## Verified

- `move-to.test.ts` with the scheduler: after setting off, the location is unchanged; one minute before the end it is still unchanged; at the end it is the destination. This is the spec's check.
- `arrived` has the right time, place, and `from`, even when the tick overshoots by 77 minutes. Two walks ending in one tick come out in finish order; a tie goes by id.
- A walker is out of the due-to-think list until they arrive, sees their old surroundings until then, can walk again straight after, and the invariants hold on every step. The player can walk. Ticking is deterministic (20 + 25 minutes equals 45).
- `invariants.test.ts` covers the three new rules. `npm run check` passes (425 tests).

## Notes

- No intermediate stops as separate events (per the spec's scope limits).
- Nothing in the real game loop calls this yet; the plan queue (067) and executor (066) will. The viewer's Walk to button and the demo use it (056b).
- The 051 tick, 037/040 actor state, and 050 invariant records were affected; their guides were updated.
