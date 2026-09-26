# 025 — Game Clock Type

Represent in-game time.

## Implementation

1. Create `src/sim/clock.ts` with `interface GameTime { day: number; minute: number }` (minute 0–1439).

2. Add `toTotalMinutes`, `fromTotalMinutes`, `compareTime`, and `formatTime` (`Day 3, 07:40`).

3. Add tests for formatting and day rollover math.

## Scope Limits

- don't advance time yet

## Check When Done

- `formatTime({ day: 1, minute: 460 })` returns `Day 1, 07:40`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
