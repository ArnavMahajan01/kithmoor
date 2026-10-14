# 170 — Player Knowledge

The player learns facts like anyone else.

## Implementation

1. The player is an actor in the knowledge map.

2. Valid claims heard by the player → player learns the fact.

3. Rumors heard by the player are tracked in `heardBy`.

## Scope Limits

- no journal yet

## Check When Done

- player learns a fact from Tom in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
