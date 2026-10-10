# 092 — Embedding Cache

Never embed the same text twice.

## Implementation

1. Wrap the embedder with an in-memory cache keyed by a hash of the text.

2. Expose `serialize()` / `restore()` so saves can keep vectors.

## Scope Limits

- no disk cache

## Check When Done

- a second call for the same text makes no request
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
