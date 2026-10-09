# 052 — Next Think Time

Decide when each NPC thinks again.

## Implementation

1. Add `scheduleNextThink(world, npcId, reason)`.

2. Default gap: 30 in-game minutes. After finishing a plan: think now. After being spoken to: think now.

3. Keep the gap values in one exported config object.

4. Add tests.

## Scope Limits

- no distance-based throttling yet (performance phase)

## Check When Done

- an NPC who was spoken to is due on the next tick
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
