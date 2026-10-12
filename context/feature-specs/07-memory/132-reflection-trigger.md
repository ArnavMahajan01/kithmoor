# 132 — Reflection Trigger

NPCs reflect once a night.

## Implementation

1. When an NPC starts `sleeping` (or at 23:00 if not), queue a reflection job at `background` priority.

2. Only one reflection per NPC per day.

## Scope Limits

- no reflection logic yet

## Check When Done

- one job per NPC per day in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
