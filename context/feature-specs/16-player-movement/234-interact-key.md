# 234 — Interact Key

One key to interact.

## Implementation

1. `E` / `Space` triggers interact on the nearest interactable within 1.5 metres that the player is roughly facing.

2. Emit a state event; no behavior yet.

## Scope Limits

- no UI

## Check When Done

- event fires near a target only
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
