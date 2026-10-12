# 131 — Memory Cap and Pruning

- **Spec:** [131-memory-cap.md](../feature-specs/07-memory/131-memory-cap.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/sim/memory/prune.ts`: `pruneMemories(memories, now, isMystery, cap)` drops unprotected memories, observations first, lowest `importance × recency` first (then oldest, then id), keeping the order of the rest. `isProtectedMemory`: reflections and anything about a mystery object are never dropped. `MEMORY_CONFIG.maxMemoriesPerNpc` = 400.
- `addMemory` prunes whenever a stream goes over.

## Verified

- `prune.test.ts` (8 tests): ordering, observations before other kinds, protected memories kept even over the cap, deterministic ties, 425 adds stay at 400.
- `mind-memory.test.ts`: a 30-day run (48 rounds a day, mock brain, reflections every night) reaches the cap and never goes over it: the peak is exactly 400 for the busiest villager, invariants hold at the end of every day, and all 30 reflections per villager are kept (spec check). There is no harness yet, so this test is the "30-day harness run". It takes about 5 seconds.
- `npm run check` passes.

## Notes

- If every memory over the cap is protected, the stream stays over rather than losing a belief or a clue. At 3 insights a night that would take over 100 days of reflections alone.
