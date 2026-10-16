# 190 — Run Report

Machine-readable results.

## Implementation

1. Write `report.json` with the day summaries plus totals, `secretFirstLeakedDay`, `solvedByScriptDay` (if a player script is used), and `hallucinationRate` = hallucinated claims / all fact claims.

## Scope Limits

- no comparisons yet

## Check When Done

- report validates against a Zod schema
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
