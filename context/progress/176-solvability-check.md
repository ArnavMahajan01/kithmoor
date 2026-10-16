# 176 — Static Solvability Check

- **Spec:** [176-solvability-check.md](../feature-specs/11-mystery/176-solvability-check.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/mystery/solvable.ts`: `checkSolvable(seed)` lists every required fact that no villager holds at the start (the player's own starting knowledge doesn't count), no event shows (`witnessedBy`), and no timeline event teaches.
- `applyMysterySeed` refuses an unsolvable seed, so content validation (the seed test) fails.

## Verified

- Removing Tom's knowledge makes the check fail on the lantern fact, and applying the seed throws (spec check); a timeline lesson or witness pattern counts; the player's starting knowledge doesn't.
- `npm run check` passes.
