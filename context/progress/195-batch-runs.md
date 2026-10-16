# 195 — Batch Runs

- **Spec:** [195-batch-runs.md](../feature-specs/12-sim-harness/195-batch-runs.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `npm run sim:batch -- --seeds 1..10 --days 30` (`tools/sim-cli/batch.ts`, `batch-main.ts`): sequential runs, each folder inside `runs/batch-<date>-<id>/`, then one table (seed, status, outcome, leak day, solved day, hallucination rate, caught, fallbacks, avg latency, decision latency, calls per day, stalled days) with means, and the phase 0 gate lines. Written to `summary.txt` and `batch.json`. The ask-everyone player is the default (`--player-script none` for nobody).

## Verified

- Mock batch, 10 × 30 days: the table prints at the end, 0 crashes, 10/10 solved, about 3 seconds.
- `batch.test.ts` (seeds, table, gate).
