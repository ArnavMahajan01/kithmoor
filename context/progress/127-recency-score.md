# 127 — Recency Score

- **Spec:** [127-recency-score.md](../feature-specs/07-memory/127-recency-score.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/memory/recency.ts`: `recencyScore(memory, now, decayPerHour)` = `decay ^ game hours since`, fractions of an hour included; a memory stamped after now counts as now. `MEMORY_CONFIG.recencyDecayPerHour` = 0.995 in `src/sim/memory/config.ts`.

## Verified

- `recency.test.ts` (5 tests): a memory from now scores 1.0 (spec check); one hour gives 0.995, half an hour its square root, a day 0.995²⁴; older is lower; a decay outside (0, 1] throws.
- `npm run check` passes.
