# 040 — NPC Runtime State

The changing part of a villager.

## Implementation

1. Add `interface NpcState extends ActorState { energy: number; hunger: number; mood: string; currentIntent: string | null; lastThought: string | null; nextThinkAt: GameTime }`.

2. Clamp `energy` and `hunger` to 0–100 with helper functions.

3. Add tests for clamping.

## Scope Limits

- no need decay yet (spec in the minds phase)

## Check When Done

- state is plain serializable data
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
