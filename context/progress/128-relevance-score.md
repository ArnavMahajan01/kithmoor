# 128 — Relevance Score

- **Spec:** [128-relevance-score.md](../feature-specs/07-memory/128-relevance-score.md)
- **Status:** ✅ Done
- **Date:** 2026-10-12

## What was done

- `src/minds/memory/vectors.ts`: `createMemoryVectors(embedder)`, a store of one vector per memory id kept in the minds layer, not in the world: `ensure(memories)` embeds only the ones without a vector, in one request; `embedQuery`; `keepOnly` forgets pruned memories; `serialize` / `restore` (validated, refused for another model).
- `src/minds/memory/relevance.ts`: `relevanceScore(query, memory)` = cosine similarity with anything below 0 counted as 0; `UNKNOWN_RELEVANCE` = 0.5 when either vector is missing.
- Memories are embedded when a villager recalls (129) or reflects, so the request waits in the queue at `background` priority.

## Verified

- `vectors.test.ts` (10 tests, mock embedder; spec check): only missing vectors are embedded, failures add nothing, wrong counts are `bad_response`, queries aren't stored, pruned vectors are forgotten, save and restore round-trip and refuse another model or non-memory keys; relevance is cosine, 0.5 for missing vectors, related text beats unrelated, different lengths throw.
- `npm run check` passes.

## Notes

- "Embed when created" is done lazily, the first time a villager recalls after the memory exists, so recording observations stays pure sim code and never waits on a model. The effect is the same: each memory is embedded once.
- Embeddings are not in the call log, so an exact replay needs the same embedder (the mock embedder is deterministic).
