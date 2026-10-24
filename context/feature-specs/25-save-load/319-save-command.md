# 319 — Save from the Worker

Save without freezing the game.

## Implementation

1. Worker handles `save { slot }`: pause, serialize, post `saved` with the data; main thread writes to IndexedDB.

## Scope Limits

- no autosave

## Check When Done

- save completes while music plays
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
