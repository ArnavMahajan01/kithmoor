# 052b — Heard Cursor

- **Spec:** [052b-heard-cursor.md](../feature-specs/02-world-model/052b-heard-cursor.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- Found while checking the world by hand: a villager heard the same speech again at their next look, because 048 included speech from the minute of the last think. This spec makes each line heard once.
- `NpcState.lastThinkAt` is replaced by `heardUpTo: number`, the number of the last event the villager's perception covered (0 at the start).
- `event-log.ts` gained `eventNumber(id)` (`evt:12` → 12) and `eventsAfter(world, number)`, which finds the start by binary search because event numbers only go up.
- `perceive` now returns the `said` events at the villager's location numbered above `heardUpTo` (not their own), plus `eventCursor`, the number of the last event in the log.
- `markPerceived(world, npcId, perception)` sets the villager's `heardUpTo` to that cursor. It is called right after `perceive`, so speech added while a slow model call runs is heard next time, not lost. The cursor never moves backwards.
- `scheduleNextThink` no longer records when a villager last thought (it still sets the next think time); `EPOCH` in `clock.ts` was removed because nothing uses it any more.

## Verified

- `perception.test.ts`: a line is returned once; after `markPerceived` it isn't returned again, even in the same minute as other events.
- A line said between `perceive` and `markPerceived` is still heard on the next look. Each villager has their own cursor. It works after the log has dropped old events.
- `event-log.test.ts` covers `eventNumber` and `eventsAfter` (including a 1000-event log and ties within a minute).
- `npm run demo` shows it: Mara hears nothing on the second look, then only the new line.
- `npm run check` passes (309 tests).

## Notes

- Known gap: speech said at a place before a villager arrived is still heard on their first look there. Fixing that needs the `arrived` event from the actions phase.
- The 040, 045, 048, and 052 records were updated to match.
