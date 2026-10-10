# 105 — Decision Fallback

- **Spec:** [105-decision-fallback.md](../feature-specs/05-npc-decisions/105-decision-fallback.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/minds/decide/fallback.ts`: `applyFallback(world, npcId, cast)` counts a fallback, adds a `thought` event with the text "…", and sets a plan of one 20-minute wait with the activity from the villager's routine for this time of day, or "pottering about".
- `NpcState.fallbacks` holds the count per villager.

## Verified

- `fallback.test.ts` (13 tests) and `mind-loop.test.ts`. The spec's check: the sim keeps running when every call fails (24 rounds, twelve game hours, with a brain that never answers: the clock moves on, the world stays sound, fallbacks accumulate, nobody is left thinking).
- Also the routine activity at dawn and midday, "pottering about" with no routine, the "…" thought, counts per villager, and the clock carrying the fallback out.
- `npm run check` passes.

## Notes

- The spec says to count fallbacks "in world counters". Those counters are id counters, so the count is on each villager instead (saved with them).
- Routine entries gained an optional `activity` ("fishing") so the fallback has a label; the `hint` is a sentence for the prompt.
- A routine that says "sleeping" is for bed at home; away from home the villager potters about.
