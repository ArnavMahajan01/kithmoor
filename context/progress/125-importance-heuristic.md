# 125 — Importance Heuristic

- **Spec:** [125-importance-heuristic.md](../feature-specs/07-memory/125-importance-heuristic.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/memory/importance.ts`: `heuristicImportance(event, npcId, world)`: base 2; +3 player involved; +3 mystery object involved; +2 said to this villager directly; +2 a gift this villager gave or got; +1 a refusal; kept within 1–10. `IMPORTANCE_HEURISTIC` holds the numbers. `eventSubjects(event)` lists who and what an event is about.
- Used by `observationFor` for every observation.

## Verified

- `importance.test.ts` (8 tests): one test per rule (spec check), rules adding up to 10, and `eventSubjects`.
- `npm run check` passes.

## Notes

- "Gift" counts when the villager is giver or receiver; a gift between two others they only watch is ordinary.
