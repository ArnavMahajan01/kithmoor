# 048 — Perception: What an Actor Heard

- **Spec:** [048-perception-heard.md](../feature-specs/02-world-model/048-perception-heard.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `perceive` now also returns `heard`: the `said` events at the villager's location that they haven't heard before, oldest first. (First written as "since they last thought"; replaced by a cursor in 052b.)
- Each entry has `eventId`, `speakerId`, `text`, and `time`. The villager's own speech and private thoughts are left out.
- Which speech is new is decided by `heardUpTo` and `markPerceived` (052b), so each line is heard once.

## Verified

- `perception.test.ts`: speech from another location is not included; own speech and `thought` events are left out.
- Also covered: oldest first; each line heard once; a villager who has never looked hears everything on record; each villager's own cursor (052b).
- `npm run check` passes.

## Notes

- No overhearing across locations (per the spec's scope limits).
