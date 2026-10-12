# 136 — Relationship Scores

How each NPC feels about others.

## Implementation

1. Add `relationships: Record<NpcId, Record<string, { trust: number; affection: number; note: string }>>` to world state (-10 to 10).

2. Initialize from content (neutral by default).

## Scope Limits

- no updates yet

## Check When Done

- schema-validated initial data for the 3 starter NPCs
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
