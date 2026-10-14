# 148 — Validate Claims

Is the speaker allowed to say this?

## Implementation

1. For each claim with a `factId`: valid if the speaker knows the fact.

2. Claim of a true fact the speaker doesn't know → `hallucinated`.

3. Claim contradicting a known fact → `lie` if the speaker holds the truth, else `mistaken`.

4. `null` fact claims → `unverified`.

## Scope Limits

- no listener updates

## Check When Done

- each category has a test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
