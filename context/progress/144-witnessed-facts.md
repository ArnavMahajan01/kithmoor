# 144 — Facts from Witnessed Events

- **Spec:** [144-witnessed-facts.md](../feature-specs/08-knowledge/144-witnessed-facts.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WitnessPatternSchema` and `matchesPattern` in `facts.ts`: an event type plus any of `actorId`, `locationId`, `objectId`, `recipientId`, `targetId`.
- `src/sim/knowledge/witness.ts`: `learnWitnessedFacts(world, event, witnesses)`.
- `recordObservations` (`src/sim/memory/observe.ts`) calls it for every remembered event with the same witnesses that get the memory, so seeing and remembering stay in step.

## Verified

- `witness.test.ts`: Tom learns `fact:mara-had-relic` (source `witnessed`) when he sees Mara pick up the relic, Elda elsewhere does not (spec check); Tom picking it up teaches nothing; facts without a pattern are never learned; deterministic. `facts.test.ts` covers pattern matching.
- `npm run check` passes.

## Notes

- Witnesses are villagers only (the memory phase's `witnessesOf`); the player learns facts from phase 10 (spec 170).
