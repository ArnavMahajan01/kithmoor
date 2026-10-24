# 328 — Model Provider Setting

Choose where NPC minds run.

## Implementation

1. Options: Cloud (default when available), Local Ollama, (later) Built-in.

2. Changing sends a `configureBrain` message; the worker rebuilds the brain between calls.

## Scope Limits

- no key entry in the browser for cloud (the proxy owns keys)

## Check When Done

- switching providers works without reload
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
