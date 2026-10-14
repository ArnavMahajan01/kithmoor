# 141 — Fact Registry

- **Spec:** [141-fact-registry.md](../feature-specs/08-knowledge/141-fact-registry.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WorldState.facts` (empty in a new world) and `src/sim/knowledge/registry.ts`: `addFact` (validates with `FactSchema`, throws on a duplicate id), `factOf`, `allFacts` (id order).
- Facts are never deleted or replaced: there is no removal function, and re-adding an id throws.

## Verified

- `registry.test.ts`: adds without changing the input world, lists in id order, a duplicate id throws and keeps the original, an invalid fact throws, and a world with facts round-trips through `snapshotWorld` and JSON (spec check).
- `world.test.ts` lists the new world fields.
- `npm run check` passes.
