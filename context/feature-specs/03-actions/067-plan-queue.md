# 067 — Plan Queue

NPCs propose several primitives at once; run them in order.

## Implementation

1. Add `plan: Action[]` to `NpcState`.

2. Add `setPlan(world, npcId, actions)` and `advancePlan(world, npcId)` which performs the next action when not busy.

3. If a step is rejected, clear the rest of the plan and emit the rejection.

4. Cap plans at 5 steps.

## Scope Limits

- no interruption yet

## Check When Done

- a 3-step plan completes over several ticks
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
