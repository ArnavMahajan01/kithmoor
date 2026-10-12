# 127 — Recency Score

Newer memories matter more.

## Implementation

1. Add `recencyScore(memory, now)` with exponential decay per game hour (decay 0.995 per hour, config).

2. Tests.

## Scope Limits

- no relevance

## Check When Done

- a memory from now scores 1.0
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
