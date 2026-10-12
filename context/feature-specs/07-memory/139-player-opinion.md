# 139 — Opinion of the Player

Villagers track the newcomer specially.

## Implementation

1. Treat `'player'` as a relationship target from day 1 ("stranger").

2. Add a one-line summary `opinionOfPlayer` refreshed at reflection time.

3. Used later by the Mind Inspector.

## Scope Limits

- no UI

## Check When Done

- opinion text exists for all NPCs after day 1
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
