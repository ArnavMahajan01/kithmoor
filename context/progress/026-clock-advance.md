# 026 — Advance the Clock

- **Spec:** [026-clock-advance.md](../feature-specs/02-world-model/026-clock-advance.md)
- **Status:** ✅ Done
- **Date:** 2026-09-27

## What was done

- `advanceTime(time, minutes)` added to `src/sim/clock.ts`; returns a new `GameTime` via total minutes, so day rollover reuses `fromTotalMinutes`.
- Time only moves forward: negative or non-integer `minutes` throws `RangeError`.
- No events are emitted and there is no scheduler (per the spec's scope limits).

## Verified

- `clock.test.ts`: advancing 1500 minutes from Day 1 00:00 gives Day 2 01:00; rollover at midnight (23:59 + 1 → Day 2 00:00) and across several days; the input object is not mutated; bad input throws.
- `npm run check` passes (42 tests); Prettier passes.
