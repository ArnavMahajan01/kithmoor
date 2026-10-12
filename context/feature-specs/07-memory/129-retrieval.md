# 129 — Memory Retrieval

Pick the memories that go into the prompt.

## Implementation

1. Create `src/minds/memory/retrieve.ts` with `retrieveMemories(world, npcId, query, k)`.

2. Score = weighted sum of normalized recency, importance, and relevance (weights in config, default equal).

3. Query text = perception summary + current intent.

## Scope Limits

- no reflection

## Check When Done

- top-k order is deterministic with the mock embedder
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
