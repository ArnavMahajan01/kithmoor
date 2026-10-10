# 119 — Rejections Feed Memory

- **Spec:** [119-rejection-memory-hook.md](../feature-specs/06-referee/119-rejection-memory-hook.md)
- **Status:** ✅ Done
- **Date:** 2026-10-11

## What was done

- `action_rejected` events have an optional `memorable` flag (`events.ts`). Both places that emit a refusal set it to `true`: `performAction` in the executor, and `applyVerdict` for the referee's refusals and "You can't quite manage that.".
- Nothing reads the flag yet; the memory phase will turn each flagged event into an observation ("I tried to X but Y").

## Verified

- `executor.test.ts`: every action type's refusal event has `memorable: true`. `referee/apply.test.ts` and `mind-referee.test.ts`: the referee's refusals, the missing-answer refusal, and the over-budget refusal all have it. `events.test.ts`: the flag may be absent or a boolean, not a string.
- `npm run check` passes.

## Notes

- The flag is optional in the schema, so the sim and tests that build `action_rejected` events by hand still work. Anything new that emits a refusal must set it; the memory phase should treat a missing flag as not memorable.
- A scripted-day test for "every refusal in a day is memorable" was dropped: that day contains no refusals, so the test passed without checking anything.
