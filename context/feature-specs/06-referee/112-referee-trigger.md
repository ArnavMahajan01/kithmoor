# 112 — When to Call the Referee

Keep the referee rare.

## Implementation

1. Call the referee only when a decision has unmapped steps, or a `use` has no matching rule.

2. Never for plans that fully mapped and passed pre-check.

3. Count referee calls per day in world counters.

## Scope Limits

- no referee implementation yet

## Check When Done

- mapped plans never trigger a referee call in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
