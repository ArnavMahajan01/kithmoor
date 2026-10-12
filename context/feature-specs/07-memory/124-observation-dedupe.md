# 124 — Observation Dedupe

Don't remember the same boring thing 40 times.

## Implementation

1. Merge consecutive identical observations within 60 minutes into one with a count ("Tom fished (x4)").

2. Never merge observations about the player or about mystery objects.

## Scope Limits

- no summarization model call

## Check When Done

- a long fishing session creates one memory
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
