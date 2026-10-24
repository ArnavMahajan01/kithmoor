# 324 — Corrupt Save Handling

Bad data never crashes the game.

## Implementation

1. Invalid saves show "This save can't be loaded" and offer delete/export.

## Scope Limits

- no repair

## Check When Done

- a tampered save shows the message
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
