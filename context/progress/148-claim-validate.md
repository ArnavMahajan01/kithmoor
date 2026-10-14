# 148 — Validate Claims

- **Spec:** [148-claim-validate.md](../feature-specs/08-knowledge/148-claim-validate.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/knowledge/claims.ts`: `judgeClaim` gives `unverified` (no fact or unknown), `lie` (false fact while believing a truth it contradicts), `valid` (held), `hallucinated` (true, not held), `mistaken` (false, not held).
- `ClaimCategory` in `claim-category.ts`.

## Verified

- `claims.test.ts`: one test per category (spec check), plus a lie that beats having heard the falsehood, not a lie when the truth is held but disbelieved, and passing on a false fact one holds is valid.
- `npm run check` passes.

## Notes

- Two open points were settled in code (documented in the guide): lie is checked before valid, and repeating a false fact you hold is valid.
