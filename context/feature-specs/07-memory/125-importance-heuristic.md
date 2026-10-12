# 125 — Importance Heuristic

Cheap first-pass importance.

## Implementation

1. Add `heuristicImportance(event, npc)`: +3 involves the player, +3 involves a mystery object, +2 spoken to directly, +2 gift, +1 rejection; base 2; clamp 1–10.

2. Use it when creating observations.

## Scope Limits

- no model scoring yet

## Check When Done

- unit tests for each rule
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
