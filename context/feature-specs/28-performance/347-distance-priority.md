# 347 — Distance-Based Priority

Nearby NPCs think first.

## Implementation

1. NPCs at the player's location or adjacent → `near`; others → `far`.

2. Pass priority through the mind loop.

## Scope Limits

- no LOD yet

## Check When Done

- queue shows `near` calls served first
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
