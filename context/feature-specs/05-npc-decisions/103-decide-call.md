# 103 — Decide Call

Run one decision for one NPC.

## Implementation

1. Create `src/minds/decide/decide.ts` with `decide(world, npcId, brain, signal)`.

2. Build the prompt, call `brain.think` with `DecisionSchema` and a priority passed in.

3. Return the decision or an error result.

## Scope Limits

- no world mutation here

## Check When Done

- works end to end with the mock brain
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
