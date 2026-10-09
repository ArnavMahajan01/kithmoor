# 035 — Container Objects

Objects that can hold other objects.

## Implementation

1. Add a `container` tag and an optional `capacity` number in content.

2. Add `contentsOf(world, containerId)`.

3. Reject placement cycles (a box inside itself or inside its own contents).

4. Add tests.

## Scope Limits

- no open/closed behavior yet (uses the `open` property later)

## Check When Done

- a cycle is rejected with a clear error
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
