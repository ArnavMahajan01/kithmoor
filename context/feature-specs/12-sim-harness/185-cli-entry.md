# 185 — Harness Entry Point

Replace the stub with a real runner.

## Implementation

1. `tools/sim-cli/main.ts`: create world from content + relic seed, create brain from env, loop `tick` + `runMindStep` until the target day.

2. Tick size 10 game minutes.

## Scope Limits

- no args yet

## Check When Done

- `npm run sim` runs 1 day with the mock brain
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
