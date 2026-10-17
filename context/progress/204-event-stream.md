# 204 — Event Stream

- **Spec:** [204-event-stream.md](../feature-specs/13-worker-bridge/204-event-stream.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- After every change (each step, each part of a round, a player's reply) the host posts every event after the last one sent (`eventsAfter`) as one `events` message, oldest first. Nothing is filtered: speech, thoughts, property changes and all the rest go.
- A `thinking { npcIds }` message goes out whenever the set of villagers waiting on a model call changes (including straight after the round marks them, through `onThinking`).

## Verified

- `worker-host.test.ts`: the player walks to the chapel and snuffs out the candle at speed 60; every event number across all batches is larger than the one before (events arrive in order), and `said`, `thought` and `property_changed` are among them.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

## Notes

- The event log keeps 2000 events and the host sends after every 100 ms step, so none can be dropped between sends.
