# 129 — Memory Retrieval

- **Spec:** [129-retrieval.md](../feature-specs/07-memory/129-retrieval.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/minds/memory/retrieve.ts`: `scoreMemories` (min-max scales recency, importance and relevance across the villager's memories, weighted sum with `RETRIEVAL_CONFIG.weights`, equal by default; ties newest first, then id) and `retrieveMemories(world, npcId, query, k)`.
- `src/minds/memory/recall.ts`: `recallQueryText(perception, names, intent)` (place, people, things, carried, heard, intent) and `recall(...)` (embeds missing memories and the query when there is a vector store; logs and falls back to recency and importance if embedding fails).
- `decide` recalls before building the prompt; `runMindStep` takes `memory: { vectors, k }`.

## Verified

- `retrieve.test.ts` (10 tests): weighted sum and weights; relevance breaks a tie; order doesn't depend on input order; top k only from the villager's own memories; top-k order is deterministic with the mock embedder over two separate stores (spec check); the query text has names only; nothing embedded for an empty stream; fallback on embedding failure.
- `npm run check` passes.

## Notes

- The query is `retrieveMemories(world, npcId, query, k)` where `query` is `{ now, vector }`; the text side lives in `recall`.
