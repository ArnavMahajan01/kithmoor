# 179 — Director: Stall Detection

Notice when nothing is moving.

## Implementation

1. Create `src/sim/director/stall.ts`: stalled if progress hasn't changed for N days (config 2) and it's after day 2.

## Scope Limits

- no action

## Check When Done

- tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
