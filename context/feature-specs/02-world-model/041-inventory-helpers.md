# 041 — Inventory Helpers

Read what an actor is carrying.

## Implementation

1. Add `inventoryOf(world, actorId)` returning held object ids (derived from placements).

2. Add `isHolding(world, actorId, objectId)`.

3. Add a carry limit constant (6 items) and `canCarryMore`.

## Scope Limits

- no pick up or drop yet

## Check When Done

- inventory is derived, never stored twice
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
