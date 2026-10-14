# 169 — NPCs Remember the Player

Conversations with the player are high-importance memories.

## Implementation

1. Conversation memories involving the player get importance ≥ 6.

2. Include up to 2 short quotes of the player's lines (quoted, trimmed).

## Scope Limits

- no model summaries

## Check When Done

- next-day prompt includes the memory
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
