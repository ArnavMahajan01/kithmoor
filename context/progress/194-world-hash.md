# 194 — World Hash

- **Spec:** [194-world-hash.md](../feature-specs/12-sim-harness/194-world-hash.md)
- **Status:** ✅ Done
- **Date:** 2026-10-16

## What was done

- `src/sim/hash.ts`: `stableJson` (keys sorted at every depth) and `hashWorld` (`hashText` of it, 14 hex). Stored in every report as `finalHash`.

## Verified

- `hash.test.ts`: identical worlds hash the same, different ones differently, key order doesn't matter.
