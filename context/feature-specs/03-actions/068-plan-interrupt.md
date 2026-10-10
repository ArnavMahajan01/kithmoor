# 068 — Plan Interruption

Stop a plan when something important happens.

## Implementation

1. Add `shouldInterrupt(world, npcId, newEvents)`: true when spoken to directly, handed an item, or someone arrives who is in the NPC's `watchFor` list (empty for now).

2. On interrupt: clear the plan, schedule an immediate think.

## Scope Limits

- no model involvement

## Check When Done

- being spoken to interrupts a long wait
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
