# 243 — Anchor Assignment

Villagers at the same place don't stand inside each other.

## Implementation

1. Assign distinct anchors per location deterministically by id order; two villagers in a conversation turn to face each other.

## Scope Limits

- no dynamic avoidance

## Check When Done

- no overlapping villagers at the tavern
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
