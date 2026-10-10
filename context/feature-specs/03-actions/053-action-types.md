# 053 — Action Primitive Types

The closed set of things the world can do.

## Implementation

1. Create `src/sim/actions/types.ts` with a discriminated union `Action`: `move_to { to }`, `pick_up { objectId }`, `drop { objectId }`, `give { objectId, to }`, `say { text, to? }`, `use { objectId, targetId? }`, `wait { minutes }`.

2. Add `ActionSchema` in Zod.

3. Add `ActionResult = Result<{ world; events }, Rejection>`.

## Scope Limits

- no execution yet

## Check When Done

- the schema rejects unknown action types
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
