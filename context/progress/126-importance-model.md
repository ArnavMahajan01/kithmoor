# 126 — Model Importance Scoring

- **Spec:** [126-importance-model.md](../feature-specs/07-memory/126-importance-model.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/minds/prompts/importance.ts`: `importance@1` (one line on who the villager is, the memories numbered, the 1/5/10 scale; reply `{ "importance": [..] }`).
- `src/minds/memory/importance.ts`: `memoriesToScore` (up to 10 unscored conversation and reflection memories), `scoreImportance` (one call at `background` priority; the wrong number of scores is `invalid_output`), `applyImportanceScores` (sets the score and `scoredBy: "model"` via `setModelImportance`), `runImportanceScoring` (one batch per villager in id order; failures logged).
- Called from `runBackgroundWork` (135's file), never from a decision.

## Verified

- `importance.test.ts` (8 tests, mock brain): the call is `background` with the right purpose and version, and the scores replace the old ones when it returns (spec check); no call when nothing waits; a short reply changes nothing; a failure for one villager is logged and the others are scored; observations keep the heuristic score; prompt snapshot.
- `npm run check` passes.

## Notes

- Reflection memories start at 7 (134) and the model may then rescore them, which follows both specs.
- Nothing calls `runBackgroundWork` in a real run yet (the harness will).
