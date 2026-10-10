# 106 — Mind Loop

Orchestrate decisions across all due NPCs.

## Implementation

1. Create `src/minds/mind-loop.ts` with `runMindStep(world, brain)`: get `dueThinkers`, call `decide` for each through the queue, apply results in id order.

2. Mark NPCs as `thinking` while their call is pending so they are not scheduled twice.

## Scope Limits

- no distance priority yet (defaults to `far`)

## Check When Done

- results are applied in a deterministic order even when calls finish out of order
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
