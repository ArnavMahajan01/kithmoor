# 130 — Memory Block in the Decision Prompt

- **Spec:** [130-memory-block.md](../feature-specs/07-memory/130-memory-block.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/minds/prompts/blocks/memories.ts`: `relativeTime` ("just now", "this morning", "at midday today", "tonight", "last night", "yesterday evening", "2 days ago"…), `memoryLine`, `memoryBlock(memories, now)` (oldest first, "(4 times)" for merged runs).
- `buildDecisionPrompt` takes `memories: MemoryRecord[]` and puts "What you remember" after the goals; it is still the first block dropped. `PROMPT_VERSION` → `decision@2` (then `@3` in 138).
- k = 8 (`RETRIEVAL_CONFIG.k`).

## Verified

- `memories.test.ts` (7 tests) for the times and the block; `decision.test.ts` has a new snapshot with three memories (spec check: "decision snapshot includes memories"). The three villager snapshots without memories are unchanged.
- `npm run check` passes.

## Notes

- Prompt change without a harness comparison: there is no harness yet (phase 12). The `prompt-change` skill's before/after run should be done once it exists.
