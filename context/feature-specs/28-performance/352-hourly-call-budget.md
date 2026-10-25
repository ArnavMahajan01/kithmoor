# 352 — Call Budget per Game Hour

A hard ceiling.

## Implementation

1. Config `maxCallsPerGameHour`; over budget, `far` and `background` calls are deferred.

## Scope Limits

- player calls are never deferred

## Check When Done

- budget holds in a stress test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
