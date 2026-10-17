# 199 — Worker Protocol Types

Typed messages between main thread and worker.

## Implementation

1. Create `src/bridge/protocol.ts` with `ToWorker` (`init`, `command`, `setSpeed`, `pause`, `resume`, `requestSnapshot`, `save`, `load`) and `FromWorker` (`ready`, `snapshot`, `events`, `thinking`, `error`, `saved`).

2. Zod schemas for both.

## Scope Limits

- no worker yet

## Check When Done

- exhaustive switch tests
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
