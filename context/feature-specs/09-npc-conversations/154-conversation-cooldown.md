# 154 — Conversation Cooldown

The same pair shouldn't talk nonstop.

## Implementation

1. Track last conversation time per pair.

2. Pairs can't start a new one within 3 game hours (config).

## Scope Limits

- no per-NPC limits

## Check When Done

- tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
