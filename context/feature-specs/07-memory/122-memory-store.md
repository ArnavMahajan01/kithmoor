# 122 — Memory Stream Store

Each NPC's memories in world state.

## Implementation

1. Add `memories: Record<NpcId, MemoryRecord[]>` to `WorldState`.

2. Add `addMemory(world, record)` and `memoriesOf(world, npcId)`.

## Scope Limits

- no retrieval

## Check When Done

- memories survive a snapshot round-trip
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
