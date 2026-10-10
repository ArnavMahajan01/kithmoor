# 091 — Ollama Embedder

- **Spec:** [091-ollama-embedder.md](../feature-specs/04-brain/091-ollama-embedder.md)
- **Status:** 🟡 Built, needs your Ollama check
- **Date:** 2026-10-10

## What was done

- `src/brain/embeddings/ollama.ts`: `createOllamaEmbedder({ url, model, schedule?, timeoutMs?, fetch? })` calls Ollama's OpenAI-compatible `/v1/embeddings` with `EMBED_MODEL`, at most 16 texts per request, keeping the order. Each request waits in the shared queue at `background` priority (pass `brain.run` as `schedule`) and is dropped if its signal aborts first. It stops at the first failed batch.
- `tools/embed-ping.ts` (`npm run embed:ping -- [--a "…"] [--b "…"]`) is the manual script: it embeds two sentences and prints their cosine similarity. Its logic is in `tools/brain/ping.ts`.

## Verified

- `embeddings/ollama.test.ts` (8 tests): the request, 40 texts becoming batches of 16, 16 and 8, an empty list sending nothing, out-of-order replies, wrong counts and shapes, http and timeout failures, waiting behind a `player` request in the queue, and cancelling in the queue.
- `fake-ollama.test.ts` and `tools/brain/ping.test.ts` run it over real HTTP against the local fake server; I also ran `npm run embed:ping` against it: it printed the vector size and a similarity.
- `npm run check` passes.

## Notes

- **Not yet checked against a real Ollama.** To finish: `ollama pull nomic-embed-text`, set `EMBED_MODEL=nomic-embed-text` in `.env`, run `npm run embed:ping`. Related sentences should score clearly higher than unrelated ones.
- The fake server's vectors are the hash-based mock ones, so the similarity it prints shows the plumbing works, not that the numbers mean anything.
