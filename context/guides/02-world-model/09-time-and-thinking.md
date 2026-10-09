# Time, Thinking, and the Invariant Checker

Covers: specs 050, 051, 052. Files: [scheduler.ts](../../../src/sim/scheduler.ts), [think-schedule.ts](../../../src/sim/think-schedule.ts), [invariants.ts](../../../src/sim/invariants.ts). Tests: [scheduler.test.ts](../../../src/sim/scheduler.test.ts), [think-schedule.test.ts](../../../src/sim/think-schedule.test.ts), [invariants.test.ts](../../../src/sim/invariants.test.ts). Last updated: 2026-10-10.

## What it is for

Three small jobs that keep the simulation moving and honest:

1. **Move the clock forward** and free anyone whose action has finished (`tick`).
2. **Say who should think now** (`dueThinkers`) and **decide when each villager thinks next** (`scheduleNextThink`).
3. **Catch impossible states** (`checkInvariants`).

The scheduler **never calls a language model**. It only reports "these villagers are due". Whoever runs the game loop (later: the minds layer) decides what to do with that.

## `tick(world, minutes, options?)`

Advances the world's clock and returns a new world. Steps:

1. Compute the new time with `advanceTime` (negative or fractional minutes throw).
2. For every villager and the player: if they have a `busyUntil` that is now in the past or exactly now, the action has **finished**, so set `busyUntil` to `null` and `activity` back to `"idle"` (`finishAction`).
3. In a dev build or test, run `assertInvariants` on the result and throw if anything is wrong. `{ checkInvariants: false }` turns that off (the viewer uses this so a hand-broken world can still be stepped and inspected).

It emits no events yet; what a finished action *leaves behind* is for the actions phase to decide.

Cost: time O(A) for A actors, plus the invariant check in dev. The properties tested: deterministic; ticking 20 then 25 minutes equals ticking 45; other villagers and the rest of the world are untouched.

## `dueThinkers(world)`

Returns the ids of villagers who are **due** and **free**:

- due: `nextThinkAt` is now or earlier, and
- free: not busy (`busyUntil` is `null` or already passed).

The result is **sorted by id**, so ties always come out in the same order (determinism). This matters: with three villagers due at once, "who goes first" must never depend on the order they were stored.

## `scheduleNextThink(world, npcId, reason)`

Sets when a villager is next due. The reason decides the gap, and **all gaps live in one config object**, `THINK_SCHEDULE.gapMinutes` ([think-schedule.ts](../../../src/sim/think-schedule.ts)):

| Reason | Gap | When it's used |
|---|---|---|
| `thought` | **30 minutes** | The villager has just finished thinking: normal pace |
| `plan_finished` | 0 (now) | Their plan is done: think again right away |
| `spoken_to` | 0 (now) | Someone spoke to them: respond right away |

So a villager who was spoken to is due immediately, and on the next tick too (unless they're busy). Changing the pace means editing three numbers in one place. It throws a `RangeError` for an unknown villager.

A typical rhythm in the demo and viewer: everyone thinks → `thought` → nobody is due for 30 minutes → time passes → everyone is due again; meanwhile someone gets `spoken_to` → only they are due straight away.

No "think less often when far from the player" yet; that is the performance phase.

## The invariant checker: `checkInvariants(world)`

Returns a list of messages, one per violation. **An empty list means the world is sound.** It only reports; it never repairs. The rules:

| Rule | Example message |
|---|---|
| Every object has exactly one placement, and every placement belongs to an object | `obj:orphan has no placement` · `obj:ghost is placed but is not a known object` |
| No placement cycles | `placement cycle: obj:basket is inside obj:reliquary is inside obj:basket` |
| Placements point at real places, villagers, and containers; containers aren't over capacity | `obj:lantern is held by unknown npc:nobody` |
| Every actor is at a known location | `player is at unknown location loc:atlantis` |
| Each villager's state is stored under its own id | `villager npc:tom has a state with id npc:mara` |
| Nobody carries more than 6 | `npc:tom carries 7 items but the limit is 6` |
| Event times never go backwards | `event times go backwards: evt:1 at Day 1, 06:40 comes before evt:2 at Day 1, 06:39` |

It reuses `validatePlacements` and `missingPlacements` for the placement rules, counts carried items in one pass, and returns messages in a fixed order so the same broken world always gives the same list.

`assertInvariants(world)` is the throwing version: one error listing all the problems.

Where it runs:

- inside `tick` in dev builds and tests (so the moment something breaks, you know),
- in [invariants.test.ts](../../../src/sim/invariants.test.ts), which builds a hand-broken world for each rule,
- on the viewer's **Invariants** panel after every action.
