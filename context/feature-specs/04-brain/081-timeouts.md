# 081 — Timeouts

Slow calls must end.

## Implementation

1. Wrap every call in a timeout (default 20s, config per priority).

2. Combine the timeout with the caller's `AbortSignal` using `AbortSignal.any`.

## Scope Limits

- no queue yet

## Check When Done

- a stubbed slow fetch returns a timeout error
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
