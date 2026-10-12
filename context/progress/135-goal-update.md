# 135 — Goal Update After Reflection

- **Spec:** [135-goal-update.md](../feature-specs/07-memory/135-goal-update.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `plan-day@1` → `@2` (with 139): who the villager is, today's goals, pinned goals, the last 3 reflections and tonight's insights; reply `{ goals (≤5), opinionOfPlayer }`.
- `src/sim/goals.ts`: `mergeGoals` (pinned first, blanks and repeats dropped, each cut to 120 characters, at most 5), `setGoals`, `pinGoals`. `NpcState.pinnedGoals` (empty at start); the checker rejects a pinned goal missing from the goals.
- `applyReflection` replaces the goals. `runReflections` runs every queued job in id order; `runBackgroundWork` = reflections, then importance scoring, then forgetting vectors of pruned memories.

## Verified

- `goals.test.ts` (6 tests) and `reflect.test.ts`: pinned goals survive a goal update (spec check); goals stay unchanged when the step fails; `runReflections` order.
- `npm run check` passes.

## Notes

- Nothing pins goals yet; the mystery seed (173) will call `pinGoals`.
