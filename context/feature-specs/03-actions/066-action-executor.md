# 066 — Action Executor

One entry point for all actions.

## Implementation

1. Create `src/sim/actions/executor.ts` with `performAction(world, actorId, action)`.

2. Dispatch to the right check/exec pair; on rejection emit `action_rejected`.

3. Exhaustive `switch` with a `never` check.

## Scope Limits

- no plans yet

## Check When Done

- every action type is routed
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
