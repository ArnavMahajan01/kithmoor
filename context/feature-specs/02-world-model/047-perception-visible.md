# 047 — Perception: What an Actor Sees

The raw input for an NPC's next decision.

## Implementation

1. Create `src/sim/perception.ts` with `perceive(world, npcId)` returning `{ time, timeOfDay, location, objectsHere, actorsHere, carrying, self }`.

2. Skip objects with the `hidden` property and objects inside closed containers.

3. Add tests.

## Scope Limits

- no speech yet

## Check When Done

- hidden objects never appear in perception
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
