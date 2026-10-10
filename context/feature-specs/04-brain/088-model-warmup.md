# 088 — Model Warm-Up

Load the model before the first real call.

## Implementation

1. For Ollama, send a warm-up request with a long `keep_alive` at startup.

2. Run the health check as the warm-up when possible.

## Scope Limits

- no preloading of multiple models

## Check When Done

- the first real decision is not the slowest call in a harness run
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
