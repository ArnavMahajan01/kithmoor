# 205 — Inspector Query

Request an NPC's mind on demand.

## Implementation

1. Add `inspectNpc { npcId }` → `npcMind { thought, intent, goals, topMemories, opinionOfPlayer, relationships }`.

2. Not part of snapshots.

## Scope Limits

- no UI

## Check When Done

- query returns in tests
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
