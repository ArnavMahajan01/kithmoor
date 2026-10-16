# 196 — Compare Reports

- **Spec:** [196-report-compare.md](../feature-specs/12-sim-harness/196-report-compare.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `npm run sim:compare -- <runA> <runB>` (`tools/sim-cli/compare.ts`, `compare-main.ts`): run folders or batch folders (means over seeds); each metric with A, B, B − A and ▲ better / ▼ worse.

## Verified

- Compared two mock batches and two single runs; `batch.test.ts` checks the deltas and marks.

## Notes

- The `prompt-change` skill's step 4 now works as written.
