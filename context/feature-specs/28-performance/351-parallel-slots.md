# 351 — Parallel Requests

Use server-side batching when available.

## Implementation

1. Make `maxConcurrent` configurable per provider; document the matching Ollama/llama.cpp server settings (`OLLAMA_NUM_PARALLEL`, `--parallel`).

## Scope Limits

- no auto-tuning

## Check When Done

- 2 concurrent calls work against a server configured for it
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
