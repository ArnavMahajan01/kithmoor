# 046 — Event Log

- **Spec:** [046-event-log.md](../feature-specs/02-world-model/046-event-log.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/event-log.ts`: `appendEvent(world, event, maxEvents?)` returns a new world with the event added. It takes a `NewEvent`, gives it the next `evt:N` id from the counters, and drops the oldest events past the cap.
- `EVENT_LOG_CONFIG.maxEvents` (2000) is the one place to change the cap; a call can pass another value.
- Queries: `eventsSince(world, time)`, `eventsAt(world, locationId, since)`, `eventsBy(world, actorId, since)`. `since` is inclusive. They find the start by binary search because events are kept in time order.
- An event older than the one before it throws a `RangeError`. Copying the log on every append is O(cap), which is constant because the log is capped.

## Verified

- `event-log.test.ts`: queries return events in time order; `eventsAt` and `eventsBy` filter correctly; ids are numbered in order.
- Also covered: the cap drops the oldest and keeps counting ids; a cap of one; a bad cap; going back in time throws but the same minute is fine; a 1000-event log finds the right start; the world isn't changed.
- `npm run check` passes.

## Notes

- No persistence (per the spec's scope limits).
