# 048 — Perception: What an Actor Heard

- **Spec:** [048-perception-heard.md](../feature-specs/02-world-model/048-perception-heard.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `perceive` now also returns `heard`: the `said` events at the villager's location since they last thought (`self.lastThinkAt`, or the start of the game if they never have), oldest first.
- Each entry has `eventId`, `speakerId`, `text`, and `time`. The villager's own speech and private thoughts are left out.
- Speech from the minute of the last think is included again, so a line said just after the villager thought is never missed. The event id lets readers skip ones they have seen.

## Verified

- `perception.test.ts`: speech from another location is not included; own speech and `thought` events are left out.
- Also covered: only speech since the last think; the same-minute case; everything on record for a villager who has never thought; each villager's own cut-off.
- `npm run check` passes.

## Notes

- No overhearing across locations (per the spec's scope limits).
