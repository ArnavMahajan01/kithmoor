# 056 — Move-To Execution

Walk along the route over game time.

## Implementation

1. Add `execMoveTo` that sets `busyUntil` to now + route minutes and emits a `moved` event.

2. When the scheduler completes the move, set the location and emit `arrived`.

3. Add tests with the scheduler.

## Scope Limits

- no intermediate stops as separate events

## Check When Done

- the actor's location changes only when the move completes
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
