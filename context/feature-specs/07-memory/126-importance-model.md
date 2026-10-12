# 126 — Model Importance Scoring

Let the model score memories that the heuristic can't judge.

## Implementation

1. Add prompt `importance@1`: given persona + memory text, return `{ importance: 1–10 }`.

2. Batch up to 10 memories per call at `background` priority.

3. Only score conversation and reflection memories; keep heuristic scores for observations.

## Scope Limits

- never block a decision on scoring

## Check When Done

- mock tests show scores replaced when the call returns
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
