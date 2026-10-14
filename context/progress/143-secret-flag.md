# 143 — Secrets

- **Spec:** [143-secret-flag.md](../feature-specs/08-knowledge/143-secret-flag.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WorldState.secrets` and `src/sim/knowledge/secrets.ts`: `Secrecy` (`guarded`, `will_lie`, `shame`), `addSecret`, `secrecyOf`, `isSecretFor`.

## Verified

- `secrets.test.ts`: marking secrets with levels, other villagers and facts unaffected, a later level replaces the earlier one, unknown villager or fact throws, invariants hold.
- `npm run check` passes.

## Notes

- The spec wrote `secrets: Record<NpcId, FactId[]>` plus a secrecy per secret. They are one record here, villager → fact → secrecy, so a lookup is O(1) and the two can't disagree.
