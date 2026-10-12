# 138 — Relationship Block

Tell the model how the NPC feels about people present.

## Implementation

1. Add `relationshipBlock(npc, presentActorIds)` with short phrases ("You trust Tom", "You find the newcomer odd").

2. Include only actors in perception.

3. Bump `decision@3`.

## Scope Limits

- no numbers in the prompt

## Check When Done

- snapshot test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
