# 166 — Player Line Input

The player says something in a conversation.

## Implementation

1. Add `playerSay(world, conversationId, text)` emitting a `said` event from the player.

2. Trim to 280 characters.

3. Store the raw text for the transcript; prompts will use `quotePlayerText`.

## Scope Limits

- no filtering yet (safety phase)

## Check When Done

- line appears in the session's turns
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
