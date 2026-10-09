# 050 — World Invariant Checker

- **Spec:** [050-world-invariants.md](../feature-specs/02-world-model/050-world-invariants.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/invariants.ts`: `checkInvariants(world)` returns one message per violation (empty means sound), in a fixed order. `assertInvariants(world)` throws one error listing them all.
- It checks: every object has exactly one placement (and every placement an object); no placement cycles; placements point at real locations, villagers, and containers; containers within capacity; every actor is at a known location; carry limits (6) are respected; event times never go backwards.
- Also checks that each villager's state is filed under its own id. It never repairs anything.
- `tick` runs `assertInvariants` after every tick in dev builds and tests (051).

## Verified

- `invariants.test.ts`: a fresh world and a world after normal changes have no violations.
- A hand-broken world reports each violation: an object without a placement, a placement without an object, a cycle, an actor (villager and player) at an unknown location, a mis-filed state, seven items held (six is fine), a holder that doesn't exist, and backwards event times. Several at once come out together, in the same order every time.
- `npm run check` passes.

## Notes

- No auto-repair (per the spec's scope limits).
