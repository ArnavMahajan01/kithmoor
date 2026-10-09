# 050 — World Invariant Checker

Catch impossible states early.

## Implementation

1. Add `checkInvariants(world)` returning a list of violations.

2. Check:
   - every object has exactly one placement
   - no placement cycles
   - every actor is at a known location
   - carry limits are respected
   - event times never go backwards

3. Run it in tests and in dev builds after every tick.

## Scope Limits

- no auto-repair

## Check When Done

- a hand-broken world reports each violation
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
