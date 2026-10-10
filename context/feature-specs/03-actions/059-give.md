# 059 — Give

Hand an object to someone at the same place.

## Implementation

1. Add `checkGive` and `execGive`.

2. Reject when the recipient is not here or has hands full.

3. Emit `gave`. The recipient's acceptance is automatic in phase 0.

## Scope Limits

- no refusing gifts yet (open question in tracker)

## Check When Done

- placement moves from giver to recipient
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
