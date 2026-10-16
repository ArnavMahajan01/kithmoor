# 177 — Timeline Events

- **Spec:** [177-timeline-events.md](../feature-specs/11-mystery/177-timeline-events.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- A new `scene` event: something that happens at a place without any villager doing it (`kind`, `text`, optional `speaker`, `source: timeline | director`). It has no actor; the schema forbids one. `describeEvent` tells it the same from every viewpoint; witnesses remember it (importance +4).
- `src/sim/mystery/scene.ts`: `playScene` adds the event now, makes its property change, and teaches its facts to everyone there (villagers and the player).
- `src/sim/mystery/timeline.ts`: `runTimeline` plays every due timeline event once, in order, marking it done. Called by `tick`.
- Relic seed: day 3, 10:00 the bishop's agent arrives at the tavern; 10:05 says why (taught: the agent came to value the relic). A scripted visitor who only speaks lines from data.

## Verified

- `timeline.test.ts`: nothing before its time; fires once at the first tick at or after, in order, never again; everyone there learns and remembers it, nobody elsewhere; no villager is its actor; still fires if the clock jumps past.
- Event, event-text and importance tests updated for the new type.
- `npm run check` passes.

## Notes

- A scene happens at the tick's time, not exactly at `at`, so the event log never goes back in time; with a long tick it lands later than written.
