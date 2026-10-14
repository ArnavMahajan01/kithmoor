# 150 — Fact Transfer by Speech

- **Spec:** [150-fact-transfer.md](../feature-specs/08-knowledge/150-fact-transfer.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `src/sim/knowledge/transfer.ts`: `listenersAt` (villagers at the place, not the speaker) and `transferFact` (learn from the speaker, believed when trust ≥ `BELIEF_TRUST_THRESHOLD` = 0). `applyClaims` uses it for valid claims.

## Verified

- `transfer.test.ts`: Elda learns a fact when Tom tells her, source Tom (spec check); someone elsewhere doesn't; a listener with negative trust holds it unbelieved. `extract.test.ts` checks the same through a scripted model call.
- `npm run check` passes.

## Notes

- Listeners are whoever is at the place when the claim is checked, the same rule as memories. The player becomes a listener in spec 170.
