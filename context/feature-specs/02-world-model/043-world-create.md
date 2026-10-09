# 043 — Create World from Content

Build a starting world from content data and a seed.

## Implementation

1. Add `createWorld({ seed, locations, edges, objects, placements, npcs })` in `src/sim/world.ts`.

2. Start time at Day 1, 06:00. Place each NPC at home. Place the player at `loc:square`.

3. Initialize counters and RNG state from the seed.

4. Add tests.

## Scope Limits

- no mystery seed yet

## Check When Done

- two worlds created with the same seed are deep-equal
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
