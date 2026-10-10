# 055 — Move-To Precondition

Can the actor go there?

## Implementation

1. Create `src/sim/actions/move-to.ts` with `checkMoveTo(world, actorId, to)`.

2. Reject unknown locations and unreachable ones.

3. Reject when the actor is already there.

4. Add tests.

## Scope Limits

- no execution

## Check When Done

- each rejection code is covered by a test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
