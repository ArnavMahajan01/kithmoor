# 123 — Observations from Events

Turn what an NPC witnessed into memories.

## Implementation

1. After each tick, for each event, find NPCs at that location (witnesses).

2. Create an observation with `describeEvent` from the witness's viewpoint.

3. Skip `think_started`/`think_finished` events.

## Scope Limits

- no importance scoring yet (default 3)

## Check When Done

- Tom witnessing Mara pick up the rope creates one observation for Tom
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
