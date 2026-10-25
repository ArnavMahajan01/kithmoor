# 354 — Adaptive Time Scale

Slow time when the model falls behind.

## Implementation

1. If `near` NPCs wait for decisions longer than X real seconds, scale game speed down (min 0.5×) until caught up; show a subtle HUD hint.

## Scope Limits

- never pause fully

## Check When Done

- time slows in a slow-mock test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
