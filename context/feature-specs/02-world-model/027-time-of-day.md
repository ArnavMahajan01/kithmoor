# 027 — Time-of-Day Phases

Named parts of the day used by prompts, routines, and lighting.

## Implementation

1. Add `TimeOfDay = 'night' | 'dawn' | 'morning' | 'midday' | 'afternoon' | 'evening'`.

2. Add `timeOfDay(time)` with fixed boundaries (dawn 05:00, morning 07:00, midday 11:00, afternoon 13:00, evening 18:00, night 21:00).

3. Keep the boundaries in one exported constant.

4. Add tests at each boundary.

## Scope Limits

- no seasons

## Check When Done

- every minute of the day maps to exactly one phase
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
