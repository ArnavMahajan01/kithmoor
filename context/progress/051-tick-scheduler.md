# 051 — Tick Scheduler

- **Spec:** [051-tick-scheduler.md](../feature-specs/02-world-model/051-tick-scheduler.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/scheduler.ts`: `tick(world, minutes, options?)` advances the clock (rolling over days) and completes finished actions: any actor whose `busyUntil` has passed becomes free and returns to idle. It emits no events yet.
- `dueThinkers(world)` returns villagers whose `nextThinkAt` has passed and who are not busy, sorted by id so ties break the same way every time.
- After each tick it runs `assertInvariants` when `isDevBuild()` is true; `{ checkInvariants: false }` turns that off.
- The scheduler never calls a model; it only reports who is due.

## Verified

- `scheduler.test.ts`: ticking is deterministic: the same world and minutes give the same result, and ticking in two steps equals ticking once.
- Also covered: midnight rollover; bad minutes; actions finishing exactly on time (villagers and the player); other actors and the rest of the world untouched; the world isn't changed; broken worlds throw in dev and pass with the check off; busy, future, past, and tie cases for `dueThinkers`.
- `npm run check` passes.
