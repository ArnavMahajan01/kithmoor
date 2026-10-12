# 130 — Memory Block in the Decision Prompt

Put retrieved memories in front of the model.

## Implementation

1. Add `memoryBlock(memories, now)` with relative times ("this morning", "2 days ago").

2. Insert into the decision prompt; bump to `decision@2`.

3. k = 8 by default.

## Scope Limits

- no beliefs block yet

## Check When Done

- decision snapshot includes memories
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
