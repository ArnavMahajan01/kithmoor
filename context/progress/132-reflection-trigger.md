# 132 — Reflection Trigger

- **Spec:** [132-reflection-trigger.md](../feature-specs/07-memory/132-reflection-trigger.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/memory/reflection-jobs.ts`: `WorldState.reflections` holds each villager's latest job (`npcId`, `day`, `status` queued / done / failed, `questions`). `queueDueReflections` (called at the end of every `tick`) queues one when a villager is asleep from 18:00 on, or it is 23:00 or later (or before dawn), and they have no job for this reflection day. `reflectionDay` runs dawn to dawn. `queuedReflections`, `setReflectionQuestions`, `finishReflection`.
- `isSleeping` in `needs.ts` is now exported.
- The model work runs at `background` priority in `runReflections` (minds).

## Verified

- `reflection-jobs.test.ts` (12 tests): days, bedtime, 23:00, no jobs for naps, one job per villager per day even after it finished, and three days of ticking give exactly one job per villager per day (spec check); the checker catches a job for a future day.
- `npm run check` passes.

## Notes

- A daytime nap doesn't count as bedtime, so it can't use up the night's reflection. The spec says "when an NPC starts sleeping"; this limits that to the evening on.
- Queuing a job emits no event, like the referee call counts: it is bookkeeping, and the reflection's results are memories.
