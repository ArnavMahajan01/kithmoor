# 087 — Brain Health Check

Know before the game starts whether the model works.

## Implementation

1. Add `checkBrainHealth(brain)` that sends a tiny request with a trivial schema.

2. Return model name, latency, and ok/error.

## Scope Limits

- no UI

## Check When Done

- the harness can call it at startup
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
