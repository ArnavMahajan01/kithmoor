# 182 — NPC Reactions to Accusations

The village hears about it.

## Implementation

1. An accusation creates importance-9 memories for everyone present and a gossip topic.

2. The accused's trust in the player −4 if wrong.

## Scope Limits

- no special dialogue scripts

## Check When Done

- memories appear in tests
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
