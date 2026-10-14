# 164 — Player Commands

The player acts through the same primitives.

## Implementation

1. Add `PlayerCommand` = any `Action` plus `talk { to }`, `accuse { npc, factIds }`.

2. Add `applyPlayerCommand(world, cmd)` that routes actions through `performAction`.

## Scope Limits

- no dialogue logic yet

## Check When Done

- player pick up / give work in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
