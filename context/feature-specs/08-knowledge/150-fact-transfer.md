# 150 — Fact Transfer by Speech

Listeners learn real facts from valid claims.

## Implementation

1. For valid claims, every listener at the location learns the fact with source = speaker.

2. `believed` depends on listener trust in the speaker (trust ≥ 0 → true).

## Scope Limits

- no lie detection by NPCs

## Check When Done

- Elda learns a fact when Tom tells her
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
