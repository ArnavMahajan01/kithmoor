# 057 — Pick Up

Take an object at the current location.

## Implementation

1. Add `checkPickUp` and `execPickUp` in `src/sim/actions/pick-up.ts`.

2. Reject when not here, hidden, inside a closed container, `heavy`, or hands full.

3. Emit `picked_up`. Takes 1 minute.

## Scope Limits

- no stealing rules (ownership is social, handled by minds)

## Check When Done

- picking up moves placement to `heldBy`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
