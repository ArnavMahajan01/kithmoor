# 172 — Mystery Seed Schema

One file defines a whole mystery.

## Implementation

1. Create `src/sim/mystery/types.ts` with `MysterySeed`: `{ id; title; premise; facts: Fact[]; secrets: { npc; factId; secrecy }[]; initialKnowledge: { actor; factId }[]; placements: Record<ObjectId, Placement>; pinnedGoals: Record<NpcId, string[]>; solution: { culprit: NpcId; requiredFactIds: FactId[] }; timeline: TimelineEvent[] }`.

2. Zod schema.

## Scope Limits

- no data yet

## Check When Done

- schema tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
