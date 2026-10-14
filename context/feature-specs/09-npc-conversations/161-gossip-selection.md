# 161 — Gossip Topic Selection

Give NPCs something to talk about.

## Implementation

1. Before a conversation's first turn, pick up to 2 recent high-importance memories about third parties and add them as "On your mind" in the turn prompt.

2. Skip secrets.

## Scope Limits

- no forcing the NPC to mention them

## Check When Done

- snapshot test
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
