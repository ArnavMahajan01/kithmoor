# 027 — Time-of-Day Phases

- **Spec:** [027-time-of-day.md](../feature-specs/02-world-model/027-time-of-day.md)
- **Status:** ✅ Done
- **Date:** 2026-09-27

## What was done

- `TimeOfDay = 'night' | 'dawn' | 'morning' | 'midday' | 'afternoon' | 'evening'` in `src/sim/clock.ts`.
- All boundaries live in one exported constant, `TIME_OF_DAY_STARTS` (ordered `{ phase, start }` entries: dawn 05:00, morning 07:00, midday 11:00, afternoon 13:00, evening 18:00, night 21:00).
- `timeOfDay(time)` returns the last phase whose start is at or before the minute; before 05:00 it is night (carried over from the previous day). Invalid times throw `RangeError`, like the other clock helpers.

## Verified

- `clock.test.ts`: at every boundary, one minute before is the previous phase and the boundary minute is the new phase; night holds across midnight.
- All 1440 minutes of a day were checked: each maps to one phase, in boundary order (night → dawn → … → night).
- `npm run check` passes (45 tests); Prettier passes.

## Notes

- No seasons (per the spec's scope limits).
