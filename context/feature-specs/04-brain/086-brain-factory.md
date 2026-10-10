# 086 — Brain Factory

Build the configured brain in one place.

## Implementation

1. Add `createBrain(env, { logger, runId })` returning the adapter wrapped with logging and the queue.

2. Unknown provider → clear error.

## Scope Limits

- no cloud or desktop adapters yet

## Check When Done

- `BRAIN_PROVIDER=mock` works with no network
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
