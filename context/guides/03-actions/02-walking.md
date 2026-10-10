# Walking (`move_to`)

Covers: specs 055, 056. Files: [move-to.ts](../../../src/sim/actions/move-to.ts), [complete.ts](../../../src/sim/actions/complete.ts), [common.ts](../../../src/sim/actions/common.ts); the finishing step is in [scheduler.ts](../../../src/sim/scheduler.ts). Tests: [move-to.test.ts](../../../src/sim/actions/move-to.test.ts), [scheduler.test.ts](../../../src/sim/scheduler.test.ts), [invariants.test.ts](../../../src/sim/invariants.test.ts). Last updated: 2026-10-10.

## The idea

Walking is the first action that **takes game time**. Mara's cottage to the square is 13 minutes, so:

- at 06:00 she **sets off**;
- from 06:00 to 06:13 she is **walking**: busy, still counted as being at the cottage;
- at 06:13 she **arrives**: now she is at the square.

Her location changes **only when the walk completes**, never at the start. Nothing is "half way along" the path; the world only knows "at the start" and "arrived".

## The three functions

### `checkMoveTo(world, actorId, to)` → `Result<Route, Rejection>`

"Can the actor go there?" It changes nothing. In order, it refuses with:

1. `busy`: the actor is still doing something (or has a walk in progress);
2. `unknown_place`: no such place;
3. `already_there`: they are already at that place;
4. `unreachable`: there is no route in the graph.

Otherwise it returns the **route** (steps and total minutes) from [`findRoute`](../02-world-model/03-locations-and-pathing.md). It throws only if the actor doesn't exist, which would be a bug in the caller.

### `execMoveTo(world, actorId, to)` → `ActionResult`

Runs `checkMoveTo` first; if refused, returns that rejection with the world untouched. Otherwise, in one new world:

| What | Value (Mara to the square at 06:00) |
|---|---|
| `busyUntil` | now + route minutes → 06:13 |
| `pending` | `{ type: "move_to", from: cottage, to: square }` |
| `activity` | `"walking to Village Square"` |
| `location` | **unchanged** (still the cottage) |
| event emitted | `moved` at 06:00, at the cottage, with `to` and `minutes: 13` |

A route that takes **0 minutes** (allowed by the data) finishes at once: both `moved` and `arrived` are emitted and the actor is already at the destination.

### `completeMoveTo(world, actorId)` → `WorldState`

Called when the walk's time is up. It sets the location to the destination, makes the actor idle and free (`busyUntil` and `pending` back to `null`), and emits **`arrived`** stamped with the minute the walk **ended**. It does nothing if the actor isn't mid-walk.

## Who finishes the walk: the clock

`execMoveTo` never finishes anything. [`tick`](../../../src/sim/scheduler.ts) does:

1. Move the clock forward.
2. Find every actor whose `busyUntil` is now or earlier, **in the order they finished** (earliest first; ties go by id).
3. Call `completeAction` for each. `completeAction` ([complete.ts](../../../src/sim/actions/complete.ts)) looks at the actor's `pending` and runs the matching ending (`completeMoveTo` for a walk). An actor who is busy with nothing recorded is simply freed, as before.

Two details matter:

- **The `arrived` event gets the walk's real end time, not the tick's time.** If you tick 90 minutes in one go, Mara's `arrived` event is still stamped 06:13, not 07:30.
- **Order is by finish time.** If Mara (13 min) and Elda (10 min) both set off at 06:00 and you tick 30 minutes, Elda's `arrived` (06:10) is logged before Mara's (06:13). This keeps the log in time order, which the event log requires.

Timeline for Mara:

| Time | Mara's location | `busyUntil` | `pending` | Events so far |
|---|---|---|---|---|
| 06:00 before | cottage | none | none | |
| 06:00 after `execMoveTo` | **cottage** | 06:13 | move to square | `moved` |
| 06:12 | **cottage** | 06:13 | move to square | `moved` |
| 06:13 | **square** | none | none | `moved`, `arrived` |

## What walking changes elsewhere

- **Thinking:** a walker is busy, so `dueThinkers` leaves them out until they arrive.
- **Perception:** until arrival, `perceive` shows the walker their *old* surroundings (they are still at the old place).
- **Invariants:** `checkInvariants` has three rules for a walk in progress: the actor must be busy, must still be where the walk began, and must be heading to a real place. The tick checks them in dev builds and tests.
- **The player** can walk too; the same code handles both.

## The small shared helpers ([common.ts](../../../src/sim/actions/common.ts))

| Function | Job |
|---|---|
| `requireActor(world, id)` | The actor's state, or throw if there's no such actor |
| `updateActor(world, id, changes)` | A copy of the world with one actor's location, activity, busy time, or pending action changed |
| `emit(world, ...events)` | Adds events in order and returns the new world plus the events that were added (with ids) |
| `checkCanAct(world, actor)` | A `busy` rejection if the actor is still doing something (or has a walk pending), else nothing. Every action's check starts with it |
| `startBusy(world, actorId, minutes, activity)` | Makes the actor busy with a label, for actions whose effect already happened. Zero minutes changes nothing |
| `thingPhrase(world, objectId)` | "the candle" for a rejection message, or "that" if there's no such object |
| `clipText(text, max)` | Trims, then cuts to a number of whole characters |
| `ACTION_MINUTES` | How long pick up (1), drop (0), give (0), and say (1) keep the actor busy (a `use` takes its rule's minutes) |

## Limits (on purpose)

- No stops along the way as separate events; the walk is one `moved` and one `arrived`.
- A walk isn't cancelled by an interruption: the villager keeps walking and thinks on arrival ([interruption](06-executor-and-plans.md)).
- The executor and plans call `execMoveTo` for a `move_to` step ([executor and plans](06-executor-and-plans.md)). Nothing chooses a walk on its own yet; the viewer's **Walk to** button, the demo, and the tests do.

## Method notes

- **Check, then execute**, so a refused request can never leave the world half-changed.
- **Busy time plus a recorded `pending` action** is the general mechanism for any action that takes time. Later timed actions (like waiting) will add a variant to `PendingAction` and a branch in `completeAction`; the `switch` ends in `assertNever`, so forgetting one fails to compile.
- **Finish order, not tick order**, for events, so a large time jump can't scramble the log.
- Cost: `checkMoveTo` is dominated by the route search, O((L + E) log E); completing actions in a tick is O(A log A) for A actors.
