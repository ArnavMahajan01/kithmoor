# 201 — Worker Sim Loop

Advance the world on a real-time timer.

## Implementation

1. Use a fixed real-time step (100ms) mapped to game minutes by a speed setting (default 1 game minute per real second).

2. Run `tick` + mind loop; the mind loop never blocks ticking.

## Scope Limits

- no rendering

## Check When Done

- game time advances while model calls are pending
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
