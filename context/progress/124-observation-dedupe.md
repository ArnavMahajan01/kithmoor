# 124 — Observation Dedupe

- **Spec:** [124-observation-dedupe.md](../feature-specs/07-memory/124-observation-dedupe.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `rememberObservation(world, memory)` in `observe.ts`: an observation with the same text as the villager's latest memory, at most 60 minutes later (`MEMORY_CONFIG.dedupeWindowMinutes`), is merged into it: newer time, `count` + 1, higher importance, the last 10 source events.
- Never merged: anything about the player or a mystery object (an object tagged `mystery`, see notes), and anything that is not an observation.
- The memory block shows a count as "(4 times)".

## Verified

- `observe.test.ts`: twelve 20-minute fishing waits make one memory with count 12, for Tom and for Mara watching (spec check: "a long fishing session creates one memory"); 60 minutes merges and 61 doesn't; different text, rejections, the player and the relic are never merged; importance keeps the higher.
- `npm run check` passes.

## Notes

- The merged memory takes the newer time, so a session chains on: each wait is within 60 minutes of the last, however long the session lasts.
- Mystery objects: `MYSTERY_TAG = "mystery"` and `isMysteryObject` in `src/sim/objects.ts`. The relic, the reliquary and the chapel key are tagged in content. The mystery seed (174) can tag more; nothing else marks mystery objects yet.
