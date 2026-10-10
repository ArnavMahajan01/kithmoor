# 092 — Embedding Cache

- **Spec:** [092-embedding-cache.md](../feature-specs/04-brain/092-embedding-cache.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/embeddings/cache.ts`: `createCachedEmbedder(embedder, maxEntries?)` wraps an embedder. It keys vectors by a hash of the text, makes one request for the texts it has not seen (each distinct text once), and none when everything is cached. Failures cache nothing.
- `serialize()` returns plain JSON (`version`, `model`, and hash → vector, with no text in it); `restore(data)` validates it and refuses data from a different model or in the wrong shape, changing nothing in that case.

## Verified

- `embeddings/cache.test.ts` (14 tests): the spec's check (a second call for the same text makes no request), only-missing-texts requests, order, empty lists, failures, wrong counts, the size limit, and saving then restoring into a new cache with no request.
- `fake-ollama.test.ts`: the cache in front of the Ollama embedder over real HTTP makes one embeddings request for a repeated text.
- `npm run check` passes.

## Notes

- The size limit (10,000 vectors, oldest dropped first) is an addition so memory cannot grow without bound.
- No disk cache, as the spec says: saving the vectors is the save system's job (`25-save-load`).
