# 356 — Latency Benchmark Tool

Compare models on your machine.

## Implementation

1. `npm run bench:models -- --models a,b` runs 20 fixed decision prompts per model and prints latency and schema-pass rate.

## Scope Limits

- no quality scoring

## Check When Done

- table prints per model
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
