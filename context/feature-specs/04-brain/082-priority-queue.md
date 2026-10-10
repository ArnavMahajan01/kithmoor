# 082 — Priority Queue

One queue for all model calls.

## Implementation

1. Create `src/brain/queue.ts` wrapping any `Brain` as a `Brain`.

2. Order by priority, then by arrival.

3. Config `maxConcurrent` (default 1).

4. Drop a queued request if its signal aborts before it starts.

## Scope Limits

- no fairness beyond priority + FIFO

## Check When Done

- a `player` request jumps ahead of queued `far` requests in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
