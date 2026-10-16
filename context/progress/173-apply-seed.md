# 173 — Apply a Mystery Seed

- **Spec:** [173-apply-seed.md](../feature-specs/11-mystery/173-apply-seed.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/mystery/apply.ts`: `applyMysterySeed(world, seed)` parses the seed, checks every villager, object and place it names exists (`seedProblems`) and that it can be solved (`checkSolvable`, 176), then adds facts, moves objects, sets properties, adds secrets, learns the starting knowledge (source `seed`, believed), pins goals and sets `world.mystery`. No events: it is how the world starts. Throws on any content bug, including a second mystery.
- `assertInvariants` runs on the result. The checker gained mystery checks: a real culprit, real facts in the solution, timeline and nudges, timeline ids marked done exist, director pins are real pinned goals, and an outcome needs a mystery.

## Verified

- `apply.test.ts`: facts, secrets, knowledge, placements, properties, pinned goals and the starting mystery state; invariants pass; no events; a second mystery, an invalid seed, an unknown villager or object all throw; the input world is unchanged.
- `npm run check` passes.
