# 353 — Night-Time Batch Work

Do heavy work while the village sleeps.

## Implementation

1. Reflection and importance jobs prefer the 00:00–05:00 window; if the player sleeps, run them during the sleep transition.

## Scope Limits

- no loading screen yet

## Check When Done

- daytime queue has fewer background jobs
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
