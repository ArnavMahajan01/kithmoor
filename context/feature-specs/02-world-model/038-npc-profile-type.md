# 038 — NPC Profile Type

The fixed personality of a villager.

## Implementation

1. Add `interface NpcProfile { id; name; age; role; traits: string[]; speechStyle: string; backstory: string; homeId: LocationId; startingGoals: string[] }`.

2. Add `NpcProfileSchema` in Zod. Limit `backstory` to 600 characters and `traits` to 6.

## Scope Limits

- no relationships or secrets yet

## Check When Done

- an overlong backstory is rejected
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
