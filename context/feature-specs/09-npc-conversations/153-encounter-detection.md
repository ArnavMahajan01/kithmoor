# 153 — Encounter Detection

Notice when two NPCs are at the same place and free.

## Implementation

1. Add `findEncounters(world)` returning pairs of NPCs at the same location, both not busy, not already talking.

2. Deterministic ordering.

## Scope Limits

- no conversation logic

## Check When Done

- tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
