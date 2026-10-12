# 128 — Relevance Score

Memories about the current situation matter more.

## Implementation

1. Add `memoryVectors` store keyed by memory id in the minds layer (not in sim state; persisted separately).

2. Embed memory text when created (background, cached).

3. Add `relevanceScore(queryVector, memoryVector)` using cosine similarity.

4. Memories without a vector yet score 0.5.

## Scope Limits

- no retrieval combination yet

## Check When Done

- mock embedder tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
