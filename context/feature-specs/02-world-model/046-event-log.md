# 046 — Event Log

Append and query events.

## Implementation

1. Add `appendEvent(world, event)` returning a new world.

2. Add queries: `eventsSince(world, time)`, `eventsAt(world, locationId, since)`, `eventsBy(world, actorId, since)`.

3. Cap the in-memory log at a configurable size; older events are dropped (memories keep what matters).

## Scope Limits

- no persistence

## Check When Done

- queries return events in time order
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
