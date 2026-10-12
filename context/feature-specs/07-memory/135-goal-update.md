# 135 — Goal Update After Reflection

Tomorrow's plans come from today's reflections.

## Implementation

1. Prompt `plan-day@1`: persona + reflections → `{ goals: string[] (≤5) }`.

2. Replace the NPC's goals. Keep the mystery-seed goals pinned (they can't be removed).

## Scope Limits

- no routines change

## Check When Done

- pinned goals survive in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
