# 052 — Next Think Time

- **Spec:** [052-think-schedule.md](../feature-specs/02-world-model/052-think-schedule.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/think-schedule.ts`: `scheduleNextThink(world, npcId, reason)` with reasons `thought`, `plan_finished`, and `spoken_to`.
- `THINK_SCHEDULE.gapMinutes` is the one config object: `thought` 30 minutes, `plan_finished` 0, `spoken_to` 0 ("think now").
- After a `thought` it also sets `lastThinkAt` to now, which is what perception uses to decide which speech is new.
- An unknown villager throws `RangeError`.

## Verified

- `think-schedule.test.ts`: a villager who was spoken to is due on the next tick (and straight away); a finished plan is due now; after a normal think they are not due until 30 minutes later.
- Also covered: the gap rolls over midnight, other villagers and the world are untouched, and the result is deterministic.
- `npm run check` passes.

## Notes

- No distance-based throttling yet (per the spec's scope limits; that is the performance phase).
