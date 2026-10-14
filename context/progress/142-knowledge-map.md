# 142 — Knowledge Map

- **Spec:** [142-knowledge-map.md](../feature-specs/08-knowledge/142-knowledge-map.md)
- **Status:** ✅ Done
- **Date:** 2026-10-14

## What was done

- `WorldState.knowledge`: actor → fact → `{ learnedAt, source, believed }`, source an actor id, `seed`, or `witnessed` (`src/sim/knowledge/knowledge.ts`).
- `knows`, `believes`, `knownFact`, `learn(world, actor, fact, source, believed = true)`, `believedFacts` (most important first).
- `learn` throws for an unknown fact and, from spec 151, calls `discoverLies` for a newly learned fact.

## Verified

- `knowledge.test.ts`: learning twice keeps the first time, source and belief and returns the same knowledge object (spec check); a fact held without belief; the player can hold facts; an unknown fact throws; the believed list's order; the checker catches knowledge of a missing fact.
- `npm run check` passes.

## Notes

- Learning again never upgrades `believed` (the first entry is kept whole, as the spec says).
