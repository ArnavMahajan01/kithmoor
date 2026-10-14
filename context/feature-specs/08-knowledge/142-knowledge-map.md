# 142 — Knowledge Map

Who knows which fact.

## Implementation

1. Add `knowledge: Record<ActorId, Record<FactId, { learnedAt: GameTime; source: ActorId | 'seed' | 'witnessed'; believed: boolean }>>`.

2. Add `knows(world, actor, fact)` and `learn(world, actor, fact, source)`.

## Scope Limits

- no secrecy yet

## Check When Done

- learning twice keeps the first time
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
