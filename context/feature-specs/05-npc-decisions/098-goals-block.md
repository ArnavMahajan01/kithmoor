# 098 — Goals Block

What the NPC is trying to do today.

## Implementation

1. Add `goals: string[]` (≤5) to `NpcState`, initialized from `startingGoals`.

2. Add `goalsBlock(state)`.

3. Goals change only through reflection (memory phase) or the mystery seed.

## Scope Limits

- no goal generation here

## Check When Done

- empty goals render as "No particular plans."
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
