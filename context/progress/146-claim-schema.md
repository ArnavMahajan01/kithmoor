# 146 — Claim Extraction Schema

- **Spec:** [146-claim-schema.md](../feature-specs/08-knowledge/146-claim-schema.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/minds/claims/schema.ts`: `claimSchemaFor(candidateIds)` builds `{ claims: { factId, statement, confidence }[] }` (at most `CLAIMS_MAX` = 3) with `factId` an enum of exactly the candidates, or null; with no candidates, null only.

## Verified

- `schema.test.ts`: candidate ids and null pass; an id not offered fails; the 3-claim limit, the confidence range, a blank statement and extra fields; the JSON Schema sent to the model contains the enum built from the candidate list (spec check); the no-candidate schema converts.
- `npm run check` passes.
