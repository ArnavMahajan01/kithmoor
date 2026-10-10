# 110 — Repeat Guard

- **Spec:** [110-repeat-guard.md](../feature-specs/05-npc-decisions/110-repeat-guard.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `NpcState.recentIntents` holds the last three intents (`applyDecision` adds each one). `src/minds/decide/repeat-guard.ts`: `rememberIntent`, `isRepeating`, and `REPEAT_WARNING` ("You have been doing this for a while."). When all three are the same (ignoring case, spacing, and a leading "the"), `decide` adds the warning to the next prompt as a notice. No hard block.

## Verified

- `repeat-guard.test.ts` (5 tests) and `decide.test.ts`. The spec's check: loop warnings appear in a scripted mock test: four rounds of a brain that always gives the same intent, and the warning appears only in the fourth prompt. It does not appear for fewer than three or for different intents.
- `npm run check` passes.
