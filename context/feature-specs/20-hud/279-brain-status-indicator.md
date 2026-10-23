# 279 — Model Status Indicator

Small dot showing whether the model is reachable and how busy it is.

## Implementation

1. Worker posts queue stats every 2s; HUD shows green/amber/red and queued count on hover.

## Scope Limits

- no settings link yet

## Check When Done

- turning Ollama off turns the dot red
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
