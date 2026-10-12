# 117 — Referee Budget

Cap referee cost.

## Implementation

1. Config `maxRefereeCallsPerNpcPerDay` (default 6).

2. Over budget → treat the unmapped intent as rejected with "You can't quite manage that."

## Scope Limits

- no global budget yet

## Check When Done

- budget resets at the start of each day
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
