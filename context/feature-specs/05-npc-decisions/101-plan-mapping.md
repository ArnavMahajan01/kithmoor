# 101 — Map Proposed Plan to Actions

Turn a model plan into sim actions.

## Implementation

1. Add `mapPlan(proposed, world, npcId)` returning `{ actions: Action[]; unmapped: ProposedStep[] }`.

2. Unresolvable names go to `unmapped`.

3. Stop mapping at the first unmapped step (order matters).

## Scope Limits

- no referee here

## Check When Done

- tests cover a fully mapped plan and one with a bad name
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
