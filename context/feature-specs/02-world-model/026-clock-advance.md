# 026 — Advance the Clock

Move time forward.

## Implementation

1. Add `advanceTime(time, minutes)` returning a new `GameTime`.

2. Emit nothing here; events come later.

3. Test rollover across midnight and across several days.

## Scope Limits

- no scheduler yet

## Check When Done

- advancing 1500 minutes from Day 1 00:00 gives Day 2 01:00
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
