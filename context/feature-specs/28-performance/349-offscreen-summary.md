# 349 — Offscreen Routine Mode

Villagers far away can skip model calls entirely.

## Implementation

1. When the queue is backed up (> N `far` requests), far NPCs follow their routine hint with a code-chosen `wait` activity and get a summary memory ("spent the afternoon fishing").

2. Never for NPCs involved in active mystery goals.

## Scope Limits

- no model summary

## Check When Done

- game stays responsive with a slow model
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
