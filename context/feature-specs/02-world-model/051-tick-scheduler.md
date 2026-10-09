# 051 — Tick Scheduler

Advance time and find which NPCs need to think.

## Implementation

1. Create `src/sim/scheduler.ts` with `tick(world, minutes)` that advances time and completes finished actions.

2. Add `dueThinkers(world)` returning NPC ids whose `nextThinkAt` has passed and who are not busy.

3. Order ties by id for determinism.

## Scope Limits

- the scheduler never calls a model; it only reports who is due

## Check When Done

- ticking is deterministic in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
