# 052b — Heard Cursor

Make sure a villager hears each line of speech exactly once. Continues 048 and 052; no later spec is renumbered.

## Implementation

1. Replace `lastThinkAt` on `NpcState` with `heardUpTo: number`: the number of the last event (`evt:N` → `N`) that this villager's perception has covered. It starts at `0`.

2. In `src/sim/event-log.ts`, add `eventNumber(id)` (reads `N` from `evt:N`, throws on a non-numeric id) and `eventsAfter(world, number)` returning events whose number is greater, using binary search because event numbers only go up.

3. Change `perceive` so `heard` is the `said` events at the villager's location whose number is greater than `heardUpTo`, excluding the villager's own speech. Add `eventCursor` to `Perception`: the number of the last event in the log when `perceive` ran (or the villager's current `heardUpTo` if the log is empty).

4. Add `markPerceived(world, npcId, perception)` in `src/sim/perception.ts` returning a new world with that villager's `heardUpTo` set to `perception.eventCursor`. The caller runs it right after `perceive`, before any slow work, so events added while a model call is running are heard next time, not lost.

5. Remove the `lastThinkAt` update from `scheduleNextThink`; the cursor replaces it.

6. Update the 040, 048, and 052 progress files with a note that this spec changed them, and add tests.

## Scope Limits

- speech said at a location before the villager arrived is still heard when they first perceive there; fixing that needs the `arrived` event from the actions phase
- no overhearing across locations (still 048's rule)

## Check When Done

- a line of speech is returned by `perceive` once; after `markPerceived` it is not returned again, even if it was said in the same minute as the last think
- a line said after `perceive` but before `markPerceived` is still heard on the next `perceive`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
