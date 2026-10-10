# 108 — Routine Hints

Light structure so villagers have believable days without scripting choices.

## Implementation

1. Add `routine: { from: TimeOfDay; hint: string }[]` to profiles (e.g. Tom: dawn "usually fishing by now").

2. Show the current hint in the goals block as a habit, not an order.

3. Add routines for the 3 starter NPCs.

## Scope Limits

- hints are never enforced by code

## Check When Done

- hints appear in the decision prompt snapshot
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
