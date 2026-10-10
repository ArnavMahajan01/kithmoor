# 090 — Embedding Interface

Vectors for memory relevance.

## Implementation

1. Create `src/brain/embeddings/types.ts` with `interface Embedder { embed(texts: string[]): Promise<Result<number[][], BrainError>> }`.

2. Add a mock embedder using a deterministic hash-to-vector function for tests.

## Scope Limits

- no caching yet

## Check When Done

- mock embeddings are stable across runs
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
