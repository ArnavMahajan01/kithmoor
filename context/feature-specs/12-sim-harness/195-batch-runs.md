# 195 — Batch Runs

Measure behavior across seeds.

## Implementation

1. Add `npm run sim:batch -- --seeds 1..10 --days 30` writing one summary table (seed, leak day, solved day, hallucination rate, fallbacks, avg latency).

## Scope Limits

- sequential runs only

## Check When Done

- table prints at the end
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
