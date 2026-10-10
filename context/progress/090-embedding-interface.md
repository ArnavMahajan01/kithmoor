# 090 — Embedding Interface

- **Spec:** [090-embedding-interface.md](../feature-specs/04-brain/090-embedding-interface.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/embeddings/types.ts`: `Embedder` with `embed(texts, signal?)` returning one vector per text or a `BrainError`, and a `model` name.
- `src/brain/embeddings/mock.ts`: `createMockEmbedder`, a deterministic embedder using the hashing trick (each word picks a slot and a sign, then the vector is scaled to length 1). Texts that share words get a higher similarity, which is enough to test retrieval code. Uses the new `src/shared/hash.ts` (`hashNumber`, `hashText`, 53-bit cyrb53).
- `src/brain/embeddings/similarity.ts`: `cosineSimilarity`.

## Verified

- `embeddings/mock.test.ts` (10 tests): the same text gives the same numbers, fixed known values, unit length, case and punctuation ignored, related text scores higher than unrelated, text with no words still gets a vector. `similarity.test.ts` (4) and `src/shared/hash.test.ts` (5, including a fixed known value).
- `npm run check` passes.

## Notes

- The spec's interface has only `embed`; `model` (so saved vectors are never mixed with another model's) and the optional `signal` (every brain call is cancellable) were added.
