# 141 — Fact Registry

All facts in world state.

## Implementation

1. Add `facts: Record<FactId, Fact>` to `WorldState` and `addFact`.

## Scope Limits

- facts are never deleted

## Check When Done

- round-trips through snapshot
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
