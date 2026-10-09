# 042 — World State Aggregate

One object holding the whole simulation.

## Implementation

1. Create `src/sim/world.ts` with `interface WorldState { time; locations; graph; objects; placements; npcs; player; events; counters; rngState }`.

2. Everything in it is plain JSON-serializable data.

3. Add a type test that `JSON.parse(JSON.stringify(world))` round-trips.

## Scope Limits

- no creation logic yet

## Check When Done

- the type contains no classes, functions, Maps, or Sets
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
