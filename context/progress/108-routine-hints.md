# 108 — Routine Hints

- **Spec:** [108-routine-hints.md](../feature-specs/05-npc-decisions/108-routine-hints.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `NpcProfile` gained an optional `routine`: `{ from: TimeOfDay, hint, activity? }` entries. `TimeOfDaySchema` and `TIME_OF_DAY_ORDER` were added to `clock.ts`. `src/sim/routine.ts` has `currentRoutine(profile, phase)`: the entry whose part of the day most recently began (before the first entry, the last one carries over).
- The goals block shows the current hint as a habit, "not an order". Routines for Mara, Tom, and Elda are in the content (dawn, midday, evening, night each). Nothing in code enforces them.

## Verified

- `routine.test.ts` (6 tests), `starter-npcs.test.ts` (every part of the day has a habit for every villager; Tom is "usually fishing by now" at dawn), `npc-profile.test.ts`, and the decision-prompt snapshots. The spec's check: hints appear in the decision prompt snapshot.
- `npm run check` passes.

## Notes

- `activity` is an addition to the spec's `{ from, hint }` shape (used by the fallback).
