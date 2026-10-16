# 181 — Accusation

The player names the culprit.

## Implementation

1. `accuse { npc, factIds }` compares with `solution`: correct culprit + all required facts known → `solved`; correct culprit, missing evidence → `suspected` (NPCs react, game continues); wrong → `wrong`.

2. Emit an `accusation` event.

## Scope Limits

- one final accusation per run; `suspected` doesn't count as final

## Check When Done

- tests for all outcomes
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
