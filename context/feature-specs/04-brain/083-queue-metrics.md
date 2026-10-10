# 083 — Queue Metrics

See how backed up the brain is.

## Implementation

1. Expose `stats()` on the queue: queued count per priority, in-flight, average latency over the last 50 calls, failure count.

2. Add tests.

## Scope Limits

- no UI

## Check When Done

- stats update as calls finish
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
