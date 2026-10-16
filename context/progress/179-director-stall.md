# 179 — Director: Stall Detection

- **Spec:** [179-director-stall.md](../feature-specs/11-mystery/179-director-stall.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/director/config.ts` (`DIRECTOR_CONFIG`: 2 stall days, quiet until day 2, nudges from 07:00, one a day) and `src/sim/director/stall.ts`: `isStalled` is true after day 2 when the player holds no more required facts than at the end of the day 2 days before.

## Verified

- `director.test.ts`: stalled on day 3 with nothing found; not on days 1–2, not after progress, not without a record, a mystery, or once the run is over.
- `npm run check` passes.
