# 011 — Seeded RNG

Deterministic randomness for the simulation.

## Implementation

1. Create `src/shared/rng.ts` with a small seeded generator (e.g. mulberry32 or sfc32).

2. Expose `createRng(seed)` returning `{ next(): number, int(min, max), pick(array), state(): number[] }` and `restoreRng(state)`.

3. Add tests: same seed → same sequence; restored state continues the same sequence.

## Scope Limits

- don't use it anywhere yet

## Check When Done

- RNG state can be saved and restored exactly
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
