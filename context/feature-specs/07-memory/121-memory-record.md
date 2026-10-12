# 121 — Memory Record Type

One thing an NPC remembers.

## Implementation

1. Create `src/sim/memory/types.ts` with `interface MemoryRecord { id: MemoryId; npcId; time; kind: 'observation' | 'conversation' | 'reflection' | 'rejection'; text: string; importance: number (1–10); subjects: string[]; sourceEventIds: EventId[] }`.

2. Zod schema included.

## Scope Limits

- no storage

## Check When Done

- schema rejects importance outside 1–10
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
