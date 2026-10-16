# 189 — Day Summary

- **Spec:** [189-day-summary.md](../feature-specs/12-sim-harness/189-day-summary.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `summarizeDay` and `daySummaryLines`: at each midnight, and for the day a run stops in: model calls (by purpose, failed), avg and p95 latency, decision latency, fallbacks, referee calls, facts learned (not from the seed), rumours created, lies, claims by category with hallucinations caught, mystery progress, director nudges, things villagers did, and STALLED for a day where they did nothing.
- Calls are counted on the game day they were made, from the harness's call logger.

## Verified

- `report.test.ts`; every run prints one summary per day (`runner.test.ts`).
