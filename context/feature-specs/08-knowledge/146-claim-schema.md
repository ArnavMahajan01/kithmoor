# 146 — Claim Extraction Schema

Which known facts a line of speech asserts.

## Implementation

1. Create `src/minds/claims/schema.ts`: `{ claims: { factId: string | null; statement: string; confidence: number }[] (≤3) }`.

2. `factId` must be one of the ids offered in the prompt or null.

## Scope Limits

- no prompt yet

## Check When Done

- schema enum is built from the candidate list
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
