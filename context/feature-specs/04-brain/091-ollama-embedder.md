# 091 — Ollama Embedder

Real embeddings in dev.

## Implementation

1. Create `src/brain/embeddings/ollama.ts` calling the embeddings endpoint with `EMBED_MODEL`.

2. Batch up to 16 texts per request.

3. Route through the queue at `background` priority.

## Scope Limits

- no other providers

## Check When Done

- a manual script embeds two sentences and prints their cosine similarity
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
