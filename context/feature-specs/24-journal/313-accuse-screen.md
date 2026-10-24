# 313 — Accuse Screen

Make your case.

## Implementation

1. Pick a villager and select supporting clues; confirm dialog warns it's final (except `suspected`).

2. Sends `accuse`.

## Scope Limits

- no free-text argument

## Check When Done

- outcome returns from the sim
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
