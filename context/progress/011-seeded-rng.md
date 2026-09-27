# 011 — Seeded RNG

- **Spec:** [011-seeded-rng.md](../feature-specs/00-project-setup/011-seeded-rng.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `src/shared/rng.ts`: sfc32 seeded via splitmix32 (12 warm-up rounds).
- `createRng(seed)` → `{ next, int (inclusive), pick (throws on empty), state }`; `restoreRng(state)` validates 4 uint32 words.

## Verified

- `rng.test.ts`: same seed → same sequence; restored state (also via JSON) continues exactly.

## Notes

- Not used anywhere yet.
