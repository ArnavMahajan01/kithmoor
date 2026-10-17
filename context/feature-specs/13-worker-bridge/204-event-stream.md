# 204 — Event Stream

Push new events to the main thread.

## Implementation

1. After each tick, post new events (batched).

2. Include speech, thoughts (for inspector), and property changes.

## Scope Limits

- no filtering by visibility yet

## Check When Done

- events arrive in order
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
