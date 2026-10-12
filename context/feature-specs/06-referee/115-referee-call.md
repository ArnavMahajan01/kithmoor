# 115 — Referee Call

Run the referee.

## Implementation

1. Add `referee(world, npcId, intent, brain)` returning the verdict or an error.

2. Priority matches the NPC's decision priority.

## Scope Limits

- no world changes

## Check When Done

- works with the mock brain
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
