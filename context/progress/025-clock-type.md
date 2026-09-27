# 025 — Game Clock Type

- **Spec:** [025-clock-type.md](../feature-specs/02-world-model/025-clock-type.md)
- **Status:** ✅ Done
- **Date:** 2026-09-27

## What was done

- `src/sim/clock.ts`: `GameTime { day, minute }` (days start at 1, minute 0–1439) and `MINUTES_PER_DAY`.
- `toTotalMinutes` (Day 1 00:00 = 0), `fromTotalMinutes`, `compareTime` (sort comparator), `formatTime` (`Day 3, 07:40`).
- Out-of-range or non-integer input throws `RangeError`.

## Verified

- `clock.test.ts`: `formatTime({ day: 1, minute: 460 })` → `Day 1, 07:40`; rollover, round-trip, ordering, bad input.
- `npm run check` passes.

## Notes

- Not exported from `src/sim/index.ts` (the spec doesn't ask for it).
