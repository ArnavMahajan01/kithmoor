# 119 — Rejections Feed Memory

NPCs should learn from failure.

## Implementation

1. Mark `action_rejected` events so the memory phase turns them into observations ("I tried to X but Y").

2. Add a flag `memorable: true` on those events.

## Scope Limits

- no memory store yet

## Check When Done

- the flag is set in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
