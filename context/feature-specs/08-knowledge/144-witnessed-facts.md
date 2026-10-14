# 144 — Facts from Witnessed Events

Seeing is knowing.

## Implementation

1. Allow facts to declare `witnessedBy` event patterns (e.g. `picked_up` of `obj:relic`).

2. When a matching event happens, every witness learns the fact with source `witnessed`.

## Scope Limits

- no inference chains

## Check When Done

- Tom learns `fact:mara-had-relic` if he sees Mara pick it up
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
