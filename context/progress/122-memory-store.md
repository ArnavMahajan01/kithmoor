# 122 — Memory Stream Store

- **Spec:** [122-memory-store.md](../feature-specs/07-memory/122-memory-store.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `WorldState.memories: MemoryStreams` (by villager, oldest first), empty at creation.
- `src/sim/memory/store.ts`: `memoriesOf(world, npcId)`, `addMemory(world, record)` (next `mem:N` id from the world's counters, append, prune at the cap from 131), `withMemories`, `updateMemory`, and `setModelImportance` (126).
- The invariant checker now rejects a memory in the wrong stream, a repeated id, importance outside 1–10, memories out of time order or from the future.

## Verified

- `store.test.ts` (8 tests): streams start empty; ids `mem:1`, `mem:2`… across villagers; the input world is never changed; an unknown villager throws; `updateMemory`; memories survive a snapshot round-trip and a JSON round-trip (spec check); the checker catches each broken case.
- `world.test.ts` updated for the new fields. `npm run check` passes.
