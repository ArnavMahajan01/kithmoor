# 117 — Referee Budget

- **Spec:** [117-referee-budget.md](../feature-specs/06-referee/117-referee-budget.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `src/minds/referee/budget.ts`: `RefereeConfig { maxRefereeCallsPerNpcPerDay }` (default 6), `resolveRefereeConfig` (rejects anything but a whole number ≥ 0; 0 turns the referee off), `refereeCallsLeft`.
- `runMindStep` now runs the whole referee path: for each villager, in id order, whose plan has a step for the referee (`analyzeDecision`): if they have calls left, the call is counted (`recordRefereeCall`) and made at the decision's priority, and the verdict is applied with the decision; otherwise the step is treated as refused with "You can't quite manage that.". A failed call is counted, reported with a logger warning, and treated the same way. Ignored property changes are logged. New options: `referee` (the config) and `logger`.

## Verified

- `budget.test.ts` (5 tests): the default is 6; settings override it and nonsense throws; calls count down per villager; the budget is whole again at midnight (spec check: it resets at the start of each day); a limit of 0 leaves none.
- `mind-referee.test.ts` (8 tests, scripted brain): a fully mapped plan never causes a referee call and the counts stay empty (spec check); an unsettled step causes exactly one call, which is counted and applied; the call uses the decision's priority (`near` → `near`); with a limit of 1, a second round the same day is refused without a call and a next-day round calls again; a limit of 0 never calls; a failed call is counted, refused, and logged; an ignored change is logged.
- `npm run check` passes.

## Notes

- The existing 48-round scripted day (`mind-run.test.ts`) did not need to change: its scripted brain has no referee script, so any referee call there is a failed one and the villager is refused. It stays deterministic and replays identically.
