# 143 — Secrets

Some facts an NPC wants to hide.

## Implementation

1. Add `secrets: Record<NpcId, FactId[]>` and `secrecy: 'guarded' | 'will_lie' | 'shame'` per secret.

2. Add `isSecretFor(world, npc, fact)`.

## Scope Limits

- no disclosure behavior

## Check When Done

- tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
