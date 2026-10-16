# 178 — Mystery Progress Metric

- **Spec:** [178-progress-metric.md](../feature-specs/11-mystery/178-progress-metric.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/mystery/progress.ts`: `mysteryProgress(world)` = required facts the player holds / all required facts. `recordProgress` keeps one entry per day in `world.mystery.progress` (today's kept up to date), called by `tick`; `progressOn` reads a day.

## Verified

- `progress.test.ts`: 0/4 at the start, 1/4 after one required fact, non-required facts don't count, zero without a mystery, one entry per day updated as it changes.
- `npm run check` passes.

## Notes

- The spec says "track daily in counters"; the daily record lives in `world.mystery.progress`, beside the rest of the mystery's state, rather than in the id counters.
