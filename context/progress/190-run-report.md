# 190 — Run Report

- **Spec:** [190-run-report.md](../feature-specs/12-sim-harness/190-run-report.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `tools/sim-cli/report.ts`: `RunReportSchema` (checked before writing): status and error, outcome, final time and hash, wall time, the day summaries, totals (latencies over every call, calls per day, stalled days), `secretFirstLeakedDay` and `secretLeakedBy` (first day anyone but the culprit held one of her secrets, not from the seed; rumours never count), `solvedByScriptDay`, `hallucinationRate` (hallucinated / all fact claims) and `hallucinationsCaughtRate` (of those, the share that became rumours).

## Verified

- `report.test.ts` (percentile, a day's counts, leaks); `runner.test.ts` checks a report against the schema.

## Notes

- The sim's categories: `hallucinated` is a true fact said by someone who didn't hold it; false gossip is `mistaken`. The mock brain says both.
